/** Nhãn trạng thái. tone: success | warning | danger | info | neutral | brand */
export default function Pill({ tone = 'neutral', children, plain = false, icon }) {
  return (
    <span className={`pill pill--${tone} ${plain || icon ? 'pill--plain' : ''}`}>
      {icon && <i className={icon} style={{ fontSize: 11 }} />}
      {children}
    </span>
  );
}
