import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from 'primereact/button';
import { useNavigate } from 'react-router-dom';
import { useNotifications } from '@/hooks/useNotifications';
import { NOTIFICATION_TYPES, notificationBody, notificationTitle } from '@/mocks/systemData';
import { QUERY_PARAMS, ROUTES, withQuery } from '@/constants/routes';
import { SEVERITY_TONE } from '@/constants/notifications';
import { timeAgo } from '@/utils/format';
import PageHeader from '@/components/ui/PageHeader';
import UnderlineTabs from '@/components/ui/UnderlineTabs';
import Pill from '@/components/ui/Pill';
import './NotificationsPage.css';

/** Hộp thư thông báo thời tiết và hệ thống (UC6.5). */
export default function NotificationsPage() {
  const { t } = useTranslation('notifications');
  const { items, unread, markRead, markAllRead, remove } = useNotifications();
  const [tab, setTab] = useState('all');
  const navigate = useNavigate();
  const list = tab === 'unread' ? items.filter((n) => !n.read) : items;

  return (
    <div className="page notifications-page">
      <PageHeader
        title={t('title')}
        subtitle={t('subtitle')}
        actions={
          <>
            <Button label={t('settings')} icon="pi pi-cog" text onClick={() => navigate(withQuery(ROUTES.ACCOUNT, { [QUERY_PARAMS.TAB]: 'preferences' }))} />
            <Button label={t('markAllRead')} icon="pi pi-check" outlined disabled={unread === 0} onClick={markAllRead} />
          </>
        }
      />
      <UnderlineTabs
        tabs={[
          { key: 'all', label: t('tabs.all', { count: items.length }) },
          { key: 'unread', label: t('tabs.unread', { count: unread }) },
        ]}
        value={tab}
        onChange={setTab}
      />

      <div className="panel">
        {list.length === 0 ? (
          <div className="empty">
            <i className="pi pi-inbox" />
            {t('empty')}
          </div>
        ) : (
          list.map((n) => (
            <article key={n.id} className={`notif-card ${n.read ? '' : 'unread'}`} onClick={() => markRead(n.id)}>
              <span className={`notif-item__icon tone-${SEVERITY_TONE[n.severity]}`}>
                <i className={NOTIFICATION_TYPES[n.type].icon} />
              </span>
              <div className="stack min-w-0 flex-1">
                <div className="row gap-10 flex-wrap">
                  <b>{notificationTitle(n)}</b>
                  <Pill tone={SEVERITY_TONE[n.severity]} plain>{t(`severity.${n.severity}`)}</Pill>
                  {n.region && <span className="faint text-12"><i className="pi pi-map-marker text-11" /> {n.region}</span>}
                </div>
                <p className="muted notif-card__body">{notificationBody(n)}</p>
                <span className="faint text-12 notif-card__time">
                  {t(`types.${n.type}`)} · {timeAgo(n.minutesAgo)}
                </span>
              </div>
              <Button
                icon="pi pi-trash"
                rounded
                text
                severity="secondary"
                aria-label={t('delete')}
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
