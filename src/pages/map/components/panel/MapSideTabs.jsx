import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { levelTone } from '../../utils/advisory';
import './MapSideTabs.css';

/**
 * Hàng thẻ "Cảnh báo | Địa điểm của tôi" (role tablist): mũi tên trái / phải, Home, End chuyển thẻ (roving tabindex).
 * Số mục mỗi thẻ tô theo mức cảnh báo cao nhất (level), null thì màu trung tính.
 *
 * @param tabs      [{ key, icon, label, count, level }]
 * @param idPrefix  tiền tố id của thẻ / vùng nội dung (thẻ: `${idPrefix}-tab-${key}`, vùng nội dung: `${idPrefix}-panel`)
 * @param controls  có vùng nội dung đang hiển thị (gán aria-controls)
 */
export default function MapSideTabs({ tabs, active, onChange, idPrefix, controls = true }) {
  const { t } = useTranslation('map');
  const refs = useRef({});

  const onKeyDown = (e, i) => {
    const last = tabs.length - 1;
    const next = { ArrowRight: i === last ? 0 : i + 1, ArrowLeft: i === 0 ? last : i - 1, Home: 0, End: last }[e.key];
    if (next == null) return;
    e.preventDefault();
    onChange(tabs[next].key);
    refs.current[tabs[next].key]?.focus();
  };

  return (
    <div role="tablist" aria-label={t('dock.tabs')} className="map-side-tabs">
      {tabs.map((tab, i) => {
        const selected = tab.key === active;
        const tone = tab.level ? levelTone(tab.level) : null;
        return (
          <button
            key={tab.key}
            ref={(el) => {
              refs.current[tab.key] = el;
            }}
            type="button"
            role="tab"
            id={`${idPrefix}-tab-${tab.key}`}
            aria-selected={selected}
            aria-controls={selected && controls ? `${idPrefix}-panel` : undefined}
            tabIndex={selected ? 0 : -1}
            className={`map-side-tabs__tab ${selected ? 'is-active' : ''}`}
            onClick={() => onChange(tab.key)}
            onKeyDown={(e) => onKeyDown(e, i)}
          >
            <i className={`${tab.icon} ${tone ? `adv-text--${tone}` : ''}`} aria-hidden="true" />
            <span className="map-side-tabs__label">{tab.label}</span>
            {tab.count > 0 && (
              <span className={`map-side-tabs__count ${tone ? `adv-bg--${tone}` : 'map-side-tabs__count--neutral'}`}>{tab.count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}
