import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { OverlayPanel } from 'primereact/overlaypanel';
import { Button } from 'primereact/button';
import { useNotifications } from '@/hooks/useNotifications';
import { useToast } from '@/hooks/useToast';
import { ROUTES } from '@/constants/routes';
import { NOTIFICATION_SETTINGS_ROUTE } from '@/constants/notifications';
import { badgeText, notificationTarget } from '@/utils/notifications';
import { getErrorMessage } from '@/utils/apiError';
import NotificationBellList from '@/components/notifications/NotificationBellList';
import NotificationMuteSwitch from '@/components/notifications/NotificationMuteSwitch';
import NotificationGuestHint from '@/components/notifications/NotificationGuestHint';
import './NotificationBell.css';

/**
 * Chuông thông báo ở topbar (UC6.5).
 * - Khách: bảng mời đăng nhập, không gọi API.
 * - Đăng nhập: huy hiệu số chưa đọc (đếm định kỳ trong NotificationContext); mở bảng thì tải các thông báo mới nhất và
 *   cài đặt; bấm một thông báo = đánh dấu đã đọc + mở link của nó; "Đánh dấu tất cả đã đọc"; công tắc nhanh "Nhận thông
 *   báo" (có hoàn tác); "Xem tất cả" và "Cấu hình".
 */
export default function NotificationBell() {
  const { t } = useTranslation('notifications');
  const navigate = useNavigate();
  const toast = useToast();
  const panelRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);
  const { enabled, unreadCount, arrivals, recent, settings, loadRecent, loadSettings, markRead, markAllRead } = useNotifications();
  const muted = enabled && settings.data?.enabled === false;

  // Có thông báo mới trong lúc đang mở bảng: tải lại danh sách.
  useEffect(() => {
    if (open && enabled) loadRecent();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [arrivals]);

  const go = (to, options) => {
    panelRef.current?.hide();
    navigate(to, options);
  };

  const onShow = () => {
    setOpen(true);
    if (enabled) {
      loadRecent();
      loadSettings();
    }
  };

  const openItem = (n) => {
    // Lỗi đánh dấu: thông báo vẫn hiện chưa đọc ở lần mở sau, không chặn việc mở link.
    markRead(n).catch(() => {});
    const target = notificationTarget(n.link);
    if (target?.external) {
      panelRef.current?.hide();
      window.open(target.external, '_blank', 'noopener,noreferrer');
    } else {
      go(target?.internal || ROUTES.NOTIFICATIONS);
    }
  };

  const readAll = async () => {
    setMarkingAll(true);
    try {
      await markAllRead();
    } catch (err) {
      toast.error(getErrorMessage(err, t('errors.markAllRead')));
    } finally {
      setMarkingAll(false);
    }
  };

  const label = enabled && unreadCount > 0 ? t('bellLabel', { count: unreadCount }) : t('title');

  return (
    <>
      <button
        type="button"
        className={`icon-btn notif-bell-btn ${muted ? 'is-muted' : ''}`}
        aria-label={label}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={(e) => panelRef.current?.toggle(e)}
      >
        <i className={muted ? 'pi pi-bell-slash' : 'pi pi-bell'} />
        {enabled && unreadCount > 0 && <span className="icon-btn__badge">{badgeText(unreadCount)}</span>}
      </button>

      <OverlayPanel ref={panelRef} className="notif-bell-panel" onShow={onShow} onHide={() => setOpen(false)}>
        {enabled ? (
          <>
            <div className="notif-bell__head">
              <b>{t('title')}</b>
              {unreadCount > 0 && (
                <Button
                  label={t('markAllRead')}
                  link
                  size="small"
                  className="notif-bell__read-all"
                  loading={markingAll}
                  onClick={readAll}
                />
              )}
            </div>
            <NotificationMuteSwitch />
            <NotificationBellList recent={recent} onOpen={openItem} onRetry={loadRecent} />
            <div className="notif-bell__foot">
              <Button label={t('common:actions.viewAll')} size="small" text onClick={() => go(ROUTES.NOTIFICATIONS)} />
              <Button
                label={t('settings')}
                icon="pi pi-cog"
                size="small"
                text
                severity="secondary"
                onClick={() => go(NOTIFICATION_SETTINGS_ROUTE)}
              />
            </div>
          </>
        ) : (
          <NotificationGuestHint onNavigate={go} />
        )}
      </OverlayPanel>
    </>
  );
}
