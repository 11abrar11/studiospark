import { useEffect, useState } from 'react';

const PREFERENCES_KEY = 'studiospark:preferences';

export function useReducedMotion(): boolean {
  const [systemReduced, setSystemReduced] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  const [override, setOverride] = useState<'system' | 'reduce' | 'motion'>(() => {
    try {
      const raw = window.localStorage.getItem(PREFERENCES_KEY);
      if (!raw) return 'system';
      const parsed = JSON.parse(raw) as { reducedMotionOverride?: 'system' | 'reduce' | 'motion' };
      return parsed.reducedMotionOverride ?? 'system';
    } catch {
      return 'system';
    }
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (event: MediaQueryListEvent) => setSystemReduced(event.matches);
    mq.addEventListener('change', onChange);

    const onPrefChange = () => {
      try {
        const raw = window.localStorage.getItem(PREFERENCES_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as { reducedMotionOverride?: 'system' | 'reduce' | 'motion' };
          setOverride(parsed.reducedMotionOverride ?? 'system');
        }
      } catch {
        // Ignore preference read error
      }
    };
    window.addEventListener('studiospark:preferences-changed', onPrefChange);
    return () => {
      mq.removeEventListener('change', onChange);
      window.removeEventListener('studiospark:preferences-changed', onPrefChange);
    };
  }, []);

  if (override === 'reduce') return true;
  if (override === 'motion') return false;
  return systemReduced;
}
