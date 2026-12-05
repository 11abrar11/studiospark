import { useEffect } from 'react';
import { MotionConfig } from 'motion/react';
import { NotificationProvider } from '../components/feedback/NotificationContext';
import { NotificationContainer } from '../components/feedback/NotificationContainer';
import { DownloadFlightLayer } from '../components/feedback/DownloadFlightLayer';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { AppRoutes } from './routes';

export function App() {
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    document.documentElement.dataset.reducedMotion = String(reducedMotion);
  }, [reducedMotion]);

  return (
    <MotionConfig reducedMotion={reducedMotion ? 'always' : 'never'}>
      <NotificationProvider>
        <AppRoutes />
        <DownloadFlightLayer />
        <NotificationContainer />
      </NotificationProvider>
    </MotionConfig>
  );
}
