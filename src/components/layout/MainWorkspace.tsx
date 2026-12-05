import type { ReactNode } from 'react';
import './layout.css';

export function MainWorkspace({ children }: { children: ReactNode }) {
  return (
    <main id="main-workspace" className="studio-main" tabIndex={-1}>
      {children}
    </main>
  );
}
