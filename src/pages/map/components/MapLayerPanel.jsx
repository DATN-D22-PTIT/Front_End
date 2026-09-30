import { MAP_LAYERS } from '@/constants/mapLayers';

/** Bảng chọn lớp dữ liệu nổi góc trái bản đồ (UC1.2) + bật/tắt radar mưa. */
export default function MapLayerPanel({ value, onChange, layers = MAP_LAYERS, radarOn, onToggleRadar, radarAvailable = true }) {
  return (
    <div className="map-float map-layers">
      <div className="map-float__title">Lớp dữ liệu</div>
      <div role="radiogroup" aria-label="Lớp dữ liệu" className="map-layers__group">
        {layers.map((l) => (
          <button
            key={l.key}
            type="button"
            role="radio"
            aria-checked={value === l.key}
            title={l.label}
            className={`map-layer-btn ${value === l.key ? 'active' : ''}`}
            onClick={() => onChange(l.key)}
          >
            <i className={l.icon} />
            <span>{l.label}</span>
          </button>
        ))}
      </div>
      {onToggleRadar && radarAvailable && (
        <>
          <span className="map-layers__sep" />
          <button
            type="button"
            role="switch"
            aria-checked={Boolean(radarOn)}
            title="Radar mưa"
            className={`map-layer-btn map-layer-btn--toggle ${radarOn ? 'on' : ''}`}
            onClick={onToggleRadar}
          >
            <i className="pi pi-wave-pulse" />
            <span>Radar mưa</span>
            <span className="map-switch" aria-hidden="true" />
          </button>
        </>
      )}
    </div>
  );
}
