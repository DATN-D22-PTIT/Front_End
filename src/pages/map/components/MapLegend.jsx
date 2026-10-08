import { forwardRef } from 'react';
import { useTranslation } from 'react-i18next';
import { layerTitle, legendGradient, tickPosition, toLayerUnit } from '@/constants/mapLayers';
import { formatNumber, formatTime } from '@/utils/format';
import OverlayLegend from './OverlayLegend';

/**
 * Chú giải thang màu của lớp đang chọn (stops/ticks từ /map/config), kèm dòng radar khi bật và chú giải gọn của các lớp
 * phủ đang bật và có dữ liệu (overlays: mô tả của utils/overlayLegend).
 * Vị trí mốc theo thang màu gốc (°C, km/h...); nhãn mốc và đơn vị theo đơn vị người dùng chọn (UC6.4).
 * ref: khung chú giải (trang đo chiều cao để cột bảng bên trái không đè lên).
 */
const MapLegend = forwardRef(function MapLegend({ layer, prefs, radarTime, overlays = [] }, ref) {
  const { t } = useTranslation('map');
  return (
    <div ref={ref} className="map-float map-legend">
      <div className="map-legend__title">{layerTitle(layer, prefs)}</div>
      <div className="map-legend__bar" style={{ background: legendGradient(layer) }} />
      <div className="map-legend__ticks">
        {layer.ticks.map((tick) => (
          <span key={tick} style={{ left: `${tickPosition(layer, tick)}%` }}>
            {formatNumber(toLayerUnit(layer, tick, prefs), 1)}
          </span>
        ))}
      </div>
      {layer.hintKey && <div className="map-legend__hint">{t(layer.hintKey)}</div>}
      {radarTime !== undefined && (
        <div className="map-legend__radar">
          <span className="map-legend__radar-bar" />
          {t('layerPicker.radar')}{radarTime ? ` · ${formatTime(radarTime)}` : ''}
        </div>
      )}
      {overlays.map((o) => (
        <OverlayLegend key={o.key} icon={o.icon} title={o.title} items={o.items} scale={o.scale} note={o.note} />
      ))}
    </div>
  );
});

export default MapLegend;
