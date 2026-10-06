import { useTranslation } from 'react-i18next';
import WeatherIcon from '@/components/ui/WeatherIcon';
import { CONDITIONS, uvLevel } from '@/mocks/weatherData';
import { formatTemp, formatTime, formatWind } from '@/utils/format';
import { windDirectionText } from '@/utils/weatherCode';

/** Thẻ thời tiết hiện tại, màu nền đổi theo pha bầu trời (bình minh, ngày, hoàng hôn, đêm). */
export default function CurrentHero({ weather, prefs }) {
  const { t } = useTranslation('weather');
  const c = weather.current;
  const pct = (v) => (v == null ? '-' : `${v}%`);
  const stats = [
    { key: 'wind', icon: 'pi pi-directions', label: t('metrics.wind'), value: formatWind(c.windSpeed, prefs.windUnit), sub: windDirectionText(c.windDirection) },
    { key: 'uv', icon: 'pi pi-sun', label: t('metrics.uv'), value: c.uvIndex == null ? '-' : c.uvIndex, sub: c.uvIndex == null ? null : t(uvLevel(c.uvIndex).labelKey) },
    { key: 'humidity', icon: 'pi pi-percentage', label: t('metrics.humidity'), value: pct(c.humidity) },
    { key: 'rainChance', icon: 'pi pi-cloud', label: t('metrics.rainChance'), value: pct(c.rainChance) },
    { key: 'pressure', icon: 'pi pi-gauge', label: t('metrics.pressure'), value: c.pressure == null ? '-' : `${c.pressure} hPa` },
    { key: 'visibility', icon: 'pi pi-eye', label: t('metrics.visibility'), value: c.visibility == null ? '-' : `${c.visibility} km` },
  ];

  return (
    <section className="sky-card hero">
      <div className="hero__main">
        <span className="hero__icon">
          <WeatherIcon condition={c.condition} size={72} />
        </span>
        <div>
          <div className="hero__temp tabular">{formatTemp(c.temp, prefs.tempUnit)}</div>
          <div className="hero__cond">{t(CONDITIONS[c.condition].labelKey)}</div>
          <div className="hero__meta">
            {t('forecast:hero.meta', { feelsLike: formatTemp(c.feelsLike, prefs.tempUnit), time: formatTime(weather.observedAt) })}
          </div>
        </div>
      </div>
      <div className="hero__stats">
        {stats.map((s) => (
          <div key={s.key} className="hero__stat">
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
