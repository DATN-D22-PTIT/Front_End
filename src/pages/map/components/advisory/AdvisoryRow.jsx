import { useTranslation } from 'react-i18next';
import { advisoryRange, advisoryTitle, levelTone, peakText } from '../../utils/advisory';
import AdvisoryIcon from './AdvisoryIcon';
import AdvisoryItem from './AdvisoryItem';
import './AdvisoryRow.css';

/**
 * Một tỉnh trong thẻ "Cảnh báo": MỘT dòng với cảnh báo nặng nhất (icon, tên tỉnh, tên cảnh báo màu theo mức, khoảng thời
 * gian · giá trị đỉnh); bấm dòng để bay tới tỉnh và mở popup. Tỉnh có thêm cảnh báo thì nút "+N" mở / thu gọn phần còn lại
 * ngay bên dưới (mặc định thu gọn).
 *
 * @param group     { regionCode, regionName, level, items } (items xếp nặng nhất trước, utils/advisory.groupByRegion)
 * @param expanded  đang mở phần còn lại
 */
export default function AdvisoryRow({ group, expanded, onToggle, onSelect, prefs, name }) {
  const { t } = useTranslation('map');
  const [top, ...rest] = group.items;
  const meta = [advisoryRange(top.from, top.to), peakText(top, prefs)].filter(Boolean).join(' · ');
  const restId = `adv-rest-${group.regionCode}`;
  const moreLabel = t(expanded ? 'advisory.showLess' : 'advisory.showMore', { name, n: rest.length });
  return (
    <li className="adv-row">
      <div className="adv-row__main">
        <button
          type="button"
          className="dock-row adv-row__open"
          title={t('advisory.openProvince', { name })}
          onClick={() => onSelect(group.regionCode)}
        >
          <AdvisoryIcon type={top.type} level={top.level} />
          <span className="adv-row__body">
            <span className="adv-row__head">
              <span className="adv-row__name">{name}</span>
              <span className={`adv-row__title adv-text--${levelTone(top.level)}`}>{advisoryTitle(top)}</span>
            </span>
            {meta && <span className="adv-row__meta">{meta}</span>}
          </span>
        </button>
        {rest.length > 0 && (
          <button
            type="button"
            className="adv-row__more"
            aria-expanded={Boolean(expanded)}
            aria-controls={expanded ? restId : undefined}
            aria-label={moreLabel}
            title={moreLabel}
            onClick={onToggle}
          >
            +{rest.length}
            <i className={`pi ${expanded ? 'pi-chevron-up' : 'pi-chevron-down'}`} aria-hidden="true" />
          </button>
        )}
      </div>
      {expanded && rest.length > 0 && (
        <ul id={restId} className="adv-row__rest">
          {rest.map((it, i) => (
            <li key={`${it.type}-${it.level}-${it.from}-${i}`}>
              <AdvisoryItem item={it} prefs={prefs} />
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}
