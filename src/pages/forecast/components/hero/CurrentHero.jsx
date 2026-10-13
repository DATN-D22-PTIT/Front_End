import { useTranslation } from 'react-i18next';
import WeatherIcon from '@/components/ui/WeatherIcon';
import { WEATHER_CONDITIONS } from '@/constants/weatherConditions';
import { formatMeasure, formatNumber, formatTemp, formatTime, formatWind } from '@/utils/format';
import { windDirectionText } from '@/utils/weatherCode';
import { forecastMockCurrent } from '@/mocks/forecastMockData';
import { humidityLevelOf, pressureTrendOf, rainLevelOf, uvLevelOf } from '../../utils/levels';
import UvFx from '../effects/UvFx';
import WindArrow from '../common/WindArrow';

export default function CurrentHero({ weather, prefs, air, onAirClick, activeMetric, onMetricClick }) {
  const { t } = useTranslation('weather');
  const c = weather.current || forecastMockCurrent;
  const uv = uvLevelOf(c.uvIndex ?? forecastMockCurrent.uvIndex);
  const rain = rainLevelOf(c.precipitation, c.rainChance);
  const trend = pressureTrendOf(weather.hourly || []);
  const humidity = humidityLevelOf(c.humidity ?? forecastMockCurrent.humidity);
  const pct = (v) => (v == null ? '-' : `${v}%`);
  const conditionLabel = c.condition && WEATHER_CONDITIONS[c.condition] ? t(WEATHER_CONDITIONS[c.condition].labelKey) : forecastMockCurrent.condition;

  const stats = [
    {
      key: 'wind',
      metric: 'wind',
      icon: 'pi pi-compass',
      label: t('metrics.wind'),
      value: formatWind(c.windSpeed ?? forecastMockCurrent.windSpeed, prefs.windUnit),
      arrow: c.windDegrees,
      sub: c.windDirection ? windDirectionText(c.windDirection) : forecastMockCurrent.windDirection,
    },
    {
      key: 'uv',
      metric: 'uv',
      icon: 'pi pi-sun',
      label: t('metrics.uv'),
      value: formatNumber(c.uvIndex ?? forecastMockCurrent.uvIndex, 1),
      sub: uv ? t(uv.labelKey) : 'Nắng trung bình',
    },
    {
      key: 'humidity',
      metric: 'humidity',
      icon: 'pi pi-cloud',
      label: t('metrics.humidity'),
      value: pct(c.humidity ?? forecastMockCurrent.humidity),
      sub: humidity ? t(humidity.labelKey) : null,
    },
    {
      key: 'pressure',
      metric: 'pressure',
      icon: 'pi pi-gauge',
      label: t('forecast:hero.pressureMsl'),
      value: formatMeasure(c.pressure ?? forecastMockCurrent.pressure, 0, ' hPa'),
      sub: trend ? t(trend.labelKey, { value: formatNumber(Math.abs(trend.delta), 1) }) : null,
    },
  ];

  const activeStat = stats.find((s) => s.metric === activeMetric);
  const activeText = {
    wind: `${t('metrics.wind')} ${formatWind(c.windSpeed ?? forecastMockCurrent.windSpeed, prefs.windUnit)} (${c.windDirection ? windDirectionText(c.windDirection) : forecastMockCurrent.windDirection})`,
    uv: `Chỉ số UV ${formatNumber(c.uvIndex ?? forecastMockCurrent.uvIndex, 1)} · ${uv ? t(uv.labelKey) : 'Nắng trung bình'}`,
    humidity: `Độ ẩm không khí ${pct(c.humidity ?? forecastMockCurrent.humidity)}`,
    pressure: `Áp suất khí quyển ${formatMeasure(c.pressure ?? forecastMockCurrent.pressure, 0, ' hPa')}`,
  };

  return (
    <section className={`forecast-summary hero forecast-summary--${activeMetric || 'idle'}`}>
      <Ambient metric={activeMetric} uv={c.uvIndex ?? forecastMockCurrent.uvIndex} isDay={c.isDay ?? true} uvColor={uv?.color} />

      <div className="hero__main">
        <span className="hero__icon">
          {activeMetric === 'wind' ? (
            <i className="pi pi-compass" />
          ) : activeMetric === 'uv' ? (
            <i className="pi pi-sun" />
          ) : activeMetric === 'humidity' ? (
            <i className="pi pi-cloud" />
          ) : activeMetric === 'pressure' ? (
            <i className="pi pi-gauge" />
          ) : (
            <WeatherIcon condition={c.condition || 'partly'} size={72} />
          )}
        </span>
        <div className="hero__copy">
          <div className="hero__temp tabular">{formatTemp(c.temp ?? forecastMockCurrent.temp, prefs.tempUnit)}</div>
          <div className={`hero__cond ${activeMetric ? `hero__cond--${activeMetric}` : ''}`}>
            <i className={activeStat?.icon || (rain?.min > 0 ? 'pi pi-cloud' : 'pi pi-cloud-sun')} />
            <span>{activeMetric ? activeText[activeMetric] : conditionLabel}</span>
          </div>
          <div className="hero__meta">
            {t('forecast:hero.meta', { feelsLike: formatTemp(c.feelsLike ?? c.temp ?? forecastMockCurrent.temp, prefs.tempUnit), time: formatTime(weather.observedAt) })}
          </div>
          {air?.aqi != null && (
            <button
              type="button"
              className="hero__aqi"
              style={air.level ? { '--level-color': air.level.color } : undefined}
              onClick={onAirClick}
              title={t('forecast:hero.aqiHint')}
            >
              <span className="level-dot" />
              <span className="tabular">{t('forecast:hero.aqi', { value: formatNumber(air.aqi, 0) })}</span>
              {air.level && <span>· {t(air.level.labelKey)}</span>}
              <i className="pi pi-angle-down text-11" />
            </button>
          )}
          <div className="hero__hint">
            <i className="pi pi-hand-pointer" />
            <span>{activeMetric ? 'Nhấp lại chỉ số để tắt hiệu ứng' : 'Bấm vào 4 chỉ số bên phải để xem hiệu ứng động toàn card'}</span>
          </div>
        </div>
      </div>

      <div className="hero__stats">
        {stats.map((s) => (
          <button
            type="button"
            key={s.key}
            className={`hero__stat ${activeMetric === s.metric ? 'hero__stat--active' : ''}`}
            aria-pressed={activeMetric === s.metric}
            title={s.label}
            onClick={() => onMetricClick?.(s.metric)}
          >
            <i className={s.icon} />
            <span className="hero__stat-label">{s.label}</span>
            <b className="tabular row gap-6px">
              {s.value}
              {s.arrow != null && <WindArrow degrees={s.arrow} />}
            </b>
            {s.sub && <span className="hero__stat-sub">{s.sub}</span>}
          </button>
        ))}
      </div>
    </section>
  );
}

