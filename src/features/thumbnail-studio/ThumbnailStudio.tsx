import { useCallback, useEffect, useState } from 'react';
import type {
  Project,
  ThumbnailConcept,
  ThumbnailEditorSettings,
  ThumbnailTextElement,
} from '../../types/project';
import { SAMPLE_ARTWORK_PATH } from '../../lib/sample/sampleProject';
import { getAssetObjectUrl, saveAsset, saveEditorCache } from '../../lib/storage/indexedDbRepo';
import { StorageOperationError } from '../../lib/storage/localStorageRepo';
import { useNotifications } from '../../components/feedback/NotificationContext';
import { ErrorState } from '../../components/ui/ErrorState';
import { Button } from '../../components/ui/Button';
import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  createDefaultEditorSettings,
  exportThumbnailPng,
} from './canvasRenderer';
import { CanvasToolbar } from './CanvasToolbar';
import { ThumbnailCanvas } from './ThumbnailCanvas';
import { TypographyControls } from './TypographyControls';
import { LayerPanel } from './LayerPanel';
import './thumbnail-studio.css';

interface ThumbnailStudioProps {
  project: Project;
  selectedConcept?: ThumbnailConcept;
  isGeneratingImage: boolean;
  imageError?: { message: string; requestId?: string; retryable?: boolean } | null;
  onGenerateArtwork: (concept: ThumbnailConcept) => Promise<void>;
  onUpdateThumbnailProject: (
    patch: Partial<NonNullable<Project['thumbnail']>> & {
      editorSettings?: ThumbnailEditorSettings;
    }
  ) => void;
}

const ALLOWED_UPLOAD_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;

