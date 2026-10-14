import { useEffect } from 'react';
import { useMap } from 'react-leaflet';
import { attributionHtml } from '@/constants/mapSources';

/** Thêm chú thích nguồn dữ liệu (html) vào control attribution của Leaflet. */
export default function MapAttributions({ items }) {
  const map = useMap();
  const key = items.map((a) => a.html).join('|');
  useEffect(() => {
    const ctrl = map.attributionControl;
    if (!ctrl) return undefined;
    ctrl.setPrefix(attributionHtml.leaflet());
    items.forEach((a) => ctrl.addAttribution(a.html));
    return () => items.forEach((a) => ctrl.removeAttribution(a.html));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, key]);
  return null;
}
