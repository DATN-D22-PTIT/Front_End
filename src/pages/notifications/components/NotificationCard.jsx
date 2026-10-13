import { useTranslation } from 'react-i18next';
import { Button } from 'primereact/button';
import NotificationIcon from '@/components/notifications/NotificationIcon';
import Pill from '@/components/ui/Pill';
import { notificationDateTime, notificationTarget, notificationTime, severityTone } from '@/utils/notifications';

const TOOLTIP = { position: 'top' };

/**
 * Một thông báo ở trang Thông báo: bấm vào nội dung = đánh dấu đã đọc + mở link (nếu có);
 * nút "Đánh dấu đã đọc" (khi chưa đọc) và "Xóa thông báo". Màu theo mức độ (icon, nhãn, vạch trái khi chưa đọc).
 * @param busy 'read' | 'remove' | undefined  thao tác đang chạy của thông báo này
 */
export default function NotificationCard({ notification: n, busy, onOpen, onMarkRead, onRemove }) {
  const { t } = useTranslation('notifications');
  const tone = severityTone(n.severity);
  const target = notificationTarget(n.link);

  return (
    <article className={`notif-card notif-card--${tone} ${n.isRead ? '' : 'is-unread'}`}>
      <button type="button" className="notif-card__main" onClick={() => onOpen(n)}>
        <NotificationIcon type={n.type} severity={n.severity} />
        <span className="notif-card__text">
          <span className="notif-card__head">
            <span className="notif-card__title">{n.title}</span>
            <Pill tone={tone} plain>
              {t(`severity.${n.severity}`)}
            </Pill>
            {!n.isRead && <span className="notif-card__dot" role="img" aria-label={t('unreadDot')} />}
          </span>
          {n.content && <span className="notif-card__body">{n.content}</span>}
          <span className="notif-card__meta">
            <span>{t([`typeNames.${n.type}`, 'typeNames.OTHER'])}</span>
            {n.regionName && (
              <span>
                <i className="pi pi-map-marker notif-card__meta-icon" aria-hidden="true" />
                {n.regionName}
              </span>
            )}
            <time dateTime={n.createdAt} title={notificationDateTime(n.createdAt)}>
              {notificationTime(n.createdAt)}
            </time>
            {target && (
              <span className="notif-card__link">
                {t(target.external ? 'list.openLink' : 'list.viewDetail')}
                <i className={`pi ${target.external ? 'pi-external-link' : 'pi-arrow-right'} notif-card__meta-icon`} aria-hidden="true" />
              </span>
            )}
          </span>
        </span>
      </button>

      <div className="notif-card__actions">
        {!n.isRead && (
          <Button
            icon="pi pi-check"
            rounded
            text
            severity="secondary"
            aria-label={t('markRead')}
            tooltip={t('markRead')}
            tooltipOptions={TOOLTIP}
            loading={busy === 'read'}
            disabled={Boolean(busy)}
            onClick={() => onMarkRead(n)}
          />
        )}
        <Button
          icon="pi pi-trash"
          rounded
          text
          severity="secondary"
          aria-label={t('delete')}
          tooltip={t('delete')}
          tooltipOptions={TOOLTIP}
          loading={busy === 'remove'}
          disabled={Boolean(busy)}
          onClick={() => onRemove(n)}
        />
      </div>
    </article>
  );
}