export function ThumbnailStudio({
  project,
  selectedConcept,
  isGeneratingImage,
  imageError,
  onGenerateArtwork,
  onUpdateThumbnailProject,
}: ThumbnailStudioProps) {
  const { notify, triggerDownloadAnimation } = useNotifications();
  const [compactPreview, setCompactPreview] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [loadedImage, setLoadedImage] = useState<HTMLImageElement | null>(null);
  const [artworkMissing, setArtworkMissing] = useState(false);

  const settings: ThumbnailEditorSettings =
    project.thumbnail?.editorSettings ??
    createDefaultEditorSettings(
      selectedConcept?.textOverlaySuggestion || project.name.toUpperCase()
    );

  const [selectedElementId, setSelectedElementId] = useState<string | null>(
    settings.textElements[0]?.id ?? null
  );

  // Keep selectedElementId valid if layers change
  useEffect(() => {
    if (settings.textElements.length === 0) {
      setSelectedElementId(null);
    } else if (!settings.textElements.some((el) => el.id === selectedElementId)) {
      setSelectedElementId(settings.textElements[0]!.id);
    }
  }, [settings.textElements, selectedElementId]);

  const assetId = project.thumbnail?.originalAssetId;

  // Load image safely from IndexedDB or bundled sample artwork
  useEffect(() => {
    let active = true;
    let objectUrl: string | null = null;

    const loadFromSource = (src: string, isBlobUrl: boolean) => {
      const img = new Image();
      img.onload = () => {
        if (!active) {
          if (isBlobUrl) URL.revokeObjectURL(src);
          return;
        }
        setLoadedImage(img);
        setArtworkMissing(false);
      };
      img.onerror = () => {
        if (isBlobUrl) URL.revokeObjectURL(src);
        if (active) {
          setLoadedImage(null);
          setArtworkMissing(true);
        }
      };
      img.src = src;
    };

    if (!assetId) {
      if (project.isSample) {
        loadFromSource(SAMPLE_ARTWORK_PATH, false);
      } else {
        setLoadedImage(null);
        setArtworkMissing(false);
      }
      return () => {
        active = false;
      };
    }

    if (assetId.startsWith('sample_asset_')) {
      loadFromSource(SAMPLE_ARTWORK_PATH, false);
      return () => {
        active = false;
      };
    }

    getAssetObjectUrl(assetId)
      .then((url) => {
        if (!active) {
          if (url) URL.revokeObjectURL(url);
          return;
        }
        if (!url) {
          setLoadedImage(null);
          setArtworkMissing(true);
          return;
        }
        objectUrl = url;
        loadFromSource(url, true);
      })
      .catch(() => {
        if (active) {
          setLoadedImage(null);
          setArtworkMissing(true);
        }
      });

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [assetId, project.isSample]);

  const commitSettings = useCallback(
    (nextSettings: ThumbnailEditorSettings) => {
      onUpdateThumbnailProject({ editorSettings: nextSettings });
      saveEditorCache({
        projectId: project.id,
        editorSettings: nextSettings,
        updatedAt: new Date().toISOString(),
      }).catch(() => {});
    },
    [onUpdateThumbnailProject, project.id]
  );

  const handleUpdateElement = useCallback(
    (id: string, patch: Partial<ThumbnailTextElement>) => {
      const nextElements = settings.textElements.map((el) =>
        el.id === id ? { ...el, ...patch } : el
      );
      commitSettings({ ...settings, textElements: nextElements });
    },
    [commitSettings, settings]
  );

  const handleAddLayer = () => {
    const newId = `text_${Date.now()}`;
    const newLayer: ThumbnailTextElement = {
      id: newId,
      label: `Layer ${settings.textElements.length + 1}`,
      text: settings.textElements.length === 0 ? project.name.toUpperCase() : 'NEW SUBTITLE',
      x: 84,
      y: settings.textElements.length === 0 ? 230 : 340,
      fontFamily: settings.textElements.length === 0 ? 'Space Grotesk' : 'Inter',
      fontSize: settings.textElements.length === 0 ? 78 : 28,
      fontWeight: 700,
      color: settings.textElements.length === 0 ? '#F4F5F2' : '#B7F36B',
      alignment: 'left',
      letterSpacing: 3,
      shadowEnabled: true,
      outlineEnabled: false,
    };
    commitSettings({ ...settings, textElements: [...settings.textElements, newLayer] });
    setSelectedElementId(newId);
  };

  const handleDeleteLayer = (id: string) => {
    commitSettings({
      ...settings,
      textElements: settings.textElements.filter((el) => el.id !== id),
    });
  };

  const handleMoveLayer = (id: string, direction: 'up' | 'down') => {
    const idx = settings.textElements.findIndex((el) => el.id === id);
    if (idx < 0) return;
    const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (swapIdx < 0 || swapIdx >= settings.textElements.length) return;
    const copy = [...settings.textElements];
    [copy[idx], copy[swapIdx]] = [copy[swapIdx]!, copy[idx]!];
    commitSettings({ ...settings, textElements: copy });
  };

  const handleUseSampleArtwork = async () => {
    try {
      const res = await fetch(SAMPLE_ARTWORK_PATH);
      const blob = await res.blob();
      const newAssetId = `asset_sample_${Date.now()}`;
      await saveAsset({
        id: newAssetId,
        projectId: project.id,
        blob,
        mimeType: blob.type || 'image/png',
        width: CANVAS_WIDTH,
        height: CANVAS_HEIGHT,
        sizeBytes: blob.size,
        createdAt: new Date().toISOString(),
      });
      onUpdateThumbnailProject({
        originalAssetId: newAssetId,
        selectedConceptId: selectedConcept?.id || project.thumbnail?.selectedConceptId || 'concept_1',
        editorSettings: settings,
      });
      notify({ type: 'success', title: 'Sample studio artwork loaded' });
    } catch {
      // Fallback: display directly without IndexedDB if storage is unavailable
      onUpdateThumbnailProject({
        originalAssetId: 'sample_asset_fallback',
        selectedConceptId: selectedConcept?.id || 'concept_1',
        editorSettings: settings,
      });
      notify({ type: 'info', title: 'Sample artwork loaded for preview' });
    }
  };

  const handleUploadArtwork = async (file: File) => {
    if (!ALLOWED_UPLOAD_TYPES.has(file.type)) {
      notify({
        type: 'error',
        title: 'Unsupported file type',
        message: 'Only PNG, JPEG, or WebP raster images are accepted for artwork.',
      });
      return;
    }

    if (file.size > MAX_UPLOAD_BYTES) {
      notify({
        type: 'error',
        title: 'Image file too large',
        message: 'Replacement artwork must be 4 MB or smaller.',
      });
      return;
    }

    try {
      const newAssetId = `asset_upload_${Date.now()}`;
      await saveAsset({
        id: newAssetId,
        projectId: project.id,
        blob: file,
        mimeType: file.type,
        width: CANVAS_WIDTH,
        height: CANVAS_HEIGHT,
        sizeBytes: file.size,
        createdAt: new Date().toISOString(),
      });
      onUpdateThumbnailProject({
        originalAssetId: newAssetId,
        selectedConceptId: selectedConcept?.id || project.thumbnail?.selectedConceptId || 'concept_1',
        editorSettings: settings,
      });
      notify({ type: 'success', title: 'Custom artwork loaded' });
    } catch (err) {
      notify({
        type: 'error',
        title: 'Could not store uploaded image',
        message:
          err instanceof StorageOperationError
            ? err.message
            : 'Browser storage rejected the image asset.',
      });
    }
  };

  const handleExportPng = async (buttonEl: HTMLButtonElement | null) => {
    setIsExporting(true);
    try {
      const blob = await exportThumbnailPng(loadedImage, settings);
      const slug =
        project.name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '') || 'studiospark';
      const filename = `${slug}-thumbnail-1280x720.png`;

      // Persist final exported PNG asset in IndexedDB if available
      if (!project.isSample) {
        const finalAssetId = `asset_final_${Date.now()}`;
        try {
          await saveAsset({
            id: finalAssetId,
            projectId: project.id,
            blob,
            mimeType: 'image/png',
            width: CANVAS_WIDTH,
            height: CANVAS_HEIGHT,
            sizeBytes: blob.size,
            createdAt: new Date().toISOString(),
          });
          onUpdateThumbnailProject({ finalAssetId, editorSettings: settings });
        } catch {
          // Do not block browser download if storage quota is full
        }
      }

      const objectUrl = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = objectUrl;
      anchor.download = filename;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();

      triggerDownloadAnimation({
        sourceElement: buttonEl,
        previewSrc: objectUrl,
        fileName: filename,
      });

      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 2500);
      notify({
        type: 'success',
        title: 'Thumbnail exported successfully.',
        message: 'Saved as 1280 × 720 PNG.',
      });
    } catch {
      notify({
        type: 'error',
        title: 'Export failed',
        message: 'Could not render the PNG thumbnail. Try reloading or switching artwork.',
      });
    } finally {
      setIsExporting(false);
    }
  };

  const selectedElement =
    settings.textElements.find((el) => el.id === selectedElementId) ?? null;

  return (
    <div className="thumbnail-studio">
      <CanvasToolbar
        compactPreview={compactPreview}
        isGeneratingImage={isGeneratingImage}
        isExporting={isExporting}
        isSample={project.isSample}
        hasArtwork={Boolean(loadedImage)}
        onToggleCompactPreview={() => setCompactPreview((p) => !p)}
        onGenerateArtwork={() => {
          if (selectedConcept) onGenerateArtwork(selectedConcept);
        }}
        onUseSampleArtwork={handleUseSampleArtwork}
        onUploadArtwork={handleUploadArtwork}
        onExportPng={handleExportPng}
      />

      {imageError && (
        <ErrorState
          title="Artwork generation did not complete"
          description={`${imageError.message} Your release package and copy remain intact.`}
          requestId={imageError.requestId}
          actions={
            <>
              {imageError.retryable !== false && selectedConcept && (
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => onGenerateArtwork(selectedConcept)}
                >
                  Retry Artwork
                </Button>
              )}
              <Button variant="secondary" size="sm" onClick={handleUseSampleArtwork}>
                Use Sample Artwork
              </Button>
            </>
          }
        />
      )}

      {artworkMissing && !imageError && (
        <div
          role="status"
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            padding: '12px 16px',
            borderRadius: 'var(--radius-md)',
            border: '1px solid rgba(233, 187, 104, 0.35)',
            background: 'var(--status-warning-soft)',
            color: 'var(--status-warning)',
            fontSize: '0.875rem',
          }}
        >
          <span>
            Previously saved artwork for this project was cleared or unavailable in this browser.
          </span>
          <div style={{ display: 'flex', gap: '8px' }}>
            {selectedConcept && !project.isSample && (
              <Button
                size="sm"
                variant="secondary"
                onClick={() => onGenerateArtwork(selectedConcept)}
              >
                Regenerate Artwork
              </Button>
            )}
            <Button size="sm" variant="secondary" onClick={handleUseSampleArtwork}>
              Load Sample Artwork
            </Button>
          </div>
        </div>
      )}

      <div className="studio-editor-grid">
        <TypographyControls
          element={selectedElement}
          onChange={(patch) => {
            if (selectedElement) handleUpdateElement(selectedElement.id, patch);
          }}
        />

        <ThumbnailCanvas
          image={loadedImage}
          settings={settings}
          selectedElementId={selectedElementId}
          compactPreview={compactPreview}
          isGeneratingImage={isGeneratingImage}
          onSelectElement={setSelectedElementId}
          onUpdateElement={handleUpdateElement}
        />

        <LayerPanel
          elements={settings.textElements}
          selectedId={selectedElementId}
          selectedConcept={selectedConcept}
          onSelect={setSelectedElementId}
          onAddLayer={handleAddLayer}
          onDeleteLayer={handleDeleteLayer}
          onMoveLayer={handleMoveLayer}
          onApplyConceptSuggestion={(text) => {
            if (selectedElement) {
              handleUpdateElement(selectedElement.id, { text });
            } else {
              const newId = `text_${Date.now()}`;
              commitSettings({
                ...settings,
                textElements: [
                  {
                    id: newId,
                    label: 'Primary Headline',
                    text,
                    x: 84,
                    y: 230,
                    fontFamily: 'Space Grotesk',
                    fontSize: 78,
                    fontWeight: 700,
                    color: '#F5F5F5',
                    alignment: 'left',
                    letterSpacing: 2,
                    shadowEnabled: true,
                    outlineEnabled: false,
                  },
                ],
              });
              setSelectedElementId(newId);
            }
          }}
        />
      </div>
    </div>
  );
}
