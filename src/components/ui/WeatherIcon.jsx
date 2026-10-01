import { useTranslation } from 'react-i18next';

/**
 * Icon thời tiết dạng SVG, tô màu theo trạng thái (không phụ thuộc emoji của hệ điều hành).
 * condition: sunny | partly | cloudy | rain | storm | clear_night | cloudy_night
 * Màu lấy từ token --wi-* (styles/theme.css); phần tử cha có thể ghi đè (vd. .hero__icon).
 */
const SUN = 'var(--wi-sun, #f59e0b)';
const CLOUD = 'var(--wi-cloud, #94a3b8)';
const CLOUD_DARK = 'var(--wi-cloud-dark, #64748b)';
const RAIN = 'var(--wi-rain, #38bdf8)';
const BOLT = 'var(--wi-bolt, #facc15)';
const MOON = 'var(--wi-moon, #fbbf24)';

const Sun = ({ cx = 24, cy = 24, r = 8 }) => (
  <g>
    <circle cx={cx} cy={cy} r={r} fill={SUN} />
    {Array.from({ length: 8 }, (_, i) => {
      const a = (i * Math.PI) / 4;
      return (
        <line
          key={i}
          x1={cx + Math.cos(a) * (r + 4)}
          y1={cy + Math.sin(a) * (r + 4)}
          x2={cx + Math.cos(a) * (r + 8)}
          y2={cy + Math.sin(a) * (r + 8)}
          stroke={SUN}
          strokeWidth="3"
          strokeLinecap="round"
        />
      );
    })}
  </g>
);

const Cloud = ({ x = 0, y = 0, fill = CLOUD }) => (
  <path
    transform={`translate(${x} ${y})`}
    d="M14 38h22a8 8 0 0 0 1-15.9A11 11 0 0 0 16 20a9 9 0 0 0-2 18z"
    fill={fill}
  />
);

const Moon = () => <path d="M30 8a14 14 0 1 0 12 20A12 12 0 0 1 30 8z" fill={MOON} />;

const Drops = () => (
  <g stroke={RAIN} strokeWidth="3" strokeLinecap="round">
    <line x1="17" y1="41" x2="15" y2="46" />
    <line x1="25" y1="41" x2="23" y2="46" />
    <line x1="33" y1="41" x2="31" y2="46" />
  </g>
);

const ICONS = {
  sunny: () => <Sun />,
  partly: () => (
    <>
      <Sun cx={18} cy={17} r={7} />
      <Cloud x={4} y={2} />
    </>
  ),
  cloudy: () => (
    <>
      <Cloud x={-4} y={-6} fill={CLOUD_DARK} />
      <Cloud x={2} y={0} />
    </>
  ),
  rain: () => (
    <>
      <Cloud x={0} y={-6} />
      <Drops />
    </>
  ),
  storm: () => (
    <>
      <Cloud x={0} y={-6} fill={CLOUD_DARK} />
      <path d="M26 30l-6 9h5l-3 8 9-11h-5l3-6z" fill={BOLT} />
    </>
  ),
  clear_night: () => <Moon />,
  cloudy_night: () => (
    <>
      <g transform="translate(-6 -4) scale(0.8)">
        <Moon />
      </g>
      <Cloud x={4} y={2} />
    </>
  ),
};

export default function WeatherIcon({ condition, size = 40, title }) {
  const { t } = useTranslation('weather');
  const Icon = ICONS[condition] || ICONS.cloudy;
  const label = title || (ICONS[condition] ? t(`conditions.${condition}`) : condition);
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" role="img" aria-label={label} className="weather-icon">
      <Icon />
    </svg>
  );
}
