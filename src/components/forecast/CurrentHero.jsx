import WeatherIcon from '@/components/common/WeatherIcon';
import { CONDITIONS, uvLevel } from '@/mocks/weatherData';
import { formatTemp, formatTime, formatWind } from '@/utils/format';

/** Thẻ thời tiết hiện tại, màu nền đổi theo pha bầu trời (bình minh, ngày, hoàng hôn, đêm). */
export default function CurrentHero({ weather, prefs }) {
  const c = weather.current;
  const stats = [
    { icon: 'pi pi-directions', label: 'Gió', value: formatWind(c.windSpeed, prefs.windUnit), sub: c.windDirection },
    { icon: 'pi pi-sun', label: 'UV', value: c.uvIndex, sub: uvLevel(c.uvIndex).label },
    { icon: 'pi pi-percentage', label: 'Độ ẩm', value: `${c.humidity}%` },
    { icon: 'pi pi-cloud', label: 'Khả năng mưa', value: `${c.rainChance}%` },
    { icon: 'pi pi-gauge', label: 'Áp suất', value: `${c.pressure} hPa` },
    { icon: 'pi pi-eye', label: 'Tầm nhìn', value: `${c.visibility} km` },
  ];

  return (
    <section className="sky-card hero">
      <div className="hero__main">
        <span className="hero__icon">
          <WeatherIcon condition={c.condition} size={72} />
        </span>
        <div>
          <div className="hero__temp tabular">{formatTemp(c.temp, prefs.tempUnit)}</div>
          <div className="hero__cond">{CONDITIONS[c.condition].label}</div>
          <div className="hero__meta">
            Cảm giác như {formatTemp(c.feelsLike, prefs.tempUnit)} · Cập nhật {formatTime(weather.observedAt)}
          </div>
        </div>
      </div>
      <div className="hero__stats">
        {stats.map((s) => (
          <div key={s.label} className="hero__stat">
            <i className={s.icon} />
            <span className="hero__stat-label">{s.label}</span>
            <b className="tabular">{s.value}</b>
            {s.sub && <span className="hero__stat-sub">{s.sub}</span>}
          </div>
        ))}
      </div>
    </section>
  );
}
