export function BrandMark({ size = 36 }) {
  return (
    <span className="brand-mark" style={{ width: size, height: size }}>
      <svg width={size * 0.58} height={size * 0.58} viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M7 18h10a4 4 0 0 0 .6-7.96A6 6 0 0 0 6.2 9.1 4.5 4.5 0 0 0 7 18z"
          fill="currentColor"
        />
        <circle cx="17" cy="6" r="2.2" fill="currentColor" opacity="0.75" />
      </svg>
    </span>
  );
}

/** Logo đầy đủ: dùng ở sidebar và trang đăng nhập. */
export default function AppLogo({ light = false }) {
  return (
    <span className="row gap-10" style={{ color: light ? '#fff' : undefined }}>
      <BrandMark />
      <span className="stack">
        <span className="sidebar__title" style={light ? { color: '#fff' } : undefined}>
          WeatherTwin
        </span>
        <span className="sidebar__subtitle" style={light ? { color: 'rgba(255,255,255,.8)' } : undefined}>
          Digital Twin System
        </span>
      </span>
    </span>
  );
}
