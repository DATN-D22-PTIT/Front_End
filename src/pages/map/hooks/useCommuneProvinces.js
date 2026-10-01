import { useMemo } from 'react';
import L from 'leaflet';
import { MAX_COMMUNE_PROVINCES } from '../constants/mapConfig';
import { bboxBounds } from '../utils/mapView';

/**
 * Tỉnh cần hiển thị lớp xã: các tỉnh trong khung nhìn khi zoom >= communeMinZoom
 * (tối đa MAX_COMMUNE_PROVINCES tỉnh gần tâm nhất), cộng tỉnh đang chọn (zoom >= 7).
 */
export function useCommuneProvinces({ geojson, zoom, communeMinZoom, bounds, selectedProvince }) {
  const provinceBoxes = useMemo(
    () =>
      (geojson?.features || []).map((f) => ({
        code: f.properties.code,
        bounds: bboxBounds(f.properties.bbox) || L.geoJSON(f).getBounds(),
      })),
    [geojson],
  );

  const key = useMemo(() => {
    const codes = [];
    if (zoom >= communeMinZoom && bounds) {
      const center = bounds.getCenter();
      provinceBoxes
        .filter((b) => b.bounds.intersects(bounds))
        .sort((a, b) => a.bounds.getCenter().distanceTo(center) - b.bounds.getCenter().distanceTo(center))
        .slice(0, MAX_COMMUNE_PROVINCES)
        .forEach((b) => codes.push(b.code));
    }
    if (selectedProvince && zoom >= 7 && !codes.includes(selectedProvince)) codes.push(selectedProvince);
    return codes.sort().join(',');
  }, [zoom, communeMinZoom, bounds, provinceBoxes, selectedProvince]);

  // Chuỗi mã làm khóa ổn định: chỉ tạo mảng mới khi tập tỉnh thực sự đổi.
  return useMemo(() => (key ? key.split(',') : []), [key]);
}
