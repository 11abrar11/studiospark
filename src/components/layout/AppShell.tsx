import { useState, type ReactNode } from 'react';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';
import { MainWorkspace } from './MainWorkspace';
import './layout.css';

interface AppShellProps {
  title: string;
  showCreateAction?: boolean;
  children: ReactNode;
}

export function AppShell({ title, showCreateAction = true, children }: AppShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="app-shell">
      <a href="#main-workspace" className="skip-link">
        Skip to workspace
      </a>
      <Sidebar mobileOpen={mobileOpen} onCloseMobile={() => setMobileOpen(false)} />
      <div className="app-shell__content">
        <TopBar
          title={title}
          showCreateAction={showCreateAction}
          onOpenMobileNav={() => setMobileOpen(true)}
        />
        <MainWorkspace>{children}</MainWorkspace>
      </div>
    </div>
  );
}
