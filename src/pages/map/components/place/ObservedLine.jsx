import { useTranslation } from 'react-i18next';
import { formatDateTime } from '@/utils/format';
import { toDate } from '@/utils/weatherCode';

/** Dòng "Quan trắc lúc ..." (cảnh báo khi số liệu đã cũ). */
export default function ObservedLine({ observedAt, stale }) {
  const { t } = useTranslation('map');
  const d = toDate(observedAt);
  if (!d) return null;
  return (
    <div className={`prov-popup__observed ${stale ? 'is-stale' : ''}`}>
      <i className={stale ? 'pi pi-exclamation-triangle' : 'pi pi-clock'} />
      {t(stale ? 'popup.observedStale' : 'popup.observed', { time: formatDateTime(d) })}
    </div>
  );
}
