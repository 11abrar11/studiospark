import { useState } from 'react';
import { Check, Copy, RefreshCw, Sparkles } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Textarea } from '../../components/ui/Textarea';
import './release.css';

interface DescriptionSectionProps {
  description: string;
  isRegenerating: boolean;
  onChange: (value: string) => void;
  onCopy: (text: string, label: string) => void;
  onRegenerate: (instructions?: string) => Promise<void>;
}

export function DescriptionSection({
  description,
  isRegenerating,
  onChange,
  onCopy,
  onRegenerate,
}: DescriptionSectionProps) {
  const [copied, setCopied] = useState(false);
  const [showRegenBar, setShowRegenBar] = useState(false);
  const [instructions, setInstructions] = useState('');

  const handleCopy = () => {
    onCopy(description, 'Description');
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  };

  return (
    <section className="release-card" aria-labelledby="section-description">
      <div className="release-card__header">
        <h2 id="section-description" className="release-card__title">
          YouTube Description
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
            aria-label="Instructions for regenerating description"
            placeholder="Optional direction (e.g., shorter, more story-driven, warmer tone)..."
            value={instructions}
            maxLength={300}
            onChange={(e) => setInstructions(e.target.value)}
            style={{ flex: '1 1 220px', padding: '7px 12px', fontSize: '0.875rem' }}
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
            Rewrite Description
          </Button>
        </div>
      )}

      <Textarea
        aria-label="YouTube video description"
        value={description}
        maxLength={5000}
        showCount
        onChange={(e) => onChange(e.target.value)}
        style={{ minHeight: '190px' }}
      />
    </section>
  );
}
