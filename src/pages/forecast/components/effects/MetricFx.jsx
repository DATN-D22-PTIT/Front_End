import './MetricFx.css';

/**
 * Lớp hiệu ứng nền của một ô chỉ số: nằm dưới chữ, không nhận chuột, chỉ hiện và chạy khi ô đang chọn (active) hoặc
 * khi rê chuột / focus vào ô cha mang class `mfx-host`. Máy bật "giảm chuyển động" thì hiệu ứng đứng yên.
 * children: một hiệu ứng (WindFx, RainFx, PressureFx, VisibilityFx, HumidityFx, UvFx).
 */
export default function MetricFx({ active, children }) {
  if (!children) return null;
  return (
    <span className={`mfx ${active ? 'mfx--on' : ''}`} aria-hidden="true">
      {children}
    </span>
  );
}
