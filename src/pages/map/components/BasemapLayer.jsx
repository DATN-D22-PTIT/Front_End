import { useEffect, useRef } from 'react';
import { useMap } from 'react-leaflet';
import 'maplibre-gl/dist/maplibre-gl.css';

/**
 * Bản đồ nền vector (MapLibre GL) đặt trong Leaflet qua @maplibre/maplibre-gl-leaflet.
 * Style lấy từ service1 (/api/v1/map/style.json) - đã đổi nhãn sang tiếng Việt, bỏ ranh giới
 * hành chính/tranh chấp và ẩn mọi nhãn nền trong vùng Hoàng Sa, Trường Sa.
 * Thư viện được tải động để không làm nặng các trang không dùng bản đồ nền.
 *
 * @param styleUrl  URL tuyệt đối của style; null thì không hiển thị nền
 * @param onError   (err) => void, khi không tải được style/thư viện
 */
export default function BasemapLayer({ styleUrl, onError }) {
  const map = useMap();
  const layerRef = useRef(null);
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
        const layer = maplibreGL({
          style: styleRef.current,
          interactive: false,
          // Chú thích nguồn do trang bản đồ tự thêm từ /map/config, tránh trùng lặp.
          attributionControl: { customAttribution: '' },
          fadeDuration: 0,
          pane: 'tilePane',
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
        layerRef.current = layer;
      })
      .catch((err) => onErrorRef.current?.(err));
    return () => {
      cancelled = true;
      if (layerRef.current) {
        map.removeLayer(layerRef.current);
        layerRef.current = null;
      }
    };
  }, [map, hasStyle]);

  // Đổi sáng/tối: chỉ thay style, giữ nguyên layer.
  useEffect(() => {
    const gl = layerRef.current?.getMaplibreMap();
    if (gl && styleUrl) gl.setStyle(styleUrl);
  }, [styleUrl]);

  return null;
}
