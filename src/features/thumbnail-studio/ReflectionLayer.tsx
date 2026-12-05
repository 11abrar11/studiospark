import { useEffect, useRef } from 'react';
import type { ThumbnailEditorSettings } from '../../types/project';
import { CANVAS_HEIGHT, CANVAS_WIDTH, drawThumbnailComposition } from './canvasRenderer';
import './thumbnail-studio.css';

interface ReflectionLayerProps {
  image: HTMLImageElement | null;
  settings: ThumbnailEditorSettings;
  compact?: boolean;
}

export function ReflectionLayer({ image, settings, compact = false }: ReflectionLayerProps) {
  const reflectionCanvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = reflectionCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    drawThumbnailComposition(ctx, image, settings);
  }, [image, settings]);

  return (
    <div
      className={`studio-reflection-wrap ${compact ? 'studio-reflection-wrap--compact' : ''}`}
      aria-hidden="true"
      data-testid="thumbnail-reflection-layer"
    >
      <canvas
        ref={reflectionCanvasRef}
        width={CANVAS_WIDTH}
        height={CANVAS_HEIGHT}
        className="studio-reflection-canvas"
      />
      <div className="studio-reflection-scrim" />
    </div>
  );
}
