import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from 'primereact/button';
import { formatDateTime } from '@/utils/format';
import { toDate } from '@/utils/weatherCode';
import { ADVISORY_RANGES } from '../../constants/advisory';
import AdvisoryFilter from './AdvisoryFilter';
import AdvisoryRow from './AdvisoryRow';
import StormItem from '../storm/StormItem';

/** Khóa câu báo trống theo bộ lọc: khoảng thời gian × chỉ nguy hiểm. */
const emptyKey = ({ range, dangerOnly }) =>
  range === ADVISORY_RANGES.TODAY
    ? dangerOnly
      ? 'advisory.emptyDangerToday'
      : 'advisory.emptyToday'
    : dangerOnly
      ? 'advisory.emptyDanger'
      : 'advisory.empty';

/**
 * Nội dung thẻ "Cảnh báo": hàng lọc (Hôm nay | 48 giờ, Chỉ nguy hiểm), bão / ATNĐ đang hoạt động ở đầu danh sách (bấm để bay
 * tới cơn bão), rồi MỘT dòng mỗi tỉnh với cảnh báo nặng nhất ("+N" mở các cảnh báo còn lại của tỉnh). Bão vẫn hiện khi cảnh
 * báo chưa tải được.
 *
 * @param advisories  useAdvisories() (trạng thái tải, issuedAt, horizonHours, reload)
 * @param groups      cảnh báo đã lọc, gom theo tỉnh (nặng nhất trước)
 * @param storms      bão đang hoạt động đã lọc
 * @param filter      { range, dangerOnly } + onFilterChange
 * @param onHide      () => void - nút "Ẩn" (tắt cảnh báo thời tiết)
 * @param nameOf      (code) => tên tỉnh dự phòng khi response thiếu regionName
 */
export default function AdvisoryList({
  advisories,
  groups,
  storms = [],
  filter,
  onFilterChange,
  onHide,
  prefs,
  nameOf,
  onSelect,
  onSelectStorm,
}) {
  const { t } = useTranslation('map');
  const { data, loading, error, horizonHours, issuedAt, reload } = advisories;
  const [expanded, setExpanded] = useState(() => new Set());
  const toggle = (code) =>
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(code)) next.delete(code);
      else next.add(code);
      return next;
    });

  const filterRow = <AdvisoryFilter filter={filter} onChange={onFilterChange} horizonHours={horizonHours} onHide={onHide} />;
  const stormList = storms.length > 0 && (
    <ul className="dock-list" aria-label={t('storm.panelTitle')}>
      {storms.map((s) => (
        <li key={s.id}>
          <StormItem storm={s} prefs={prefs} onSelect={onSelectStorm} />
        </li>
      ))}
    </ul>
  );

  if (!data) {
    return (
      <>
        {filterRow}
        {stormList}
        {loading ? (
          <div className="dock-state" role="status">
            <i className="pi pi-spin pi-spinner" aria-hidden="true" /> {t('advisory.loading')}
          </div>
        ) : (
          <div className="dock-state">
            <i className="pi pi-info-circle" aria-hidden="true" />
            <span className="flex-1">{error ? t('advisory.unavailable') : t('advisory.loading')}</span>
            {error && <Button label={t('common:actions.retry')} size="small" text className="dock-state__action" onClick={reload} />}
          </div>
        )}
      </>
    );
  }

  const issued = toDate(issuedAt);
  return (
    <>
      {filterRow}
      {stormList}
      {groups.length === 0 ? (
        !stormList && (
          <div className="dock-state dock-state--ok">
            <i className="pi pi-check-circle" aria-hidden="true" /> {t(emptyKey(filter), { hours: horizonHours })}
          </div>
        )
      ) : (
        <ul className="dock-list">
          {groups.map((g) => (
            <AdvisoryRow
              key={g.regionCode}
              group={g}
              name={g.regionName || nameOf(g.regionCode)}
              expanded={expanded.has(g.regionCode)}
              onToggle={() => toggle(g.regionCode)}
              onSelect={onSelect}
              prefs={prefs}
            />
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
