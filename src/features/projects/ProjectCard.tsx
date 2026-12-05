import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Edit3, ExternalLink, Image as ImageIcon, Trash2, X } from 'lucide-react';
import type { Project, ProjectType } from '../../types/project';
import { Badge } from '../../components/ui/Badge';
import { buttonClassName } from '../../components/ui/Button';
import { IconButton } from '../../components/ui/IconButton';
import './projects.css';

const PROJECT_TYPE_LABELS: Record<ProjectType, string> = {
  song: 'Song Release',
  music_video: 'Music Video',
  short_film: 'Short Film',
};

interface ProjectCardProps {
  project: Project;
  resolveThumbnailUrl: (assetId: string) => Promise<string | null>;
  onRename: (projectId: string, newName: string) => void;
  onRequestDelete: (project: Project) => void;
}

function formatUpdated(iso: string): string {
  try {
    return new Intl.DateTimeFormat(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function ProjectCard({
  project,
  resolveThumbnailUrl,
  onRename,
  onRequestDelete,
}: ProjectCardProps) {
  const [thumbUrl, setThumbUrl] = useState<string | null>(null);
  const [renaming, setRenaming] = useState(false);
  const [draftName, setDraftName] = useState(project.name);

  const assetId = project.thumbnail?.finalAssetId || project.thumbnail?.originalAssetId;

  useEffect(() => {
    let active = true;
    let objectUrl: string | null = null;

    if (!assetId) {
      setThumbUrl(null);
      return;
    }

    resolveThumbnailUrl(assetId)
      .then((url) => {
        if (!active) {
          if (url) URL.revokeObjectURL(url);
          return;
        }
        objectUrl = url;
        setThumbUrl(url);
      })
      .catch(() => {
        if (active) setThumbUrl(null);
      });

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [assetId, resolveThumbnailUrl]);

  const submitRename = () => {
    const trimmed = draftName.trim();
    if (trimmed && trimmed !== project.name) {
      onRename(project.id, trimmed);
    }
    setRenaming(false);
  };

  return (
    <article className="library-card">
      <Link to={`/workspace/${project.id}`} className="library-card__media" aria-label={`Open ${project.name}`}>
        {thumbUrl ? (
          <img src={thumbUrl} alt={`${project.name} thumbnail`} />
        ) : (
          <div className="project-preview-card__placeholder">
            <ImageIcon size={22} aria-hidden="true" />
            <span>{project.releasePackage ? 'Ready for thumbnail' : 'Draft brief'}</span>
          </div>
        )}
      </Link>

      <div className="library-card__body">
        {renaming ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <input
              className="ui-input"
              aria-label="Rename project"
              value={draftName}
              maxLength={120}
              autoFocus
              onChange={(e) => setDraftName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') submitRename();
                if (e.key === 'Escape') {
                  setDraftName(project.name);
                  setRenaming(false);
                }
              }}
              style={{ padding: '6px 10px', fontSize: '0.875rem' }}
            />
            <IconButton label="Save name" onClick={submitRename}>
              <Check size={15} />
            </IconButton>
            <IconButton
              label="Cancel rename"
              onClick={() => {
                setDraftName(project.name);
                setRenaming(false);
              }}
            >
              <X size={15} />
            </IconButton>
          </div>
        ) : (
          <div className="library-card__title-row">
            <h2 className="library-card__title">{project.name}</h2>
            {project.releasePackage && <Badge variant="accent">Package Ready</Badge>}
          </div>
        )}

        <div className="library-card__meta">
          <Badge>{PROJECT_TYPE_LABELS[project.projectType]}</Badge>
          <span>Updated {formatUpdated(project.updatedAt)}</span>
        </div>

        <div className="library-card__actions">
          <Link
            to={`/workspace/${project.id}`}
            className={buttonClassName({ variant: 'secondary', size: 'sm' })}
          >
            <ExternalLink size={14} aria-hidden="true" />
            Open Workspace
          </Link>

          <div className="library-card__action-group">
            <IconButton
              label={`Rename ${project.name}`}
              onClick={() => {
                setDraftName(project.name);
                setRenaming(true);
              }}
            >
              <Edit3 size={15} />
            </IconButton>
            <IconButton
              label={`Delete ${project.name}`}
              onClick={() => onRequestDelete(project)}
            >
              <Trash2 size={15} />
            </IconButton>
          </div>
        </div>
      </div>
    </article>
  );
}
