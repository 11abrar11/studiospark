import { useState } from 'react';
import { Check, Copy, RefreshCw, Sparkles } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Textarea } from '../../components/ui/Textarea';
import './release.css';

interface PinnedCommentSectionProps {
  pinnedComment: string;
  isRegenerating: boolean;
  onChange: (value: string) => void;
  onCopy: (text: string, label: string) => void;
  onRegenerate: (instructions?: string) => Promise<void>;
}

export function PinnedCommentSection({
  pinnedComment,
  isRegenerating,
  onChange,
  onCopy,
  onRegenerate,
}: PinnedCommentSectionProps) {
  const [copied, setCopied] = useState(false);
  const [showRegenBar, setShowRegenBar] = useState(false);
  const [instructions, setInstructions] = useState('');

  const handleCopy = () => {
    onCopy(pinnedComment, 'Pinned Comment');
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  };

  return (
    <section className="release-card" aria-labelledby="section-pinned-comment">
      <div className="release-card__header">
        <h2 id="section-pinned-comment" className="release-card__title">
          Pinned Comment
        </h2>

        <div className="release-card__actions">
          <Button
            variant="ghost"
            size="sm"
            icon={copied ? <Check size={14} color="#76D69B" /> : <Copy size={14} />}
            onClick={handleCopy}
          >
            {copied ? 'Copied' : 'Copy'}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            loading={isRegenerating}
            icon={<RefreshCw size={14} aria-hidden="true" />}
            onClick={() => setShowRegenBar((prev) => !prev)}
          >
            Regenerate
          </Button>
        </div>
      </div>

      {showRegenBar && (
        <div className="regen-bar">
          <input
            type="text"
            className="ui-input"
            aria-label="Instructions for regenerating pinned comment"
            placeholder="Optional direction (e.g., more conversational, ask a question)..."
            value={instructions}
            maxLength={300}
            onChange={(e) => setInstructions(e.target.value)}
            style={{ flex: '1 1 200px', padding: '7px 12px', fontSize: '0.875rem' }}
          />
          <Button
            size="sm"
            variant="primary"
            loading={isRegenerating}
            icon={<Sparkles size={14} aria-hidden="true" />}
            onClick={async () => {
              await onRegenerate(instructions.trim() || undefined);
              setShowRegenBar(false);
            }}
          >
            Rewrite Comment
          </Button>
        </div>
      )}

      <Textarea
        aria-label="YouTube pinned comment"
        value={pinnedComment}
        maxLength={1500}
        showCount
        onChange={(e) => onChange(e.target.value)}
        style={{ minHeight: '110px' }}
      />
    </section>
  );
}
