import { useTranslation } from 'react-i18next';
import WeatherIcon from '@/components/ui/WeatherIcon';
import { WEATHER_CONDITIONS } from '@/constants/weatherConditions';
import { formatDate, formatMeasure, formatNumber, formatTemp, formatTime, formatWind } from '@/utils/format';
import { windDirectionText } from '@/utils/weatherCode';
import { forecastMockCurrent } from '@/mocks/forecastMockData';
import { humidityLevelOf, pressureTrendOf, rainLevelOf, uvLevelOf } from '../../utils/levels';
import UvFx from '../effects/UvFx';
import WindFx from '../effects/WindFx';
import HumidityFx from '../effects/HumidityFx';
import PressureFx from '../effects/PressureFx';
import '../effects/MetricFx.css';
import WindArrow from '../common/WindArrow';

export default function CurrentHero({ weather, prefs, air, onAirClick, activeMetric, onMetricClick, selectedTime }) {
  const { t } = useTranslation('weather');
  const c = weather.current || forecastMockCurrent;
  const uv = uvLevelOf(c.uvIndex ?? forecastMockCurrent.uvIndex);
  const rain = rainLevelOf(c.precipitation, c.rainChance);
  const trend = pressureTrendOf(weather.hourly || []);
  const humidity = humidityLevelOf(c.humidity ?? forecastMockCurrent.humidity);
  const pct = (v) => (v == null ? '-' : `${v}%`);
  const conditionLabel = c.condition && WEATHER_CONDITIONS[c.condition] ? t(WEATHER_CONDITIONS[c.condition].labelKey) : forecastMockCurrent.condition;
  const forecastTime = selectedTime instanceof Date
    ? `${formatTime(selectedTime)} ngày ${formatDate(selectedTime)}`
    : selectedTime;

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

  const ambientProps = {
    metric: activeMetric,
    windSpeed: c.windSpeed ?? forecastMockCurrent.windSpeed,
    windDegrees: c.windDegrees,
    uv: c.uvIndex ?? (c.isDay === false ? 0 : forecastMockCurrent.uvIndex),
    isDay: c.isDay ?? true,
    uvColor: uv?.color,
    humidity: c.humidity ?? forecastMockCurrent.humidity,
    pressure: c.pressure ?? forecastMockCurrent.pressure,
    trend,
  };

  return (
    <section className={`forecast-summary hero forecast-summary--${activeMetric || 'idle'}`}>
      <Ambient {...ambientProps} />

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
            {selectedTime
              ? `Dự báo lúc ${forecastTime} · Cảm giác như ${formatTemp(c.feelsLike ?? c.temp ?? forecastMockCurrent.temp, prefs.tempUnit)}`
              : t('forecast:hero.meta', { feelsLike: formatTemp(c.feelsLike ?? c.temp ?? forecastMockCurrent.temp, prefs.tempUnit), time: formatTime(weather.observedAt) })}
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
        <Ambient {...ambientProps} />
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

function Ambient({ metric, windSpeed, windDegrees, uv, isDay, uvColor, humidity, pressure, trend }) {
  const night = isDay === false && Number(uv) < 0.5;
  const uvStrength = Math.min(1, Math.max(0, Number(uv) / 11 || 0));
  const windStrength = Math.min(1, Math.max(0, Number(windSpeed) / 60 || 0));
  const pressureKind = trend?.key?.toLowerCase() || 'steady';

  return (
    <div className="forecast-ambient" aria-hidden="true">
      {metric === 'wind' && (
        <div className="forecast-ambient__wind" style={{ '--leaf-duration': `${7 - windStrength * 4}s` }}>
          <div className="forecast-ambient__wind-glow" />
          <WindFx speed={windSpeed} degrees={windDegrees} />
          <span className="forecast-ambient__wind-leaf leaf-1" />
          <span className="forecast-ambient__wind-leaf leaf-2" />
          <span className="forecast-ambient__wind-leaf leaf-3" />
        </div>
      )}
      {metric === 'uv' && (
        <div className={`forecast-ambient__uv ${night ? 'forecast-ambient__uv--night' : ''}`} style={{ '--uv-color': uvColor || '#f59e0b', '--uv-glow-opacity': 0.18 + uvStrength * 0.45, '--uv-sun-opacity': 0.35 + uvStrength * 0.5, '--uv-ray-opacity': 0.12 + uvStrength * 0.55 }}>
          <UvFx uv={uv} isDay={isDay} color={uvColor} />
          {!night && <>
            <span className="ray ray-1" />
            <span className="ray ray-2" />
            <span className="ray ray-3" />
            <span className="sparkle s1" />
            <span className="sparkle s2" />
            <span className="sparkle s3" />
          </>}
        </div>
      )}
      {metric === 'humidity' && (
        <div className="forecast-ambient__humidity">
          <HumidityFx humidity={humidity} />
          <span className="forecast-ambient__humidity-mist" />
        </div>
      )}
      {metric === 'pressure' && (
        <div className={`forecast-ambient__pressure forecast-ambient__pressure--${pressureKind}`}>
          <PressureFx trend={trend || { key: 'STEADY', delta: 0 }} />
          <div className="forecast-ambient__barometer">
            <span className="forecast-ambient__barometer-face" />
            <span className="forecast-ambient__barometer-needle" style={{ '--needle-angle': `${Math.max(-70, Math.min(70, (Number(pressure) - 1013) * 4))}deg` }} />
            <span className="forecast-ambient__barometer-pin" />
          </div>
        </div>
      )}
    </div>
  );
}
