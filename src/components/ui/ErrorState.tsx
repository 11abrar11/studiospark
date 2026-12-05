import type { ReactNode } from 'react';
import { AlertTriangle } from 'lucide-react';
import './ui.css';

export interface ErrorStateProps {
  title: string;
  description: string;
  requestId?: string;
  actions?: ReactNode;
}

export function ErrorState({ title, description, requestId, actions }: ErrorStateProps) {
  return (
    <div className="studio-state-card studio-state-card--error" role="alert">
      <div className="studio-state-card__icon" aria-hidden="true">
        <AlertTriangle size={22} />
      </div>
      <h3 className="studio-state-card__title">{title}</h3>
      <p className="studio-state-card__description">{description}</p>
      {requestId && (
        <p
          style={{
            margin: 0,
            fontFamily: 'var(--font-mono)',
            fontSize: '0.75rem',
            color: 'var(--text-muted)',
          }}
        >
          Reference: {requestId}
        </p>
      )}
      {actions && <div className="studio-state-card__actions">{actions}</div>}
    </div>
  );
}
