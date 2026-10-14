import { useEffect } from 'react';
import { useMapEvents } from 'react-leaflet';

/** Báo zoom + khung nhìn khi bản đồ di chuyển. */
export default function ViewTracker({ onChange }) {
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
