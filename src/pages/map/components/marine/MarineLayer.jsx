import { useTranslation } from 'react-i18next';
import L from 'leaflet';
import { Marker, Tooltip } from 'react-leaflet';
import { MAP_PANES } from '../../constants/mapPanes';
import { ariaLabelOnAdd } from '../../utils/mapView';
import { formatWave, marineIcon, marineMarkerSize, seaStateLabel } from '../../utils/marine';
import './MarineLayer.css';

/**
 * Lớp sóng biển (Open-Meteo Marine): điểm ngoài khơi của các tỉnh ven biển và điểm biển xa (gồm Hoàng Sa, Trường Sa),
 * tô màu theo độ cao sóng, mũi tên chỉ hướng sóng đi, viền màu khi có cảnh báo biển động. Rê chuột / chạm: tên + sóng;
 * bấm (hoặc Tab + Enter): popup chuỗi 72 giờ.
 *
 * @param points    useMarinePoints().points
 * @param theme     'light' | 'dark' (tạo lại biểu tượng khi đổi, màu thiếu số liệu theo token)
 * @param onSelect  (point, latlng) => void
 */
export default function MarineLayer({ points, zoom, theme, onSelect }) {
  const { t } = useTranslation('map');
  const size = marineMarkerSize(zoom);
  return points.map((p) => {
    const name = p.name || p.id;
    const state = seaStateLabel(p.seaState);
    const label = t('marine.markerTitle', { name, wave: formatWave(p.waveHeight) });
    return (
      <Marker
        key={`${p.id}|${label}`}
        position={[p.lat, p.lon]}
        icon={marineIcon(p, size, theme)}
        pane={MAP_PANES.MARINE.name}
        riseOnHover
        eventHandlers={{
          add: ariaLabelOnAdd(label),
          click: (e) => {
            L.DomEvent.stopPropagation(e);
            onSelect(p, L.latLng(p.lat, p.lon));
          },
        }}
      >
        <Tooltip direction="top" offset={[0, -size / 2]} className="province-tooltip">
          <b>{name}</b>
          <br />
          {t('marine.wave')}: {formatWave(p.waveHeight)}
          {state ? ` · ${state}` : ''}
        </Tooltip>
      </Marker>
    );
  });
}
