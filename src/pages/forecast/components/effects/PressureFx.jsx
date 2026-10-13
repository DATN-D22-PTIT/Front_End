import { useMemo } from 'react';
import { pressureFx, spiralPath } from '../../utils/metricFx';

/**
 * Hiệu ứng khí áp theo xu hướng (trend = pressureTrendOf): áp giảm -> xoáy quay ngược chiều kim đồng hồ, các vòng
 * thu vào tâm (như vùng áp thấp, thời tiết xấu đi); áp tăng -> các vòng lan ra (trời ổn định dần); ổn định -> vòng
 * lan chậm, mờ. Biến đổi càng mạnh chuyển động càng nhanh.
 */
export default function PressureFx({ trend }) {
  const spiral = useMemo(() => spiralPath(), []);
  const fx = pressureFx(trend);
  if (!fx) return null;
  return (
    <span
      className={`mfx-press mfx-press--${fx.kind.toLowerCase()}`}
      style={{ '--ring-dur': `${fx.ringSec}s`, '--spin-dur': `${fx.spinSec}s` }}
    >
      {fx.kind === 'FALLING' && (
        <svg className="mfx-press__spiral" viewBox="0 0 100 100">
          <path d={spiral} />
        </svg>
      )}
      {fx.rings.map((r, i) => (
        <span key={i} className="mfx-press__ring" style={{ '--s': r.scale, animationDelay: `${r.delay}s` }} />
      ))}
    </span>
  );
}
