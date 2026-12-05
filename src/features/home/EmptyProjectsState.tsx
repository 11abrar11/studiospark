import { Link } from 'react-router-dom';
import { FolderPlus, Sparkles } from 'lucide-react';
import { EmptyState } from '../../components/ui/EmptyState';
import { buttonClassName } from '../../components/ui/Button';

export function EmptyProjectsState() {
  return (
    <EmptyState
      icon={<FolderPlus size={22} />}
      title="Your studio bench is clear"
      description="Start with a creative brief for a song, music video, or short film—or inspect our pre-built sample workspace first."
      actions={
        <>
          <Link to="/create" className={buttonClassName({ variant: 'primary', size: 'md' })}>
            <Sparkles size={15} aria-hidden="true" />
            Create a Release
          </Link>
          <Link to="/sample" className={buttonClassName({ variant: 'secondary', size: 'md' })}>
            Explore Sample
          </Link>
        </>
      }
    />
  );
}
