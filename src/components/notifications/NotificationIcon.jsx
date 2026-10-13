import { notificationIcon, severityTone } from '@/utils/notifications';

/**
 * Ô icon của một thông báo: icon theo loại, màu theo mức độ (class tone-<tông>).
 * Dùng ở chuông thông báo (compact) và trang Thông báo.
 */
export default function NotificationIcon({ type, severity, compact = false }) {
  return (
    <span className={`notif-icon tone-${severityTone(severity)} ${compact ? 'notif-icon--compact' : ''}`} aria-hidden="true">
      <i className={notificationIcon(type)} />
    </span>
  );
}
