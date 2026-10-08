/**
 * Mũi tên nhỏ chỉ hướng (độ, chiều kim đồng hồ từ hướng Bắc) - góc là giá trị động; thiếu số liệu thì không vẽ.
 * Màu theo lớp CSS truyền vào (mặc định currentColor).
 */
export default function DirectionArrow({ deg, className = '' }) {
  if (deg == null || !Number.isFinite(Number(deg))) return null;
  return (
    <svg viewBox="-7 -7 14 14" className={`map-dir-arrow ${className}`} aria-hidden="true">
      <path d="M0,-6 L4.5,4.5 L0,2 L-4.5,4.5 Z" transform={`rotate(${Math.round(Number(deg))})`} />
    </svg>
  );
}
