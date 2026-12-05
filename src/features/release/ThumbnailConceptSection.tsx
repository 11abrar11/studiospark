import { useState } from 'react';
import { Check, Image as ImageIcon, Layers, RefreshCw, Sparkles, Wand2 } from 'lucide-react';
import type { ThumbnailConcept } from '../../types/project';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import './release.css';

interface ThumbnailConceptSectionProps {
  concepts: ThumbnailConcept[];
  selectedConceptId: string;
  hasArtwork: boolean;
  isGeneratingImage: boolean;
  isRegeneratingConcepts: boolean;
  isSample?: boolean;
  onSelectConcept: (conceptId: string) => void;
  onGenerateArtwork: (concept: ThumbnailConcept) => Promise<void>;
  onOpenStudio: () => void;
  onRegenerateConcepts: (instructions?: string) => Promise<void>;
}

export function ThumbnailConceptSection({
  concepts,
  selectedConceptId,
  hasArtwork,
  isGeneratingImage,
  isRegeneratingConcepts,
  isSample = false,
  onSelectConcept,
  onGenerateArtwork,
  onOpenStudio,
  onRegenerateConcepts,
}: ThumbnailConceptSectionProps) {
  const [showRegenBar, setShowRegenBar] = useState(false);
  const [instructions, setInstructions] = useState('');

  const activeConcept =
    concepts.find((c) => c.id === selectedConceptId) ?? concepts[0];

  return (
    <section className="release-card" aria-labelledby="section-thumbnail-concepts">
      <div className="release-card__header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <h2 id="section-thumbnail-concepts" className="release-card__title">
            <Layers size={18} color="#B7F36B" aria-hidden="true" />
            Thumbnail Visual Concepts
          </h2>
          <Badge>{concepts.length} directions</Badge>
        </div>

        <div className="release-card__actions">
          <Button
            variant="ghost"
            size="sm"
            loading={isRegeneratingConcepts}
            icon={<RefreshCw size={14} aria-hidden="true" />}
            onClick={() => setShowRegenBar((prev) => !prev)}
          >
            Regenerate Concepts
          </Button>
        </div>
      </div>

      {showRegenBar && (
        <div className="regen-bar">
          <input
            type="text"
            className="ui-input"
            aria-label="Instructions for regenerating thumbnail concepts"
            placeholder="Optional direction (e.g., darker lighting, closer portrait, minimalist geometry)..."
            value={instructions}
            maxLength={300}
            onChange={(e) => setInstructions(e.target.value)}
            style={{ flex: '1 1 220px', padding: '7px 12px', fontSize: '0.875rem' }}
          />
          <Button
            size="sm"
            variant="primary"
            loading={isRegeneratingConcepts}
            icon={<Sparkles size={14} aria-hidden="true" />}
            onClick={async () => {
              await onRegenerateConcepts(instructions.trim() || undefined);
              setShowRegenBar(false);
            }}
          >
            Generate 3 New Concepts
          </Button>
        </div>
      )}

      <div className="concept-grid" role="radiogroup" aria-label="Thumbnail visual concepts">
        {concepts.map((concept) => {
          const isSelected = concept.id === activeConcept?.id;
          return (
            <div
              key={concept.id}
              className={`concept-card ${isSelected ? 'concept-card--selected' : ''}`}
            >
              <div className="concept-card__header">
                <h3 className="concept-card__name">{concept.name}</h3>
                <button
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  aria-label={`Select concept ${concept.name}`}
                  className="title-option-radio"
                  onClick={() => onSelectConcept(concept.id)}
                  style={{
                    borderColor: isSelected ? 'var(--accent-primary)' : 'var(--border-default)',
                    background: isSelected ? 'var(--accent-primary)' : 'var(--bg-secondary)',
                  }}
                >
                  {isSelected && <Check size={13} strokeWidth={3} aria-hidden="true" />}
                </button>
              </div>

              <p style={{ margin: 0, fontSize: '0.875rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                {concept.visualDirection}
              </p>

              <div className="concept-card__meta">
                <span>
                  <strong>Subject:</strong> {concept.subject}
                </span>
                <span>
                  <strong>Lighting:</strong> {concept.lighting}
                </span>
                <span>
                  <strong>Composition:</strong> {concept.composition}
                </span>
                <span>
                  <strong>Mood:</strong> {concept.emotionalTone}
                </span>
                <span>
                  <strong>Suggested overlay:</strong>{' '}
                  <span style={{ color: 'var(--accent-primary)', fontWeight: 600 }}>
                    {concept.textOverlaySuggestion}
                  </span>
                </span>
              </div>

              <div className="palette-row" aria-label="Color palette">
                {concept.colorPalette.map((color) => (
                  <span key={color} className="palette-swatch">
                    <span
                      className="palette-swatch__dot"
                      style={{ backgroundColor: color }}
                      aria-hidden="true"
                    />
                    {color}
                  </span>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
          paddingTop: '8px',
          borderTop: '1px solid var(--border-subtle)',
        }}
      >
        <p style={{ margin: 0, fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
          Selected concept:{' '}
          <strong style={{ color: 'var(--text-primary)' }}>{activeConcept?.name}</strong>
          {isSample && ' (Sample mode includes bundled artwork)'}
        </p>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
          {hasArtwork && (
            <Button
              variant="secondary"
              icon={<ImageIcon size={15} aria-hidden="true" />}
              onClick={onOpenStudio}
            >
              Open Thumbnail Studio
            </Button>
          )}
          {!isSample && activeConcept && (
            <Button
              variant="primary"
              loading={isGeneratingImage}
              icon={<Wand2 size={15} aria-hidden="true" />}
              onClick={() => onGenerateArtwork(activeConcept)}
            >
              {hasArtwork ? 'Regenerate Artwork' : 'Generate Artwork'}
            </Button>
          )}
        </div>
      </div>
    </section>
  );
}
