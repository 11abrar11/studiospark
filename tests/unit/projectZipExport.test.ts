import JSZip from 'jszip';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  buildCompleteProjectZip,
  formatZipBaseName,
} from '../../src/lib/export/projectZipExport';
import * as indexedDbRepo from '../../src/lib/storage/indexedDbRepo';
import { createSampleProject } from '../../src/lib/sample/sampleProject';
import type { Project, StoredAsset } from '../../src/types/project';

const PNG_MAGIC = Uint8Array.from([137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13]);

function makeBinaryBlob(bytes: Uint8Array, type = 'image/png'): Blob {
  const blob = new Blob([bytes.slice()], { type });
  if (typeof blob.arrayBuffer !== 'function') {
    Object.defineProperty(blob, 'arrayBuffer', {
      value: async () => bytes.slice().buffer,
    });
  }
  return blob;
}

describe('Complete Project ZIP Export', () => {
  beforeEach(async () => {
    window.localStorage.clear();
    await indexedDbRepo.clearAllIndexedDbData();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('formats meaningful StudioSpark-<Project-Name> zip names', () => {
    expect(formatZipBaseName('After the Rain')).toBe('StudioSpark-After-The-Rain');
    expect(formatZipBaseName('city_of echoes!')).toBe('StudioSpark-City-Of-Echoes');
    expect(formatZipBaseName('   ')).toBe('StudioSpark-Untitled-Release');
  });

  it('bundles latest edited release package, IndexedDB artwork, settings JSON, and project-data.json into a valid ZIP', async () => {
    const base = createSampleProject();
    const projectId = 'proj_zip_test';
    const assetId = 'asset_orig_1';
    const finalAssetId = 'asset_final_1';

    const origBlob = makeBinaryBlob(PNG_MAGIC, 'image/png');
    const finalBlob = makeBinaryBlob(PNG_MAGIC, 'image/png');

    vi.spyOn(indexedDbRepo, 'getAsset').mockImplementation(async (id: string): Promise<StoredAsset | null> => {
      if (id === assetId) {
        return {
          id,
          projectId,
          blob: origBlob,
          mimeType: 'image/png',
          width: 1280,
          height: 720,
          sizeBytes: PNG_MAGIC.byteLength,
          createdAt: new Date().toISOString(),
        };
      }
      if (id === finalAssetId) {
        return {
          id,
          projectId,
          blob: finalBlob,
          mimeType: 'image/png',
          width: 1280,
          height: 720,
          sizeBytes: PNG_MAGIC.byteLength,
          createdAt: new Date().toISOString(),
        };
      }
      return null;
    });

    const editedProject: Project = {
      ...base,
      id: projectId,
      name: 'After the Rain',
      isSample: false,
      brief: {
        ...base.brief,
        projectName: 'After the Rain',
      },
      releasePackage: {
        ...base.releasePackage!,
        selectedTitleId: 'title_2',
        description: 'User edited final YouTube description.',
        pinnedComment: 'User edited final pinned comment.',
      },
      thumbnail: {
        ...base.thumbnail!,
        originalAssetId: assetId,
        finalAssetId,
      },
    };

    const stages: string[] = [];
    const result = await buildCompleteProjectZip(editedProject, {
      onStageChange: (stage) => stages.push(stage),
    });

    expect(result.fileName).toBe('StudioSpark-After-The-Rain.zip');
    expect(result.includedOriginalArtwork).toBe(true);
    expect(result.includedFinalThumbnail).toBe(true);
    expect(stages).toEqual([
      'Preparing release content...',
      'Collecting thumbnail assets...',
      'Packaging project...',
      'Your project is ready!',
    ]);

    const archive = await JSZip.loadAsync(result.bytes);
    const root = 'StudioSpark-After-The-Rain';

    expect(archive.file(`${root}/README.txt`)).not.toBeNull();
    expect(archive.file(`${root}/project-data.json`)).not.toBeNull();
    expect(archive.file(`${root}/Release-Package/selected-title.txt`)).not.toBeNull();
    expect(archive.file(`${root}/Release-Package/all-title-options.txt`)).not.toBeNull();
    expect(archive.file(`${root}/Release-Package/youtube-description.txt`)).not.toBeNull();
    expect(archive.file(`${root}/Release-Package/hashtags.txt`)).not.toBeNull();
    expect(archive.file(`${root}/Release-Package/keywords.txt`)).not.toBeNull();
    expect(archive.file(`${root}/Release-Package/pinned-comment.txt`)).not.toBeNull();
    expect(archive.file(`${root}/Release-Package/thumbnail-concepts.txt`)).not.toBeNull();
    expect(archive.file(`${root}/Thumbnail/final-thumbnail.png`)).not.toBeNull();
    expect(archive.file(`${root}/Thumbnail/original-generated-artwork.png`)).not.toBeNull();
    expect(archive.file(`${root}/Thumbnail/thumbnail-settings.json`)).not.toBeNull();

    const selectedTitle = await archive
      .file(`${root}/Release-Package/selected-title.txt`)!
      .async('string');
    expect(selectedTitle.trim()).toBe(editedProject.releasePackage!.titles[1]!.text);

    const desc = await archive
      .file(`${root}/Release-Package/youtube-description.txt`)!
      .async('string');
    expect(desc.trim()).toBe('User edited final YouTube description.');

    const comment = await archive
      .file(`${root}/Release-Package/pinned-comment.txt`)!
      .async('string');
    expect(comment.trim()).toBe('User edited final pinned comment.');

    const origBytes = await archive
      .file(`${root}/Thumbnail/original-generated-artwork.png`)!
      .async('uint8array');
    expect(origBytes).toEqual(PNG_MAGIC);

    const finalBytes = await archive
      .file(`${root}/Thumbnail/final-thumbnail.png`)!
      .async('uint8array');
    expect(finalBytes).toEqual(PNG_MAGIC);

    const projectJsonRaw = await archive.file(`${root}/project-data.json`)!.async('string');
    const projectJson = JSON.parse(projectJsonRaw);
    expect(projectJson.projectName).toBe('After the Rain');
    expect(projectJson.releasePackage.description).toBe('User edited final YouTube description.');
    expect(projectJsonRaw).not.toContain('GEMINI_API_KEY');
    expect(projectJsonRaw).not.toContain('CLOUDFLARE_API_TOKEN');

    const thumbSettings = JSON.parse(
      await archive.file(`${root}/Thumbnail/thumbnail-settings.json`)!.async('string')
    );
    expect(thumbSettings.dimensions).toEqual({ width: 1280, height: 720 });
    expect(thumbSettings.editorSettings.textElements).toHaveLength(2);
    expect(thumbSettings.selectedConcept.name).toBe('Rainlit Crossing');
  });

  it('exports release package gracefully when thumbnail artwork has not yet been generated', async () => {
    const base = createSampleProject();
    const withoutArtwork: Project = {
      ...base,
      id: 'proj_no_art',
      name: 'No Art Yet',
      isSample: false,
      thumbnail: undefined,
    };

    const result = await buildCompleteProjectZip(withoutArtwork);
    expect(result.fileName).toBe('StudioSpark-No-Art-Yet.zip');
    expect(result.includedOriginalArtwork).toBe(false);
    expect(result.includedFinalThumbnail).toBe(false);

    const archive = await JSZip.loadAsync(result.bytes);
    const root = 'StudioSpark-No-Art-Yet';
    expect(archive.file(`${root}/Release-Package/youtube-description.txt`)).not.toBeNull();
    expect(archive.file(`${root}/Thumbnail/thumbnail-settings.json`)).not.toBeNull();
    expect(archive.file(`${root}/Thumbnail/final-thumbnail.png`)).toBeNull();

    const readme = await archive.file(`${root}/README.txt`)!.async('string');
    expect(readme).toContain('thumbnail artwork has not been generated yet');
  });
});
