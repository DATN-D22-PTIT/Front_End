import { useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { OverlayPanel } from 'primereact/overlaypanel';
import { Button } from 'primereact/button';
import { useNotifications } from '@/hooks/useNotifications';
import { NOTIFICATION_TYPES } from '@/mocks/systemData';
import { ROUTES } from '@/constants/routes';
import { timeAgo } from '@/utils/format';

const SEVERITY_TONE = { DANGER: 'danger', WARNING: 'warning', INFO: 'info' };

export default function NotificationBell() {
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
      <button type="button" className="icon-btn" aria-label="Thông báo" onClick={(e) => panelRef.current.toggle(e)}>
        <i className="pi pi-bell" />
        {unread > 0 && <span className="icon-btn__badge">{unread}</span>}
      </button>

      <OverlayPanel ref={panelRef} className="notif-panel">
        <div className="row" style={{ justifyContent: 'space-between', padding: '4px 4px 10px' }}>
          <b>Thông báo</b>
          {unread > 0 && <Button label="Đánh dấu đã đọc" link size="small" className="p-0" onClick={markAllRead} />}
        </div>
        <div className="stack">
          {items.slice(0, 5).map((n) => (
            <button key={n.id} type="button" className={`notif-item ${n.read ? '' : 'unread'}`} onClick={() => open(n)}>
              <span className={`notif-item__icon tone-${SEVERITY_TONE[n.severity]}`}>
                <i className={NOTIFICATION_TYPES[n.type].icon} />
              </span>
              <span className="stack" style={{ minWidth: 0 }}>
                <span className="notif-item__title">{n.title}</span>
                <span className="faint" style={{ fontSize: 12 }}>{timeAgo(n.minutesAgo)}</span>
              </span>
            </button>
          ))}
        </div>
        <Button
          label="Xem tất cả"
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
