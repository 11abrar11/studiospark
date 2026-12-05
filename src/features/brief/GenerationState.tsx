import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { RefreshCw, Compass, ArrowLeft } from 'lucide-react';
import { LoadingIndicator } from '../../components/ui/LoadingIndicator';
import { ErrorState } from '../../components/ui/ErrorState';
import { Button, buttonClassName } from '../../components/ui/Button';
import './brief.css';

const STATUS_MESSAGES = [
  'Understanding your creative direction...',
  'Exploring creative possibilities...',
  'Developing release concepts...',
  'Writing your YouTube copy...',
  'Preparing thumbnail directions...',
];

export function GenerationProgress({ projectName }: { projectName: string }) {
  const [stepIndex, setStepIndex] = useState(0);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setStepIndex((prev) => (prev + 1) % STATUS_MESSAGES.length);
    }, 2400);
    return () => window.clearInterval(interval);
  }, []);

  return (
    <div className="generation-panel animate-fade-up">
      <LoadingIndicator
        message={STATUS_MESSAGES[stepIndex]}
        submessage={`Preparing release materials for "${projectName}". Leaving this screen may interrupt the request.`}
      />
    </div>
  );
}

interface GenerationErrorProps {
  message: string;
  requestId?: string;
  retryable?: boolean;
  onRetry: () => void;
  onEditBrief: () => void;
}

export function GenerationError({
  message,
  requestId,
  retryable = true,
  onRetry,
  onEditBrief,
}: GenerationErrorProps) {
  return (
    <ErrorState
      title="Could not generate release package"
      description={`${message} Your creative brief has been saved locally so none of your work was lost.`}
      requestId={requestId}
      actions={
        <>
          {retryable && (
            <Button variant="primary" icon={<RefreshCw size={15} />} onClick={onRetry}>
              Retry Generation
            </Button>
          )}
          <Button variant="secondary" icon={<ArrowLeft size={15} />} onClick={onEditBrief}>
            Return to Brief
          </Button>
          <Link to="/sample" className={buttonClassName({ variant: 'ghost', size: 'md' })}>
            <Compass size={15} aria-hidden="true" />
            Explore Sample
          </Link>
        </>
      }
    />
  );
}
