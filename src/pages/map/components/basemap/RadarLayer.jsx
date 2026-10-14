import { TileLayer } from 'react-leaflet';
import { MAP_PANES } from '../../constants/mapPanes';

/** Lớp radar mưa RainViewer (tile PNG, phóng to quá maxNativeZoom thì kéo giãn). */
export default function RadarLayer({ url, radar, withAttribution = true }) {
  if (!url) return null;
  return (
    <TileLayer
      key={url}
      url={url}
      pane={MAP_PANES.RADAR.name}
      opacity={radar.opacity ?? 0.6}
      maxNativeZoom={radar.maxNativeZoom ?? 7}
      maxZoom={18}
      tileSize={256}
      attribution={withAttribution ? radar.attribution : undefined}
      zIndex={1}
    />
  );
}
