import { useEffect } from 'react';
import L from 'leaflet';
import { useMap } from 'react-leaflet';
import { STORM_BOUNDS } from '../../constants/storm';
import { stormsBounds } from '../../utils/storm';
import StormTrack from './StormTrack';
import './StormLayer.css';

/**
 * Khung kéo nới để chứa thêm `extra` nhưng giữ nguyên TÂM của khung gốc: khi khung nhìn rộng hơn khung kéo (xem toàn
 * quốc trên màn rộng), Leaflet đặt bản đồ vào giữa khung kéo - nới lệch một phía sẽ đẩy Việt Nam sang một bên.
 */
function extendAroundCenter(base, extra, pad) {
  // Vĩ độ tính đối xứng theo trục y Mercator (Leaflet căn giữa theo tọa độ chiếu), kinh độ đối xứng trực tiếp.
  const toY = (lat) => Math.log(Math.tan(Math.PI / 4 + (Math.max(-85, Math.min(85, lat)) * Math.PI) / 360));
  const toLat = (y) => (Math.atan(Math.exp(y)) * 360) / Math.PI - 90;
  const cy = (toY(base.getSouth()) + toY(base.getNorth())) / 2;
  const cx = (base.getWest() + base.getEast()) / 2;
  const halfY = Math.max(cy - toY(base.getSouth()), cy - toY(extra.getSouth() - pad), toY(extra.getNorth() + pad) - cy);
  const halfX = Math.max(cx - base.getWest(), cx - (extra.getWest() - pad), extra.getEast() + pad - cx);
  return L.latLngBounds([toLat(cy - halfY), cx - halfX], [toLat(cy + halfY), cx + halfX]);
}

/**
 * Lớp bão / ATNĐ (GDACS): mỗi cơn bão một StormTrack. Khi có bão, nới khung kéo bản đồ (maxBounds của /map/config, giữ
 * nguyên tâm) để kéo xem được cả đường đi ngoài khung Việt Nam (vd. phía đông Philippines); tắt lớp / hết bão thì trả lại
 * khung cũ.
 *
 * @param storms      danh sách đã chuẩn hóa (useStorms().storms)
 * @param maxBounds   khung kéo gốc [[nam, tây], [bắc, đông]]
 * @param onSelect    (storm, latlng) => void
 */
export default function StormLayer({ storms, maxBounds, zoom, prefs, onSelect }) {
  const map = useMap();

  useEffect(() => {
    if (!Array.isArray(maxBounds)) return;
    const base = L.latLngBounds(maxBounds);
    const extra = storms.length ? stormsBounds(storms) : null;
    // Khi rời trang, MapContainer tự tháo map; không gọi setMaxBounds trong cleanup.
    map.setMaxBounds(extra ? extendAroundCenter(base, extra, STORM_BOUNDS.PAD_DEGREES) : base);
  }, [map, storms, maxBounds]);

  return storms.map((s) => <StormTrack key={s.id} storm={s} zoom={zoom} prefs={prefs} onSelect={onSelect} />);
}
