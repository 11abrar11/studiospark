import JSZip from 'jszip';
import type { Project, ThumbnailConcept, ThumbnailEditorSettings } from '../../types/project';
import { getAsset } from '../storage/indexedDbRepo';
import { getProjectById } from '../storage/localStorageRepo';
import { SAMPLE_ARTWORK_PATH } from '../sample/sampleProject';
import {
  createDefaultEditorSettings,
  exportThumbnailPng,
} from '../../features/thumbnail-studio/canvasRenderer';

export type ZipExportStage =
  | 'Preparing release content...'
  | 'Collecting thumbnail assets...'
  | 'Packaging project...'
  | 'Your project is ready!';

export interface ZipExportResult {
  fileName: string;
  folderName: string;
  blob: Blob;
  bytes: Uint8Array;
  includedFinalThumbnail: boolean;
  includedOriginalArtwork: boolean;
  entryNames: string[];
}

export function formatZipBaseName(projectName: string): string {
  const words = projectName
    .trim()
    .replace(/[_-]+/g, ' ')
    .replace(/[^a-zA-Z0-9\s]+/g, '')
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1));

  const suffix = words.length > 0 ? words.join('-') : 'Untitled-Release';
  return `StudioSpark-${suffix}`;
}

function getSelectedTitle(project: Project): string {
  const pkg = project.releasePackage;
  if (!pkg) return project.name;
  return (
    pkg.titles.find((t) => t.id === pkg.selectedTitleId)?.text ??
    pkg.titles[0]?.text ??
    project.name
  );
}

function formatThumbnailConceptsText(concepts: ThumbnailConcept[]): string {
  return concepts
    .map((concept, idx) =>
      [
        `CONCEPT ${idx + 1}: ${concept.name}`,
        `----------------------------------------`,
        `Visual Direction: ${concept.visualDirection}`,
        `Main Subject:     ${concept.subject}`,
        `Environment:      ${concept.environment}`,
        `Lighting:         ${concept.lighting}`,
        `Composition:      ${concept.composition}`,
        `Emotional Tone:   ${concept.emotionalTone}`,
        `Color Palette:    ${concept.colorPalette.join(', ')}`,
        `Suggested Text:   ${concept.textOverlaySuggestion}`,
        `Text Placement:   ${concept.textPlacement}`,
        '',
      ].join('\n')
    )
    .join('\n');
}

function formatReadmeText(
  project: Project,
  selectedTitle: string,
  includedFinalThumbnail: boolean,
  includedOriginalArtwork: boolean
): string {
  return [
    `StudioSpark Complete Release Export`,
    `===================================`,
    ``,
    `Project Name:   ${project.name}`,
    `Project Type:   ${project.projectType}`,
    `Selected Title: ${selectedTitle}`,
    `Last Updated:   ${project.updatedAt}`,
    ``,
    `Folder Contents`,
    `---------------`,
    `- project-data.json                Complete sanitized project record & metadata`,
    `- Release-Package/                 Final edited YouTube copy, tags, comments & concepts`,
    `- Thumbnail/thumbnail-settings.json Editor typography & selected concept configuration`,
    includedFinalThumbnail
      ? `- Thumbnail/final-thumbnail.png    Rendered 1280x720 thumbnail PNG with typography`
      : `- Thumbnail/final-thumbnail.png    [Not included: thumbnail artwork has not been generated yet]`,
    includedOriginalArtwork
      ? `- Thumbnail/original-generated-artwork.png Raw background artwork without text overlays`
      : `- Thumbnail/original-generated-artwork.png [Not included: background artwork unavailable]`,
    ``,
    `Notes`,
    `-----`,
    `All text exports reflect your latest edits in StudioSpark.`,
    `No API keys, provider credentials, or private tokens are included in this archive.`,
  ].join('\n');
}

async function blobToUint8Array(blob: Blob): Promise<Uint8Array | null> {
  if (!blob) return null;
  if (typeof blob.arrayBuffer === 'function') {
    return new Uint8Array(await blob.arrayBuffer());
  }
  if (
    typeof FileReader !== 'undefined' &&
    typeof window !== 'undefined' &&
    typeof window.Blob === 'function' &&
    blob instanceof window.Blob
  ) {
    return new Promise<Uint8Array>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(new Uint8Array(reader.result as ArrayBuffer));
      reader.onerror = () => reject(reader.error ?? new Error('Failed to read blob bytes'));
      reader.readAsArrayBuffer(blob);
    });
  }
  return null;
}

