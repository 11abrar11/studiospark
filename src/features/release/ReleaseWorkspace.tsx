import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Archive,
  CopyPlus,
  FileText,
  Image as ImageIcon,
  Save,
  Sparkles,
} from 'lucide-react';
import type {
  Project,
  ProjectType,
  RegenerableSection,
  ThumbnailConcept,
} from '../../types/project';
import {
  createSampleProject,
  SAMPLE_ARTWORK_PATH,
} from '../../lib/sample/sampleProject';
import { getProjectById } from '../../lib/storage/localStorageRepo';
import { saveAsset } from '../../lib/storage/indexedDbRepo';
import { useProjects } from '../../hooks/useProjects';
import {
  ApiClientError,
  generateReleasePackage,
  generateThumbnailArtwork,
  regenerateReleaseSection,
} from '../../lib/api/client';
import { useNotifications } from '../../components/feedback/NotificationContext';
import { Badge } from '../../components/ui/Badge';
import { Button, buttonClassName } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { ErrorState } from '../../components/ui/ErrorState';
import { GenerationProgress } from '../brief/GenerationState';
import { TitleSection } from './TitleSection';
import { DescriptionSection } from './DescriptionSection';
import { HashtagSection } from './HashtagSection';
import { KeywordSection } from './KeywordSection';
import { PinnedCommentSection } from './PinnedCommentSection';
import { ThumbnailConceptSection } from './ThumbnailConceptSection';
import { ReleaseExportBar } from './ReleaseExportBar';
import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  createDefaultEditorSettings,
} from '../thumbnail-studio/canvasRenderer';
import type { ZipExportStage } from '../../lib/export/projectZipExport';
import { ThumbnailStudio } from '../thumbnail-studio/ThumbnailStudio';
import './release.css';

const TYPE_LABELS: Record<ProjectType, string> = {
  song: 'Song / Music Release',
  music_video: 'Music Video',
  short_film: 'Short Film',
};

interface ReleaseWorkspaceProps {
  mode: 'project' | 'sample';
}

