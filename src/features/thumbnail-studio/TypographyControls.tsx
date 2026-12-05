import { AlignCenter, AlignLeft, AlignRight } from 'lucide-react';
import type { TextAlignment, ThumbnailTextElement } from '../../types/project';
import {
  CURATED_TEXT_COLORS,
  CURATED_THUMBNAIL_FONTS,
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
} from './canvasRenderer';
import { Button } from '../../components/ui/Button';
import { Textarea } from '../../components/ui/Textarea';
import './thumbnail-studio.css';

interface TypographyControlsProps {
  element: ThumbnailTextElement | null;
  onChange: (patch: Partial<ThumbnailTextElement>) => void;
}

export function TypographyControls({ element, onChange }: TypographyControlsProps) {
  if (!element) {
    return (
      <div className="studio-panel">
        <h3 className="studio-panel__title">Typography Controls</h3>
        <p style={{ margin: 0, fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
          Select or add a text layer in the Layers panel to customize font, size, color, and position.
        </p>
      </div>
    );
  }

  return (
    <div className="studio-panel" aria-label="Typography and appearance controls">
      <h3 className="studio-panel__title">
        <span>Typography</span>
        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 400 }}>
          {element.label}
        </span>
      </h3>

      <Textarea
        label="Headline text"
        value={element.text}
        maxLength={120}
        placeholder="Enter thumbnail headline..."
        onChange={(e) => onChange({ text: e.target.value })}
        style={{ minHeight: '78px' }}
      />

      <div className="control-group">
        <label htmlFor="thumb-font-family" className="control-label-row">
          <span>Font family</span>
        </label>
        <select
          id="thumb-font-family"
          className="ui-select"
          value={element.fontFamily}
          onChange={(e) => onChange({ fontFamily: e.target.value })}
          style={{ padding: '8px 12px', fontSize: '0.875rem' }}
        >
          {CURATED_THUMBNAIL_FONTS.map((font) => (
            <option key={font} value={font}>
              {font}
            </option>
          ))}
        </select>
      </div>

      <div className="control-group">
        <div className="control-label-row">
          <label htmlFor="thumb-font-size">Font size</label>
          <span className="control-value">{element.fontSize}px</span>
        </div>
        <input
          id="thumb-font-size"
          type="range"
          min={18}
          max={140}
          value={element.fontSize}
          onChange={(e) => onChange({ fontSize: Number(e.target.value) })}
          className="studio-range"
        />
      </div>

      <div className="control-group">
        <div className="control-label-row">
          <label htmlFor="thumb-letter-spacing">Letter spacing</label>
          <span className="control-value">{element.letterSpacing}px</span>
        </div>
        <input
          id="thumb-letter-spacing"
          type="range"
          min={-2}
          max={18}
          value={element.letterSpacing}
          onChange={(e) => onChange({ letterSpacing: Number(e.target.value) })}
          className="studio-range"
        />
      </div>

      <div className="control-group">
        <label htmlFor="thumb-font-weight" className="control-label-row">
          <span>Weight</span>
        </label>
        <select
          id="thumb-font-weight"
          className="ui-select"
          value={element.fontWeight}
          onChange={(e) => onChange({ fontWeight: Number(e.target.value) })}
          style={{ padding: '8px 12px', fontSize: '0.875rem' }}
        >
          <option value={500}>Medium (500)</option>
          <option value={600}>Semi-Bold (600)</option>
          <option value={700}>Bold (700)</option>
          <option value={800}>Extra-Bold (800)</option>
        </select>
      </div>

      <div className="control-group">
        <span className="control-label-row">Alignment</span>
        <div className="segmented-group" role="group" aria-label="Text alignment">
          {(
            [
              { value: 'left', icon: AlignLeft, label: 'Left' },
              { value: 'center', icon: AlignCenter, label: 'Center' },
              { value: 'right', icon: AlignRight, label: 'Right' },
            ] as Array<{ value: TextAlignment; icon: typeof AlignLeft; label: string }>
          ).map((item) => {
            const Icon = item.icon;
            const active = element.alignment === item.value;
            return (
              <button
                key={item.value}
                type="button"
                aria-pressed={active}
                aria-label={`Align ${item.label}`}
                className={`segmented-btn ${active ? 'segmented-btn--active' : ''}`}
                onClick={() => onChange({ alignment: item.value })}
              >
                <Icon size={15} />
              </button>
            );
          })}
        </div>
      </div>

      <div className="control-group">
        <div className="control-label-row">
          <span>Color</span>
          <span className="control-value">{element.color.toUpperCase()}</span>
        </div>
        <div className="color-swatches">
          {CURATED_TEXT_COLORS.map((hex) => (
            <button
              key={hex}
              type="button"
              aria-label={`Set text color ${hex}`}
              className={`color-swatch-btn ${
                element.color.toLowerCase() === hex.toLowerCase() ? 'color-swatch-btn--active' : ''
              }`}
              style={{ backgroundColor: hex }}
              onClick={() => onChange({ color: hex })}
            />
          ))}
          <input
            type="color"
            aria-label="Custom text color"
            value={element.color}
            onChange={(e) => onChange({ color: e.target.value })}
            style={{
              width: '28px',
              height: '26px',
              padding: 0,
              border: '1px solid var(--border-default)',
              borderRadius: '6px',
              background: 'transparent',
              cursor: 'pointer',
            }}
          />
        </div>
      </div>

      <div className="control-group">
        <span className="control-label-row">Effects</span>
        <label className="toggle-row">
          <span>Drop shadow</span>
          <input
            type="checkbox"
            checked={element.shadowEnabled}
            onChange={(e) => onChange({ shadowEnabled: e.target.checked })}
          />
        </label>
        <label className="toggle-row">
          <span>Dark outline</span>
          <input
            type="checkbox"
            checked={element.outlineEnabled}
            onChange={(e) => onChange({ outlineEnabled: e.target.checked })}
          />
        </label>
      </div>

      <div className="control-group">
        <span className="control-label-row">Quick placement (1280 × 720)</span>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => onChange({ x: 84, y: 92, alignment: 'left' })}
          >
            Top Left
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => onChange({ x: CANVAS_WIDTH / 2, y: CANVAS_HEIGHT / 2 - 48, alignment: 'center' })}
          >
            Center
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => onChange({ x: 84, y: 520, alignment: 'left' })}
          >
            Bottom Left
          </Button>
        </div>
      </div>
    </div>
  );
}
