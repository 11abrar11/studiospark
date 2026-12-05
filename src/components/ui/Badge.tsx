import type { ReactNode } from 'react';
import './ui.css';

export interface BadgeProps {
  variant?: 'default' | 'accent' | 'success' | 'warning' | 'info';
  children: ReactNode;
  className?: string;
}

export function Badge({ variant = 'default', children, className = '' }: BadgeProps) {
  return <span className={`ui-badge ui-badge--${variant} ${className}`.trim()}>{children}</span>;
}