function loadImageFromBlob(blob: Blob): Promise<HTMLImageElement | null> {
  if (
    typeof window === 'undefined' ||
    typeof Image === 'undefined' ||
    typeof URL === 'undefined' ||
    typeof URL.createObjectURL !== 'function'
  ) {
    return Promise.resolve(null);
  }
  const objectUrl = URL.createObjectURL(blob);
  return new Promise((resolve) => {
    let settled = false;
    const finish = (result: HTMLImageElement | null) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      URL.revokeObjectURL(objectUrl);
      resolve(result);
    };

    const timer = window.setTimeout(() => finish(null), 1500);
    const img = new Image();
    img.onload = () => finish(img);
    img.onerror = () => finish(null);
    img.src = objectUrl;
  });
}

async function convertBlobToPng(blob: Blob): Promise<Blob> {
  if (blob.type === 'image/png') return blob;

  const img = await loadImageFromBlob(blob);
  if (!img) return blob;

  const width = img.naturalWidth || img.width;
  const height = img.naturalHeight || img.height;
  if (!width || !height) return blob;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return blob;

  ctx.drawImage(img, 0, 0, width, height);
  const pngBlob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob((result) => resolve(result), 'image/png');
  });
  return pngBlob ?? blob;
}

async function resolveArtworkBlob(project: Project): Promise<Blob | null> {
  const assetId = project.thumbnail?.originalAssetId;
  if (assetId && !assetId.startsWith('sample_asset_')) {
    const stored = await getAsset(assetId);
    if (stored?.blob) return stored.blob;
  }

  if (project.isSample || assetId?.startsWith('sample_asset_')) {
    try {
      const response = await fetch(SAMPLE_ARTWORK_PATH);
      if (response.ok) {
        return await response.blob();
      }
    } catch {
      return null;
    }
  }

  return null;
}

function sanitizeProjectDataForExport(project: Project, selectedTitle: string) {
  return {
    schemaVersion: project.schemaVersion,
    projectId: project.id,
    projectName: project.name,
    projectType: project.projectType,
    brief: { ...project.brief },
    releasePackage: project.releasePackage
      ? {
          ...project.releasePackage,
          selectedTitle,
        }
      : undefined,
    selectedConceptId: project.thumbnail?.selectedConceptId,
    thumbnail: project.thumbnail
      ? {
          selectedConceptId: project.thumbnail.selectedConceptId,
          editorSettings: project.thumbnail.editorSettings,
          updatedAt: project.thumbnail.updatedAt,
        }
      : undefined,
    createdAt: project.createdAt,
    updatedAt: project.updatedAt,
    exportedAt: new Date().toISOString(),
  };
}

