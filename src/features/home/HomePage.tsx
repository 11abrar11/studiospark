import { useProjects } from '../../hooks/useProjects';
import { HeroSection } from './HeroSection';
import { SampleProjectEntry } from './SampleProjectEntry';
import { RecentProjects } from './RecentProjects';
import './home.css';

export function HomePage() {
  const { projects, storageWarning, resolveThumbnailUrl } = useProjects();

  return (
    <div className="home-page animate-fade-up">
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
      <HeroSection />
      <SampleProjectEntry />
      <RecentProjects projects={projects} resolveThumbnailUrl={resolveThumbnailUrl} />
    </div>
  );
}
