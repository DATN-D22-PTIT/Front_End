import { useEffect, useMemo, useRef, useState } from 'react';
import { ImageOverlay } from 'react-leaflet';
import { MAP_PANES } from '../../constants/mapPanes';
import { VIETNAM_BOUNDS } from '../../utils/mapView';
import { heatmapSignature, renderHeatmap } from '../../utils/heatmap';

/**
 * Bản đồ nhiệt (UC1.5): ảnh nội suy từ giá trị lưới thời tiết, tô theo thang màu của lớp, cắt theo ranh giới 34 tỉnh
 * (gồm Hoàng Sa, Trường Sa), đặt bằng L.ImageOverlay phủ VIETNAM_BOUNDS trong pane riêng dưới pane ranh giới tỉnh.
 * Chỉ vẽ lại khi dữ liệu / lớp / theme đổi (cùng dữ liệu của lần tải lại định kỳ thì giữ ảnh cũ); phần tính chia nhỏ theo
 * thời gian rảnh của trình duyệt (utils/heatmap). Ảnh cũ được giữ tới khi ảnh mới xong để bản đồ không nhấp nháy.
 *
 * @param grid           dữ liệu GET /map/weather/grid ({ layer, observedAt, points }) hoặc null
 * @param layer          cấu hình của lớp grid.layer (stops: thang màu như chú giải)
 * @param geojson        ranh giới tỉnh (FeatureCollection) làm mặt nạ cắt
 * @param theme          'light' | 'dark': đổi thì vẽ lại
 * @param visible        false: giữ ảnh đã vẽ nhưng không hiển thị (vd. đang xem mức xã)
 * @param opacity        độ đậm của ảnh (theo zoom / bản đồ nền)
 * @param onReadyChange  (ready: boolean) => void: đã có ảnh để hiển thị hay chưa (trang giảm tô màu lớp tỉnh khi có)
 */
export default function HeatmapLayer({ grid, layer, geojson, theme, visible, opacity, onReadyChange }) {
  const [url, setUrl] = useState(null);
  const signature = useMemo(() => heatmapSignature(grid, layer), [grid, layer]);
  const onReadyRef = useRef(onReadyChange);
  onReadyRef.current = onReadyChange;

  useEffect(() => {
    if (!signature || !geojson) {
      setUrl(null);
      return undefined;
    }
    let active = true;
    const job = renderHeatmap({ points: grid.points, layer, geojson, bounds: VIETNAM_BOUNDS });
    job.promise
      .then((blob) => active && blob && setUrl(URL.createObjectURL(blob)))
      .catch(() => active && setUrl(null));
    return () => {
      active = false;
      job.cancel();
    };
    // signature thay cho grid / layer: lần tải lại định kỳ trả cùng dữ liệu thì không vẽ lại
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature, geojson, theme]);

  // Ảnh mới thay ảnh cũ / rời trang: thu hồi object URL cũ (ảnh đang hiển thị không bị ảnh hưởng).
  useEffect(() => () => url && URL.revokeObjectURL(url), [url]);

  useEffect(() => {
    onReadyRef.current?.(Boolean(url));
  }, [url]);
  useEffect(() => () => onReadyRef.current?.(false), []);

  if (!visible || !url) return null;
  return <ImageOverlay url={url} bounds={VIETNAM_BOUNDS} opacity={opacity} pane={MAP_PANES.HEATMAP.name} />;
}
