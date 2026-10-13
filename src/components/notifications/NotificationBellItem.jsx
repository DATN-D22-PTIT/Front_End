import { useTranslation } from 'react-i18next';
import NotificationIcon from '@/components/notifications/NotificationIcon';
import { notificationDateTime, notificationTime } from '@/utils/notifications';

/** Một dòng trong bảng của chuông thông báo: icon, tiêu đề (tối đa 2 dòng), tỉnh · thời gian, chấm chưa đọc. */
export default function NotificationBellItem({ notification: n, onOpen }) {
  const { t } = useTranslation('notifications');
  return (
    <button type="button" className={`notif-bell-item ${n.isRead ? '' : 'is-unread'}`} onClick={() => onOpen(n)}>
      <NotificationIcon type={n.type} severity={n.severity} compact />
      <span className="notif-bell-item__text">
        <span className="notif-bell-item__title">{n.title}</span>
        <span className="notif-bell-item__meta">
          {n.regionName && <span className="notif-bell-item__region">{n.regionName}</span>}
          <time dateTime={n.createdAt} title={notificationDateTime(n.createdAt)}>
            {notificationTime(n.createdAt)}
          </time>
        </span>
      </span>
      {!n.isRead && <span className="notif-bell-item__dot" role="img" aria-label={t('unreadDot')} />}
    </button>
  );
}
