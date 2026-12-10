import { useId } from 'react';
import { CLEAR_SKY_CONDITIONS, SKY_IMAGES, SUN_ARC, SUN_LOW_FRACTION } from '../../constants/sunMoon';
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

/** Ảnh nền theo vị trí mặt trời và trạng thái thời tiết: đêm, nhiều mây, gần chân trời, ban ngày. */
function skyOf(fraction, condition) {
  if (fraction != null && (fraction < 0 || fraction > 1)) return 'night';
  if (condition && !CLEAR_SKY_CONDITIONS.includes(condition)) return 'cloudy';
  return fraction != null && (fraction < SUN_LOW_FRACTION || fraction > 1 - SUN_LOW_FRACTION) ? 'low' : 'day';
}

/**
 * Cung đường đi của mặt trời trong ngày trên ảnh bầu trời: mọc (trái) -> lặn (phải), đoạn đã đi tô đậm, mặt trời ở vị trí
 * hiện tại (ẩn khi dưới chân trời).
 *
 * @param fraction  vị trí hiện tại 0..1 (ngoài khoảng = ban đêm; null = thiếu số liệu)
 * @param condition trạng thái thời tiết hiện tại (WEATHER_CONDITIONS): nhiều mây thì nắng bị che mờ
 * @param label     mô tả cho trình đọc màn hình
 */
export default function SunArc({ fraction, condition, label }) {
  const id = useId();
  const { width, height, sunRadius } = SUN_ARC;
  const up = fraction != null && fraction >= 0 && fraction <= 1;
  const sky = skyOf(fraction, condition);
  const [sx, sy] = up ? point(fraction) : [0, 0];
  return (
    <svg className={`sun-arc sun-arc--${sky}`} viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label}>
      <defs>
        <radialGradient id={`${id}-sun`}>
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.12" stopColor="#fffdf0" />
          <stop offset="0.2" stopColor="#fff3c4" stopOpacity="0.75" />
          <stop offset="0.45" stopColor="#ffe9a8" stopOpacity="0.25" />
          <stop offset="1" stopColor="#ffe08a" stopOpacity="0" />
        </radialGradient>
      </defs>
      <image href={SKY_IMAGES[sky]} width={width} height={height} preserveAspectRatio="xMidYMid slice" />
      <path d={arcPath(0, 1)} className="sun-arc__track" />
      {fraction != null && fraction > 0 && fraction <= 1 && <path d={arcPath(0, fraction)} className="sun-arc__done" />}
      {up && <circle cx={sx} cy={sy} r={sunRadius * 6} fill={`url(#${id}-sun)`} className="sun-arc__sun" />}
    </svg>
  );
}
