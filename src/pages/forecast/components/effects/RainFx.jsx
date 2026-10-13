import { rainFx } from '../../utils/metricFx';

/**
 * Hiệu ứng mưa theo cường độ (level = rainLevelOf): mưa càng to hạt càng dày, dài, rơi nhanh và có nước bắn; hạt
 * nghiêng theo gió; mây trôi phía sau đậm theo lượng mây.
 */
export default function RainFx({ level, cloudCover, windSpeed, windDegrees }) {
  const fx = rainFx(level, cloudCover, windSpeed, windDegrees);
  if (!fx) return null;
  return (
    <span className="mfx-rain" style={{ '--slant': `${fx.slant}deg` }}>
      {fx.clouds.map((c, i) => (
        <span
          key={`c${i}`}
          className="mfx-rain__cloud"
          style={{
            left: `${c.x}%`,
            top: `${c.y}%`,
            width: `${c.width}px`,
            '--o': c.opacity,
            animationDuration: `${c.duration}s`,
            animationDelay: `${c.delay}s`,
          }}
        />
      ))}
      {fx.drops.map((d, i) => (
        <span
          key={`d${i}`}
          className="mfx-rain__drop"
          style={{
            left: `${d.x}%`,
            '--y': `${d.offset}%`,
            '--len': `${d.length}px`,
            '--o': d.opacity,
            animationDuration: `${d.duration}s`,
            animationDelay: `${d.delay}s`,
          }}
        />
      ))}
      {fx.splashes.map((s, i) => (
        <span
          key={`s${i}`}
          className="mfx-rain__splash"
          style={{ left: `${s.x}%`, animationDuration: `${s.duration}s`, animationDelay: `${s.delay}s` }}
        />
      ))}
    </span>
  );
}
