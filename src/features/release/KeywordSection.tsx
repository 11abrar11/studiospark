import { useState } from 'react';
import { Check, Copy, Plus, RefreshCw, Sparkles, X } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import './release.css';

interface KeywordSectionProps {
  keywords: string[];
  isRegenerating: boolean;
  onChange: (keywords: string[]) => void;
  onCopy: (text: string, label: string) => void;
  onRegenerate: (instructions?: string) => Promise<void>;
}

export function KeywordSection({
  keywords,
  isRegenerating,
  onChange,
  onCopy,
  onRegenerate,
}: KeywordSectionProps) {
  const [draft, setDraft] = useState('');
  const [copied, setCopied] = useState(false);
  const [showRegenBar, setShowRegenBar] = useState(false);
  const [instructions, setInstructions] = useState('');

  const addKeyword = () => {
    const cleaned = draft.trim().replace(/^#+/, '');
    if (!cleaned) return;
    if (!keywords.includes(cleaned)) {
      onChange([...keywords, cleaned]);
    }
    setDraft('');
  };

  const handleCopyAll = () => {
    onCopy(keywords.join(', '), 'Search Keywords');
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  };

  return (
    <section className="release-card" aria-labelledby="section-keywords">
      <div className="release-card__header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <h2 id="section-keywords" className="release-card__title">
            Search Keywords
          </h2>
          <Badge>{keywords.length}</Badge>
        </div>

        <div className="release-card__actions">
          <Button
            variant="ghost"
            size="sm"
            icon={copied ? <Check size={14} color="#76D69B" /> : <Copy size={14} />}
            onClick={handleCopyAll}
          >
            {copied ? 'Copied' : 'Copy all'}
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
            aria-label="Instructions for regenerating keywords"
            placeholder="Optional direction (e.g., more specific search phrases, audience terms)..."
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
            Refresh Keywords
          </Button>
        </div>
      )}

      <div className="chip-list">
        {keywords.map((keyword) => (
          <span key={keyword} className="editable-chip">
            <span>{keyword}</span>
            <button
              type="button"
              className="editable-chip__remove"
              aria-label={`Remove ${keyword}`}
              onClick={() => onChange(keywords.filter((item) => item !== keyword))}
            >
              <X size={13} />
            </button>
          </span>
        ))}
      </div>

      <div style={{ display: 'flex', gap: '8px', maxWidth: '340px' }}>
        <input
          type="text"
          className="ui-input"
          aria-label="Add search keyword"
          placeholder="Add search phrase..."
          value={draft}
          maxLength={80}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              addKeyword();
            }
          }}
          style={{ padding: '7px 12px', fontSize: '0.875rem' }}
        />
        <Button type="button" variant="secondary" size="sm" onClick={addKeyword} icon={<Plus size={14} />}>
          Add
        </Button>
      </div>
    </section>
  );
}