function Ambient({ metric, uv, isDay, uvColor }) {
  return (
    <div className="forecast-ambient" aria-hidden="true">
      {metric === 'wind' && (
        <div className="forecast-ambient__wind">
          <span style={{ top: '14%', animationDuration: '2.1s' }} />
          <span style={{ top: '28%', animationDuration: '1.7s', animationDelay: '.45s' }} />
          <span style={{ top: '46%', animationDuration: '2.3s', animationDelay: '1s' }} />
          <span style={{ top: '64%', animationDuration: '1.9s', animationDelay: '.2s' }} />
          <span style={{ top: '82%', animationDuration: '2.4s', animationDelay: '.8s' }} />
        </div>
      )}
      {metric === 'uv' && (
        <div className="forecast-ambient__uv">
          <UvFx uv={uv} isDay={isDay} color={uvColor} />
          <span className="ray ray-1" />
          <span className="ray ray-2" />
          <span className="ray ray-3" />
          <span className="sparkle s1" />
          <span className="sparkle s2" />
          <span className="sparkle s3" />
        </div>
      )}
      {metric === 'humidity' && (
        <div className="forecast-ambient__rain">
          {Array.from({ length: 12 }).map((_, i) => (
            <span key={i} style={{ left: `${6 + i * 8}%`, animationDelay: `${(i % 5) * 0.14}s` }} />
          ))}
          <i />
        </div>
      )}
      {metric === 'pressure' && (
        <div className="forecast-ambient__pressure">
          <svg viewBox="0 0 800 200" preserveAspectRatio="none">
            <path d="M 0,45 Q 200,15 400,60 T 800,35" />
            <path d="M 0,100 Q 250,65 500,125 T 800,85" />
            <path d="M 0,155 Q 180,180 420,130 T 800,165" />
          </svg>
          <span className="ring r1" />
          <span className="ring r2" />
          <span className="ring r3" />
        </div>
      )}
    </div>
  );
}
