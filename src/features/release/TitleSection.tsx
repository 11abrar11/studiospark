import { useState } from 'react';
import { Check, Copy, RefreshCw, Sparkles } from 'lucide-react';
import type { TitleOption } from '../../types/project';
import { Button } from '../../components/ui/Button';
import { IconButton } from '../../components/ui/IconButton';
import { Badge } from '../../components/ui/Badge';
import './release.css';

interface TitleSectionProps {
  titles: TitleOption[];
  selectedTitleId?: string;
  isRegenerating: boolean;
  onSelectTitle: (id: string) => void;
  onEditTitle: (id: string, text: string) => void;
  onCopy: (text: string, label: string) => void;
  onRegenerate: (instructions?: string) => Promise<void>;
}

export function TitleSection({
  titles,
  selectedTitleId,
  isRegenerating,
  onSelectTitle,
  onEditTitle,
  onCopy,
  onRegenerate,
}: TitleSectionProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showRegenBar, setShowRegenBar] = useState(false);
  const [instructions, setInstructions] = useState('');

  const handleCopy = (option: TitleOption) => {
    onCopy(option.text, 'Title');
    setCopiedId(option.id);
    window.setTimeout(() => setCopiedId((prev) => (prev === option.id ? null : prev)), 1500);
  };

  return (
    <section className="release-card" aria-labelledby="section-titles">
      <div className="release-card__header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <h2 id="section-titles" className="release-card__title">
            YouTube Titles
          </h2>
          <Badge>{titles.length} options</Badge>
        </div>

        <div className="release-card__actions">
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
            aria-label="Instructions for regenerating titles"
            placeholder="Optional direction (e.g., shorter, more mysterious, emphasise artist name)..."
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
            Generate New Titles
          </Button>
        </div>
      )}

      <div className="title-options-list" role="radiogroup" aria-label="Preferred release title">
        {titles.map((option, idx) => {
          const isSelected = option.id === selectedTitleId;
          return (
            <div
              key={option.id}
              className={`title-option-row ${isSelected ? 'title-option-row--selected' : ''}`}
            >
              <button
                type="button"
                role="radio"
                aria-checked={isSelected}
                aria-label={`Select title option ${idx + 1}`}
                className="title-option-radio"
                onClick={() => onSelectTitle(option.id)}
              >
                {isSelected && <Check size={13} strokeWidth={3} aria-hidden="true" />}
              </button>

              <input
                type="text"
                className="title-option-input"
                aria-label={`Edit title option ${idx + 1}`}
                value={option.text}
                maxLength={200}
                onChange={(e) => onEditTitle(option.id, e.target.value)}
              />

              <IconButton
                label={`Copy title ${idx + 1}`}
                variant="ghost"
                onClick={() => handleCopy(option)}
              >
                {copiedId === option.id ? (
                  <Check size={15} color="#76D69B" />
                ) : (
                  <Copy size={15} />
                )}
              </IconButton>
            </div>
          );
        })}
      </div>
    </section>
  );
}
