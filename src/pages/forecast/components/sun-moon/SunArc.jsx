import { SUN_ARC } from '../../constants/sunMoon';
import './SunArc.css';

const clamp01 = (v) => Math.min(1, Math.max(0, v));

/** Điểm trên cung elip ứng với vị trí f (0 = lúc mọc ở chân trời trái, 1 = lúc lặn ở chân trời phải). */
function point(f) {
  const { width, horizon, rx, ry } = SUN_ARC;
  const theta = Math.PI * (1 - clamp01(f));
  return [width / 2 + rx * Math.cos(theta), horizon - ry * Math.sin(theta)];
}

/** Đoạn cung từ vị trí f1 tới f2 (f1 < f2). */
function arcPath(f1, f2) {
  const [x1, y1] = point(f1);
  const [x2, y2] = point(f2);
  return `M${x1.toFixed(2)},${y1.toFixed(2)} A${SUN_ARC.rx},${SUN_ARC.ry} 0 0 1 ${x2.toFixed(2)},${y2.toFixed(2)}`;
}

/**
 * Cung đường đi của mặt trời trong ngày: mọc (trái) -> lặn (phải), đoạn đã đi tô đậm, hai đầu tô màu giờ vàng, đĩa mặt
 * trời ở vị trí hiện tại (ẩn khi mặt trời dưới chân trời).
 *
 * @param fraction        vị trí hiện tại 0..1 (ngoài khoảng = ban đêm; null = thiếu số liệu)
 * @param goldenMorningTo vị trí kết thúc giờ vàng buổi sáng (0..1, null = không vẽ)
 * @param goldenEveningFrom vị trí bắt đầu giờ vàng buổi chiều (0..1, null = không vẽ)
 * @param label           mô tả cho trình đọc màn hình
 */
export default function SunArc({ fraction, goldenMorningTo, goldenEveningFrom, label }) {
  const { width, height, horizon, sunRadius } = SUN_ARC;
  const up = fraction != null && fraction >= 0 && fraction <= 1;
  const [sx, sy] = up ? point(fraction) : [0, 0];
  return (
    <svg className="sun-arc" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label}>
      <line x1="4" x2={width - 4} y1={horizon} y2={horizon} className="sun-arc__horizon" />
      <path d={arcPath(0, 1)} className="sun-arc__track" />
      {goldenMorningTo != null && goldenMorningTo > 0 && <path d={arcPath(0, Math.min(goldenMorningTo, 0.5))} className="sun-arc__golden" />}
      {goldenEveningFrom != null && goldenEveningFrom < 1 && <path d={arcPath(Math.max(goldenEveningFrom, 0.5), 1)} className="sun-arc__golden" />}
      {fraction != null && fraction > 0 && <path d={arcPath(0, Math.min(fraction, 1))} className="sun-arc__done" />}
      {up && (
        <g>
          <circle cx={sx} cy={sy} r={sunRadius + 6} className="sun-arc__glow" />
          <circle cx={sx} cy={sy} r={sunRadius} className="sun-arc__disc" />
        </g>
      )}
    </svg>
  );
}
