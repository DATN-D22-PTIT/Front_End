import { useTranslation } from 'react-i18next';
import { categoryLabel, categoryTone, stormWindText } from '../../utils/storm';
import './StormItem.css';

/**
 * Một cơn bão / ATNĐ đang hoạt động ở đầu thẻ "Cảnh báo": cấp (màu theo thang Việt Nam), gió hiện tại theo đơn vị người
 * dùng chọn, có thể ảnh hưởng Việt Nam. Bấm để bật lớp bão (nếu đang tắt), bay tới vị trí hiện tại và mở popup bão.
 */
export default function StormItem({ storm, prefs, onSelect }) {
  const { t } = useTranslation('map');
  const category = storm.position.category || storm.category;
  const name = storm.name || t('storm.unnamed');
  return (
    <button type="button" className="dock-row map-storm-item" title={t('storm.open', { name })} onClick={() => onSelect(storm)}>
      <span className={`map-storm-item__icon map-storm-c--${categoryTone(category)}`} aria-hidden="true">
        <i className="pi pi-sync" />
      </span>
      <span className="map-storm-item__body">
        <span className="map-storm-item__name">{name}</span>
        <span className="map-storm-item__meta">
          {categoryLabel(category)} · {stormWindText(storm.position.windKmh, prefs)}
        </span>
        {storm.affectsVietnam && (
          <span className="map-storm-item__impact adv-text--danger">
            <i className="pi pi-exclamation-triangle" aria-hidden="true" /> {t('storm.affectsVietnamShort')}
          </span>
        )}
      </span>
    </button>
  );
}
