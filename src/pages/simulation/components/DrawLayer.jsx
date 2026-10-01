import { useEffect } from 'react';
import { CircleMarker, Polygon, Polyline, useMap, useMapEvents } from 'react-leaflet';
import { cssVar } from '@/utils/dom';

// Bản đồ vẽ bằng canvas nên không hiểu var(--x): đọc giá trị màu thật.
const brandColor = () => cssVar('--brand', '#0f9688');
const vertexFill = () => cssVar('--map-vertex-fill', '#ffffff');
const samePoint = (a, b) => a && b && Math.abs(a[0] - b[0]) < 1e-6 && Math.abs(a[1] - b[1]) < 1e-6;

/**
 * Vẽ vùng tùy chỉnh trên bản đồ (UC3.6): bấm để thêm đỉnh, bấm đúp hoặc nút "Hoàn tất" để đóng vùng.
 * points: [[lat, lon], ...]
 */
export default function DrawLayer({ drawing, points, closed, onAddPoint, onFinish }) {
  const map = useMap();

  // Tắt phóng to khi bấm đúp trong lúc vẽ.
  useEffect(() => {
    if (drawing) map.doubleClickZoom.disable();
    else map.doubleClickZoom.enable();
    return () => map.doubleClickZoom.enable();
  }, [drawing, map]);

  useMapEvents({
    click: (e) => {
      const p = [e.latlng.lat, e.latlng.lng];
      if (drawing && !samePoint(p, points[points.length - 1])) onAddPoint(p);
    },
    dblclick: () => {
      if (drawing && points.length >= 3) onFinish();
    },
  });

  if (points.length === 0) return null;
  const color = brandColor();
  const fill = vertexFill();
  const style = { color, weight: 2.5, fillColor: color, fillOpacity: 0.2 };

  return (
    <>
      {closed ? <Polygon positions={points} pathOptions={style} /> : <Polyline positions={points} pathOptions={{ ...style, dashArray: '6 6' }} />}
      {!closed &&
        points.map((p, i) => (
          <CircleMarker key={i} center={p} radius={4} pathOptions={{ color, fillColor: fill, fillOpacity: 1, weight: 2 }} />
        ))}
    </>
  );
}
