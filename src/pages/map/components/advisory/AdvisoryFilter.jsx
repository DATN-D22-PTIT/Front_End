import { useTranslation } from 'react-i18next';
import { ADVISORY_RANGES } from '../../constants/advisory';
import './AdvisoryFilter.css';

/**
 * Hàng đầu thẻ "Cảnh báo": chọn khoảng "Hôm nay | 48 giờ" (nút chọn một), công tắc "Chỉ nguy hiểm" và nút "Ẩn" (tắt cảnh
 * báo thời tiết - như công tắc ở Lớp dữ liệu › Mở rộng). Bộ lọc áp dụng cho cả danh sách và huy hiệu cảnh báo trên bản đồ.
 *
 * @param filter    { range: ADVISORY_RANGES.*, dangerOnly }
 * @param onChange  (filter) => void
 * @param onHide    () => void - tắt cảnh báo; bỏ trống thì không hiện nút
 */
export default function AdvisoryFilter({ filter, onChange, horizonHours, onHide }) {
  const { t } = useTranslation('map');
  const ranges = [
    { key: ADVISORY_RANGES.TODAY, label: t('advisory.filter.today') },
    { key: ADVISORY_RANGES.NEXT, label: t('advisory.filter.next', { hours: horizonHours }) },
  ];
  return (
    <div className="adv-filter">
      <div role="radiogroup" aria-label={t('advisory.filter.range')} className="adv-filter__seg">
        {ranges.map((r) => (
          <button
            key={r.key}
            type="button"
            role="radio"
            aria-checked={filter.range === r.key}
            className={`adv-filter__opt ${filter.range === r.key ? 'is-active' : ''}`}
            onClick={() => onChange({ ...filter, range: r.key })}
          >
            {r.label}
          </button>
        ))}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={Boolean(filter.dangerOnly)}
        className={`adv-filter__switch ${filter.dangerOnly ? 'is-on' : ''}`}
        onClick={() => onChange({ ...filter, dangerOnly: !filter.dangerOnly })}
      >
        <span className="adv-filter__track" aria-hidden="true" />
        <span className="adv-filter__label">{t('advisory.filter.dangerOnly')}</span>
      </button>
      {onHide && (
        <button type="button" className="adv-filter__hide" aria-label={t('advisory.hideHint')} title={t('advisory.hideHint')} onClick={onHide}>
          <i className="pi pi-eye-slash" aria-hidden="true" />
          <span className="adv-filter__hide-text">{t('advisory.hide')}</span>
        </button>
      )}
    </div>
  );
}
