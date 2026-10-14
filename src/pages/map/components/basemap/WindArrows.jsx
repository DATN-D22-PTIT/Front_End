import { useMemo } from 'react';
import L from 'leaflet';
import { Marker } from 'react-leaflet';
import { MAP_PANES } from '../../constants/mapPanes';

const ARROW_SVG =
  '<svg viewBox="0 0 24 24" width="100%" height="100%" aria-hidden="true">' +
  '<path d="M12 2 L18.5 12.5 H13.6 V22 H10.4 V12.5 H5.5 Z" /></svg>';

const iconCache = new Map();

/** Icon mũi tên xoay theo hướng gió thổi TỚI (hướng khí tượng + 180°); kích thước theo tốc độ. */
function arrowIcon(windDirection, speed, small) {
  const rotate = Math.round((Number(windDirection) + 180) % 360);
  const size = small ? 14 : speed >= 30 ? 24 : speed >= 15 ? 21 : 18;
  const key = `${rotate}:${size}`;
  if (!iconCache.has(key)) {
    iconCache.set(
      key,
      L.divIcon({
        className: 'wind-arrow-icon',
        html: `<span class="wind-arrow" style="width:${size}px;height:${size}px;transform:translate(-50%,-50%) rotate(${rotate}deg)">${ARROW_SVG}</span>`,
        iconSize: [0, 0],
      }),
    );
  }
  return iconCache.get(key);
}

/**
 * Mũi tên hướng gió tại tâm tỉnh/xã (không nhận tương tác).
 * @param points [{ code, lat, lon, windDirection, speed }]
 * @param bounds L.LatLngBounds khung nhìn hiện tại (chỉ vẽ điểm trong khung)
 */
export default function WindArrows({ points, bounds, small = false }) {
  const visible = useMemo(() => {
    const b = bounds?.pad(0.1);
    return points.filter(
      (p) => p.windDirection != null && Number.isFinite(p.lat) && Number.isFinite(p.lon) && (!b || b.contains([p.lat, p.lon])),
    );
  }, [points, bounds]);

  return visible.map((p) => (
    <Marker
      key={p.code}
      position={[p.lat, p.lon]}
      icon={arrowIcon(p.windDirection, p.speed ?? 0, small)}
      interactive={false}
      keyboard={false}
      pane={MAP_PANES.ARROWS.name}
    />
  ));
}
