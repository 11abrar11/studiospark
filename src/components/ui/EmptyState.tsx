import type { ReactNode } from 'react';
import './ui.css';

export interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  description: string;
  actions?: ReactNode;
}

export function EmptyState({ icon, title, description, actions }: EmptyStateProps) {
  return (
    <div className="studio-state-card">
      <div className="studio-state-card__icon" aria-hidden="true">
        {icon}
      </div>
      <h3 className="studio-state-card__title">{title}</h3>
      <p className="studio-state-card__description">{description}</p>
      {actions && <div className="studio-state-card__actions">{actions}</div>}
    </div>
  );
}
