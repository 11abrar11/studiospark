import { useState } from 'react';
import { Check, Copy, Plus, RefreshCw, Sparkles, X } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import './release.css';

interface HashtagSectionProps {
  hashtags: string[];
  isRegenerating: boolean;
  onChange: (hashtags: string[]) => void;
  onCopy: (text: string, label: string) => void;
  onRegenerate: (instructions?: string) => Promise<void>;
}

export function HashtagSection({
  hashtags,
  isRegenerating,
  onChange,
  onCopy,
  onRegenerate,
}: HashtagSectionProps) {
  const [draft, setDraft] = useState('');
  const [copied, setCopied] = useState(false);
  const [showRegenBar, setShowRegenBar] = useState(false);
  const [instructions, setInstructions] = useState('');

  const addHashtag = () => {
    const cleaned = draft.trim().replace(/\s+/g, '');
    if (!cleaned) return;
    const formatted = cleaned.startsWith('#') ? cleaned : `#${cleaned}`;
    if (!hashtags.includes(formatted)) {
      onChange([...hashtags, formatted]);
    }
    setDraft('');
  };

  const handleCopyAll = () => {
    onCopy(hashtags.join(' '), 'Hashtags');
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  };

  return (
    <section className="release-card" aria-labelledby="section-hashtags">
      <div className="release-card__header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <h2 id="section-hashtags" className="release-card__title">
            Hashtags
          </h2>
          <Badge>{hashtags.length}</Badge>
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
            aria-label="Instructions for regenerating hashtags"
            placeholder="Optional direction (e.g., focus more on genre or visual aesthetic)..."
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
            Refresh Hashtags
          </Button>
        </div>
      )}

      <div className="chip-list">
        {hashtags.map((tag) => (
          <span key={tag} className="editable-chip">
            <span>{tag}</span>
            <button
              type="button"
              className="editable-chip__remove"
              aria-label={`Remove ${tag}`}
              onClick={() => onChange(hashtags.filter((item) => item !== tag))}
            >
              <X size={13} />
            </button>
          </span>
        ))}
      </div>

      <div style={{ display: 'flex', gap: '8px', maxWidth: '320px' }}>
        <input
          type="text"
          className="ui-input"
          aria-label="Add hashtag"
          placeholder="Add #hashtag..."
          value={draft}
          maxLength={60}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              addHashtag();
            }
          }}
          style={{ padding: '7px 12px', fontSize: '0.875rem' }}
        />
        <Button type="button" variant="secondary" size="sm" onClick={addHashtag} icon={<Plus size={14} />}>
          Add
        </Button>
      </div>
    </section>
  );
}
