import { useEffect, useRef } from 'react';
import { CheckCircle2, Download } from 'lucide-react';
import { useNotifications } from '../feedback/NotificationContext';
import './layout.css';

export function DownloadIndicator() {
  const { downloadStatus, downloadCount, lastExportName, registerDownloadTarget } =
    useNotifications();
  const indicatorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    registerDownloadTarget(indicatorRef);
  }, [registerDownloadTarget]);

  const isCompleted = downloadStatus === 'completed';

  return (
    <div
      ref={indicatorRef}
      className={`download-indicator ${isCompleted ? 'download-indicator--completed' : ''}`}
      title={lastExportName ? `Last export: ${lastExportName}` : 'Exports'}
      aria-live="polite"
    >
      {isCompleted ? (
        <CheckCircle2 size={15} aria-hidden="true" />
      ) : (
        <Download size={15} aria-hidden="true" />
      )}
      <span>{isCompleted ? 'Exported' : 'Exports'}</span>
      {downloadCount > 0 && <span className="download-indicator__count">{downloadCount}</span>}
    </div>
  );
}
