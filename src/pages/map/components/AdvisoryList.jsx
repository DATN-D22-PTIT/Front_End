import { useTranslation } from 'react-i18next';
import { Button } from 'primereact/button';
import { formatDateTime } from '@/utils/format';
import { toDate } from '@/utils/weatherCode';
import AdvisoryItem from './AdvisoryItem';

/**
 * Nội dung bảng "Cảnh báo": cảnh báo 48 giờ tới gom theo tỉnh (tỉnh nặng nhất trước); bấm một tỉnh để bay tới và mở popup.
 * advisories: kết quả useAdvisories(); nameOf(code): tên tỉnh dự phòng khi response thiếu regionName.
 */
export default function AdvisoryList({ advisories, prefs, nameOf, onSelect }) {
  const { t } = useTranslation('map');
  const { data, loading, error, groups, horizonHours, issuedAt, reload } = advisories;

  if (!data && loading) {
    return (
      <div className="dock-state" role="status">
        <i className="pi pi-spin pi-spinner" aria-hidden="true" /> {t('advisory.loading')}
      </div>
    );
  }
  if (!data) {
    return (
      <div className="dock-state">
        <i className="pi pi-info-circle" aria-hidden="true" />
        <span className="flex-1">{error ? t('advisory.unavailable') : t('advisory.loading')}</span>
        {error && <Button label={t('common:actions.retry')} size="small" text className="dock-state__action" onClick={reload} />}
      </div>
    );
  }

  const issued = toDate(issuedAt);
  return (
    <>
      {groups.length === 0 ? (
        <div className="dock-state dock-state--ok">
          <i className="pi pi-check-circle" aria-hidden="true" /> {t('advisory.empty', { hours: horizonHours })}
        </div>
      ) : (
        <ul className="dock-list">
          {groups.map((g) => (
            <li key={g.regionCode}>
              <button
                type="button"
                className="dock-row adv-group"
                title={t('advisory.openProvince', { name: g.regionName || nameOf(g.regionCode) })}
                onClick={() => onSelect(g.regionCode)}
              >
                <span className="adv-group__name">{g.regionName || nameOf(g.regionCode)}</span>
                {g.items.map((it, i) => (
                  <AdvisoryItem key={`${it.type}-${it.level}-${it.from}-${i}`} item={it} prefs={prefs} />
                ))}
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className={`dock-foot ${error ? 'is-stale' : ''}`}>
        {error && <i className="pi pi-exclamation-triangle" aria-hidden="true" />}
        {issued
          ? t(error ? 'advisory.issuedStale' : 'advisory.issued', { time: formatDateTime(issued), hours: horizonHours })
          : t('advisory.horizon', { hours: horizonHours })}
      </div>
    </>
  );
}
