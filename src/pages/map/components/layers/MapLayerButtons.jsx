import { LAYER_GROUPS, MAP_LAYERS, layerShortLabel } from '@/constants/mapLayers';
import './MapLayerButtons.css';

/**
 * Các nút chọn lớp của một nhóm (LAYER_GROUPS), chọn một bằng một lần bấm, lớp đang xem được tô nổi.
 * variant 'grid': danh sách dọc, mỗi lớp một dòng (icon + tên) - 6 lớp chính ở bảng Lớp dữ liệu màn rộng;
 * 'grid-sm': 2 cột đọc dọc, dòng thấp hơn - lớp nâng cao ở phần Mở rộng; 'strip': chip xếp ngang trên dải cuộn ngang màn hẹp.
 *
 * @param label  tên nhóm cho trình đọc màn hình (radiogroup)
 */
export default function MapLayerButtons({ layers = MAP_LAYERS, group = LAYER_GROUPS.PRIMARY, value, onChange, variant = 'grid', label }) {
  const advanced = group === LAYER_GROUPS.ADVANCED;
  const items = layers.filter((l) => (l.group === LAYER_GROUPS.ADVANCED) === advanced);
  if (!items.length) return null;
  return (
    <div role="radiogroup" aria-label={label} className={`map-layer-btns map-layer-btns--${variant}`}>
      {items.map((l) => {
        const name = layerShortLabel(l);
        return (
          <button
            key={l.key}
            type="button"
            role="radio"
            aria-checked={value === l.key}
            title={name}
            className={`map-layer-btn ${value === l.key ? 'is-active' : ''}`}
            onClick={() => onChange(l.key)}
          >
            <i className={`${l.icon} map-layer-btn__icon`} aria-hidden="true" />
            <span className="map-layer-btn__label">{name}</span>
          </button>
        );
      })}
    </div>
  );
}
