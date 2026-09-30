import { useEffect, useMemo } from 'react';
import L from 'leaflet';
import { Circle, CircleMarker, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet';

/** Báo zoom + khung nhìn khi bản đồ di chuyển. */
export function ViewTracker({ onChange }) {
  const map = useMapEvents({
    zoomend: () => onChange({ zoom: map.getZoom(), bounds: map.getBounds() }),
    moveend: () => onChange({ zoom: map.getZoom(), bounds: map.getBounds() }),
  });
  useEffect(() => {
    onChange({ zoom: map.getZoom(), bounds: map.getBounds() });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map]);
  return null;
}

/** Thêm chú thích nguồn dữ liệu (html) vào control attribution của Leaflet. */
export function MapAttributions({ items }) {
  const map = useMap();
  const key = items.map((a) => a.html).join('|');
  useEffect(() => {
    const ctrl = map.attributionControl;
    if (!ctrl) return undefined;
    ctrl.setPrefix('<a href="https://leafletjs.com" target="_blank" rel="noreferrer">Leaflet</a>');
    items.forEach((a) => ctrl.addAttribution(a.html));
    return () => items.forEach((a) => ctrl.removeAttribution(a.html));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, key]);
  return null;
}

/** Lớp radar mưa RainViewer (tile PNG, phóng to quá maxNativeZoom thì kéo giãn). */
export function RadarLayer({ url, radar, withAttribution = true }) {
  if (!url) return null;
  return (
    <TileLayer
      key={url}
      url={url}
      pane="wf-radar"
      opacity={radar.opacity ?? 0.6}
      maxNativeZoom={radar.maxNativeZoom ?? 7}
      maxZoom={18}
      tileSize={256}
      attribution={withAttribution ? radar.attribution : undefined}
      zIndex={1}
    />
  );
}

/** Chấm vị trí của tôi + vòng tròn sai số (mét). */
export function LocationMarker({ lat, lon, accuracy }) {
  return (
    <>
      {accuracy > 0 && (
        <Circle
          center={[lat, lon]}
          radius={Math.min(accuracy, 50000)}
          pane="wf-marks"
          interactive={false}
          pathOptions={{ className: 'map-accuracy', weight: 1 }}
        />
      )}
      <CircleMarker
        center={[lat, lon]}
        radius={7}
        pane="wf-marks"
        interactive={false}
        pathOptions={{ className: 'map-me-dot', weight: 3, fillOpacity: 1 }}
      />
    </>
  );
}

const pinIcon = L.divIcon({
  className: 'map-pin-icon',
  html: '<span class="map-pin"><i class="pi pi-map-marker"></i></span>',
  iconSize: [30, 36],
  iconAnchor: [15, 34],
});

/** Ghim kết quả tìm kiếm. */
export function PlaceMarker({ lat, lon, onClick }) {
  const handlers = useMemo(() => ({ click: onClick }), [onClick]);
  return <Marker position={[lat, lon]} icon={pinIcon} keyboard={false} eventHandlers={handlers} />;
}
