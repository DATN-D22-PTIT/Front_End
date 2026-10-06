import { useTranslation } from 'react-i18next';
import { levelTone } from '../utils/advisory';

/**
 * Bảng nổi thu gọn được ở cột trái trang Bản đồ (màn rộng), dưới bảng chọn lớp: tiêu đề + số mục + nút mở / thu gọn.
 * level: mức cảnh báo cao nhất (tô màu icon và số đếm), null thì màu trung tính.
 */
export default function MapDockPanel({ id, icon, title, count, level, open, onToggle, children }) {
  const { t } = useTranslation('map');
  const bodyId = `map-dock-${id}`;
  const tone = level ? levelTone(level) : null;
  return (
    <section className={`map-dock-panel ${open ? 'is-open' : ''}`} aria-label={title}>
      <button
        type="button"
        className="map-dock-panel__head"
        aria-expanded={Boolean(open)}
        aria-controls={bodyId}
        title={t(open ? 'dock.collapse' : 'dock.expand')}
        onClick={onToggle}
      >
        <i className={`${icon} map-dock-panel__icon ${tone ? `adv-text--${tone}` : ''}`} aria-hidden="true" />
        <span className="map-dock-panel__title">{title}</span>
        {count > 0 && <span className={`map-dock-count ${tone ? `adv-bg--${tone}` : ''}`}>{count}</span>}
        <i className={`pi ${open ? 'pi-chevron-up' : 'pi-chevron-down'} map-dock-panel__chevron`} aria-hidden="true" />
      </button>
      {open && (
        <div id={bodyId} className="map-dock-panel__body">
          {children}
        </div>
      )}
    </section>
  );
}
