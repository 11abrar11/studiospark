import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { CreativeBrief, Project } from '../../types/project';
import { loadPreferences } from '../../lib/storage/localStorageRepo';
import { useProjects } from '../../hooks/useProjects';
import { ApiClientError, generateReleasePackage } from '../../lib/api/client';
import { useNotifications } from '../../components/feedback/NotificationContext';
import { CreativeBriefForm } from './CreativeBriefForm';
import { GenerationError, GenerationProgress } from './GenerationState';
import './brief.css';

function createProjectId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `proj_${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`;
  }
  return `proj_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export function CreateProjectPage() {
  const navigate = useNavigate();
  const { saveProject } = useProjects();
  const { notify } = useNotifications();
  const defaultPrefs = loadPreferences();

  const [draftProjectId] = useState<string>(() => createProjectId());
  const [brief, setBrief] = useState<CreativeBrief>({
    projectName: '',
    projectType: defaultPrefs.defaultProjectType,
    language: defaultPrefs.defaultLanguage,
    mood: [],
  });
  const [phase, setPhase] = useState<'form' | 'generating' | 'error'>('form');
  const [errorState, setErrorState] = useState<{
    message: string;
    requestId?: string;
    retryable?: boolean;
  } | null>(null);

  const persistProjectRecord = (nextBrief: CreativeBrief, releasePackage?: Project['releasePackage']) => {
    const now = new Date().toISOString();
    const project: Project = {
      id: draftProjectId,
      name: nextBrief.projectName,
      projectType: nextBrief.projectType,
      brief: nextBrief,
      ...(releasePackage ? { releasePackage } : {}),
      createdAt: now,
      updatedAt: now,
      schemaVersion: 1,
    };
    saveProject(project, { silent: Boolean(releasePackage) });
    return project;
  };

  const handleSaveDraft = (nextBrief: CreativeBrief) => {
    setBrief(nextBrief);
    const project = persistProjectRecord(nextBrief);
    navigate(`/workspace/${project.id}`);
  };

  const runGeneration = async (nextBrief: CreativeBrief) => {
    setBrief(nextBrief);
    // Persist the project before calling AI so user input is safe even if generation fails
    const savedProject = persistProjectRecord(nextBrief);
    setPhase('generating');
    setErrorState(null);

    try {
      const result = await generateReleasePackage({
        projectId: savedProject.id,
        brief: nextBrief,
      });

      const updated: Project = {
        ...savedProject,
        releasePackage: result.data,
        updatedAt: new Date().toISOString(),
      };
      saveProject(updated, { silent: true });
      notify({
        type: 'success',
        title: 'Release package generated',
        message: 'Titles, copy, hashtags, keywords, and 3 thumbnail concepts are ready.',
      });
      navigate(`/workspace/${updated.id}`);
    } catch (err) {
      const apiErr = err instanceof ApiClientError ? err : null;
      setErrorState({
        message:
          apiErr?.message ||
          'The release generator is temporarily unavailable. Please try again.',
        requestId: apiErr?.requestId,
        retryable: apiErr?.retryable ?? true,
      });
      setPhase('error');
    }
  };

  return (
    <div className="brief-page animate-fade-up">
      <div className="brief-header">
        <h1 className="brief-header__title">Let&rsquo;s create something worth releasing.</h1>
        <div className="brief-progress" aria-label="Creation progress">
          <span className={`brief-progress__step ${phase === 'form' ? 'brief-progress__step--active' : ''}`}>
            <span className="brief-progress__dot">1</span>
            Project &amp; Brief
          </span>
          <span className="brief-progress__divider" aria-hidden="true" />
          <span
            className={`brief-progress__step ${
              phase === 'generating' ? 'brief-progress__step--active' : ''
            }`}
          >
            <span className="brief-progress__dot">2</span>
            Generate Release Package
          </span>
          <span className="brief-progress__divider" aria-hidden="true" />
          <span className="brief-progress__step">
            <span className="brief-progress__dot">3</span>
            Edit &amp; Thumbnail Studio
          </span>
        </div>
      </div>

      {phase === 'generating' ? (
        <GenerationProgress projectName={brief.projectName || 'your release'} />
      ) : phase === 'error' && errorState ? (
        <GenerationError
          message={errorState.message}
          requestId={errorState.requestId}
          retryable={errorState.retryable}
          onRetry={() => runGeneration(brief)}
          onEditBrief={() => setPhase('form')}
        />
      ) : (
        <CreativeBriefForm
          initialBrief={brief}
          isSubmitting={false}
          onSaveDraft={handleSaveDraft}
          onGenerate={runGeneration}
        />
      )}
    </div>
  );
}
