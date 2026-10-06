/**
 * Tách style MapLibre của bản đồ nền (đã vá ở service1: tên tiếng Việt, bỏ ranh giới, ẩn nhãn trong vùng Hoàng Sa /
 * Trường Sa...) thành 2 phần vẽ ở 2 pane Leaflet khác nhau. Dùng làm `transformStyle` của `setStyle` nên mọi bộ lọc,
 * sources, glyphs, sprite của service1 giữ nguyên; chỉ chọn lớp.
 */

const isSymbol = (layer) => layer.type === 'symbol';

/** Giữ các lớp đã chọn và chỉ những source mà chúng dùng (source không dùng thì không cần khai báo). */
function withLayers(style, layers) {
  const used = new Set(layers.map((l) => l.source).filter(Boolean));
  const sources = Object.fromEntries(Object.entries(style.sources || {}).filter(([id]) => used.has(id)));
  return { ...style, sources, layers };
}

/** Phần nền (đất, nước, đường, địa hình...): mọi lớp trừ lớp chữ / biểu tượng (symbol). */
export const basemapBaseStyle = (_previous, next) => withLayers(next, (next.layers || []).filter((l) => !isSymbol(l)));

/** Phần nhãn: chỉ các lớp symbol (tên địa danh, đường, biển, biểu tượng), không có lớp nền nên canvas trong suốt. */
export const basemapLabelStyle = (_previous, next) => withLayers(next, (next.layers || []).filter(isSymbol));
