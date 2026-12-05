import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Image as ImageIcon } from 'lucide-react';
import type { Project, ProjectType } from '../../types/project';
import { Badge } from '../../components/ui/Badge';
import { EmptyProjectsState } from './EmptyProjectsState';
import './home.css';

const PROJECT_TYPE_LABELS: Record<ProjectType, string> = {
  song: 'Song / Music Release',
  music_video: 'Music Video',
  short_film: 'Short Film',
};

interface RecentProjectsProps {
  projects: Project[];
  resolveThumbnailUrl?: (assetId: string) => Promise<string | null>;
}

function formatDate(iso: string): string {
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

function ProjectPreviewCard({
  project,
  resolveThumbnailUrl,
}: {
  project: Project;
  resolveThumbnailUrl?: (assetId: string) => Promise<string | null>;
}) {
  const [thumbUrl, setThumbUrl] = useState<string | null>(null);
  const assetId = project.thumbnail?.finalAssetId || project.thumbnail?.originalAssetId;

  useEffect(() => {
    let active = true;
    let objectUrl: string | null = null;

    if (!assetId || !resolveThumbnailUrl) {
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

  return (
    <Link to={`/workspace/${project.id}`} className="project-preview-card">
      <div className="project-preview-card__media">
        {thumbUrl ? (
          <img src={thumbUrl} alt={`${project.name} thumbnail`} />
        ) : (
          <div className="project-preview-card__placeholder">
            <ImageIcon size={20} aria-hidden="true" />
            <span>No artwork yet</span>
          </div>
        )}
      </div>
      <div className="project-preview-card__body">
        <h3 className="project-preview-card__title">{project.name}</h3>
        <div className="project-preview-card__meta">
          <Badge>{PROJECT_TYPE_LABELS[project.projectType]}</Badge>
          <span>{formatDate(project.updatedAt)}</span>
        </div>
      </div>
    </Link>
  );
}

export function RecentProjects({ projects, resolveThumbnailUrl }: RecentProjectsProps) {
  const recent = projects.slice(0, 4);

  return (
    <section aria-labelledby="recent-projects-heading">
      <div className="section-header">
        <h2 id="recent-projects-heading" className="section-header__title">
          Recent Projects
        </h2>
        {projects.length > 0 && (
          <Link
            to="/projects"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '0.875rem',
              color: 'var(--accent-primary)',
              fontWeight: 500,
            }}
          >
            View all <ArrowRight size={15} aria-hidden="true" />
          </Link>
        )}
      </div>

      {recent.length === 0 ? (
        <EmptyProjectsState />
      ) : (
        <div className="recent-projects-grid">
          {recent.map((project) => (
            <ProjectPreviewCard
              key={project.id}
              project={project}
              resolveThumbnailUrl={resolveThumbnailUrl}
            />
          ))}
        </div>
      )}
    </section>
  );
}
