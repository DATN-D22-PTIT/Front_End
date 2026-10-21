import { pointInGeometry } from '@/utils/geo';

/**
 * Tỉnh giao với vùng vẽ tay (ước tính phía client để xem trước; backend tính chính xác bằng $geoIntersects khi lưu).
 * Giao nhau khi: một đỉnh vùng vẽ nằm trong tỉnh, hoặc một đỉnh ranh giới tỉnh nằm trong vùng vẽ, hoặc một cạnh của vùng vẽ cắt
 * cạnh ranh giới tỉnh (vùng vẽ cắt ngang tỉnh mà không chứa đỉnh nào). Lọc nhanh bằng khung bao trước.
 * Kết quả nhớ theo mảng đỉnh (points đổi thì tính lại) để gõ tên kịch bản không phải tính lại.
 */

const cache = new WeakMap();

function pointInRing(lon, lat, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
const segmentsCross = (p1, p2, q1, q2) =>
  cross(p1, p2, q1) * cross(p1, p2, q2) < 0 && cross(q1, q2, p1) * cross(q1, q2, p2) < 0;

const outerRings = (geometry) => {
  if (geometry?.type === 'Polygon') return [geometry.coordinates[0]];
  if (geometry?.type === 'MultiPolygon') return geometry.coordinates.map((p) => p[0]);
  return [];
};

function bbox(rings) {
  const b = [Infinity, Infinity, -Infinity, -Infinity];
  rings.forEach((ring) =>
    ring.forEach(([x, y]) => {
      if (x < b[0]) b[0] = x;
      if (y < b[1]) b[1] = y;
      if (x > b[2]) b[2] = x;
      if (y > b[3]) b[3] = y;
    }),
  );
  return b;
}
const overlaps = (a, b) => a[0] <= b[2] && b[0] <= a[2] && a[1] <= b[3] && b[1] <= a[3];

function intersects(ring, ringBox, geometry) {
  const rings = outerRings(geometry);
  if (!rings.length || !overlaps(ringBox, bbox(rings))) return false;
  if (ring.some(([lon, lat]) => pointInGeometry(lon, lat, geometry))) return true;
  if (rings.some((r) => r.some(([lon, lat]) => pointInRing(lon, lat, ring)))) return true;
  for (let i = 0; i < ring.length; i += 1) {
    const a = ring[i];
    const b = ring[(i + 1) % ring.length];
    for (const r of rings) {
      for (let k = 0; k < r.length - 1; k += 1) if (segmentsCross(a, b, r[k], r[k + 1])) return true;
    }
  }
  return false;
}

/** Mã tỉnh giao với vùng vẽ points [[lat, lon], ...]. */
export function regionsInPolygon(geojson, points) {
  if (!geojson?.features?.length || points.length < 3) return [];
  const hit = cache.get(points);
  if (hit && hit.geojson === geojson) return hit.codes;
  const ring = points.map(([lat, lon]) => [lon, lat]);
  const ringBox = bbox([ring]);
  const codes = geojson.features.filter((f) => intersects(ring, ringBox, f.geometry)).map((f) => f.properties.code);
  cache.set(points, { geojson, codes });
  return codes;
}
