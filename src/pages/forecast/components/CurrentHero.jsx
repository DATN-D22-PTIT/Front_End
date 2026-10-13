import { useTranslation } from 'react-i18next';
import WeatherIcon from '@/components/ui/WeatherIcon';
import { WEATHER_CONDITIONS } from '@/constants/weatherConditions';
import { formatMeasure, formatNumber, formatTemp, formatTime, formatWind } from '@/utils/format';
import { windDirectionText } from '@/utils/weatherCode';
import { humidityLevelOf, pressureTrendOf, rainLevelOf, uvLevelOf, visibilityLevelOf } from '../utils/levels';
import HumidityFx from './HumidityFx';
import MetricFx from './MetricFx';
import PressureFx from './PressureFx';
import RainFx from './RainFx';
import UvFx from './UvFx';
import VisibilityFx from './VisibilityFx';
import WindArrow from './WindArrow';
import WindFx from './WindFx';

/**
 * Thẻ thời tiết hiện tại, màu nền đổi theo pha bầu trời (bình minh, ngày, hoàng hôn, đêm).
 * air: chất lượng không khí hiện tại (useAirQuality().data.current) - có thì hiện chip AQI theo màu mức,
 * bấm chip cuộn tới thẻ Chất lượng không khí (onAirClick); chưa có thì không hiện chip.
 * Mỗi ô chỉ số là nút chuyển biểu đồ theo giờ (onMetricClick), có hiệu ứng nền minh họa số liệu (MetricFx) chạy khi
 * ô đang chọn (activeMetric) hoặc khi rê chuột.
 */
export default function CurrentHero({ weather, prefs, air, onAirClick, activeMetric, onMetricClick }) {
  const { t } = useTranslation('weather');
  const c = weather.current;
  const uv = uvLevelOf(c.uvIndex);
  const rain = rainLevelOf(c.precipitation, c.rainChance);
  const trend = pressureTrendOf(weather.hourly);
  const visibility = visibilityLevelOf(c.visibility);
  const humidity = humidityLevelOf(c.humidity);
  // Đang mưa: kèm lượng mưa giờ hiện tại (vd. 'Mưa vừa · 3,2 mm'); chưa mưa: 'Không mưa' / 'Có thể có mưa'.
  const rainSub = rain && (rain.min > 0 ? `${t(rain.labelKey)} · ${formatMeasure(c.precipitation, 1, ' mm')}` : t(rain.labelKey));
  const pct = (v) => (v == null ? '-' : `${v}%`);
  const stats = [
    {
      key: 'wind',
      metric: 'wind',
      icon: 'pi pi-directions',
      label: t('metrics.wind'),
      value: formatWind(c.windSpeed, prefs.windUnit),
      arrow: c.windDegrees,
      sub: windDirectionText(c.windDirection),
      fx: <WindFx speed={c.windSpeed} degrees={c.windDegrees} />,
    },
    {
      key: 'uv',
      metric: 'uv',
      icon: 'pi pi-sun',
      label: t('metrics.uv'),
      value: c.uvIndex == null ? '-' : formatNumber(c.uvIndex, 1),
      sub: uv ? t(uv.labelKey) : null,
      fx: <UvFx uv={c.uvIndex} isDay={c.isDay} color={uv?.color} />,
    },
    {
      key: 'humidity',
      metric: 'humidity',
      icon: 'pi pi-percentage',
      label: t('metrics.humidity'),
      value: pct(c.humidity),
      sub: humidity ? t(humidity.labelKey) : null,
      fx: <HumidityFx humidity={c.humidity} />,
    },
    {
      key: 'rainChance',
      metric: 'rain',
      icon: 'pi pi-cloud',
      label: t('metrics.rainChance'),
      value: pct(c.rainChance),
      sub: rainSub,
      fx: <RainFx level={rain} cloudCover={c.cloudCover} windSpeed={c.windSpeed} windDegrees={c.windDegrees} />,
    },
    {
      key: 'pressure',
      metric: 'pressure',
      icon: 'pi pi-gauge',
      // Áp suất quy về mực biển (pressure_msl của service2), so được giữa vùng núi và đồng bằng.
      label: t('forecast:hero.pressureMsl'),
      value: formatMeasure(c.pressure, 0, ' hPa'),
      sub: trend ? t(trend.labelKey, { value: formatNumber(Math.abs(trend.delta), 1) }) : null,
      fx: <PressureFx trend={trend} />,
    },
    {
      key: 'visibility',
      metric: 'visibility',
      icon: 'pi pi-eye',
      label: t('metrics.visibility'),
      value: formatMeasure(c.visibility, 1, ' km'),
      sub: visibility ? t(visibility.labelKey) : null,
      fx: <VisibilityFx km={c.visibility} />,
    },
  ];

  return (
    <section className="sky-card hero">
      <div className="hero__main">
        <span className="hero__icon">
          <WeatherIcon condition={c.condition} size={72} />
        </span>
        <div>
          <div className="hero__temp tabular">{formatTemp(c.temp, prefs.tempUnit)}</div>
          <div className="hero__cond">{t(WEATHER_CONDITIONS[c.condition].labelKey)}</div>
          <div className="hero__meta">
            {t('forecast:hero.meta', { feelsLike: formatTemp(c.feelsLike, prefs.tempUnit), time: formatTime(weather.observedAt) })}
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
        </div>
      </div>
      <div className="hero__stats">
        {stats.map((s) => (
          <button
            type="button"
            key={s.key}
            className={`hero__stat mfx-host ${activeMetric === s.metric ? 'hero__stat--active' : ''}`}
            title={t('forecast:hero.viewChart', { metric: s.label })}
            aria-pressed={activeMetric === s.metric}
            onClick={() => onMetricClick?.(s.metric)}
          >
            <MetricFx active={activeMetric === s.metric}>{s.fx}</MetricFx>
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
