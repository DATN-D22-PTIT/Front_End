import { windFx } from '../../utils/metricFx';

/** Hiệu ứng gió: vệt gió bay theo hướng gió thổi tới; gió càng mạnh vệt càng nhiều, dài và nhanh. */
export default function WindFx({ speed, degrees }) {
  const fx = windFx(speed, degrees);
  if (!fx) return null;
  return (
    <span className="mfx-wind" style={{ '--angle': `${fx.angle}deg`, '--travel': `${fx.travel}px` }}>
      {fx.streaks.map((s, i) => (
        <span
          key={i}
          className="mfx-wind__streak"
          style={{
            left: `${s.x}%`,
            top: `${s.y}%`,
            '--len': `${s.length}px`,
            '--o': s.opacity,
            animationDuration: `${s.duration}s`,
            animationDelay: `${s.delay}s`,
          }}
        />
      ))}
    </span>
  );
}
