import { useId, type InputHTMLAttributes } from 'react';
import './ui.css';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
  error?: string;
  requiredMark?: boolean;
  optionalMark?: boolean;
  showCount?: boolean;
}

export function Input({
  label,
  hint,
  error,
  requiredMark,
  optionalMark,
  showCount,
  maxLength,
  value,
  id,
  className = '',
  ...props
}: InputProps) {
  const generatedId = useId();
  const inputId = id || generatedId;
  const feedbackId = `${inputId}-feedback`;
  const currentLength = typeof value === 'string' ? value.length : 0;

  return (
    <div className="ui-field">
      {label && (
        <div className="ui-field__header">
          <label htmlFor={inputId} className="ui-field__label">
            {label}
            {requiredMark && <span className="ui-field__required" aria-hidden="true">*</span>}
          </label>
          {optionalMark && <span className="ui-field__optional">Optional</span>}
        </div>
      )}
      <input
        id={inputId}
        value={value}
        maxLength={maxLength}
        aria-invalid={Boolean(error) || undefined}
        aria-describedby={error || hint ? feedbackId : undefined}
        className={`ui-input ${error ? 'ui-input--error' : ''} ${className}`.trim()}
        {...props}
      />
      {(error || hint || (showCount && maxLength)) && (
        <div className="ui-field__footer" id={feedbackId}>
          {error ? (
            <span className="ui-field__error" role="alert">
              {error}
            </span>
          ) : hint ? (
            <span className="ui-field__hint">{hint}</span>
          ) : (
            <span />
          )}
          {showCount && maxLength !== undefined && (
            <span className="ui-field__count">
              {currentLength}/{maxLength}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
