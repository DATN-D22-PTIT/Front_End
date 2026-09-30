import L from 'leaflet';

// Khung nhìn bao cả đất liền, Quần đảo Hoàng Sa và Quần đảo Trường Sa.
export const VIETNAM_BOUNDS = [
  [6.5, 102.0],
  [23.5, 117.8],
];

/** Số tỉnh tối đa được tải lớp xã cùng lúc (theo khung nhìn). */
export const MAX_COMMUNE_PROVINCES = 6;

/** bbox [minLon, minLat, maxLon, maxLat] -> L.LatLngBounds */
export const bboxBounds = (b) =>
  Array.isArray(b) && b.length === 4 && b.every(Number.isFinite)
    ? L.latLngBounds([
        [b[1], b[0]],
        [b[3], b[2]],
      ])
    : null;

export const isRainViewer = (a) => /rainviewer/i.test(`${a.name} ${a.html}`);

/** Chạy fn khi bản đồ bay xong (moveend), có hạn chót để không bị treo nếu không có chuyển động. */
export function afterMove(map, fn, timeout = 1600) {
  let done = false;
  const run = () => {
    if (done) return;
    done = true;
    map?.off('moveend', run);
    fn();
  };
  map?.once('moveend', run);
  setTimeout(run, timeout);
}
