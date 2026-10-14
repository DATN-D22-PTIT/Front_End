import { Circle, CircleMarker } from 'react-leaflet';
import { MAP_PANES } from '../../constants/mapPanes';

/** Chấm vị trí của tôi + vòng tròn sai số (mét). */
export default function LocationMarker({ lat, lon, accuracy }) {
  return (
    <>
      {accuracy > 0 && (
        <Circle
          center={[lat, lon]}
          radius={Math.min(accuracy, 50000)}
          pane={MAP_PANES.MARKS.name}
          interactive={false}
          pathOptions={{ className: 'map-accuracy', weight: 1 }}
        />
      )}
      <CircleMarker
        center={[lat, lon]}
        radius={7}
        pane={MAP_PANES.MARKS.name}
        interactive={false}
        pathOptions={{ className: 'map-me-dot', weight: 3, fillOpacity: 1 }}
      />
    </>
  );
}
