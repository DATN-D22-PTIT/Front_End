/** Tiện ích hình học đơn giản trên tọa độ [lon, lat] (không cần thư viện). */

function inRing(lon, lat, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

function inPolygon(lon, lat, rings) {
  if (!inRing(lon, lat, rings[0])) return false;
  return !rings.slice(1).some((hole) => inRing(lon, lat, hole));
}

export function pointInGeometry(lon, lat, geometry) {
  if (geometry.type === 'Polygon') return inPolygon(lon, lat, geometry.coordinates);
  if (geometry.type === 'MultiPolygon') return geometry.coordinates.some((p) => inPolygon(lon, lat, p));
  return false;
}

/** Tìm tỉnh chứa tọa độ (dùng cho GPS - UC2.1). */
export function findFeatureAt(geojson, lat, lon) {
  return geojson?.features.find((f) => pointInGeometry(lon, lat, f.geometry)) || null;
}

/** Diện tích (km²) của đa giác [[lat, lon], ...] - phép chiếu phẳng quanh vĩ độ trung bình, đủ cho vùng vẽ nhỏ. */
export function polygonAreaKm2(latlngs) {
  if (latlngs.length < 3) return 0;
  const meanLat = (latlngs.reduce((s, p) => s + p[0], 0) / latlngs.length) * (Math.PI / 180);
  const kx = 111.32 * Math.cos(meanLat);
  const ky = 110.574;
  let sum = 0;
  for (let i = 0; i < latlngs.length; i++) {
    const [lat1, lon1] = latlngs[i];
    const [lat2, lon2] = latlngs[(i + 1) % latlngs.length];
    sum += lon1 * kx * (lat2 * ky) - lon2 * kx * (lat1 * ky);
  }
  return Math.abs(sum) / 2;
}

/** Các tỉnh bị ảnh hưởng bởi vùng vẽ: tâm tỉnh nằm trong vùng, hoặc vùng nằm trong tỉnh. */
export function provincesInPolygon(geojson, provinces, latlngs) {
  if (!geojson || latlngs.length < 3) return [];
  const ring = latlngs.map(([lat, lon]) => [lon, lat]);
  const hit = new Set();
  for (const p of provinces) {
    if (inRing(p.lon, p.lat, ring)) hit.add(p.code);
  }
  for (const [lat, lon] of latlngs) {
    const f = findFeatureAt(geojson, lat, lon);
    if (f) hit.add(f.properties.code);
  }
  return provinces.filter((p) => hit.has(p.code));
}
