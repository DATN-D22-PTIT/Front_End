import L from 'leaflet';

export { VIETNAM_BOUNDS } from '@/constants/mapSources';

/** bbox [minLon, minLat, maxLon, maxLat] -> L.LatLngBounds */
export const bboxBounds = (b) =>
  Array.isArray(b) && b.length === 4 && b.every(Number.isFinite)
    ? L.latLngBounds([
        [b[1], b[0]],
        [b[3], b[2]],
      ])
    : null;

export const isRainViewer = (a) => /rainviewer/i.test(`${a.name} ${a.html}`);

/**
 * Handler sự kiện `add` của marker divIcon: gán tên cho trình đọc màn hình (Leaflet chỉ gán alt cho icon ảnh; dùng thay
 * cho `title` khi marker đã có tooltip Leaflet, tránh hiện 2 tooltip). Đổi nhãn thì đổi key để tạo lại marker.
 */
export const ariaLabelOnAdd = (label) => (e) => e.target.getElement()?.setAttribute('aria-label', label);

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
