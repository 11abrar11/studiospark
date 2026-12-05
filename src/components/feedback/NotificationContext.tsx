import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from 'react';
import { useReducedMotion } from '../../hooks/useReducedMotion';

export type NotificationType = 'success' | 'warning' | 'error' | 'info';

export interface NotificationItem {
  id: string;
  type: NotificationType;
  title: string;
  message?: string;
  autoDismiss?: boolean;
}

export interface DownloadFlight {
  id: string;
  from: { x: number; y: number };
  to: { x: number; y: number };
  previewSrc?: string;
}

interface NotificationContextValue {
  notifications: NotificationItem[];
  notify: (input: Omit<NotificationItem, 'id'>) => string;
  dismiss: (id: string) => void;
  downloadStatus: 'idle' | 'flying' | 'completed';
  downloadCount: number;
  lastExportName: string | null;
  activeFlight: DownloadFlight | null;
  registerDownloadTarget: (ref: RefObject<HTMLElement | null>) => void;
  triggerDownloadAnimation: (options: {
    sourceElement?: HTMLElement | null;
    previewSrc?: string;
    fileName?: string;
  }) => void;
  clearActiveFlight: () => void;
}

const NotificationContext = createContext<NotificationContextValue | null>(null);

export function NotificationProvider({ children }: { children: ReactNode }) {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [downloadStatus, setDownloadStatus] = useState<'idle' | 'flying' | 'completed'>('idle');
  const [downloadCount, setDownloadCount] = useState(0);
  const [lastExportName, setLastExportName] = useState<string | null>(null);
  const [activeFlight, setActiveFlight] = useState<DownloadFlight | null>(null);
  const targetRef = useRef<RefObject<HTMLElement | null> | null>(null);
  const completedTimerRef = useRef<number | null>(null);
  const reducedMotion = useReducedMotion();

  const dismiss = useCallback((id: string) => {
    setNotifications((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const notify = useCallback(
    (input: Omit<NotificationItem, 'id'>) => {
      const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const shouldAutoDismiss = input.autoDismiss ?? input.type !== 'error';
      setNotifications((prev) => [...prev.slice(-3), { ...input, id, autoDismiss: shouldAutoDismiss }]);

      if (shouldAutoDismiss) {
        window.setTimeout(() => {
          dismiss(id);
        }, 4200);
      }

      return id;
    },
    [dismiss]
  );

  const registerDownloadTarget = useCallback((ref: RefObject<HTMLElement | null>) => {
    targetRef.current = ref;
  }, []);

  const markCompleted = useCallback((fileName?: string) => {
    setDownloadStatus('completed');
    setDownloadCount((c) => c + 1);
    if (fileName) setLastExportName(fileName);

    if (completedTimerRef.current) {
      window.clearTimeout(completedTimerRef.current);
    }
    completedTimerRef.current = window.setTimeout(() => {
      setDownloadStatus('idle');
    }, 3200);
  }, []);

  const clearActiveFlight = useCallback(() => {
    setActiveFlight(null);
    markCompleted();
  }, [markCompleted]);

  const triggerDownloadAnimation = useCallback(
    ({
      sourceElement,
      previewSrc,
      fileName,
    }: {
      sourceElement?: HTMLElement | null;
      previewSrc?: string;
      fileName?: string;
    }) => {
      if (fileName) setLastExportName(fileName);
      const targetEl = targetRef.current?.current;

      if (reducedMotion || !sourceElement || !targetEl) {
        markCompleted(fileName);
        return;
      }

      const fromRect = sourceElement.getBoundingClientRect();
      const toRect = targetEl.getBoundingClientRect();
      if (fromRect.width === 0 || toRect.width === 0) {
        markCompleted(fileName);
        return;
      }

      setDownloadStatus('flying');
      setActiveFlight({
        id: `flight_${Date.now()}`,
        from: {
          x: fromRect.left + fromRect.width / 2,
          y: fromRect.top + fromRect.height / 2,
        },
        to: {
          x: toRect.left + toRect.width / 2,
          y: toRect.top + toRect.height / 2,
        },
        previewSrc,
      });
    },
    [markCompleted, reducedMotion]
  );

  const value = useMemo(
    () => ({
      notifications,
      notify,
      dismiss,
      downloadStatus,
      downloadCount,
      lastExportName,
      activeFlight,
      registerDownloadTarget,
      triggerDownloadAnimation,
      clearActiveFlight,
    }),
    [
      notifications,
      notify,
      dismiss,
      downloadStatus,
      downloadCount,
      lastExportName,
      activeFlight,
      registerDownloadTarget,
      triggerDownloadAnimation,
      clearActiveFlight,
    ]
  );

  return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>;
}

export function useNotifications() {
  const ctx = useContext(NotificationContext);
  if (!ctx) {
    throw new Error('useNotifications must be used within NotificationProvider');
  }
  return ctx;
}
