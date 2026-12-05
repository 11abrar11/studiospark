import type { ThumbnailEditorSettings, ThumbnailTextElement } from '../../types/project';

export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 720;

export const CURATED_THUMBNAIL_FONTS = [
  'Space Grotesk',
  'Inter',
  'Bebas Neue',
  'Oswald',
  'Montserrat',
  'Playfair Display',
] as const;

export const CURATED_TEXT_COLORS = [
  '#F4F5F2',
  '#B7F36B',
  '#E9BB68',
  '#82B9F5',
  '#F17C7C',
  '#FFFFFF',
  '#090A0C',
] as const;

export function createDefaultEditorSettings(
  headlineText = 'NEW RELEASE',
  secondaryText?: string
): ThumbnailEditorSettings {
  const textElements: ThumbnailTextElement[] = [
    {
      id: 'text_primary',
      label: 'Primary Headline',
      text: headlineText.slice(0, 80) || 'NEW RELEASE',
      x: 84,
      y: 230,
      fontFamily: 'Space Grotesk',
      fontSize: 78,
      fontWeight: 700,
      color: '#F4F5F2',
      alignment: 'left',
      letterSpacing: 2,
      shadowEnabled: true,
      outlineEnabled: false,
    },
  ];

  if (secondaryText && secondaryText.trim()) {
    textElements.push({
      id: 'text_secondary',
      label: 'Subtitle Tag',
      text: secondaryText.trim().slice(0, 60),
      x: 88,
      y: 332,
      fontFamily: 'Inter',
      fontSize: 26,
      fontWeight: 600,
      color: '#B7F36B',
      alignment: 'left',
      letterSpacing: 5,
      shadowEnabled: true,
      outlineEnabled: false,
    });
  }

  return {
    width: CANVAS_WIDTH,
    height: CANVAS_HEIGHT,
    textElements,
  };
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement,
  targetW: number,
  targetH: number
) {
  const imgW = image.naturalWidth || image.width || targetW;
  const imgH = image.naturalHeight || image.height || targetH;
  const scale = Math.max(targetW / imgW, targetH / imgH);
  const drawW = imgW * scale;
  const drawH = imgH * scale;
  const offsetX = (targetW - drawW) / 2;
  const offsetY = (targetH - drawH) / 2;
  ctx.drawImage(image, offsetX, offsetY, drawW, drawH);
}

function measureSpacedLine(
  ctx: CanvasRenderingContext2D,
  line: string,
  letterSpacing: number
): number {
  if (!line) return 0;
  if (letterSpacing === 0) {
    return ctx.measureText(line).width;
  }
  let total = 0;
  for (let i = 0; i < line.length; i++) {
    total += ctx.measureText(line[i]!).width;
    if (i < line.length - 1) total += letterSpacing;
  }
  return total;
}

function drawSpacedLine(
  ctx: CanvasRenderingContext2D,
  line: string,
  startX: number,
  y: number,
  letterSpacing: number,
  stroke: boolean
) {
  if (!line) return;
  if (letterSpacing === 0) {
    if (stroke) ctx.strokeText(line, startX, y);
    ctx.fillText(line, startX, y);
    return;
  }

  let cursorX = startX;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]!;
    if (stroke) ctx.strokeText(ch, cursorX, y);
    ctx.fillText(ch, cursorX, y);
    cursorX += ctx.measureText(ch).width + letterSpacing;
  }
}

export function measureTextElementBox(
  ctx: CanvasRenderingContext2D,
  el: ThumbnailTextElement
): { x: number; y: number; width: number; height: number } {
  ctx.save();
  ctx.font = `${el.fontWeight} ${el.fontSize}px "${el.fontFamily}", sans-serif`;
  const lines = (el.text || ' ').split('\n');
  const lineHeight = el.fontSize * 1.15;
  let maxWidth = 80;

  for (const line of lines) {
    const w = measureSpacedLine(ctx, line, el.letterSpacing);
    if (w > maxWidth) maxWidth = w;
  }

  const totalHeight = Math.max(lineHeight, lines.length * lineHeight);
  let leftX = el.x;
  if (el.alignment === 'center') {
    leftX = el.x - maxWidth / 2;
  } else if (el.alignment === 'right') {
    leftX = el.x - maxWidth;
  }

  ctx.restore();
  return {
    x: leftX,
    y: el.y,
    width: maxWidth,
    height: totalHeight,
  };
}

export function drawThumbnailComposition(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement | null,
  settings: ThumbnailEditorSettings
) {
  const width = settings.width || CANVAS_WIDTH;
  const height = settings.height || CANVAS_HEIGHT;

  // Base dark studio background fallback
  const bgGrad = ctx.createLinearGradient(0, 0, width, height);
  bgGrad.addColorStop(0, '#13161B');
  bgGrad.addColorStop(1, '#090A0C');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  if (image) {
    drawCoverImage(ctx, image, width, height);
  }

  // Draw editable text layers cleanly (never draws selection outlines or reflection)
  for (const el of settings.textElements) {
    if (!el.text.trim()) continue;

    ctx.save();
    ctx.font = `${el.fontWeight} ${el.fontSize}px "${el.fontFamily}", sans-serif`;
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';
    ctx.fillStyle = el.color;

    if (el.shadowEnabled) {
      ctx.shadowColor = 'rgba(0, 0, 0, 0.78)';
      ctx.shadowBlur = Math.max(8, el.fontSize * 0.22);
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = Math.max(3, el.fontSize * 0.07);
    }

    if (el.outlineEnabled) {
      ctx.strokeStyle = 'rgba(9, 10, 12, 0.92)';
      ctx.lineWidth = Math.max(3, Math.round(el.fontSize * 0.08));
      ctx.lineJoin = 'round';
    }

    const lines = el.text.split('\n');
    const lineHeight = el.fontSize * 1.15;

    lines.forEach((line, index) => {
      const lineW = measureSpacedLine(ctx, line, el.letterSpacing);
      let startX = el.x;
      if (el.alignment === 'center') {
        startX = el.x - lineW / 2;
      } else if (el.alignment === 'right') {
        startX = el.x - lineW;
      }
      drawSpacedLine(
        ctx,
        line,
        startX,
        el.y + index * lineHeight,
        el.letterSpacing,
        el.outlineEnabled
      );
    });

    ctx.restore();
  }
}

export async function exportThumbnailPng(
  image: HTMLImageElement | null,
  settings: ThumbnailEditorSettings
): Promise<Blob> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed with available fonts
    }
  }

  const exportCanvas = document.createElement('canvas');
  exportCanvas.width = CANVAS_WIDTH;
  exportCanvas.height = CANVAS_HEIGHT;

  const ctx = exportCanvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not initialize 2D export canvas.');
  }

  drawThumbnailComposition(ctx, image, {
    ...settings,
    width: CANVAS_WIDTH,
    height: CANVAS_HEIGHT,
  });

  return new Promise<Blob>((resolve, reject) => {
    exportCanvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error('Failed to encode exported PNG thumbnail.'));
        return;
      }
      resolve(blob);
    }, 'image/png');
  });
}