export function ReleaseWorkspace({ mode }: ReleaseWorkspaceProps) {
  const { projectId } = useParams<{ projectId: string }>();
  const navigate = useNavigate();
  const { saveProject } = useProjects();
  const { notify, triggerDownloadAnimation } = useNotifications();

  const [project, setProject] = useState<Project | null>(() =>
    mode === 'sample' ? createSampleProject() : projectId ? getProjectById(projectId) : null
  );
  const [activeTab, setActiveTab] = useState<'copy' | 'thumbnail'>('copy');
  const [regeneratingSection, setRegeneratingSection] = useState<RegenerableSection | null>(null);
  const [isGeneratingPackage, setIsGeneratingPackage] = useState(false);
  const [packageError, setPackageError] = useState<{
    message: string;
    requestId?: string;
  } | null>(null);
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const [imageError, setImageError] = useState<{
    message: string;
    requestId?: string;
    retryable?: boolean;
  } | null>(null);
  const [isExportingZip, setIsExportingZip] = useState(false);
  const [zipExportStage, setZipExportStage] = useState<ZipExportStage | null>(null);

  const exportTabRef = useRef<HTMLDivElement>(null);
  const saveTimerRef = useRef<number | null>(null);
  const pendingSaveRef = useRef<Project | null>(null);

  useEffect(() => {
    return () => {
      if (saveTimerRef.current) {
        window.clearTimeout(saveTimerRef.current);
      }
      if (pendingSaveRef.current && mode === 'project' && !pendingSaveRef.current.isSample) {
        saveProject(pendingSaveRef.current, { silent: true });
        pendingSaveRef.current = null;
      }
    };
  }, [mode, saveProject]);

  useEffect(() => {
    if (mode === 'sample') {
      setProject(createSampleProject());
      setActiveTab('copy');
    } else if (projectId) {
      setProject(getProjectById(projectId));
    } else {
      setProject(null);
    }
    setPackageError(null);
    setImageError(null);
  }, [mode, projectId]);

  const updateProjectState = useCallback(
    (updater: (current: Project) => Project, options?: { silent?: boolean; immediate?: boolean }) => {
      setProject((prev) => {
        if (!prev) return prev;
        const next = {
          ...updater(prev),
          updatedAt: new Date().toISOString(),
        };
        if (mode === 'project' && !next.isSample) {
          if (options?.immediate) {
            if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
            pendingSaveRef.current = null;
            saveProject(next, { silent: options?.silent ?? true });
          } else {
            pendingSaveRef.current = next;
            if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
            saveTimerRef.current = window.setTimeout(() => {
              if (pendingSaveRef.current) {
                saveProject(pendingSaveRef.current, { silent: true });
                pendingSaveRef.current = null;
              }
            }, 180);
          }
        }
        return next;
      });
    },
    [mode, saveProject]
  );

  const handleCopy = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      notify({ type: 'success', title: `${label} copied` });
    } catch {
      notify({
        type: 'warning',
        title: 'Clipboard unavailable',
        message: 'Select and copy the text manually, or export as Markdown/Text.',
      });
    }
  };

  const handleCloneSampleToProject = async () => {
    if (!project) return;
    const newId = `proj_${Date.now().toString(36)}`;
    const now = new Date().toISOString();
    let clonedAssetId = '';

    try {
      const res = await fetch(SAMPLE_ARTWORK_PATH);
      const blob = await res.blob();
      clonedAssetId = `asset_${Date.now()}`;
      await saveAsset({
        id: clonedAssetId,
        projectId: newId,
        blob,
        mimeType: blob.type || 'image/png',
        width: CANVAS_WIDTH,
        height: CANVAS_HEIGHT,
        sizeBytes: blob.size,
        createdAt: now,
      });
    } catch {
      // Proceed even if sample blob copy fails
    }

    const cloned: Project = {
      ...project,
      id: newId,
      name: `${project.name} (Copy)`,
      brief: {
        ...project.brief,
        projectName: `${project.name} (Copy)`,
      },
      isSample: false,
      createdAt: now,
      updatedAt: now,
      thumbnail: project.thumbnail
        ? {
            ...project.thumbnail,
            originalAssetId: clonedAssetId || project.thumbnail.originalAssetId,
            finalAssetId: undefined,
            updatedAt: now,
          }
        : undefined,
    };

    if (saveProject(cloned, { silent: true })) {
      notify({
        type: 'success',
        title: 'Saved as your project',
        message: 'You can now customize, regenerate sections, and save edits.',
      });
      navigate(`/workspace/${newId}`);
    }
  };

  const handleGeneratePackageForDraft = async () => {
    if (!project || mode === 'sample') return;
    setIsGeneratingPackage(true);
    setPackageError(null);

    try {
      const response = await generateReleasePackage({
        projectId: project.id,
        brief: project.brief,
      });

      updateProjectState(
        (curr) => ({
          ...curr,
          releasePackage: response.data,
        }),
        { silent: true }
      );
      notify({ type: 'success', title: 'Release package generated' });
    } catch (err) {
      const apiErr = err instanceof ApiClientError ? err : null;
      setPackageError({
        message:
          apiErr?.message || 'Could not generate the release package right now.',
        requestId: apiErr?.requestId,
      });
    } finally {
      setIsGeneratingPackage(false);
    }
  };

  const handleRegenerateSection = async (
    section: RegenerableSection,
    instructions?: string
  ) => {
    if (!project?.releasePackage) return;
    if (mode === 'sample') {
      notify({
        type: 'info',
        title: 'Sample mode runs offline',
        message: 'Click "Save as My Project" above to use live AI regeneration without altering the sample.',
      });
      return;
    }

    setRegeneratingSection(section);
    try {
      const { generatedAt: _ignored, ...currentPkg } = project.releasePackage;
      const result = await regenerateReleaseSection({
        projectId: project.id,
        section,
        brief: project.brief,
        currentPackage: currentPkg,
        currentValue: project.releasePackage[section],
        instructions,
      });

      updateProjectState(
        (curr) => {
          if (!curr.releasePackage) return curr;
          const pkg = { ...curr.releasePackage };
          switch (result.section) {
            case 'titles':
              pkg.titles = result.data;
              pkg.selectedTitleId = result.data[0]?.id;
              break;
            case 'description':
              pkg.description = result.data;
              break;
            case 'hashtags':
              pkg.hashtags = result.data;
              break;
            case 'keywords':
              pkg.keywords = result.data;
              break;
            case 'thumbnailConcepts':
              pkg.thumbnailConcepts = result.data;
              break;
            case 'pinnedComment':
              pkg.pinnedComment = result.data;
              break;
          }
          return { ...curr, releasePackage: pkg };
        },
        { silent: true }
      );

      notify({ type: 'success', title: 'Section updated' });
    } catch (err) {
      const apiErr = err instanceof ApiClientError ? err : null;
      notify({
        type: 'error',
        title: 'Regeneration failed',
        message: `${
          apiErr?.message || 'Could not regenerate that section.'
        } Your previous content was preserved.`,
      });
    } finally {
      setRegeneratingSection(null);
    }
  };

  const handleGenerateArtwork = async (concept: ThumbnailConcept) => {
    if (!project) return;
    if (mode === 'sample') {
      notify({
        type: 'info',
        title: 'Sample mode runs offline',
        message: 'Switch to Thumbnail Studio to edit the bundled sample artwork or save as your own project.',
      });
      setActiveTab('thumbnail');
      return;
    }

    setIsGeneratingImage(true);
    setImageError(null);
    setActiveTab('thumbnail');

    try {
      const result = await generateThumbnailArtwork({
        projectId: project.id,
        projectType: project.projectType,
        conceptId: concept.id,
        brief: project.brief,
        concept,
        settings: { aspectRatio: '16:9' },
      });

      const assetId = `asset_${Date.now()}`;
      try {
        await saveAsset({
          id: assetId,
          projectId: project.id,
          blob: result.blob,
          mimeType: result.mimeType,
          width: CANVAS_WIDTH,
          height: CANVAS_HEIGHT,
          sizeBytes: result.blob.size,
          createdAt: new Date().toISOString(),
        });
      } catch (storageErr) {
        notify({
          type: 'warning',
          title: 'Artwork generated, storage warning',
          message:
            storageErr instanceof Error
              ? storageErr.message
              : 'Could not cache artwork in IndexedDB; export PNG directly.',
        });
      }

      const nextEditorSettings =
        project.thumbnail?.editorSettings ??
        createDefaultEditorSettings(
          concept.textOverlaySuggestion || project.name.toUpperCase()
        );

      updateProjectState(
        (curr) => ({
          ...curr,
          thumbnail: {
            selectedConceptId: concept.id,
            originalAssetId: assetId,
            finalAssetId: curr.thumbnail?.finalAssetId,
            editorSettings: nextEditorSettings,
            updatedAt: new Date().toISOString(),
          },
        }),
        { silent: true }
      );

      notify({
        type: 'success',
        title: 'Thumbnail generated',
        message: 'Edit typography and export your 1280 × 720 PNG.',
      });
    } catch (err) {
      const apiErr = err instanceof ApiClientError ? err : null;
      setImageError({
        message: apiErr?.message || 'The image generator is temporarily unavailable.',
        requestId: apiErr?.requestId,
        retryable: apiErr?.retryable ?? true,
      });
    } finally {
      setIsGeneratingImage(false);
    }
  };

  const handleExportCompleteZip = async (sourceElement?: HTMLElement | null) => {
    if (!project?.releasePackage || isExportingZip) return;

    // Flush any pending debounced localStorage save first so exported storage matches latest edits
    if (saveTimerRef.current) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    if (mode === 'project' && !project.isSample) {
      pendingSaveRef.current = null;
      saveProject(project, { silent: true });
    }

    setIsExportingZip(true);
    setZipExportStage('Preparing release content...');

    try {
      const { buildCompleteProjectZip, triggerZipDownload } = await import(
        '../../lib/export/projectZipExport'
      );
      const result = await buildCompleteProjectZip(project, {
        onStageChange: (stage) => setZipExportStage(stage),
      });

      triggerZipDownload(result.blob, result.fileName);
      triggerDownloadAnimation({
        sourceElement,
        fileName: result.fileName,
      });

      notify({
        type: result.includedFinalThumbnail ? 'success' : 'info',
        title: result.includedFinalThumbnail
          ? 'Complete project exported!'
          : 'Release package ZIP exported',
        message: result.includedFinalThumbnail
          ? `Downloaded ${result.fileName} with release copy, artwork, final 1280×720 PNG, and settings.`
          : `Downloaded ${result.fileName}. Thumbnail artwork has not been generated yet, so thumbnail PNGs were omitted.`,
      });
    } catch (err) {
      notify({
        type: 'error',
        title: 'ZIP export failed',
        message:
          err instanceof Error
            ? err.message
            : 'Could not bundle the complete project ZIP. Try exporting individual sections.',
      });
    } finally {
      setIsExportingZip(false);
      window.setTimeout(() => setZipExportStage(null), 900);
    }
  };

  if (!project) {
    return (
      <EmptyState
        icon={<FileText size={22} />}
        title="Project not found"
        description="This project could not be found in local browser storage. It may have been deleted or created in another browser."
        actions={
          <>
            <Link to="/projects" className={buttonClassName({ variant: 'primary', size: 'md' })}>
              Open My Projects
            </Link>
            <Link to="/create" className={buttonClassName({ variant: 'secondary', size: 'md' })}>
              Create New Release
            </Link>
          </>
        }
      />
    );
  }

  const pkg = project.releasePackage;
  const selectedConceptId =
    project.thumbnail?.selectedConceptId || pkg?.thumbnailConcepts[0]?.id || 'concept_1';
  const selectedConcept =
    pkg?.thumbnailConcepts.find((c) => c.id === selectedConceptId) ??
    pkg?.thumbnailConcepts[0];

  return (
    <div className="release-page animate-fade-up" ref={exportTabRef}>
      <div className="release-topbar">
        <div className="release-topbar__info">
          <div className="release-topbar__title-row">
            <h1 className="release-topbar__title">{project.name}</h1>
            <Badge>{TYPE_LABELS[project.projectType]}</Badge>
            {mode === 'sample' ? (
              <Badge variant="accent">Sample Studio • Zero API Credits</Badge>
            ) : (
              <Badge variant="success">Saved Locally</Badge>
            )}
          </div>
          <p className="release-topbar__subtitle">
            {project.brief.creatorName ? `${project.brief.creatorName} • ` : ''}
            {project.brief.genre || 'Creative Release Workspace'}
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center' }}>
          {pkg && (
            <Button
              variant="primary"
              size="sm"
              loading={isExportingZip}
              icon={<Archive size={15} aria-hidden="true" />}
              onClick={(e) => handleExportCompleteZip(e.currentTarget)}
            >
              {isExportingZip && zipExportStage ? zipExportStage : 'Export Complete Project'}
            </Button>
          )}
          {mode === 'sample' ? (
            <Button
              variant="secondary"
              size="sm"
              icon={<CopyPlus size={15} aria-hidden="true" />}
              onClick={handleCloneSampleToProject}
            >
              Save as My Project
            </Button>
          ) : (
            <Button
              variant="secondary"
              size="sm"
              icon={<Save size={15} aria-hidden="true" />}
              onClick={() => saveProject(project)}
            >
              Save Project
            </Button>
          )}
        </div>
      </div>

      {pkg && (
        <div className="release-tabs" role="tablist" aria-label="Workspace views">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'copy'}
            className={`release-tab ${activeTab === 'copy' ? 'release-tab--active' : ''}`}
            onClick={() => setActiveTab('copy')}
          >
            <FileText size={15} aria-hidden="true" />
            Release Package &amp; Concepts
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'thumbnail'}
            className={`release-tab ${activeTab === 'thumbnail' ? 'release-tab--active' : ''}`}
            onClick={() => setActiveTab('thumbnail')}
          >
            <ImageIcon size={15} aria-hidden="true" />
            Thumbnail Studio
          </button>
        </div>
      )}

      {!pkg ? (
        isGeneratingPackage ? (
          <GenerationProgress projectName={project.name} />
        ) : packageError ? (
          <ErrorState
            title="Could not generate release package"
            description={packageError.message}
            requestId={packageError.requestId}
            actions={
              <>
                <Button variant="primary" onClick={handleGeneratePackageForDraft}>
                  Retry Generation
                </Button>
                <Link to="/sample" className={buttonClassName({ variant: 'secondary', size: 'md' })}>
                  Explore Sample
                </Link>
              </>
            }
          />
        ) : (
          <EmptyState
            icon={<Sparkles size={22} />}
            title="Brief saved — ready for AI release generation"
            description={`Generate five YouTube titles, description, hashtags, keywords, pinned comment, and three visual thumbnail concepts for "${project.name}".`}
            actions={
              <Button
                variant="primary"
                size="lg"
                icon={<Sparkles size={16} aria-hidden="true" />}
                onClick={handleGeneratePackageForDraft}
              >
                Generate Release Package
              </Button>
            }
          />
        )
      ) : activeTab === 'thumbnail' ? (
        <div key="tab-thumbnail" className="animate-panel-in">
          <ThumbnailStudio
            project={project}
            selectedConcept={selectedConcept}
            isGeneratingImage={isGeneratingImage}
            imageError={imageError}
            onGenerateArtwork={handleGenerateArtwork}
            onUpdateThumbnailProject={(patch) => {
              updateProjectState(
                (curr) => ({
                  ...curr,
                  thumbnail: {
                    selectedConceptId:
                      patch.selectedConceptId ??
                      curr.thumbnail?.selectedConceptId ??
                      selectedConceptId,
                    originalAssetId:
                      patch.originalAssetId ?? curr.thumbnail?.originalAssetId ?? '',
                    finalAssetId: patch.finalAssetId ?? curr.thumbnail?.finalAssetId,
                    editorSettings:
                      patch.editorSettings ??
                      curr.thumbnail?.editorSettings ??
                      createDefaultEditorSettings(
                        selectedConcept?.textOverlaySuggestion || curr.name.toUpperCase()
                      ),
                    updatedAt: new Date().toISOString(),
                  },
                }),
                { silent: true }
              );
            }}
          />
        </div>
      ) : (
        <div key="tab-copy" className="animate-panel-in" style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
          <ReleaseExportBar
            project={project}
            isExportingZip={isExportingZip}
            zipExportStage={zipExportStage}
            onExportCompleteZip={handleExportCompleteZip}
            onCopyComplete={handleCopy}
            onExported={(fileName, sourceEl) => {
              triggerDownloadAnimation({ sourceElement: sourceEl, fileName });
              notify({
                type: 'success',
                title: 'Release package exported',
                message: `Saved ${fileName}`,
              });
            }}
          />

          <div className="release-grid">
            <div className="release-column">
              <TitleSection
                titles={pkg.titles}
                selectedTitleId={pkg.selectedTitleId}
                isRegenerating={regeneratingSection === 'titles'}
                onSelectTitle={(id) =>
                  updateProjectState((curr) => ({
                    ...curr,
                    releasePackage: curr.releasePackage
                      ? { ...curr.releasePackage, selectedTitleId: id }
                      : undefined,
                  }))
                }
                onEditTitle={(id, text) =>
                  updateProjectState((curr) => ({
                    ...curr,
                    releasePackage: curr.releasePackage
                      ? {
                          ...curr.releasePackage,
                          titles: curr.releasePackage.titles.map((t) =>
                            t.id === id ? { ...t, text } : t
                          ),
                        }
                      : undefined,
                  }))
                }
                onCopy={handleCopy}
                onRegenerate={(instructions) => handleRegenerateSection('titles', instructions)}
              />

              <DescriptionSection
                description={pkg.description}
                isRegenerating={regeneratingSection === 'description'}
                onChange={(description) =>
                  updateProjectState((curr) => ({
                    ...curr,
                    releasePackage: curr.releasePackage
                      ? { ...curr.releasePackage, description }
                      : undefined,
                  }))
                }
                onCopy={handleCopy}
                onRegenerate={(instructions) =>
                  handleRegenerateSection('description', instructions)
                }
              />
            </div>

            <div className="release-column">
              <HashtagSection
                hashtags={pkg.hashtags}
                isRegenerating={regeneratingSection === 'hashtags'}
                onChange={(hashtags) =>
                  updateProjectState((curr) => ({
                    ...curr,
                    releasePackage: curr.releasePackage
                      ? { ...curr.releasePackage, hashtags }
                      : undefined,
                  }))
                }
                onCopy={handleCopy}
                onRegenerate={(instructions) => handleRegenerateSection('hashtags', instructions)}
              />

              <KeywordSection
                keywords={pkg.keywords}
                isRegenerating={regeneratingSection === 'keywords'}
                onChange={(keywords) =>
                  updateProjectState((curr) => ({
                    ...curr,
                    releasePackage: curr.releasePackage
                      ? { ...curr.releasePackage, keywords }
                      : undefined,
                  }))
                }
                onCopy={handleCopy}
                onRegenerate={(instructions) => handleRegenerateSection('keywords', instructions)}
              />

              <PinnedCommentSection
                pinnedComment={pkg.pinnedComment}
                isRegenerating={regeneratingSection === 'pinnedComment'}
                onChange={(pinnedComment) =>
                  updateProjectState((curr) => ({
                    ...curr,
                    releasePackage: curr.releasePackage
                      ? { ...curr.releasePackage, pinnedComment }
                      : undefined,
                  }))
                }
                onCopy={handleCopy}
                onRegenerate={(instructions) =>
                  handleRegenerateSection('pinnedComment', instructions)
                }
              />
            </div>
          </div>

          <ThumbnailConceptSection
            concepts={pkg.thumbnailConcepts}
            selectedConceptId={selectedConceptId}
            hasArtwork={Boolean(project.thumbnail?.originalAssetId)}
            isGeneratingImage={isGeneratingImage}
            isRegeneratingConcepts={regeneratingSection === 'thumbnailConcepts'}
            isSample={mode === 'sample'}
            onSelectConcept={(conceptId) => {
              const concept = pkg.thumbnailConcepts.find((c) => c.id === conceptId);
              updateProjectState((curr) => ({
                ...curr,
                thumbnail: {
                  selectedConceptId: conceptId,
                  originalAssetId: curr.thumbnail?.originalAssetId ?? '',
                  finalAssetId: curr.thumbnail?.finalAssetId,
                  editorSettings:
                    curr.thumbnail?.editorSettings ??
                    createDefaultEditorSettings(
                      concept?.textOverlaySuggestion || curr.name.toUpperCase()
                    ),
                  updatedAt: new Date().toISOString(),
                },
              }));
            }}
            onGenerateArtwork={handleGenerateArtwork}
            onOpenStudio={() => setActiveTab('thumbnail')}
            onRegenerateConcepts={(instructions) =>
              handleRegenerateSection('thumbnailConcepts', instructions)
            }
          />
        </div>
      )}
    </div>
  );
}
