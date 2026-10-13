import { useTranslation } from 'react-i18next';
import { Button } from 'primereact/button';
import { Skeleton } from 'primereact/skeleton';
import NotificationBellItem from '@/components/notifications/NotificationBellItem';

const SKELETON_ROWS = [0, 1, 2];

/**
 * Danh sách trong bảng của chuông: đang tải lần đầu (khung xương), lỗi (thử lại), trống, hoặc các thông báo mới nhất.
 * Đã có danh sách thì giữ nguyên trong lúc tải lại.
 * @param recent { items, loading, error, loaded } của NotificationContext
 */
export default function NotificationBellList({ recent, onOpen, onRetry }) {
  const { t } = useTranslation('notifications');
  const { items, loading, error, loaded } = recent;

  if (items.length) {
    return (
      <div className="notif-bell-list">
        {items.map((n) => (
          <NotificationBellItem key={n.id} notification={n} onOpen={onOpen} />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="notif-bell-state" role="alert">
        <i className="pi pi-exclamation-circle" aria-hidden="true" />
        <span>{t('list.loadError')}</span>
        <Button label={t('common:actions.retry')} icon="pi pi-refresh" size="small" text onClick={onRetry} />
      </div>
    );
  }

  if (loading || !loaded) {
    return (
      <div className="notif-bell-list" role="status" aria-label={t('common:state.loading')}>
        {SKELETON_ROWS.map((i) => (
          <div key={i} className="notif-bell-skeleton">
            <Skeleton width="32px" height="32px" borderRadius="10px" />
            <div className="notif-bell-skeleton__lines">
              <Skeleton width="85%" height="12px" />
              <Skeleton width="45%" height="10px" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="notif-bell-state">
      <i className="pi pi-inbox" aria-hidden="true" />
      <b>{t('list.emptyAll')}</b>
      <span>{t('list.emptyAllHint')}</span>
    </div>
  );
}
