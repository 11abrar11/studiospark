import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { FolderOpen, Plus, Search } from 'lucide-react';
import type { Project, ProjectType } from '../../types/project';
import { useProjects } from '../../hooks/useProjects';
import { buttonClassName } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { ProjectCard } from './ProjectCard';
import { DeleteProjectDialog } from './DeleteProjectDialog';
import './projects.css';

export function ProjectLibrary() {
  const { projects, storageWarning, renameProject, removeProject, resolveThumbnailUrl } =
    useProjects();
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState<'all' | ProjectType>('all');
  const [deleteTarget, setDeleteTarget] = useState<Project | null>(null);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return projects.filter((project) => {
      if (filterType !== 'all' && project.projectType !== filterType) return false;
      if (!query) return true;
      return (
        project.name.toLowerCase().includes(query) ||
        (project.brief.genre ?? '').toLowerCase().includes(query) ||
        (project.brief.creatorName ?? '').toLowerCase().includes(query)
      );
    });
  }, [projects, search, filterType]);

  return (
    <div className="projects-page animate-fade-up">
      <div className="projects-header">
        <div>
          <h1 className="projects-header__title">My Projects</h1>
          <p className="projects-header__subtitle">
            Projects and thumbnail assets stored locally in this browser.
          </p>
        </div>

        <Link to="/create" className={buttonClassName({ variant: 'primary', size: 'md' })}>
          <Plus size={16} aria-hidden="true" />
          New Release
        </Link>
      </div>

      {storageWarning && (
        <div
          role="status"
          style={{
            padding: '12px 16px',
            borderRadius: 'var(--radius-sm)',
            border: '1px solid rgba(233, 187, 104, 0.4)',
            background: 'var(--status-warning-soft)',
            color: 'var(--status-warning)',
            fontSize: '0.875rem',
          }}
        >
          {storageWarning}
        </div>
      )}

      {projects.length > 0 && (
        <div className="projects-toolbar">
          <div style={{ position: 'relative', flex: '1 1 240px', maxWidth: '360px' }}>
            <Search
              size={15}
              aria-hidden="true"
              style={{
                position: 'absolute',
                left: '12px',
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--text-muted)',
              }}
            />
            <input
              type="search"
              className="ui-input"
              placeholder="Search by project, genre, or creator..."
              aria-label="Search saved projects"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ paddingLeft: '36px' }}
            />
          </div>

          <select
            className="ui-select"
            aria-label="Filter by project type"
            value={filterType}
            onChange={(e) => setFilterType(e.target.value as 'all' | ProjectType)}
            style={{ width: 'auto', minWidth: '170px' }}
          >
            <option value="all">All project types</option>
            <option value="song">Song / Music Release</option>
            <option value="music_video">Music Video</option>
            <option value="short_film">Short Film</option>
          </select>
        </div>
      )}

      {projects.length === 0 ? (
        <EmptyState
          icon={<FolderOpen size={22} />}
          title="No saved releases yet"
          description="Create a new release brief to generate YouTube copy and artwork, or explore the sample studio first."
          actions={
            <>
              <Link to="/create" className={buttonClassName({ variant: 'primary', size: 'md' })}>
                Create a Release
              </Link>
              <Link to="/sample" className={buttonClassName({ variant: 'secondary', size: 'md' })}>
                Explore Sample
              </Link>
            </>
          }
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Search size={22} />}
          title="No matching projects"
          description="Try clearing your search query or switching the project type filter."
        />
      ) : (
        <div className="projects-grid">
          {filtered.map((project) => (
            <ProjectCard
              key={project.id}
              project={project}
              resolveThumbnailUrl={resolveThumbnailUrl}
              onRename={renameProject}
              onRequestDelete={setDeleteTarget}
            />
          ))}
        </div>
      )}

      <DeleteProjectDialog
        open={Boolean(deleteTarget)}
        projectName={deleteTarget?.name ?? ''}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (deleteTarget) {
            await removeProject(deleteTarget.id);
            setDeleteTarget(null);
          }
        }}
      />
    </div>
  );
}
