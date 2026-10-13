import { VISIBILITY_RIDGES } from '../../constants/metricFx';
import { visibilityFx } from '../../utils/metricFx';

/**
 * Hiệu ứng tầm nhìn: ba lớp núi hiện dần từ gần ra xa; tầm nhìn càng kém lớp xa càng khuất và sương trôi càng đậm.
 */
export default function VisibilityFx({ km }) {
  const fx = visibilityFx(km);
  if (!fx) return null;
  return (
    <span className="mfx-vis">
      <svg className="mfx-vis__ridges" viewBox="0 0 200 60" preserveAspectRatio="none">
        {VISIBILITY_RIDGES.map((d, i) => (
          <path key={d} d={d} className={`mfx-vis__ridge mfx-vis__ridge--${i}`} style={{ '--layer-o': fx.layers[i] }} />
        ))}
      </svg>
      {fx.bands.map((b, i) => (
        <span
          key={i}
          className="mfx-vis__fog"
          style={{
            left: `${b.x}%`,
            top: `${b.y}%`,
            width: `${b.width}%`,
            '--o': b.opacity,
            animationDuration: `${b.duration}s`,
            animationDelay: `${b.delay}s`,
          }}
        />
      ))}
    </span>
  );
}
