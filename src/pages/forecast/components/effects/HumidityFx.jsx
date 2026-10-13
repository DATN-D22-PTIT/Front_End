import { WAVE_PATH } from '../../constants/metricFx';
import { humidityFx } from '../../utils/metricFx';

/** Hiệu ứng độ ẩm: nước dâng tới mực = độ ẩm %, mặt sóng gợn và bọt khí nổi lên; ẩm càng cao sóng càng nhanh. */
export default function HumidityFx({ humidity }) {
  const fx = humidityFx(humidity);
  if (!fx) return null;
  return (
    <span className="mfx-humid" style={{ '--level': `${fx.level}%`, '--wave': `${fx.waveSec}s` }}>
      <span className="mfx-humid__water">
        <svg className="mfx-humid__wave mfx-humid__wave--back" viewBox="0 0 200 10" preserveAspectRatio="none">
          <path d={WAVE_PATH} />
        </svg>
        <svg className="mfx-humid__wave" viewBox="0 0 200 10" preserveAspectRatio="none">
          <path d={WAVE_PATH} />
        </svg>
        {fx.bubbles.map((b, i) => (
          <span
            key={i}
            className="mfx-humid__bubble"
            style={{
              left: `${b.x}%`,
              '--y': `${b.offset}%`,
              '--size': `${b.size}px`,
              animationDuration: `${b.duration}s`,
              animationDelay: `${b.delay}s`,
            }}
          />
        ))}
      </span>
    </span>
  );
}
