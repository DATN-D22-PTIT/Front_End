import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { OverlayPanel } from 'primereact/overlaypanel';
import { Button } from 'primereact/button';
import { useNotifications } from '@/hooks/useNotifications';
import { NOTIFICATION_TYPES, notificationTitle } from '@/mocks/systemData';
import { ROUTES } from '@/constants/routes';
import { SEVERITY_TONE } from '@/constants/notifications';
import { timeAgo } from '@/utils/format';

export default function NotificationBell() {
  const { t } = useTranslation('notifications');
  const { items, unread, markRead, markAllRead } = useNotifications();
  const panelRef = useRef(null);
  const navigate = useNavigate();

  const open = (n) => {
    markRead(n.id);
    panelRef.current.hide();
    navigate(ROUTES.NOTIFICATIONS);
  };

  return (
    <>
      <button type="button" className="icon-btn" aria-label={t('title')} onClick={(e) => panelRef.current.toggle(e)}>
        <i className="pi pi-bell" />
        {unread > 0 && <span className="icon-btn__badge">{unread}</span>}
      </button>

      <OverlayPanel ref={panelRef} className="notif-panel">
        <div className="row justify-content-between notif-panel__head">
          <b>{t('title')}</b>
          {unread > 0 && <Button label={t('markRead')} link size="small" className="p-0" onClick={markAllRead} />}
        </div>
        <div className="stack">
          {items.slice(0, 5).map((n) => (
            <button key={n.id} type="button" className={`notif-item ${n.read ? '' : 'unread'}`} onClick={() => open(n)}>
              <span className={`notif-item__icon tone-${SEVERITY_TONE[n.severity]}`}>
                <i className={NOTIFICATION_TYPES[n.type].icon} />
              </span>
              <span className="stack min-w-0">
                <span className="notif-item__title">{notificationTitle(n)}</span>
                <span className="faint text-12">{timeAgo(n.minutesAgo)}</span>
              </span>
            </button>
          ))}
        </div>
        <Button
          label={t('common:actions.viewAll')}
          text
          className="w-full mt-1"
          onClick={() => {
            panelRef.current.hide();
            navigate(ROUTES.NOTIFICATIONS);
          }}
        />
      </OverlayPanel>
    </>
  );
}
