import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { IconButton } from '../ui/IconButton';
import { useNotifications, type NotificationType } from './NotificationContext';
import './feedback.css';

const ICONS: Record<NotificationType, typeof CheckCircle2> = {
  success: CheckCircle2,
  warning: AlertTriangle,
  error: XCircle,
  info: Info,
};

export function NotificationContainer() {
  const { notifications, dismiss } = useNotifications();

  if (notifications.length === 0) return null;

  return (
    <div className="notification-stack" aria-live="polite" aria-label="Notifications">
      {notifications.map((item) => {
        const Icon = ICONS[item.type];
        return (
          <div
            key={item.id}
            className={`ui-toast ui-toast--${item.type}`}
            role={item.type === 'error' ? 'alert' : 'status'}
          >
            <span className="ui-toast__icon" aria-hidden="true">
              <Icon size={18} />
            </span>
            <div className="ui-toast__content">
              <p className="ui-toast__title">{item.title}</p>
              {item.message && <p className="ui-toast__message">{item.message}</p>}
            </div>
            <IconButton label="Dismiss notification" variant="ghost" onClick={() => dismiss(item.id)}>
              <X size={15} />
            </IconButton>
          </div>
        );
      })}
    </div>
  );
}
