import L from 'leaflet';

/**
 * Vị trí popup so với điểm neo: đặt phía trên nếu đủ chỗ dưới thanh tìm kiếm, không thì lật xuống dưới;
 * maxHeight giới hạn theo khoảng trống để tiêu đề không bao giờ bị thanh tìm kiếm / mép bản đồ che.
 */
export function popupPlacement(map, latlng) {
  const fallback = { flip: false, maxHeight: undefined, padTop: [16, 136] };
  if (!map || !latlng) return fallback;
  try {
    const size = map.getSize();
    const pt = map.latLngToContainerPoint(latlng);
    const mapRect = map.getContainer().getBoundingClientRect();
    const search = document.querySelector('.map-search')?.getBoundingClientRect();
    const top = search ? Math.max(16, Math.round(search.bottom - mapRect.top) + 14) : 16;
    const bottom = 36; // dải chú thích nguồn
    const above = pt.y - top - 24;
    const below = size.y - pt.y - bottom - 24;
    // Zoom nhỏ: maxBounds giữ gần như cả khung nên không kéo bản đồ được -> lật / giới hạn chiều cao.
    // Zoom lớn: để autoPan kéo bản đồ (padding dưới thanh tìm kiếm), không cần giới hạn.
    if (map.getZoom() >= 7) return { flip: false, maxHeight: undefined, padTop: [16, top] };
    const flip = above < 300 && below > above;
    return { flip, maxHeight: Math.max(160, Math.floor(flip ? below : above)), padTop: [16, top] };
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
  });
}
