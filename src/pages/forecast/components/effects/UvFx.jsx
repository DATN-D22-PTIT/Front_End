import { uvFx } from '../../utils/metricFx';

/**
 * Hiệu ứng UV: mặt trời màu theo mức UV (color = token của UV_LEVELS), tia dài hơn, nhiều hơn và quay nhanh hơn khi
 * UV cao; ban đêm hiện trăng và sao lấp lánh.
 */
export default function UvFx({ uv, isDay, color }) {
  const fx = uvFx(uv, isDay);
  if (!fx) return null;
  if (fx.night) {
    return (
      <span className="mfx-uv">
        <i className="pi pi-moon mfx-uv__moon" />
        {fx.stars.map((s, i) => (
          <span
            key={i}
            className="mfx-uv__star"
            style={{ left: `${s.x}%`, top: `${s.y}%`, '--size': `${s.size}px`, animationDelay: `${s.delay}s` }}
          />
        ))}
      </span>
    );
  }
  return (
    <span className="mfx-uv" style={{ '--sun': color, '--glow': fx.glow, '--spin': `${fx.spinSec}s` }}>
      <span className="mfx-uv__glow" />
      <svg className="mfx-uv__sun" viewBox="-50 -50 100 100">
        {fx.rays.map((r) => (
          <line key={r.angle} x1="0" y1="-20" x2="0" y2={-20 - r.length} transform={`rotate(${r.angle})`} />
        ))}
        <circle r="15" />
      </svg>
    </span>
  );
}
