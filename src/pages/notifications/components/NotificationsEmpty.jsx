import { useTranslation } from 'react-i18next';
import { Button } from 'primereact/button';
import { NOTIFICATION_STATUS } from '@/constants/notifications';

/**
 * Trạng thái trống của trang Thông báo theo bộ lọc: lọc theo loại (kèm "Xóa bộ lọc"), Chưa đọc (đã đọc hết)
 * hoặc chưa có thông báo nào (kèm lối tới cài đặt).
 */
export default function NotificationsEmpty({ status, type, onClearType, onSettings }) {
  const { t } = useTranslation('notifications');

  if (type) {
    return (
      <div className="notif-empty">
        <i className="pi pi-filter-slash" aria-hidden="true" />
        <b>{t('list.emptyType', { type: t(`typeNames.${type}`) })}</b>
        <Button label={t('common:actions.clearFilter')} size="small" text onClick={onClearType} />
      </div>
    );
  }

  if (status === NOTIFICATION_STATUS.UNREAD) {
    return (
      <div className="notif-empty">
        <i className="pi pi-check-circle" aria-hidden="true" />
        <b>{t('list.emptyUnread')}</b>
      </div>
    );
  }

  return (
    <div className="notif-empty">
      <i className="pi pi-inbox" aria-hidden="true" />
      <b>{t('list.emptyAll')}</b>
      <span>{t('list.emptyAllHint')}</span>
      <Button label={t('settings')} icon="pi pi-cog" size="small" text onClick={onSettings} />
    </div>
  );
}
