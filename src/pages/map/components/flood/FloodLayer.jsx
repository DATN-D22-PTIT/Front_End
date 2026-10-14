import { useTranslation } from 'react-i18next';
import L from 'leaflet';
import { Marker, Tooltip } from 'react-leaflet';
import { MAP_PANES } from '../../constants/mapPanes';
import { floodIcon, floodLevelLabel, floodMarkerSize, formatDischarge, peakAbove } from '../../utils/flood';
import { ariaLabelOnAdd } from '../../utils/mapView';
import './FloodLayer.css';

/**
 * Lớp lũ sông (GloFAS): trạm trên các sông chính, tô màu theo mức hôm nay (tương đối so với khí hậu 3 năm), viền màu khi
 * đỉnh dự báo lên mức cao hơn. Rê chuột / chạm: tên + lưu lượng + mức; bấm (hoặc Tab + Enter): popup lưu lượng so với ngưỡng.
 *
 * @param stations  useFloodStations().stations
 * @param onSelect  (station, latlng) => void
 */
export default function FloodLayer({ stations, zoom, onSelect }) {
  const { t } = useTranslation('map');
  const size = floodMarkerSize(zoom);
  return stations.map((s) => {
    const discharge = formatDischarge(s.today?.discharge);
    const level = floodLevelLabel(s.level);
    const label = t('flood.markerTitle', { name: s.name || s.id, discharge, level });
    return (
      <Marker
        key={`${s.id}|${label}`}
        position={[s.lat, s.lon]}
        icon={floodIcon(s, size)}
        pane={MAP_PANES.FLOODS.name}
        riseOnHover
        eventHandlers={{
          add: ariaLabelOnAdd(label),
          click: (e) => {
            L.DomEvent.stopPropagation(e);
            onSelect(s, L.latLng(s.lat, s.lon));
          },
        }}
      >
        <Tooltip direction="top" offset={[0, -size / 2]} className="province-tooltip">
          <b>{s.name || s.id}</b>
          {s.river && <span className="map-flood-tip__river"> · {t('flood.river', { name: s.river })}</span>}
          <br />
          {discharge}
          {level ? ` · ${level}` : ''}
          {peakAbove(s) && (
            <>
              <br />
              {t('flood.peakShort', { level: floodLevelLabel(s.peak.level) })}
            </>
          )}
        </Tooltip>
      </Marker>
    );
  });
}
