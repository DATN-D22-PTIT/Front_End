import { useTranslation } from 'react-i18next';
import { formatTime } from '@/utils/format';

/** Huy hiệu trạng thái dữ liệu: trực tuyến / dữ liệu cũ / ngoại tuyến, kèm thời điểm quan trắc. */
export default function MapStatus({ offline, stale, observedAt, loadingCommunes }) {
  const { t } = useTranslation('map');
  return (
    <div className={`map-float map-status ${offline ? 'is-offline' : stale ? 'is-stale' : ''}`}>
      <span className={`live-dot live-dot--static ${offline || stale ? 'live-dot--warn' : ''}`} />
      {t(offline ? 'status.offline' : stale ? 'status.stale' : 'status.online')}
      {observedAt && <span className="faint">· {formatTime(observedAt)}</span>}
      {loadingCommunes && <i className="pi pi-spin pi-spinner faint" aria-label={t('status.loadingCommunes')} />}
    </div>
  );
}
