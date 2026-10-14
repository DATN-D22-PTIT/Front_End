import { useTranslation } from 'react-i18next';
import MapSideTabs from './MapSideTabs';
import './MapSidePanel.css';

const ID = 'map-side';

/**
 * Bảng duy nhất ở cột trái trang Bản đồ (màn rộng): 2 thẻ "Cảnh báo | Địa điểm của tôi" + nút thu gọn. Ở phía tây bản đồ
 * nên không che nhãn chủ quyền Hoàng Sa / Trường Sa / Biển Đông ở khung nhìn mặc định.
 *
 * @param tabs  [{ key, icon, label, count, level, content }]
 */
export default function MapSidePanel({ tabs, active, onChange, open, onToggle }) {
  const { t } = useTranslation('map');
  const current = tabs.find((tab) => tab.key === active) || tabs[0];
  return (
    <section className={`map-side-panel ${open ? 'is-open' : ''}`} aria-label={t('dock.tabs')}>
      <div className="map-side-panel__head">
        <MapSideTabs tabs={tabs} active={current.key} onChange={onChange} idPrefix={ID} controls={open} />
        <button
          type="button"
          className="map-side-panel__toggle"
          aria-expanded={Boolean(open)}
          aria-controls={open ? `${ID}-panel` : undefined}
          aria-label={t(open ? 'dock.collapse' : 'dock.expand')}
          title={t(open ? 'dock.collapse' : 'dock.expand')}
          onClick={onToggle}
        >
          <i className={`pi ${open ? 'pi-chevron-up' : 'pi-chevron-down'}`} aria-hidden="true" />
        </button>
      </div>
      {open && (
        <div id={`${ID}-panel`} role="tabpanel" aria-labelledby={`${ID}-tab-${current.key}`} className="map-side-panel__body">
          {current.content}
        </div>
      )}
    </section>
  );
}
