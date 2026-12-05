import { useEffect, useRef } from 'react';
import { FileImage } from 'lucide-react';
import { useNotifications } from './NotificationContext';
import './feedback.css';

function cubicBezierPoint(
  t: number,
  p0: number,
  p1: number,
  p2: number,
  p3: number
): number {
  const inv = 1 - t;
  return (
    inv * inv * inv * p0 +
    3 * inv * inv * t * p1 +
    3 * inv * t * t * p2 +
    t * t * t * p3
  );
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export function DownloadFlightLayer() {
  const { activeFlight, clearActiveFlight } = useNotifications();
  const tokenRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!activeFlight) return;

    const duration = 680;
    const startTime = performance.now();
    const { from, to } = activeFlight;

    // Curved arc sweeping upward and across toward the upper-right indicator
    const cp1x = from.x + (to.x - from.x) * 0.2;
    const cp1y = Math.min(from.y, to.y) - 120;
    const cp2x = from.x + (to.x - from.x) * 0.75;
    const cp2y = to.y + 40;

    let frameId = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const rawT = Math.min(1, elapsed / duration);
      const t = easeInOutCubic(rawT);

      const x = cubicBezierPoint(t, from.x, cp1x, cp2x, to.x);
      const y = cubicBezierPoint(t, from.y, cp1y, cp2y, to.y);
      const scale = 1 - 0.52 * t;
      const opacity = rawT > 0.85 ? 1 - (rawT - 0.85) / 0.15 : 1;

      if (tokenRef.current) {
        tokenRef.current.style.transform = `translate3d(${x - 32}px, ${y - 18}px, 0) scale(${scale})`;
        tokenRef.current.style.opacity = String(Math.max(0, opacity));
      }

      if (rawT < 1) {
        frameId = requestAnimationFrame(tick);
      } else {
        clearActiveFlight();
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [activeFlight, clearActiveFlight]);

  if (!activeFlight) return null;

  return (
    <div className="download-flight-layer" aria-hidden="true">
      <div ref={tokenRef} className="download-flight-token">
        {activeFlight.previewSrc ? (
          <img src={activeFlight.previewSrc} alt="" />
        ) : (
          <FileImage size={18} color="#B7F36B" />
        )}
      </div>
    </div>
  );
}
