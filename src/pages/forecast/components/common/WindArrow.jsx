import { windArrowAngle } from '@/utils/meteo';

/**
 * Mũi tên chỉ hướng gió thổi tới, xoay theo hướng gió khí tượng `degrees` (gió thổi từ hướng đó).
 * Không có số liệu thì không hiện gì.
 */
export default function WindArrow({ degrees, title }) {
  const angle = windArrowAngle(degrees);
  if (angle == null) return null;
  return (
    <span
      className="wind-dir"
      title={title}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      role={title ? 'img' : undefined}
    >
      <i className="pi pi-arrow-up" style={{ transform: `rotate(${angle}deg)` }} />
    </span>
  );
}
