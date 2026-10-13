import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { Button } from 'primereact/button';
import { useNotifications } from '@/hooks/useNotifications';
import { useToast } from '@/hooks/useToast';
import { NOTIFICATION_SETTINGS_ROUTE, NOTIFICATION_STATUS, NOTIFICATION_TYPE_ALL } from '@/constants/notifications';
import { notificationTarget } from '@/utils/notifications';
import { getErrorMessage } from '@/utils/apiError';
import PageHeader from '@/components/ui/PageHeader';
import NotificationsToolbar from './components/NotificationsToolbar';
import NotificationsMutedBanner from './components/NotificationsMutedBanner';
import NotificationsEmpty from './components/NotificationsEmpty';
import NotificationCard from './components/NotificationCard';
import NotificationCardSkeleton from './components/NotificationCardSkeleton';
import { useNotificationList } from './hooks/useNotificationList';
import './NotificationsPage.css';

const SKELETON_CARDS = [0, 1, 2, 3];

/**
 * Hộp thư thông báo (UC6.5): cảnh báo thời tiết theo địa điểm quan tâm, mưa giờ đi làm, bản tin sáng, thông báo hệ thống.
 * Lọc Tất cả / Chưa đọc + theo loại, "Tải thêm", đánh dấu đọc / xóa từng thông báo, đánh dấu tất cả đã đọc.
 */
export default function NotificationsPage() {
  const { t } = useTranslation('notifications');
  const navigate = useNavigate();
  const toast = useToast();
  const { unreadCount, settings, savingSettings, loadSettings, setNotificationsEnabled, markRead, markAllRead, remove } =
    useNotifications();
  const [status, setStatus] = useState(NOTIFICATION_STATUS.ALL);
  const [type, setType] = useState(NOTIFICATION_TYPE_ALL);
  const [busy, setBusy] = useState({}); // id -> 'read' | 'remove'
  const [markingAll, setMarkingAll] = useState(false);
  const list = useNotificationList({ status, type });

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  const run = async (n, kind, action, errorKey) => {
    setBusy((b) => ({ ...b, [n.id]: kind }));
    try {
      await action(n);
    } catch (err) {
      toast.error(getErrorMessage(err, t(errorKey)));
    } finally {
      setBusy((b) => {
        const next = { ...b };
        delete next[n.id];
        return next;
      });
    }
  };

  const markOne = (n) => run(n, 'read', markRead, 'errors.markRead');
  const removeOne = (n) => run(n, 'remove', remove, 'errors.remove');

  const open = (n) => {
    if (!n.isRead && !busy[n.id]) markOne(n);
    const target = notificationTarget(n.link);
    if (target?.external) window.open(target.external, '_blank', 'noopener,noreferrer');
    else if (target?.internal) navigate(target.internal);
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

  const turnOn = async () => {
    try {
      await setNotificationsEnabled(true);
    } catch (err) {
      toast.error(getErrorMessage(err, t('errors.settingsSave')));
    }
  };

  const goSettings = () => navigate(NOTIFICATION_SETTINGS_ROUTE);

  let content;
  if (list.loading) {
    content = (
      <div role="status" aria-label={t('common:state.loading')}>
        {SKELETON_CARDS.map((i) => (
          <NotificationCardSkeleton key={i} />
        ))}
      </div>
    );
  } else if (list.error) {
    content = (
      <div className="notif-empty" role="alert">
        <i className="pi pi-exclamation-circle" aria-hidden="true" />
        <b>{t('list.loadError')}</b>
        <span>{getErrorMessage(list.error)}</span>
        <Button label={t('common:actions.retry')} icon="pi pi-refresh" size="small" outlined onClick={list.reload} />
      </div>
    );
  } else if (!list.items.length) {
    content = <NotificationsEmpty status={status} type={type} onClearType={() => setType(NOTIFICATION_TYPE_ALL)} onSettings={goSettings} />;
  } else {
    content = list.items.map((n) => (
      <NotificationCard key={n.id} notification={n} busy={busy[n.id]} onOpen={open} onMarkRead={markOne} onRemove={removeOne} />
    ));
  }

  return (
    <div className="page notifications-page">
      <PageHeader
        title={t('title')}
        subtitle={t('subtitle')}
        actions={
          <>
            <Button label={t('settings')} icon="pi pi-cog" text onClick={goSettings} />
            <Button
              label={t('markAllRead')}
              icon="pi pi-check"
              outlined
              loading={markingAll}
              disabled={unreadCount === 0 || markingAll}
              onClick={readAll}
            />
          </>
        }
      />

      {settings.data?.enabled === false && <NotificationsMutedBanner saving={savingSettings} onTurnOn={turnOn} onSettings={goSettings} />}

      <NotificationsToolbar status={status} onStatusChange={setStatus} type={type} onTypeChange={setType} unreadCount={unreadCount} />

      {list.hasNew && (
        <div className="notif-new-bar">
          <Button label={t('list.newArrivals')} icon="pi pi-arrow-up" size="small" rounded onClick={list.reload} />
        </div>
      )}

      <section className="panel notif-list" aria-busy={list.loading}>
        {content}
      </section>

      {(list.hasMore || list.moreError) && (
        <div className="notif-more">
          {list.moreError && <small className="p-error">{getErrorMessage(list.moreError, t('list.loadError'))}</small>}
          <Button
            label={t(list.moreError ? 'common:actions.retry' : 'list.loadMore')}
            icon={list.moreError ? 'pi pi-refresh' : 'pi pi-angle-down'}
            outlined
            loading={list.loadingMore}
            onClick={list.loadMore}
          />
        </div>
      )}
    </div>
  );
}
