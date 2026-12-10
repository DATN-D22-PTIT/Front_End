import { useId } from 'react';
import { MOON_IMAGE } from '../../constants/sunMoon';
import './MoonPhaseIcon.css';

// Bán kính đĩa trăng trong viewBox -12..12.
const R = 10;

/** Đường bao phần sáng: nửa đĩa phía sáng + đường phân ranh sáng tối (cung elip bán trục ngang |R·cos 2πp|). */
function litPath(phase) {
  const p = ((Number(phase) % 1) + 1) % 1;
  const rx = Math.abs(R * Math.cos(2 * Math.PI * p));
  const waxing = p < 0.5;
  // Nửa phải (trăng đang tròn dần) hoặc nửa trái (trăng đang khuyết dần), đi từ đỉnh xuống đáy.
  const limb = `M0,${-R} A${R},${R} 0 0 ${waxing ? 1 : 0} 0,${R}`;
  // Đường phân ranh từ đáy lên đỉnh: lưỡi liềm thì cong về phía sáng, trăng khuyết (gibbous) cong về phía tối.
  const crescent = p < 0.25 || p > 0.75;
  const sweep = waxing ? (crescent ? 0 : 1) : crescent ? 1 : 0;
  return `${limb} A${rx},${R} 0 0 ${sweep} 0,${-R} Z`;
}

/**
 * Đĩa trăng theo pha (0 trăng mới, 0,5 trăng tròn), nhìn từ Bắc bán cầu: trăng non / thượng huyền sáng phía phải,
 * hạ huyền / trăng tàn sáng phía trái. Bề mặt là ảnh thật (MOON_IMAGE), đường phân ranh sáng tối được làm mềm.
 *
 * @param phase 0..1 (null -> không vẽ)
 * @param size  cạnh (px)
 * @param title chú thích cho trình đọc màn hình (bỏ trống = ảnh trang trí)
 */
export default function MoonPhaseIcon({ phase, size = 24, title }) {
  const id = useId();
  if (phase == null || !Number.isFinite(Number(phase))) return null;
  return (
    <svg
      className="moon-icon"
      viewBox="-12 -12 24 24"
      width={size}
      height={size}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      {title && <title>{title}</title>}
      <defs>
        <filter id={`${id}-soft`} x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="0.25" />
        </filter>
        <clipPath id={`${id}-disc`}>
          <circle r={R} />
        </clipPath>
        <mask id={`${id}-lit`} maskUnits="userSpaceOnUse" x="-12" y="-12" width="24" height="24">
          <path d={litPath(phase)} fill="#fff" filter={`url(#${id}-soft)`} />
        </mask>
      </defs>
      <circle r={R} className="moon-icon__base" />
      <g clipPath={`url(#${id}-disc)`}>
        <image href={MOON_IMAGE} x={-R} y={-R} width={2 * R} height={2 * R} className="moon-icon__dark" />
        <g mask={`url(#${id}-lit)`}>
          <image href={MOON_IMAGE} x={-R} y={-R} width={2 * R} height={2 * R} className="moon-icon__lit" />
        </g>
      </g>
    </svg>
  );
}
