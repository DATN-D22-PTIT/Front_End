import { useTranslation } from 'react-i18next';
import { advisoryRange, advisoryTitle, levelTone, peakText } from '../../utils/advisory';
import AdvisoryIcon from './AdvisoryIcon';

/**
 * Một cảnh báo: icon + tên (màu theo mức) + khoảng hiệu lực và giá trị đỉnh theo đơn vị người dùng chọn (UC6.4).
 * Dùng trong bảng Cảnh báo và mục "48 giờ tới" của popup tỉnh.
 */
export default function AdvisoryItem({ item, prefs }) {
  const { t } = useTranslation('map');
  const tone = levelTone(item.level);
  const meta = [advisoryRange(item.from, item.to), peakText(item, prefs)].filter(Boolean);
  return (
    <span className="adv-item">
      <AdvisoryIcon type={item.type} level={item.level} />
      <span className="adv-item__body">
        <span className={`adv-item__title adv-text--${tone}`}>
          {advisoryTitle(item)}
          <span className="adv-item__level">{t(`advisory.levels.${tone}`)}</span>
        </span>
        {meta.length > 0 && <span className="adv-item__meta">{meta.join(' · ')}</span>}
      </span>
    </span>
  );
}
