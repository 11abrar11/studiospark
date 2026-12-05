import type { ButtonHTMLAttributes, ReactNode } from 'react';
import './ui.css';

export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  variant?: 'default' | 'ghost';
  children: ReactNode;
}

export function IconButton({
  label,
  variant = 'default',
  className = '',
  type = 'button',
  children,
  ...props
}: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={`ui-icon-button ${variant === 'ghost' ? 'ui-icon-button--ghost' : ''} ${className}`.trim()}
      {...props}
    >
      {children}
    </button>
  );
}
