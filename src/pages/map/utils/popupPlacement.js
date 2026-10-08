import L from 'leaflet';

// Bảng nổi nằm trên pane popup: popup không được chui xuống dưới các bảng này nếu chúng trùng phạm vi ngang của popup.
// Nửa trên: ô tìm kiếm, trạng thái (màn rộng), thanh công cụ, dải chip lớp và thanh thời gian (màn hẹp);
// nửa dưới: thanh thời gian (màn rộng), chú giải, nút điều khiển.
const UPPER_FLOATS = ['.map-search', '.map-status', '.map-mobile-tools', '.map-layer-strip', '.map-timeline'];
const LOWER_FLOATS = ['.map-timeline', '.map-legend', '.map-controls'];

/**
 * Vị trí popup so với điểm neo: đặt phía trên nếu đủ chỗ dưới các bảng nổi phía trên, không thì lật xuống dưới;
 * maxHeight giới hạn theo khoảng trống để tiêu đề không bao giờ bị bảng nổi / mép bản đồ che.
 * width: bề rộng popup (px) để xét bảng nổi có trùng phạm vi ngang không.
 */
export function popupPlacement(map, latlng, width = 320) {
  const fallback = { flip: false, maxHeight: undefined, padTop: [16, 136] };
  if (!map || !latlng) return fallback;
  try {
    const size = map.getSize();
    const pt = map.latLngToContainerPoint(latlng);
    const mapRect = map.getContainer().getBoundingClientRect();
    const x = mapRect.left + pt.x;
    const overlaps = (r) => r.right > x - width / 2 && r.left < x + width / 2;
    const rects = (sels) => sels.map((sel) => document.querySelector(sel)?.getBoundingClientRect()).filter((r) => r && r.height > 0);
    const topBar = rects(UPPER_FLOATS)
      .filter((r) => r.top - mapRect.top < mapRect.height / 2 && overlaps(r))
      .reduce((max, r) => Math.max(max, r.bottom), 0);
    const top = topBar ? Math.max(16, Math.round(topBar - mapRect.top) + 14) : 16;
    // Màn rộng: cột trái (bảng Lớp dữ liệu, bảng "Cảnh báo | Địa điểm của tôi") - autoPan chừa sang phải cột này.
    // Màn hẹp cột không tạo khung (rộng 0) nên giữ lề 16px.
    const dock = document.querySelector('.map-left')?.getBoundingClientRect();
    const left = dock?.width > 0 ? Math.max(16, Math.round(dock.right - mapRect.left) + 12) : 16;
    // Dải chú thích nguồn (36 px) + các bảng nổi ở nửa dưới trùng phạm vi ngang của popup.
    const lowTop = rects(LOWER_FLOATS)
      .filter((r) => r.top - mapRect.top >= mapRect.height / 2 && overlaps(r))
      .reduce((min, r) => Math.min(min, r.top), Number.POSITIVE_INFINITY);
    const bottom = Number.isFinite(lowTop) ? Math.max(36, Math.round(mapRect.bottom - lowTop) + 8) : 36;
    const padBottom = [16, Math.max(40, bottom)];
    const above = pt.y - top - 24;
    const below = size.y - pt.y - bottom - 24;
    // Zoom nhỏ: maxBounds giữ gần như cả khung nên không kéo bản đồ được -> lật / giới hạn chiều cao.
    // Zoom lớn: để autoPan kéo bản đồ (padding dưới thanh tìm kiếm), không cần giới hạn.
    if (map.getZoom() >= 7) return { flip: false, maxHeight: undefined, padTop: [left, top], padBottom };
    const flip = above < 300 && below > above;
    return { flip, maxHeight: Math.max(160, Math.floor(flip ? below : above)), padTop: [left, top], padBottom };
  } catch {
    return fallback;
  }
}

/** Đặt popup (đã mở) ngay dưới điểm neo: offset = chiều cao khung nội dung + khoảng cách mũi nhọn. */
export function flipBelow(popupLayer, gap, tries = 20) {
  requestAnimationFrame(() => {
    const el = popupLayer.getElement?.();
    const wrapper = el?.querySelector('.leaflet-popup-content-wrapper');
    const h = wrapper?.offsetHeight || 0;
    if (!popupLayer.isOpen?.() || h < 40) {
      if (tries > 0) flipBelow(popupLayer, gap, tries - 1);
      return;
    }
    popupLayer.options.offset = L.point(0, h + gap);
    popupLayer.options.autoPan = true;
    popupLayer.update();
    // update() mới áp maxHeight (nội dung dài thành cuộn): đo lại, chiều cao đổi thì đặt lại offset cho sát điểm neo.
    requestAnimationFrame(() => {
      const h2 = wrapper.offsetHeight || 0;
      if (popupLayer.isOpen?.() && h2 >= 40 && Math.abs(h2 - h) > 1) {
        popupLayer.options.offset = L.point(0, h2 + gap);
        popupLayer.update();
      }
    });
  });
}
