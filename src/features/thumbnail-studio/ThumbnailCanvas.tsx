import { useEffect, useMemo, useRef, useState } from 'react';
import type { ThumbnailEditorSettings, ThumbnailTextElement } from '../../types/project';
import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  drawThumbnailComposition,
  measureTextElementBox,
} from './canvasRenderer';
import { ReflectionLayer } from './ReflectionLayer';
import { LoadingIndicator } from '../../components/ui/LoadingIndicator';
import './thumbnail-studio.css';

interface ThumbnailCanvasProps {
  image: HTMLImageElement | null;
  settings: ThumbnailEditorSettings;
  selectedElementId: string | null;
  compactPreview: boolean;
  isGeneratingImage: boolean;
  onSelectElement: (id: string) => void;
  onUpdateElement: (id: string, patch: Partial<ThumbnailTextElement>) => void;
}

export function ThumbnailCanvas({
  image,
  settings,
  selectedElementId,
  compactPreview,
  isGeneratingImage,
  onSelectElement,
  onUpdateElement,
}: ThumbnailCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const [dragState, setDragState] = useState<{
    id: string;
    startClientX: number;
    startClientY: number;
    origX: number;
    origY: number;
  } | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    drawThumbnailComposition(ctx, image, settings);
  }, [image, settings]);

  const hitBoxes = useMemo(() => {
    if (typeof document === 'undefined') return [];
    const probeCanvas = document.createElement('canvas');
    const ctx = probeCanvas.getContext('2d');
    if (!ctx) return [];
    return settings.textElements.map((el) => ({
      id: el.id,
      label: el.label,
      box: measureTextElementBox(ctx, el),
    }));
  }, [settings.textElements]);

  useEffect(() => {
    if (!dragState) return;

    const handlePointerMove = (event: PointerEvent) => {
      const frame = frameRef.current;
      if (!frame) return;
      const rect = frame.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;

      const scaleX = CANVAS_WIDTH / rect.width;
      const scaleY = CANVAS_HEIGHT / rect.height;
      const dx = (event.clientX - dragState.startClientX) * scaleX;
      const dy = (event.clientY - dragState.startClientY) * scaleY;

      onUpdateElement(dragState.id, {
        x: Math.round(Math.max(0, Math.min(CANVAS_WIDTH - 40, dragState.origX + dx))),
        y: Math.round(Math.max(0, Math.min(CANVAS_HEIGHT - 40, dragState.origY + dy))),
      });
    };

    const handlePointerUp = () => setDragState(null);

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };
  }, [dragState, onUpdateElement]);

  return (
    <div className="studio-stage-shell">
      <div
        ref={frameRef}
        className={`studio-canvas-frame ${compactPreview ? 'studio-canvas-frame--compact' : ''}`}
      >
        <canvas
          ref={canvasRef}
          width={CANVAS_WIDTH}
          height={CANVAS_HEIGHT}
          className="studio-canvas-element"
          aria-label="16:9 thumbnail composition canvas"
        />

        {/* Selection and drag hitboxes rendered strictly outside the canvas bitmap */}
        <div className="studio-canvas-overlay">
          {hitBoxes.map(({ id, label, box }) => {
            const element = settings.textElements.find((item) => item.id === id);
            if (!element) return null;
            const isSelected = id === selectedElementId;
            return (
              <div
                key={id}
                role="button"
                tabIndex={0}
                aria-label={`${label} layer. Drag or use arrow keys to reposition.`}
                className={`studio-text-hitbox ${isSelected ? 'studio-text-hitbox--selected' : ''}`}
                style={{
                  left: `${(box.x / CANVAS_WIDTH) * 100}%`,
                  top: `${(box.y / CANVAS_HEIGHT) * 100}%`,
                  width: `${Math.max(8, (box.width / CANVAS_WIDTH) * 100)}%`,
                  height: `${Math.max(6, (box.height / CANVAS_HEIGHT) * 100)}%`,
                }}
                onPointerDown={(e) => {
                  e.preventDefault();
                  onSelectElement(id);
                  setDragState({
                    id,
                    startClientX: e.clientX,
                    startClientY: e.clientY,
                    origX: element.x,
                    origY: element.y,
                  });
                }}
                onKeyDown={(e) => {
                  const step = e.shiftKey ? 20 : 6;
                  if (e.key === 'ArrowLeft') {
                    e.preventDefault();
                    onUpdateElement(id, { x: Math.max(0, element.x - step) });
                  } else if (e.key === 'ArrowRight') {
                    e.preventDefault();
                    onUpdateElement(id, { x: Math.min(CANVAS_WIDTH - 40, element.x + step) });
                  } else if (e.key === 'ArrowUp') {
                    e.preventDefault();
                    onUpdateElement(id, { y: Math.max(0, element.y - step) });
                  } else if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    onUpdateElement(id, { y: Math.min(CANVAS_HEIGHT - 40, element.y + step) });
                  }
                }}
              />
            );
          })}
        </div>

        {isGeneratingImage && (
          <div className="studio-canvas-loading">
            <LoadingIndicator
              message="Generating thumbnail artwork..."
              submessage="Existing release copy and layout remain preserved."
            />
          </div>
        )}
      </div>

      {/* Presentation-only reflection resting on dark studio floor */}
      <ReflectionLayer image={image} settings={settings} compact={compactPreview} />
    </div>
  );
}