export async function buildCompleteProjectZip(
  projectInput: Project,
  options?: {
    onStageChange?: (stage: ZipExportStage) => void;
    overrideArtworkBlob?: Blob | null;
    overrideFinalThumbnailBlob?: Blob | null;
  }
): Promise<ZipExportResult> {
  const onStageChange = options?.onStageChange;
  onStageChange?.('Preparing release content...');

  // Prefer the passed latest in-memory edits, falling back to storage if needed
  const storedFallback = !projectInput.isSample ? getProjectById(projectInput.id) : null;
  const project: Project = projectInput.releasePackage
    ? projectInput
    : storedFallback ?? projectInput;

  if (!project.releasePackage) {
    throw new Error('Generate a release package before exporting the complete project.');
  }

  const pkg = project.releasePackage;
  const selectedTitle = getSelectedTitle(project);
  const selectedConceptId =
    project.thumbnail?.selectedConceptId || pkg.thumbnailConcepts[0]?.id || 'concept_1';
  const selectedConcept =
    pkg.thumbnailConcepts.find((c) => c.id === selectedConceptId) ?? pkg.thumbnailConcepts[0];

  const editorSettings: ThumbnailEditorSettings =
    project.thumbnail?.editorSettings ??
    createDefaultEditorSettings(
      selectedConcept?.textOverlaySuggestion || project.name.toUpperCase()
    );

  const folderName = formatZipBaseName(project.name);
  const fileName = `${folderName}.zip`;

  const zip = new JSZip();
  const root = zip.folder(folderName)!;
  const releaseFolder = root.folder('Release-Package')!;
  const thumbnailFolder = root.folder('Thumbnail')!;

  releaseFolder.file('selected-title.txt', `${selectedTitle}\n`);
  releaseFolder.file(
    'all-title-options.txt',
    pkg.titles
      .map((t, idx) => `${idx + 1}. ${t.text}${t.id === pkg.selectedTitleId ? ' [Selected]' : ''}`)
      .join('\n') + '\n'
  );
  releaseFolder.file('youtube-description.txt', `${pkg.description}\n`);
  releaseFolder.file('hashtags.txt', `${pkg.hashtags.join('\n')}\n`);
  releaseFolder.file('keywords.txt', `${pkg.keywords.join('\n')}\n`);
  releaseFolder.file('pinned-comment.txt', `${pkg.pinnedComment}\n`);
  releaseFolder.file('thumbnail-concepts.txt', formatThumbnailConceptsText(pkg.thumbnailConcepts));

  onStageChange?.('Collecting thumbnail assets...');

  let originalArtworkBlob: Blob | null =
    options?.overrideArtworkBlob !== undefined
      ? options.overrideArtworkBlob
      : await resolveArtworkBlob(project);

  let finalThumbnailBlob: Blob | null = options?.overrideFinalThumbnailBlob ?? null;
  let includedOriginalArtwork = false;
  let includedFinalThumbnail = false;

  if (originalArtworkBlob) {
    let originalPngBytes: Uint8Array | null = null;
    try {
      const originalPng = await convertBlobToPng(originalArtworkBlob);
      originalPngBytes = await blobToUint8Array(originalPng);
    } catch {
      originalPngBytes = await blobToUint8Array(originalArtworkBlob);
    }
    if (originalPngBytes && originalPngBytes.byteLength > 0) {
      thumbnailFolder.file('original-generated-artwork.png', originalPngBytes);
      includedOriginalArtwork = true;
    }

    if (!finalThumbnailBlob) {
      const img = await loadImageFromBlob(originalArtworkBlob);
      if (img) {
        try {
          finalThumbnailBlob = await exportThumbnailPng(img, editorSettings);
        } catch {
          finalThumbnailBlob = null;
        }
      }
    }
  }

  if (!finalThumbnailBlob && project.thumbnail?.finalAssetId) {
    const storedFinal = await getAsset(project.thumbnail.finalAssetId);
    if (storedFinal?.blob) {
      finalThumbnailBlob = storedFinal.blob;
    }
  }

  if (finalThumbnailBlob) {
    const finalBytes = await blobToUint8Array(finalThumbnailBlob);
    if (finalBytes && finalBytes.byteLength > 0) {
      thumbnailFolder.file('final-thumbnail.png', finalBytes);
      includedFinalThumbnail = true;
    }
  }

  const thumbnailSettingsPayload = {
    projectId: project.id,
    projectName: project.name,
    selectedConceptId,
    selectedConcept: selectedConcept
      ? {
          id: selectedConcept.id,
          name: selectedConcept.name,
          visualDirection: selectedConcept.visualDirection,
          subject: selectedConcept.subject,
          environment: selectedConcept.environment,
          lighting: selectedConcept.lighting,
          colorPalette: selectedConcept.colorPalette,
          composition: selectedConcept.composition,
          emotionalTone: selectedConcept.emotionalTone,
          textOverlaySuggestion: selectedConcept.textOverlaySuggestion,
          textPlacement: selectedConcept.textPlacement,
        }
      : undefined,
    dimensions: {
      width: 1280,
      height: 720,
    },
    artworkIncluded: includedOriginalArtwork,
    finalThumbnailIncluded: includedFinalThumbnail,
    editorSettings,
    updatedAt: project.thumbnail?.updatedAt ?? project.updatedAt,
  };

  thumbnailFolder.file(
    'thumbnail-settings.json',
    JSON.stringify(thumbnailSettingsPayload, null, 2) + '\n'
  );

  root.file(
    'project-data.json',
    JSON.stringify(sanitizeProjectDataForExport(project, selectedTitle), null, 2) + '\n'
  );

  root.file(
    'README.txt',
    formatReadmeText(project, selectedTitle, includedFinalThumbnail, includedOriginalArtwork) + '\n'
  );

  onStageChange?.('Packaging project...');

  const bytes = await zip.generateAsync({
    type: 'uint8array',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  });
  const blob = new Blob([bytes.slice()], { type: 'application/zip' });

  onStageChange?.('Your project is ready!');

  return {
    fileName,
    folderName,
    blob,
    bytes,
    includedFinalThumbnail,
    includedOriginalArtwork,
    entryNames: Object.keys(zip.files),
  };
}

export function triggerZipDownload(blob: Blob, fileName: string): void {
  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = objectUrl;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
}
