import { useTranslation } from 'react-i18next';
import L from 'leaflet';
import { Marker } from 'react-leaflet';
import { DEFAULT_SOVEREIGNTY_LABELS } from '@/constants/mapSources';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/** 'Quần đảo Hoàng Sa (TP. Đà Nẵng)' -> tên ở dòng 1, đơn vị quản lý ở dòng 2. */
const icon = (text, kind) => {
  const sea = kind === 'SEA';
  const m = !sea && /^(.*?)\s*(\(.*\))$/.exec(text);
  return L.divIcon({
    className: 'map-label-icon',
    html: sea
      ? `<span class="map-label map-label--sea">${esc(text)}</span>`
      : m
        ? `<span class="map-label">${esc(m[1])}<br/><small>${esc(m[2])}</small></span>`
        : `<span class="map-label">${esc(text)}</span>`,
    iconSize: [0, 0],
  });
};

/**
 * Nhãn chủ quyền biển đảo Việt Nam (Quần đảo Hoàng Sa, Quần đảo Trường Sa, Biển Đông).
 * labels lấy từ /map/config (sovereigntyLabels, chữ `text` do backend trả); nhãn mặc định dùng `textKey`.
 * zoom dùng để ẩn nhãn dưới minZoom.
 */
export default function SovereigntyLabels({ labels = DEFAULT_SOVEREIGNTY_LABELS, zoom, pane }) {
  const { t } = useTranslation('map');
  return labels
    .filter((l) => zoom == null || l.minZoom == null || zoom >= l.minZoom)
    .map((l) => ({ ...l, text: l.text || (l.textKey ? t(l.textKey) : '') }))
    .filter((l) => l.text)
    .map((l) => (
      <Marker
        key={`${l.kind}-${l.lat}-${l.lon}-${l.text}`}
        position={[l.lat, l.lon]}
        icon={icon(l.text, l.kind)}
        interactive={false}
        keyboard={false}
        {...(pane ? { pane } : {})}
      />
    ));
}
