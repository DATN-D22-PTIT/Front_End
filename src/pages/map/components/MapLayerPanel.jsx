import { useTranslation } from 'react-i18next';
import { MAP_LAYERS, layerLabel } from '@/constants/mapLayers';

/**
 * Bảng chọn lớp dữ liệu nổi góc trái bản đồ (UC1.2) + bật/tắt bản đồ nhiệt (UC1.5) và radar mưa (độc lập nhau).
 * heatmapIdle: bản đồ nhiệt đang bật nhưng tạm ẩn (đang xem mức xã) - công tắc vẫn bật, hiển thị nhạt.
 */
export default function MapLayerPanel({
  value,
  onChange,
  layers = MAP_LAYERS,
  heatmapOn,
  heatmapIdle = false,
  onToggleHeatmap,
  radarOn,
  onToggleRadar,
  radarAvailable = true,
}) {
  const { t } = useTranslation('map');
  const showRadar = Boolean(onToggleRadar) && radarAvailable;
  return (
    <div className="map-float map-layers">
      <div className="map-float__title">{t('layerPanel.title')}</div>
      <div role="radiogroup" aria-label={t('layerPanel.title')} className="map-layers__group">
        {layers.map((l) => (
          <button
            key={l.key}
            type="button"
            role="radio"
            aria-checked={value === l.key}
            title={layerLabel(l)}
            className={`map-layer-btn ${value === l.key ? 'active' : ''}`}
            onClick={() => onChange(l.key)}
          >
            <i className={l.icon} />
            <span>{layerLabel(l)}</span>
          </button>
        ))}
      </div>
      {(onToggleHeatmap || showRadar) && <span className="map-layers__sep" />}
      {onToggleHeatmap && (
        <button
          type="button"
          role="switch"
          aria-checked={Boolean(heatmapOn)}
          title={t(heatmapIdle ? 'layerPanel.heatmapIdle' : 'layerPanel.heatmapHint')}
          className={`map-layer-btn map-layer-btn--toggle ${heatmapOn ? 'on' : ''} ${heatmapIdle ? 'is-idle' : ''}`}
          onClick={onToggleHeatmap}
        >
          <i className="pi pi-palette" />
          <span>{t('layerPanel.heatmap')}</span>
          <span className="map-switch" aria-hidden="true" />
        </button>
      )}
      {showRadar && (
        <button
          type="button"
          role="switch"
          aria-checked={Boolean(radarOn)}
          title={t('layerPanel.radar')}
          className={`map-layer-btn map-layer-btn--toggle ${radarOn ? 'on' : ''}`}
          onClick={onToggleRadar}
        >
          <i className="pi pi-wave-pulse" />
          <span>{t('layerPanel.radar')}</span>
          <span className="map-switch" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
