import { useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Button } from 'primereact/button';
import { ROUTES } from '@/constants/routes';

/**
 * Nội dung chuông thông báo khi chưa đăng nhập: lời mời đăng nhập / đăng ký (khách không gọi API thông báo).
 * Đăng nhập xong quay lại trang đang xem.
 * @param onNavigate (to, options) => void  đóng bảng rồi điều hướng
 */
export default function NotificationGuestHint({ onNavigate }) {
  const { t } = useTranslation('notifications');
  const location = useLocation();
  const from = `${location.pathname}${location.search}`;

  return (
    <div className="notif-guest">
      <span className="notif-guest__icon" aria-hidden="true">
        <i className="pi pi-bell" />
      </span>
      <b className="notif-guest__title">{t('guest.title')}</b>
      <p className="notif-guest__text">{t('guest.text')}</p>
      <div className="notif-guest__actions">
        <Button
          label={t('common:actions.login')}
          icon="pi pi-sign-in"
          size="small"
          onClick={() => onNavigate(ROUTES.LOGIN, { state: { from } })}
        />
        <Button label={t('common:actions.register')} size="small" outlined onClick={() => onNavigate(ROUTES.REGISTER)} />
      </div>
    </div>
  );
}
