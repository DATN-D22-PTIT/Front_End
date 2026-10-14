import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import L from 'leaflet';
import { CircleMarker, GeoJSON, Marker, Polyline, Tooltip } from 'react-leaflet';
import { formatDayTime } from '@/utils/format';
import { MAP_PANES } from '../../constants/mapPanes';
import { STORM_MARKER } from '../../constants/storm';
import { categoryLabel, categoryTone, splitTrack, stormIcon, stormWindText } from '../../utils/storm';

// Màu / nét qua lớp CSS (StormLayer.css, token --storm-*): đổi sáng / tối không cần vẽ lại.
const CONE_STYLE = { className: 'map-storm-cone', weight: 1.5 };
const PAST_STYLE = { className: 'map-storm-track', weight: 2.5 };
const FORECAST_STYLE = { className: 'map-storm-track map-storm-track--forecast', weight: 2.5 };

/**
 * Một cơn bão: vùng ảnh hưởng (nón, pane STORM_CONE), đường đi đã qua (nét liền) và dự báo (nét đứt), các điểm tô theo cấp
 * (rê chuột / chạm: thời điểm, cấp, gió), biểu tượng vị trí hiện tại kèm tên (pane STORM_TRACK). Bấm điểm hoặc biểu tượng
 * để mở popup bão.
 *
 * @param onSelect  (storm, latlng) => void
 */
export default function StormTrack({ storm, zoom, prefs, onSelect }) {
  const { t } = useTranslation('map');
  const { past, forecast } = useMemo(() => splitTrack(storm), [storm]);
  const radius = zoom >= STORM_MARKER.ZOOMED_FROM ? STORM_MARKER.POINT_RADIUS_ZOOMED : STORM_MARKER.POINT_RADIUS;
  const pos = storm.position;
  const select = (lat, lon) => (e) => {
    L.DomEvent.stopPropagation(e);
    onSelect(storm, L.latLng(lat, lon));
  };
  const title = t('storm.markerTitle', { name: storm.name || t('storm.unnamed'), category: categoryLabel(pos.category || storm.category) });
  const coneKey = useMemo(() => JSON.stringify(storm.cone || null).length, [storm.cone]);

  return (
    <>
      {storm.cone && (
        <GeoJSON
          key={`cone-${storm.id}-${storm.updatedAt}-${coneKey}`}
          data={storm.cone}
          pane={MAP_PANES.STORM_CONE.name}
          interactive={false}
          style={CONE_STYLE}
        />
      )}
      {past.length > 1 && (
        <Polyline positions={past} pane={MAP_PANES.STORM_TRACK.name} interactive={false} pathOptions={PAST_STYLE} />
      )}
      {forecast.length > 1 && (
        <Polyline positions={forecast} pane={MAP_PANES.STORM_TRACK.name} interactive={false} pathOptions={FORECAST_STYLE} />
      )}
      {storm.track.map((p, i) => {
        const tone = categoryTone(p.category);
        return (
          <CircleMarker
            key={`${storm.id}-${p.time || i}-${tone}-${p.forecast ? 'f' : 'p'}`}
            center={[p.lat, p.lon]}
            radius={radius}
            pane={MAP_PANES.STORM_TRACK.name}
            pathOptions={{ className: `map-storm-pt map-storm-c--${tone}${p.forecast ? ' map-storm-pt--forecast' : ''}`, weight: 1.5 }}
            eventHandlers={{ click: select(p.lat, p.lon) }}
          >
            <Tooltip direction="top" offset={[0, -4]} className="province-tooltip">
              <b>{formatDayTime(p.at)}</b>
              {p.forecast && <span className="map-storm-tip__tag">{t('storm.forecastTag')}</span>}
              <br />
              {categoryLabel(p.category)} · {stormWindText(p.windKmh, prefs)}
            </Tooltip>
          </CircleMarker>
        );
      })}
      <Marker
        // title/alt chỉ gán khi tạo marker: đổi ngôn ngữ / tên / cấp thì tạo lại
        key={`pos-${storm.id}-${title}`}
        position={[pos.lat, pos.lon]}
        icon={stormIcon(storm)}
        pane={MAP_PANES.STORM_TRACK.name}
        title={title}
        alt={title}
        riseOnHover
        eventHandlers={{ click: select(pos.lat, pos.lon) }}
      />
    </>
  );
}
