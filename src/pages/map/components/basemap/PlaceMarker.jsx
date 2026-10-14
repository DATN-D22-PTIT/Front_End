import { useMemo } from 'react';
import L from 'leaflet';
import { Marker } from 'react-leaflet';

const pinIcon = L.divIcon({
  className: 'map-pin-icon',
  html: '<span class="map-pin"><i class="pi pi-map-marker"></i></span>',
  iconSize: [30, 36],
  iconAnchor: [15, 34],
});

/** Ghim kết quả tìm kiếm. */
export default function PlaceMarker({ lat, lon, onClick }) {
  const handlers = useMemo(() => ({ click: onClick }), [onClick]);
  return <Marker position={[lat, lon]} icon={pinIcon} keyboard={false} eventHandlers={handlers} />;
}
