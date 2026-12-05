import { Menu, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { buttonClassName } from '../ui/Button';
import { IconButton } from '../ui/IconButton';
import { StudioLogo } from '../ui/StudioLogo';
import { DownloadIndicator } from './DownloadIndicator';
import './layout.css';

interface TopBarProps {
  title: string;
  onOpenMobileNav: () => void;
  showCreateAction?: boolean;
}

export function TopBar({ title, onOpenMobileNav, showCreateAction = true }: TopBarProps) {
  return (
    <header className="studio-topbar">
      <div className="studio-topbar__left">
        <IconButton
          label="Open navigation menu"
          className="studio-topbar__menu-btn"
          onClick={onOpenMobileNav}
        >
          <Menu size={18} />
        </IconButton>
        <Link to="/" className="studio-topbar__mobile-logo" aria-label="StudioSpark Home">
          <StudioLogo size="compact" showReflection={false} />
        </Link>
        <p className="studio-topbar__title">{title}</p>
      </div>

      <div className="studio-topbar__right">
        {showCreateAction && (
          <Link to="/create" className={buttonClassName({ variant: 'secondary', size: 'sm' })}>
            <Sparkles size={14} aria-hidden="true" />
            New Release
          </Link>
        )}
        <DownloadIndicator />
      </div>
    </header>
  );
}
