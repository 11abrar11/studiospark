import { useId, type TextareaHTMLAttributes } from 'react';
import './ui.css';

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  hint?: string;
  error?: string;
  requiredMark?: boolean;
  optionalMark?: boolean;
  showCount?: boolean;
}

export function Textarea({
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
}: TextareaProps) {
  const generatedId = useId();
  const textareaId = id || generatedId;
  const feedbackId = `${textareaId}-feedback`;
  const currentLength = typeof value === 'string' ? value.length : 0;

  return (
    <div className="ui-field">
      {label && (
        <div className="ui-field__header">
          <label htmlFor={textareaId} className="ui-field__label">
            {label}
            {requiredMark && <span className="ui-field__required" aria-hidden="true">*</span>}
          </label>
          {optionalMark && <span className="ui-field__optional">Optional</span>}
        </div>
      )}
      <textarea
        id={textareaId}
        value={value}
        maxLength={maxLength}
        aria-invalid={Boolean(error) || undefined}
        aria-describedby={error || hint ? feedbackId : undefined}
        className={`ui-textarea ${error ? 'ui-textarea--error' : ''} ${className}`.trim()}
        {...props}
      />
      {(error || hint || showCount) && (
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
          {showCount && (
            <span className="ui-field__count">
              {maxLength !== undefined ? `${currentLength}/${maxLength}` : `${currentLength} chars`}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
