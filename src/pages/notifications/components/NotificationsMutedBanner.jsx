import { useTranslation } from 'react-i18next';
import { Button } from 'primereact/button';

/** Dải báo "đang tắt thông báo" ở đầu trang Thông báo, kèm "Bật lại" và "Cấu hình". */
export default function NotificationsMutedBanner({ saving, onTurnOn, onSettings }) {
  const { t } = useTranslation('notifications');
  return (
    <div className="notif-muted-banner" role="status">
      <i className="pi pi-bell-slash" aria-hidden="true" />
      <span className="notif-muted-banner__text">{t('mute.pageBanner')}</span>
      <div className="notif-muted-banner__actions">
        <Button label={t('mute.turnOn')} icon="pi pi-bell" size="small" loading={saving} onClick={onTurnOn} />
        <Button label={t('settings')} size="small" text onClick={onSettings} />
      </div>
    </div>
  );
}
