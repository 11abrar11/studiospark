import './ui.css';

export interface LoadingIndicatorProps {
  message?: string;
  submessage?: string;
}

export function LoadingIndicator({
  message = 'Working in the studio...',
  submessage,
}: LoadingIndicatorProps) {
  return (
    <div className="studio-loader" role="status" aria-live="polite">
      <div className="studio-waveform" aria-hidden="true">
        <span className="studio-waveform__bar" />
        <span className="studio-waveform__bar" />
        <span className="studio-waveform__bar" />
        <span className="studio-waveform__bar" />
        <span className="studio-waveform__bar" />
      </div>
      <div className="studio-progress-track" aria-hidden="true">
        <div className="studio-progress-line" />
      </div>
      <div>
        <p style={{ margin: 0, fontWeight: 500, color: 'var(--text-primary)' }}>{message}</p>
        {submessage && (
          <p style={{ margin: '6px 0 0', fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
            {submessage}
          </p>
        )}
      </div>
    </div>
  );
}
