import { useTranslation } from 'react-i18next';
import { LAYER_GROUPS, MAP_LAYERS } from '@/constants/mapLayers';
import MapLayerButtons from './MapLayerButtons';
import './MapLayerExtras.css';

/**
 * Phần "Mở rộng" của bảng Lớp dữ liệu (màn rộng: mở ngay trong bảng ở cột trái; màn hẹp: bảng trượt từ dưới lên):
 * - "Nâng cao": các lớp nhóm LAYER_GROUPS.ADVANCED (cùng kiểu nút với lớp chính, nhỏ hơn);
 * - "Lớp phủ": công tắc radar mưa, bão / ATNĐ, sóng biển, lũ sông;
 * - "Hiển thị": cảnh báo thời tiết (huy hiệu + thẻ Cảnh báo), tô mượt (bản đồ nhiệt).
 *
 * @param overlays  [{ key, icon, labelKey, hintKey, idleKey?, display?, on, idle?, badge?, available? }]
 * @param onToggle  (key) => void
 */
export default function MapLayerExtras({ value, onChange, layers = MAP_LAYERS, overlays = [], onToggle }) {
  const { t } = useTranslation('map');
  const hasAdvanced = layers.some((l) => l.group === LAYER_GROUPS.ADVANCED);
  const shown = overlays.filter((o) => o.available !== false);
  const groups = [
    { key: 'overlays', title: t('layerPicker.overlays'), items: shown.filter((o) => !o.display) },
    { key: 'display', title: t('layerPicker.display'), items: shown.filter((o) => o.display) },
  ].filter((g) => g.items.length > 0);

  return (
    <div className="map-layer-extras">
      {hasAdvanced && (
        <section className="map-layer-extras__group">
          <div className="map-layer-extras__title">{t('layerPicker.advanced')}</div>
          <MapLayerButtons
            layers={layers}
            group={LAYER_GROUPS.ADVANCED}
            value={value}
            onChange={onChange}
            variant="grid-sm"
            label={t('layerPicker.advanced')}
          />
        </section>
      )}
      {groups.map((g) => (
        <section key={g.key} className="map-layer-extras__group">
          <div className="map-layer-extras__title">{g.title}</div>
          <ul className="map-layer-extras__switches">
            {g.items.map((o) => (
              <li key={o.key}>
                <button
                  type="button"
                  role="switch"
                  aria-checked={Boolean(o.on)}
                  title={t(o.idle && o.idleKey ? o.idleKey : o.hintKey)}
                  className={`map-overlay-switch ${o.on ? 'is-on' : ''} ${o.idle ? 'is-idle' : ''}`}
                  onClick={() => onToggle(o.key)}
                >
                  <i className={`${o.icon} map-overlay-switch__icon`} aria-hidden="true" />
                  <span className="map-overlay-switch__label">{t(o.labelKey)}</span>
                  {o.badge > 0 && <span className="map-overlay-switch__badge">{o.badge}</span>}
                  <span className="map-overlay-switch__track" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
