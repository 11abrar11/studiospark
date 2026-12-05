import { ArrowDown, ArrowUp, Plus, Sparkles, Trash2 } from 'lucide-react';
import type { ThumbnailConcept, ThumbnailTextElement } from '../../types/project';
import { Button } from '../../components/ui/Button';
import { IconButton } from '../../components/ui/IconButton';
import './thumbnail-studio.css';

interface LayerPanelProps {
  elements: ThumbnailTextElement[];
  selectedId: string | null;
  selectedConcept?: ThumbnailConcept;
  onSelect: (id: string) => void;
  onAddLayer: () => void;
  onDeleteLayer: (id: string) => void;
  onMoveLayer: (id: string, direction: 'up' | 'down') => void;
  onApplyConceptSuggestion: (text: string) => void;
}

export function LayerPanel({
  elements,
  selectedId,
  selectedConcept,
  onSelect,
  onAddLayer,
  onDeleteLayer,
  onMoveLayer,
  onApplyConceptSuggestion,
}: LayerPanelProps) {
  return (
    <div className="studio-panel studio-layers-panel" aria-label="Thumbnail layers and concept panel">
      <div className="studio-panel__title">
        <span>Layers</span>
        <Button
          size="sm"
          variant="secondary"
          icon={<Plus size={14} aria-hidden="true" />}
          onClick={onAddLayer}
        >
          Add Text
        </Button>
      </div>

      <div className="layer-list">
        {elements.length === 0 ? (
          <p style={{ margin: 0, fontSize: '0.8125rem', color: 'var(--text-muted)' }}>
            No text layers yet. Add a headline layer to compose your thumbnail.
          </p>
        ) : (
          elements.map((el, index) => {
            const isSelected = el.id === selectedId;
            return (
              <div
                key={el.id}
                role="button"
                tabIndex={0}
                onClick={() => onSelect(el.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelect(el.id);
                  }
                }}
                className={`layer-item ${isSelected ? 'layer-item--selected' : ''}`}
              >
                <div className="layer-item__text">
                  <div className="layer-item__label">{el.label}</div>
                  <div className="layer-item__preview">{el.text || '(Empty text)'}</div>
                </div>

                <div
                  style={{ display: 'flex', alignItems: 'center', gap: '2px' }}
                  onClick={(e) => e.stopPropagation()}
                >
                  <IconButton
                    label={`Move ${el.label} up`}
                    variant="ghost"
                    disabled={index === 0}
                    onClick={() => onMoveLayer(el.id, 'up')}
                  >
                    <ArrowUp size={13} />
                  </IconButton>
                  <IconButton
                    label={`Move ${el.label} down`}
                    variant="ghost"
                    disabled={index === elements.length - 1}
                    onClick={() => onMoveLayer(el.id, 'down')}
                  >
                    <ArrowDown size={13} />
                  </IconButton>
                  <IconButton
                    label={`Delete ${el.label}`}
                    variant="ghost"
                    onClick={() => onDeleteLayer(el.id)}
                  >
                    <Trash2 size={13} />
                  </IconButton>
                </div>
              </div>
            );
          })
        )}
      </div>

      {selectedConcept && (
        <div
          style={{
            marginTop: '8px',
            paddingTop: '14px',
            borderTop: '1px solid var(--border-subtle)',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
          }}
        >
          <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)' }}>
            Concept Guide
          </span>
          <strong style={{ fontSize: '0.9375rem' }}>{selectedConcept.name}</strong>
          <p style={{ margin: 0, fontSize: '0.8125rem', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
            {selectedConcept.textPlacement}
          </p>
          <Button
            size="sm"
            variant="ghost"
            icon={<Sparkles size={13} aria-hidden="true" />}
            onClick={() => onApplyConceptSuggestion(selectedConcept.textOverlaySuggestion)}
          >
            Use &ldquo;{selectedConcept.textOverlaySuggestion}&rdquo;
          </Button>
        </div>
      )}
    </div>
  );
}
