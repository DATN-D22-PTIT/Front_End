import { useState } from 'react';
import { Button } from 'primereact/button';
import { useNavigate } from 'react-router-dom';
import { useNotifications } from '@/hooks/useNotifications';
import { NOTIFICATION_TYPES } from '@/mocks/systemData';
import { ROUTES } from '@/constants/routes';
import { timeAgo } from '@/utils/format';
import PageHeader from '@/components/ui/PageHeader';
import UnderlineTabs from '@/components/ui/UnderlineTabs';
import Pill from '@/components/ui/Pill';
import './notifications.css';

const SEVERITY = {
  DANGER: { label: 'Nguy hiểm', tone: 'danger' },
  WARNING: { label: 'Cảnh báo', tone: 'warning' },
  INFO: { label: 'Thông tin', tone: 'info' },
};

/** Hộp thư thông báo thời tiết và hệ thống (UC6.5). */
export default function NotificationsPage() {
  const { items, unread, markRead, markAllRead, remove } = useNotifications();
  const [tab, setTab] = useState('all');
  const navigate = useNavigate();
  const list = tab === 'unread' ? items.filter((n) => !n.read) : items;

  return (
    <div className="page" style={{ maxWidth: 960 }}>
      <PageHeader
        title="Thông báo"
        subtitle="Cảnh báo thời tiết tại vị trí bạn theo dõi và thông báo từ hệ thống."
        actions={
          <>
            <Button label="Cấu hình" icon="pi pi-cog" text onClick={() => navigate(`${ROUTES.ACCOUNT}?tab=preferences`)} />
            <Button label="Đánh dấu tất cả đã đọc" icon="pi pi-check" outlined disabled={unread === 0} onClick={markAllRead} />
          </>
        }
      />
      <UnderlineTabs
        tabs={[
          { key: 'all', label: `Tất cả (${items.length})` },
          { key: 'unread', label: `Chưa đọc (${unread})` },
        ]}
        value={tab}
        onChange={setTab}
      />

      <div className="panel">
        {list.length === 0 ? (
          <div className="empty">
            <i className="pi pi-inbox" />
            Không có thông báo
          </div>
        ) : (
          list.map((n) => (
            <article key={n.id} className={`notif-card ${n.read ? '' : 'unread'}`} onClick={() => markRead(n.id)}>
              <span className={`notif-item__icon tone-${SEVERITY[n.severity].tone}`}>
                <i className={NOTIFICATION_TYPES[n.type].icon} />
              </span>
              <div className="stack" style={{ minWidth: 0, flex: 1 }}>
                <div className="row gap-10" style={{ flexWrap: 'wrap' }}>
                  <b>{n.title}</b>
                  <Pill tone={SEVERITY[n.severity].tone} plain>{SEVERITY[n.severity].label}</Pill>
                  {n.region && <span className="faint" style={{ fontSize: 12 }}><i className="pi pi-map-marker" style={{ fontSize: 11 }} /> {n.region}</span>}
                </div>
                <p className="muted" style={{ margin: '4px 0 0' }}>{n.content}</p>
                <span className="faint" style={{ fontSize: 12, marginTop: 6 }}>
                  {NOTIFICATION_TYPES[n.type].label} · {timeAgo(n.minutesAgo)}
                </span>
              </div>
              <Button
                icon="pi pi-trash"
                rounded
                text
                severity="secondary"
                aria-label="Xóa thông báo"
                onClick={(e) => {
                  e.stopPropagation();
                  remove(n.id);
                }}
              />
            </article>
          ))
        )}
      </div>
    </div>
  );
}
