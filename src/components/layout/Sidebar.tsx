import { NavLink } from 'react-router-dom';
import { FolderKanban, HelpCircle, Home, PlusCircle, Settings, X } from 'lucide-react';
import { IconButton } from '../ui/IconButton';
import { StudioLogo } from '../ui/StudioLogo';
import './layout.css';

interface SidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const PRIMARY_NAV = [
  { to: '/', label: 'Home', icon: Home, end: true },
  { to: '/create', label: 'Create', icon: PlusCircle },
  { to: '/projects', label: 'My Projects', icon: FolderKanban },
];

const SECONDARY_NAV = [
  { to: '/settings', label: 'Settings', icon: Settings },
  { to: '/help', label: 'Help & About', icon: HelpCircle },
];

export function Sidebar({ mobileOpen, onCloseMobile }: SidebarProps) {
  return (
    <>
      <div
        className={`mobile-drawer-backdrop ${mobileOpen ? 'mobile-drawer-backdrop--open' : ''}`}
        onClick={onCloseMobile}
        aria-hidden="true"
      />
      <aside
        className={`studio-sidebar ${mobileOpen ? 'studio-sidebar--open' : ''}`}
        aria-label="Primary navigation"
      >
        <div>
          <div
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              justifyContent: 'space-between',
              gap: '4px',
            }}
          >
            <NavLink
              to="/"
              className="studio-brand"
              aria-label="StudioSpark Home"
              onClick={onCloseMobile}
            >
              <StudioLogo size="sidebar" showReflection interactive />
            </NavLink>
            {mobileOpen && (
              <IconButton label="Close menu" variant="ghost" onClick={onCloseMobile}>
                <X size={18} />
              </IconButton>
            )}
          </div>

          <nav className="studio-nav" aria-label="Workspace">
            <span className="studio-nav__section-label">Studio</span>
            {PRIMARY_NAV.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={onCloseMobile}
                  className={({ isActive }) =>
                    `studio-nav__link ${isActive ? 'studio-nav__link--active' : ''}`
                  }
                >
                  <Icon size={17} aria-hidden="true" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>
        </div>

        <div className="studio-sidebar__footer">
          <nav className="studio-nav" aria-label="Preferences and help">
            {SECONDARY_NAV.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={onCloseMobile}
                  className={({ isActive }) =>
                    `studio-nav__link ${isActive ? 'studio-nav__link--active' : ''}`
                  }
                >
                  <Icon size={17} aria-hidden="true" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>
          <p className="studio-storage-note">
            Projects are saved locally in this browser. Export regularly for backup.
          </p>
        </div>
      </aside>
    </>
  );
}
