import { useEffect, useRef } from 'react';
import { useMap } from 'react-leaflet';
import 'maplibre-gl/dist/maplibre-gl.css';
import { MAP_PANES } from '../../constants/mapPanes';
import { basemapBaseStyle, basemapLabelStyle } from '../../utils/basemapStyle';
import './BasemapLayer.css';

const LABELS_PANE_CLASS = 'basemap-labels-pane';

/**
 * Pane MAP_PANES.LABELS cho nhãn bản đồ nền. Tạo trực tiếp (không qua <Pane>) và giữ suốt vòng đời bản đồ, để luôn còn
 * pane khi gỡ lớp MapLibre (maplibre-gl-leaflet gỡ canvas khỏi pane theo tên).
 */
function ensureLabelsPane(map) {
  const { name, zIndex } = MAP_PANES.LABELS;
  if (!map.getPane(name)) {
    const pane = map.createPane(name);
    pane.classList.add(LABELS_PANE_CLASS);
    pane.style.zIndex = String(zIndex);
  }
  return name;
}

/** Một lớp MapLibre GL trong pane cho trước; style gán sau khi tạo để transformStyle áp dụng ngay từ lần tải đầu. */
function addGlLayer(maplibreGL, map, { pane, transformStyle, styleUrl, onErrorRef }) {
  const layer = maplibreGL({
    interactive: false,
    // Chú thích nguồn do trang bản đồ tự thêm một lần từ /map/config, tránh trùng lặp.
    attributionControl: { customAttribution: '' },
    fadeDuration: 0,
    pane,
  });
  layer.addTo(map);
  const gl = layer.getMaplibreMap();
  let styleLoaded = false;
  gl?.on('style.load', () => {
    styleLoaded = true;
  });
  // Style gốc đôi khi tham chiếu icon không có trong sprite: thay bằng ảnh rỗng thay vì cảnh báo.
  gl?.on('styleimagemissing', (e) => {
    if (e?.id && !gl.hasImage(e.id)) gl.addImage(e.id, { width: 1, height: 1, data: new Uint8Array(4) });
  });
  // Có listener thì MapLibre không in lỗi tile lẻ ra console; chỉ báo khi chưa tải được style.
  gl?.on('error', (e) => {
    if (!styleLoaded) onErrorRef.current?.(e?.error || e);
  });
  gl?.setStyle(styleUrl, { transformStyle });
  return { layer, transformStyle };
}

/**
 * Bản đồ nền vector (MapLibre GL) đặt trong Leaflet qua @maplibre/maplibre-gl-leaflet.
 * Style lấy từ service1 (/api/v1/map/style.json) - đã đổi nhãn sang tiếng Việt, bỏ ranh giới
 * hành chính/tranh chấp và ẩn mọi nhãn nền trong vùng Hoàng Sa, Trường Sa.
 * Cùng một style được vẽ bằng 2 lớp MapLibre (chia lớp bằng transformStyle, xem utils/basemapStyle):
 * - nền (đất, nước, đường...) ở tilePane, dưới mọi lớp tô màu;
 * - nhãn (lớp symbol: tên địa danh, đường, biển...) ở pane MAP_PANES.LABELS, trên bản đồ nhiệt / tỉnh / xã / radar để chữ
 *   không bị phủ mờ, dưới vị trí của tôi, mũi tên gió, marker, nhãn chủ quyền và popup.
 * Ô vector được trình duyệt cache (Cache-Control dài) nên lớp nhãn không tải lại; worker MapLibre dùng chung, mỗi lớp
 * chỉ dựng phần dữ liệu cho lớp của nó.
 * Thư viện được tải động để không làm nặng các trang không dùng bản đồ nền.
 *
 * @param styleUrl  URL tuyệt đối của style; null thì không hiển thị nền
 * @param onError   (err) => void, khi không tải được style/thư viện
 */
export default function BasemapLayer({ styleUrl, onError }) {
  const map = useMap();
  const layersRef = useRef([]);
  const styleRef = useRef(styleUrl);
  const onErrorRef = useRef(onError);
  onErrorRef.current = onError;
  styleRef.current = styleUrl;

  const hasStyle = Boolean(styleUrl);
  useEffect(() => {
    if (!hasStyle) return undefined;
    let cancelled = false;
    import('@maplibre/maplibre-gl-leaflet')
      .then(({ maplibreGL }) => {
        if (cancelled) return;
        const styleUrlNow = styleRef.current;
        layersRef.current = [
          addGlLayer(maplibreGL, map, { pane: 'tilePane', transformStyle: basemapBaseStyle, styleUrl: styleUrlNow, onErrorRef }),
          addGlLayer(maplibreGL, map, {
            pane: ensureLabelsPane(map),
            transformStyle: basemapLabelStyle,
            styleUrl: styleUrlNow,
            onErrorRef,
          }),
        ];
      })
      .catch((err) => onErrorRef.current?.(err));
    return () => {
      cancelled = true;
      layersRef.current.forEach(({ layer }) => map.removeLayer(layer));
      layersRef.current = [];
    };
  }, [map, hasStyle]);

  // Đổi sáng/tối: chỉ thay style (diff), giữ nguyên các lớp.
  useEffect(() => {
    if (!styleUrl) return;
    layersRef.current.forEach(({ layer, transformStyle }) => layer.getMaplibreMap()?.setStyle(styleUrl, { transformStyle }));
  }, [styleUrl]);

  return null;
}
