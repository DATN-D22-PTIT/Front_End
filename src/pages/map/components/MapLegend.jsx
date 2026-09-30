import { legendGradient, tickPosition } from '@/constants/mapLayers';
import { formatTime } from '@/utils/format';

/** Chú giải thang màu của lớp đang chọn (stops/ticks từ /map/config), kèm dòng radar khi bật. */
export default function MapLegend({ layer, radarTime }) {
  return (
    <div className="map-float map-legend">
      <div className="map-legend__title">
        {layer.label} ({layer.unit})
      </div>
      <div className="map-legend__bar" style={{ background: legendGradient(layer) }} />
      <div className="map-legend__ticks">
        {layer.ticks.map((t) => (
          <span key={t} style={{ left: `${tickPosition(layer, t)}%` }}>
            {t}
          </span>
        ))}
      </div>
      {radarTime !== undefined && (
        <div className="map-legend__radar">
          <span className="map-legend__radar-bar" />
          Radar mưa{radarTime ? ` · ${formatTime(radarTime)}` : ''}
        </div>
      )}
    </div>
  );
}
