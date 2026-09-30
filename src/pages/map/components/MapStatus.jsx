import { formatTime } from '@/utils/format';

/** Huy hiệu trạng thái dữ liệu: trực tuyến / dữ liệu cũ / ngoại tuyến, kèm thời điểm quan trắc. */
export default function MapStatus({ offline, stale, observedAt, loadingCommunes }) {
  return (
    <div className={`map-float map-status ${offline ? 'is-offline' : stale ? 'is-stale' : ''}`}>
      <span className={`live-dot live-dot--static ${offline || stale ? 'live-dot--warn' : ''}`} />
      {offline ? 'Ngoại tuyến' : stale ? 'Dữ liệu cũ' : 'Trực tuyến'}
      {observedAt && <span className="faint">· {formatTime(observedAt)}</span>}
      {loadingCommunes && <i className="pi pi-spin pi-spinner faint" aria-label="Đang tải ranh giới xã" />}
    </div>
  );
}
