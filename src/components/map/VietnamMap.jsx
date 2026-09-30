import { useCallback, useEffect, useRef } from 'react';
import { GeoJSON, MapContainer } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { colorFor } from '@/constants/mapLayers';
import SovereigntyLabels from '@/components/map/SovereigntyLabels';
import '@/components/map/map.css';

// Khung nhìn bao cả đất liền, Quần đảo Hoàng Sa và Quần đảo Trường Sa.
export const VIETNAM_BOUNDS = [
  [7.0, 102.0],
  [23.5, 117.5],
];
const MAX_BOUNDS = [
  [-2, 92],
  [30, 128],
];

const BASE = { fillOpacity: 0.82, weight: 0.7 };
const HOVER = { fillOpacity: 0.95, weight: 2 };
const SELECTED = { fillOpacity: 0.95, weight: 2.6 };

const cssVar = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

/**
 * Bản đồ Việt Nam 34 tỉnh/thành, tô màu theo lớp dữ liệu.
 * Không dùng lớp bản đồ nền của bên thứ ba để tránh hiển thị sai tên biển đảo;
 * nhãn chủ quyền do SovereigntyLabels hiển thị.
 *
 * @param children     phần tử Leaflet thêm vào bản đồ (vd. Popup)
 * @param onReady      (map) => void, nhận đối tượng Leaflet map
 * @param interactive  false: chỉ hiển thị, không nhận click tỉnh
 * @param theme        'light' | 'dark' - để tô lại màu viền khi đổi theme
 */
export default function VietnamMap({
  geojson,
  layer,
  metricsByCode,
  selectedCode,
  onSelect,
  onReady,
  theme,
  interactive = true,
  fillFor,
  children,
  className = '',
}) {
  const geoRef = useRef(null);

  const styleFn = useCallback(
    (feature) => {
      const code = feature.properties.code;
      const selected = code === selectedCode;
      return {
        ...(selected ? SELECTED : BASE),
        color: selected ? cssVar('--text') : cssVar('--map-stroke'),
        fillColor: fillFor ? fillFor(code) : colorFor(layer, metricsByCode?.[code]?.[layer.field]),
      };
    },
    // theme: đọc lại biến CSS khi đổi sáng/tối
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [layer, metricsByCode, selectedCode, fillFor, theme],
  );

  const latest = useRef({});
  latest.current = { styleFn, layer, metricsByCode, onSelect, interactive };

  const onEachFeature = useCallback((feature, lyr) => {
    const code = feature.properties.code;
    lyr.bindTooltip(
      () => {
        const { layer: l, metricsByCode: m } = latest.current;
        const v = m?.[code]?.[l.field];
        return `<b>${feature.properties.name}</b>${v != null ? `<br/>${l.label}: ${v} ${l.unit}` : ''}`;
      },
      { sticky: true, direction: 'top', offset: [0, -10], className: 'province-tooltip' },
    );
    lyr.on({
      mouseover: (e) => {
        e.target.setStyle({ ...HOVER, color: cssVar('--text') });
        e.target.bringToFront();
      },
      mouseout: (e) => e.target.setStyle(latest.current.styleFn(feature)),
      click: (e) => {
        if (latest.current.interactive) latest.current.onSelect?.(code, e.latlng);
      },
    });
  }, []);

  useEffect(() => {
    const group = geoRef.current;
    if (!group) return;
    group.setStyle(styleFn);
    group.eachLayer((l) => {
      if (l.feature.properties.code === selectedCode) l.bringToFront();
    });
  }, [styleFn, selectedCode]);

  return (
    <MapContainer
      ref={onReady}
      bounds={VIETNAM_BOUNDS}
      maxBounds={MAX_BOUNDS}
      minZoom={4}
      maxZoom={12}
      zoomSnap={0.25}
      zoomControl={false}
      attributionControl
      preferCanvas
      className={`vn-map ${className}`}
    >
      <GeoJSON
        ref={geoRef}
        data={geojson}
        style={styleFn}
        onEachFeature={onEachFeature}
        attribution='Ranh giới: <a href="https://github.com/thanglequoc/vietnamese-provinces-database" target="_blank" rel="noreferrer">thanglequoc</a>, <a href="https://sapnhap.bando.com.vn" target="_blank" rel="noreferrer">sapnhap.bando.com.vn</a> · Thuộc tính tỉnh: <a href="https://github.com/NamLee1810/vietnam-geojson" target="_blank" rel="noreferrer">NamLee1810</a>'
      />
      <SovereigntyLabels />
      {children}
    </MapContainer>
  );
}
