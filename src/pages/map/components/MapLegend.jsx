import { useTranslation } from 'react-i18next';
import { layerLabel, layerUnit, legendGradient, tickPosition, toLayerUnit } from '@/constants/mapLayers';
import { formatNumber, formatTime } from '@/utils/format';

/**
 * Chú giải thang màu của lớp đang chọn (stops/ticks từ /map/config), kèm dòng radar khi bật.
 * Vị trí mốc theo thang màu gốc (°C, km/h...); nhãn mốc và đơn vị theo đơn vị người dùng chọn (UC6.4).
 */
export default function MapLegend({ layer, prefs, radarTime }) {
  const { t } = useTranslation('map');
  return (
    <div className="map-float map-legend">
      <div className="map-legend__title">
        {layerLabel(layer)} ({layerUnit(layer, prefs)})
      </div>
      <div className="map-legend__bar" style={{ background: legendGradient(layer) }} />
      <div className="map-legend__ticks">
        {layer.ticks.map((tick) => (
          <span key={tick} style={{ left: `${tickPosition(layer, tick)}%` }}>
            {formatNumber(toLayerUnit(layer, tick, prefs), 1)}
          </span>
        ))}
      </div>
      {radarTime !== undefined && (
        <div className="map-legend__radar">
          <span className="map-legend__radar-bar" />
          {t('layerPanel.radar')}{radarTime ? ` · ${formatTime(radarTime)}` : ''}
        </div>
      )}
    </div>
  );
}
