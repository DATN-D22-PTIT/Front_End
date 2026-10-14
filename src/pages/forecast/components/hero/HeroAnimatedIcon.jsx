const Sun = () => (
  <g className="hero-glyph__sun">
    <circle className="hero-glyph__sun-core" cx="32" cy="32" r="11" />
    <g className="hero-glyph__rays" strokeLinecap="round" strokeWidth="3">
      <path d="M32 8v7 M32 49v7 M8 32h7 M49 32h7 M15 15l5 5 M44 44l5 5 M49 15l-5 5 M20 44l-5 5" />
    </g>
  </g>
);

const Cloud = ({ back = false }) => (
  <path
    className={`hero-glyph__cloud ${back ? 'hero-glyph__cloud--back' : ''}`}
    d="M17 45h30a10 10 0 0 0 1-20 15 15 0 0 0-28-2A11 11 0 0 0 17 45Z"
  />
);

const RainDrops = () => (
  <g className="hero-glyph__rain" strokeLinecap="round" strokeWidth="3.5">
    <path d="m22 48-3 8" />
    <path d="m34 48-3 8" />
    <path d="m46 48-3 8" />
  </g>
);

const Moon = () => (
  <g className="hero-glyph__night">
    <path className="hero-glyph__moon" d="M40 12a21 21 0 1 0 12 32A19 19 0 0 1 40 12Z" />
    <path className="hero-glyph__star" d="M48 14v8 M44 18h8" strokeLinecap="round" strokeWidth="2.5" />
  </g>
);

const Wind = () => (
  <g className="hero-glyph__wind" fill="none" strokeLinecap="round" strokeWidth="3.5">
    <path className="hero-glyph__wind-line hero-glyph__wind-line--one" d="M8 24h32c9 0 9-12 1-12-4 0-7 2-7 6" />
    <path className="hero-glyph__wind-line hero-glyph__wind-line--two" d="M5 34h45c8 0 8 12 0 12-4 0-6-2-6-5" />
    <path className="hero-glyph__wind-line hero-glyph__wind-line--three" d="M13 45h17c8 0 8 11 0 11-3 0-5-2-5-4" />
  </g>
);

const Humidity = () => (
  <g className="hero-glyph__humidity">
    <path className="hero-glyph__drop" d="M32 8C26 17 17 28 17 39a15 15 0 0 0 30 0C47 28 38 17 32 8Z" />
    <path className="hero-glyph__drop-shine" d="M25 37c0 5 3 9 7 10" fill="none" strokeLinecap="round" strokeWidth="3" />
    <circle className="hero-glyph__ripple" cx="32" cy="41" r="10" fill="none" strokeWidth="2" />
  </g>
);

const Pressure = () => (
  <g className="hero-glyph__pressure" fill="none" strokeLinecap="round" strokeWidth="3.5">
    <path className="hero-glyph__gauge-track" d="M12 46C14 27 22 17 32 17s18 10 20 29" />
    <path className="hero-glyph__gauge-color" d="M12 46C14 27 22 17 32 17s18 10 20 29" />
    <g className="hero-glyph__needle">
      <path d="M32 40 43 22" />
      <circle cx="32" cy="40" r="3.5" stroke="none" />
    </g>
    <path className="hero-glyph__gauge-base" d="M20 51h24" />
  </g>
);

export default function HeroAnimatedIcon({ kind }) {
  const type = ['wind', 'uv', 'humidity', 'pressure', 'sunny', 'partly', 'cloudy', 'rain', 'storm', 'clear_night', 'cloudy_night'].includes(kind)
    ? kind
    : 'cloudy';

  return (
    <svg className={`hero-glyph hero-glyph--${type}`} viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      {(type === 'sunny' || type === 'uv') && <Sun />}
      {type === 'partly' && <><g className="hero-glyph__partly-sun" transform="translate(-12 -11) scale(.82)"><Sun /></g><Cloud /></>}
      {type === 'cloudy' && <><g transform="translate(-9 -8) scale(.9)"><Cloud back /></g><Cloud /></>}
      {type === 'rain' && <><Cloud /><RainDrops /></>}
      {type === 'storm' && <><Cloud back /><path className="hero-glyph__bolt" d="m34 35-10 15h8l-3 11 13-18h-8l4-8Z" /></>}
      {type === 'clear_night' && <Moon />}
      {type === 'cloudy_night' && <><g transform="translate(-10 -11) scale(.88)"><Moon /></g><Cloud /></>}
      {type === 'wind' && <Wind />}
      {type === 'humidity' && <Humidity />}
      {type === 'pressure' && <Pressure />}
    </svg>
  );
}
