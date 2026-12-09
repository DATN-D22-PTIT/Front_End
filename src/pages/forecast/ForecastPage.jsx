import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router-dom';
import { Button } from 'primereact/button';
import { Dialog } from 'primereact/dialog';
import { Menu } from 'primereact/menu';
import { usePreferences } from '@/hooks/usePreferences';
import { useAuth } from '@/hooks/useAuth';
import { useTheme } from '@/hooks/useTheme';
import { useToast } from '@/hooks/useToast';
import { QUERY_PARAMS } from '@/constants/routes';
import { THEME_MODES } from '@/constants/theme';
import { WEATHER_BACKGROUND_OPTIONS } from '@/constants/weatherScenes';
import { forecastApi } from '@/services/forecastApi';
import { getErrorMessage } from '@/utils/apiError';
import { WEATHER_CONDITIONS, FORECAST_CONFIDENCE } from '@/constants/weatherConditions';
import {
  formatMeasure, formatNumber, formatTemp, formatWeekday, formatWind, signed, tempUnitLabel, toTempDelta, toTempUnit,
  toWindUnit, windDigits, windUnitLabel,
} from '@/utils/format';
import LocationBar from './components/hero/LocationBar';
import CurrentHero from './components/hero/CurrentHero';
import HourDetail from './components/hourly/HourDetail';
import DailyDetail from './components/daily/DailyDetail';
import AirQualityCard from './components/air-quality/AirQualityCard';
import SunMoonCard from './components/sun-moon/SunMoonCard';
import MarineCard from './components/marine/MarineCard';
import AgricultureCard from './components/agriculture/AgricultureCard';
import { useMarine } from './hooks/useMarine';
import { useForecast } from './hooks/useForecast';
import { useAirQuality } from './hooks/useAirQuality';
import { useSearchHistory } from './hooks/useSearchHistory';
import { airAt, provinceCodeOf } from './utils/airQuality';
import { windFromText } from './utils/hourlyChart';
import { windArrowAngle } from '@/utils/meteo';
import { sceneForWeather } from './utils/weatherScene';
import WeatherSky from './components/WeatherSky';
import {
  CHART_DAILY_POINTS, CHART_HOURLY_POINTS, CHART_LABEL_EVERY_LIMIT, CHART_METRICS, COMPARE_DIGITS,
  COMPARE_METRICS, CHART_ALT_COLOR, CHART_ARROW_Y, FORECAST_TABS, HOURLY_CARD_COUNT, RAIN_CHANCE_BOLD, WEEKLY_DAY_COUNT,
} from './constants/layout';
import './ForecastPage.css';

const toLocation = (d) => ({ id: d.locationId, name: d.fullName || d.name, lat: d.lat, lon: d.lon, level: d.level, parentId: d.parentId ?? null });

export default function ForecastPage() {
  const { prefs, updatePrefs } = usePreferences();
  const { isAuthenticated } = useAuth();
  const toast = useToast();
  const { t } = useTranslation('forecast');
  const [params, setParams] = useSearchParams();
  const [tab, setTab] = useState('hourly');
  const [source, setSource] = useState('manual');
  const [locating, setLocating] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [historyKey, setHistoryKey] = useState(0);
  const [activeHeroMetric, setActiveHeroMetric] = useState(null);
  const [selectedHour, setSelectedHour] = useState(null);
  // Chi tiết khi bấm: thẻ giờ -> bảng mọi chỉ số của giờ; dòng ngày -> mọi chỉ số của ngày; nút AQI -> chất lượng không khí.
  const [hourDetailOpen, setHourDetailOpen] = useState(false);
  const [expandedDay, setExpandedDay] = useState(null);
  const [airOpen, setAirOpen] = useState(false);
  const [chartMetric, setChartMetric] = useState('humidity');
  const [chartRange, setChartRange] = useState('hourly');
  const [backgroundPreview, setBackgroundPreview] = useState('auto');

  const regionParam = params.get(QUERY_PARAMS.REGION);
  const [location, setLocation] = useState(() =>
    regionParam
      ? { id: regionParam, name: null, lat: null, lon: null, level: null, parentId: null }
      : {
        id: prefs.defaultRegion.code,
        name: prefs.defaultRegion.name,
        lat: prefs.defaultRegion.lat,
        lon: prefs.defaultRegion.lon,
        level: null,
        parentId: null,
      },
  );

  // ?region= đổi sau khi trang đã mở (quay lại / tiến tới của trình duyệt, link khác) -> đổi vị trí theo.
  useEffect(() => {
    if (regionParam && regionParam !== location?.id) {
      setSelectedHour(null);
      setHourDetailOpen(false);
      setExpandedDay(null);
      setLocation({ id: regionParam, name: null, lat: null, lon: null, level: null, parentId: null });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [regionParam]);

  useEffect(() => {
    if (!location?.id || (location.name && location.lat != null && location.level)) return undefined;
    let active = true;
    forecastApi
      .getLocation(location.id)
      .then((d) => {
        if (active) setLocation((prev) => (prev.id === location.id ? toLocation(d) : prev));
      })
      .catch(() => { });
    return () => {
      active = false;
    };
  }, [location?.id, location?.name, location?.lat, location?.level]);

  useEffect(() => {
    if (!isAuthenticated || regionParam) return undefined;
    let active = true;
    forecastApi
      .getCurrentLocation()
      .then((loc) => {
        if (active && loc) {
          setLocation(toLocation(loc));
          setSource('default');
        }
      })
      .catch(() => { });
    return () => {
      active = false;
    };
  }, [isAuthenticated, regionParam]);

  const forecast = useForecast(location?.id, reloadKey);
  const airQuality = useAirQuality(provinceCodeOf(location), reloadKey);
  const marine = useMarine(provinceCodeOf(location), reloadKey);
  const history = useSearchHistory(isAuthenticated, historyKey);

  const changeLocation = (loc, from = 'manual', query) => {
    setSelectedHour(null);
    setHourDetailOpen(false);
    setExpandedDay(null);
    setSource(from);
    setLocation(loc);
    setParams({ [QUERY_PARAMS.REGION]: loc.id });
    if (isAuthenticated && loc.id) {
      forecastApi.addRecent(loc.id, query).then(() => setHistoryKey((k) => k + 1)).catch(() => { });
    }
  };

  const locate = () => {
    if (!navigator.geolocation) {
      toast.warn(t('toast.unsupported'));
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        try {
          const loc = await forecastApi.resolveLocation(coords.latitude, coords.longitude);
          changeLocation(toLocation(loc), 'gps');
        } catch (error) {
          toast.info(getErrorMessage(error, t('toast.outsideVietnam')));
        } finally {
          setLocating(false);
        }
      },
      () => {
        setLocating(false);
        toast.warn(t('toast.locateFailed'));
      },
      { timeout: 10000 },
    );
  };

  const setDefault = () => {
    if (!location?.id || !location.name || location.lat == null) return;
    updatePrefs({ defaultRegion: { code: location.id, name: location.name, lat: location.lat, lon: location.lon } });
    toast.success(t('toast.defaultSet', { name: location.name }));
  };

  const clearHistory = () => {
    history.clear()
      .then(() => toast.success(t('history.cleared')))
      .catch((error) => toast.error(getErrorMessage(error, t('history.clearFailed'))));
  };

  const displayWeather = useMemo(
    () => ({
      observedAt: forecast.weather?.observedAt || null,
      current: forecast.weather?.current || null,
      hourly: forecast.weather?.hourly || [],
      daily: forecast.weather?.daily || [],
      compare: forecast.weather?.compare || null,
      warnings: forecast.weather?.warnings || [],
    }),
    [forecast.weather],
  );

  const layoutData = useMemo(() => buildLayoutData(displayWeather, prefs, t), [displayWeather, prefs, t]);
  const selectedHourIndex = selectedHour?.hourly === displayWeather.hourly ? selectedHour.index : 0;
  const selectedForecast = selectedHourIndex > 0 ? displayWeather.hourly[selectedHourIndex] || null : null;
  const heroWeather = selectedForecast ? { ...displayWeather, current: selectedForecast } : displayWeather;
  const previewBackground = WEATHER_BACKGROUND_OPTIONS.find((option) => option.value === backgroundPreview);
  const weatherScene = previewBackground?.scene ?? sceneForWeather(heroWeather.current, selectedForecast?.time || displayWeather.observedAt);
  const backgroundCondition = previewBackground?.condition ?? heroWeather.current?.condition;
  const detailHour = hourDetailOpen ? displayWeather.hourly[selectedHourIndex] || null : null;

  // Bấm thẻ giờ: hero chuyển sang giờ đó và mở bảng chi tiết; bấm lại đúng thẻ đang mở thì đóng.
  const selectHour = (index) => {
    setSelectedHour({ hourly: displayWeather.hourly, index });
    setHourDetailOpen((open) => !(open && index === selectedHourIndex));
  };
  const chartData = useMemo(() => buildMetricChartData(displayWeather, prefs, chartRange, t), [displayWeather, prefs, chartRange, t]);
  const noData = forecast.weather && (forecast.weather.current == null || (forecast.weather.warnings || []).includes('NO_DATA'));

  return (
    <div className="page forecast-page">
      {weatherScene && (
        <div className="forecast-page__weather-background" aria-hidden="true">
          <WeatherSky condition={backgroundCondition} scene={weatherScene} />
        </div>
      )}
      <LocationBar
        location={location}
        source={source}
        isDefault={prefs.defaultRegion.code === location.id}
        canSetDefault={Boolean(location?.name && location?.lat != null)}
        onChange={changeLocation}
        onLocate={locate}
        locating={locating}
        onSetDefault={setDefault}
        authenticated={isAuthenticated}
      />

      <div className="forecast-background-preview">
        <label htmlFor="forecast-background-select">
          <i className="pi pi-cloud" aria-hidden="true" />
          {t('backgroundPreview.label')}
        </label>
        <select
          id="forecast-background-select"
          value={backgroundPreview}
          onChange={(event) => setBackgroundPreview(event.target.value)}
          aria-describedby="forecast-background-hint"
        >
          {WEATHER_BACKGROUND_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>{t(`backgroundPreview.options.${option.value}`)}</option>
          ))}
        </select>
        <span id="forecast-background-hint" className="forecast-background-preview__hint" aria-live="polite">
          {t(backgroundPreview === 'auto' ? 'backgroundPreview.autoHint' : 'backgroundPreview.previewHint')}
        </span>
      </div>

      {forecast.status === 'error' && (
        <div className="forecast-inline-alert">
          <i className="pi pi-exclamation-triangle tone-text-warn" />
          <span className="flex-1">{getErrorMessage(forecast.error, t('errors.load'))}</span>
          <Button label={t('common:actions.retry')} icon="pi pi-refresh" outlined onClick={() => setReloadKey((k) => k + 1)} />
        </div>
      )}

      {forecast.status === 'loading' && !forecast.weather && (
        <div className="forecast-inline-alert forecast-inline-alert--loading">
          <i className="pi pi-spin pi-spinner" />
          <span>{t('loading')}</span>
        </div>
      )}

      <CurrentHero
        weather={heroWeather}
        selectedTime={selectedForecast?.time || selectedForecast?.label}
        prefs={prefs}
        air={selectedForecast ? null : airQuality.data?.current}
        activeMetric={activeHeroMetric}
        onMetricClick={(metric) => setActiveHeroMetric((prev) => (prev === metric ? null : metric))}
        onAirClick={() => setAirOpen(true)}
      />

      <Dialog
        visible={airOpen}
        onHide={() => setAirOpen(false)}
        showHeader={false}
        dismissableMask
        className="forecast-air-dialog"
        style={{ width: 'min(760px, 96vw)' }}
      >
        <Button
          className="forecast-air-dialog__close"
          icon="pi pi-times"
          rounded
          text
          onClick={() => setAirOpen(false)}
          aria-label={t('common:actions.close')}
        />
        <AirQualityCard airQuality={airQuality} />
      </Dialog>

      <div className="forecast-tabs-section">
        <ForecastTabs value={tab} onChange={setTab} t={t} />
        {noData && (
          <div className="faint text-12-5 mt-2">
            <i className="pi pi-exclamation-circle mr-2" />
            {t('errors.noData')}
          </div>
        )}
        {tab === 'hourly' && (
          <LayoutHourly
            rows={layoutData.hourly}
            selectedIndex={selectedHourIndex}
            onSelect={selectHour}
            t={t}
            detail={detailHour && (
              <div className="forecast-hour-detail">
                <HourDetail
                  hour={detailHour}
                  isNow={selectedHourIndex === 0}
                  air={airAt(airQuality.data, detailHour.time)}
                  airStatus={airQuality.status}
                  prefs={prefs}
                  showHint={false}
                  onClose={() => setHourDetailOpen(false)}
                />
              </div>
            )}
          />
        )}
        {tab === 'daily' && (
          <LayoutWeekly
            rows={layoutData.weekly}
            expandedKey={expandedDay}
            onToggle={(key) => setExpandedDay((prev) => (prev === key ? null : key))}
            prefs={prefs}
            t={t}
          />
        )}
        {tab === 'compare' && <LayoutCompare rows={layoutData.compare} t={t} />}
      </div>

      <ForecastMetricPanel
        metric={chartMetric}
        range={chartRange}
        onMetricChange={setChartMetric}
        onRangeChange={setChartRange}
        data={chartData}
        prefs={prefs}
        t={t}
      />

      {displayWeather.daily.length > 0 && (
        <div className="forecast-sun-moon">
          <SunMoonCard weather={displayWeather} location={location} />
        </div>
      )}

      {/* Tỉnh ven biển: sóng, mực nước (Open-Meteo Marine); tỉnh không giáp biển thẻ tự ẩn. */}
      <div className="forecast-extra-card">
        <MarineCard marine={marine} prefs={prefs} />
      </div>

      {displayWeather.hourly.length > 0 && (
        <div className="forecast-extra-card">
          <AgricultureCard weather={displayWeather} prefs={prefs} />
        </div>
      )}

      <ForecastHistoryPanel
        history={history}
        authenticated={isAuthenticated}
        selectedId={location?.id}
        prefs={prefs}
        onSelect={(item) => changeLocation({ id: item.id, name: item.fullName || item.name, lat: item.lat, lon: item.lon, level: item.level, parentId: item.parentId }, 'manual')}
        onClear={clearHistory}
        t={t}
      />
    </div>
  );
}

function ForecastTabs({ value, onChange, t }) {
  return (
    <div className="forecast-tabs" role="tablist">
      {FORECAST_TABS.map((key) => (
        <button key={key} type="button" className={value === key ? 'is-active' : ''} role="tab" aria-selected={value === key} onClick={() => onChange(key)}>
          {t(`tabs.${key}`)}
        </button>
      ))}
    </div>
  );
}

function LayoutHourly({ rows, selectedIndex, onSelect, detail, t }) {
  return (
    <section className="forecast-panel forecast-hourly-panel">
      <div className="forecast-panel__head">
        <h3>{t('layout.hourlyTitle')}</h3>
        <span className="forecast-panel__hint"><i className="pi pi-hand-pointer" /> {t('layout.hourHint')}</span>
      </div>
      <div className="forecast-hourly-wrap">
        <span className="forecast-edge forecast-edge--left" />
        <div className="forecast-hourly-strip">
          {rows.length === 0 && <span className="faint text-12-5">{t('errors.noData')}</span>}
          {rows.map((item, index) => (
            <button
              key={`${index}-${item.time}`}
              type="button"
              className={`forecast-hour-card ${index === selectedIndex ? 'is-active' : ''}`}
              aria-pressed={index === selectedIndex}
              aria-label={t('layout.hourAria', { time: item.time, temp: item.temp, rain: item.rain })}
              title={t('layout.hourDetailHint')}
              onClick={() => onSelect(index)}
            >
              <span className="forecast-hour-card__time">{item.time}</span>
              <WeatherGlyph condition={item.icon} />
              <b>{item.temp}</b>
              <span className={`forecast-hour-card__rain ${item.rainBold ? 'is-bold' : ''}`}>
                <i className="pi pi-cloud" />
                {item.rain}
              </span>
            </button>
          ))}
        </div>
        <span className="forecast-edge forecast-edge--right" />
      </div>
      {detail}
    </section>
  );
}

function LayoutWeekly({ rows, expandedKey, onToggle, prefs, t }) {
  return (
    <section className="forecast-panel">
      <div className="forecast-panel__head">
        <h3>{t('layout.weeklyTitle')}</h3>
        <span className="forecast-panel__hint"><i className="pi pi-hand-pointer" /> {t('layout.dayHint')}</span>
      </div>
      <div className="forecast-table-wrap">
        <table className="forecast-table">
          <thead>
            <tr>
              <th>{t('layout.columns.day')}</th>
              <th>{t('layout.columns.weather')}</th>
              <th>{t('layout.columns.temperature')}</th>
              <th>{t('layout.columns.rain')}</th>
              <th>{t('layout.columns.humidity')}</th>
              <th>{t('layout.columns.wind')}</th>
              <th>{t('layout.columns.confidence')}</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr><td colSpan={7} className="faint">{t('errors.noData')}</td></tr>
            )}
            {rows.map((row) => {
              const expanded = expandedKey === row.key;
              return (
                <Fragment key={row.key}>
                  <tr
                    className={`is-clickable ${expanded ? 'is-expanded' : ''}`}
                    title={t('layout.dayDetailHint')}
                    tabIndex={0}
                    aria-expanded={expanded}
                    onClick={() => onToggle(row.key)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onToggle(row.key);
                      }
                    }}
                  >
                    <td><b>{row.day}</b></td>
                    <td><span className="forecast-weather-cell"><WeatherGlyph condition={row.icon} small />{row.condition}</span></td>
                    <td><b className="tone-text-brand">{row.maxTemp}</b> / <span className="faint">{row.minTemp}</span></td>
                    <td className="tone-text-info">{row.rain}</td>
                    <td>{row.humidity}</td>
                    <td>{row.wind}</td>
                    <td><span className={`forecast-confidence forecast-confidence--${row.confidenceTone}`}>{row.confidence}</span></td>
                  </tr>
                  {expanded && (
                    <tr className="forecast-day-detail-row">
                      <td colSpan={7}><DailyDetail day={row.raw} prefs={prefs} /></td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function LayoutCompare({ rows, t }) {
  return (
    <section className="forecast-panel">
      <h3>{t('compare.title')}</h3>
      <div className="forecast-table-wrap">
        <table className="forecast-table">
          <thead>
            <tr>
              <th>{t('compare.columns.metric')}</th>
              <th>{t('layout.columns.yesterday')}</th>
              <th>{t('layout.columns.today')}</th>
              <th>{t('layout.columns.trend')}</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr><td colSpan={4} className="faint">{t('compare.noData')}</td></tr>
            )}
            {rows.map((item) => (
              <tr key={item.key}>
                <td><b>{item.metric}</b></td>
                <td>{item.yesterday}</td>
                <td>{item.today}</td>
                <td><span className={`forecast-trend ${item.danger ? 'is-danger' : 'is-good'}`}><i className={`pi ${TREND_ICON[item.trend]}`} />{item.trendText}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

const TREND_ICON = { up: 'pi-arrow-up-right', down: 'pi-arrow-down-right', flat: 'pi-minus' };

function ForecastMetricPanel({ metric, range, onMetricChange, onRangeChange, data, prefs, t }) {
  const meta = CHART_METRICS.find((m) => m.id === metric) || CHART_METRICS[0];
  const label = t(meta.labelKey);
  const unit = metricUnit(metric, prefs);
  const series = data[metric] || { points: [] };
  const points = series.points;
  const [active, setActive] = useState(null);
  const svgRef = useRef(null);
  const values = points.filter((p) => p.value != null).map((p) => p.value);
  const hasData = values.length > 0;
  // Đường thứ hai (nét đứt): gió giật của "Gió", nhiệt độ cảm nhận của "Nhiệt độ".
  const altValues = meta.altKey ? points.filter((p) => p.alt != null).map((p) => p.alt) : [];
  const hasAlt = altValues.length > 0;
  const altLabel = meta.altKey ? t(meta.altKey) : '';
  const hasArrows = metric === 'wind' && points.some((p) => p.arrow != null);
  const scaleValues = [...values, ...altValues];
  // Thang vẽ: chỉ số zeroBase giữ đáy không cao hơn 0 như thiết kế; áp suất / điểm sương co theo số liệu.
  // Thẻ "thấp nhất" luôn dùng giá trị thật.
  let max = Math.max(...scaleValues, 1);
  let min = Math.min(...scaleValues, 0);
  if (!meta.zeroBase && hasData) {
    const lo = Math.min(...scaleValues);
    const hi = Math.max(...scaleValues);
    const pad = Math.max((hi - lo) * 0.15, 1);
    min = lo - pad;
    max = hi + pad;
  }
  const span = max - min || 1;
  const yOf = (v) => 198 - ((v - min) / span) * 145;
  const statMax = hasData ? Math.max(...values) : null;
  const statMin = hasData ? Math.min(...values) : null;
  const xOf = (i) => 50 + (i / Math.max(points.length - 1, 1)) * 860;
  const xPoints = points.map((p, i) => ({ ...p, x: xOf(i) }));
  const chartPoints = xPoints.filter((p) => p.value != null).map((p) => ({ ...p, y: yOf(p.value) }));
  const toPath = (pts) => pts.map((p, i) => `${i ? 'L' : 'M'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  const path = toPath(chartPoints);
  const altPath = hasAlt ? toPath(xPoints.filter((p) => p.alt != null).map((p) => ({ ...p, y: yOf(p.alt) }))) : '';
  const area = chartPoints.length ? `${path} L ${chartPoints.at(-1).x.toFixed(1)} 208 L ${chartPoints[0].x.toFixed(1)} 208 Z` : '';
  const total = values.reduce((sum, v) => sum + v, 0);
  const avg = hasData ? total / values.length : null;
  const sparse = points.length > CHART_LABEL_EVERY_LIMIT;
  const rangeText = t(`chart.range.${range}`);
  const withUnit = (v) => formatMeasure(v, 1, unit ? ` ${unit}` : '');
  const thirdStat = metric === 'wind' && hasAlt
    ? { label: t('chart.stats.gustMax'), icon: 'pi pi-angle-double-up', value: withUnit(Math.max(...altValues)) }
    : {
      label: metric === 'rain' ? t('chart.stats.total') : t('chart.stats.avg'),
      icon: 'pi pi-chart-bar',
      value: withUnit(metric === 'rain' ? (hasData ? total : null) : avg),
    };

  // Con trỏ: rê chuột / chạm-kéo trên biểu đồ chọn điểm gần nhất; rời biểu đồ thì quay về điểm đầu (bây giờ / hôm nay).
  const activeIndex = active != null && active < points.length ? active : 0;
  const cursor = xPoints[activeIndex] || null;
  const pickAt = (e) => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect || points.length < 1) return;
    const x = ((e.clientX - rect.left) / rect.width) * 960;
    const i = Math.round(((x - 50) / 860) * (points.length - 1));
    setActive(Math.max(0, Math.min(points.length - 1, i)));
  };
  const unitSuffix = unit === '°C' || unit === '°F' ? '°' : unit ? ` ${unit}` : '';
  const readout = (v) => (v == null ? '-' : `${formatNumber(v, metric === 'uv' || metric === 'pressure' || metric === 'humidity' || metric === 'cloud' ? 0 : 1)}${unitSuffix}`);

  return (
    <section className="forecast-metric-panel">
      <div className="forecast-metric-panel__head">
        <div>
          <div className="forecast-kicker"><i className="pi pi-chart-line" /> {t('chart.kicker')}</div>
          <div className="forecast-metric-title">
            <h3>{t('chart.title')}</h3>
            <span style={{ '--metric-color': meta.color }}><i className={meta.icon} />{label}</span>
            <small>({t(`chart.subtitle.${metric}`)})</small>
          </div>
        </div>
        <div className="forecast-segment forecast-segment--compact">
          <button type="button" className={range === 'hourly' ? 'is-active' : ''} onClick={() => onRangeChange('hourly')}>{t('chart.rangeButton.hourly')}</button>
          <button type="button" className={range === 'daily' ? 'is-active' : ''} onClick={() => onRangeChange('daily')}>{t('chart.rangeButton.daily')}</button>
        </div>
      </div>
      <div className="forecast-metric-chips" role="tablist" aria-label={t('chart.title')}>
        {CHART_METRICS.map((opt) => (
          <button
            key={opt.id}
            type="button"
            role="tab"
            aria-selected={metric === opt.id}
            className={metric === opt.id ? 'is-active' : ''}
            onClick={() => onMetricChange(opt.id)}
            style={{ '--metric-color': opt.color }}
          >
            <i className={opt.icon} />
            {t(opt.labelKey)}
          </button>
        ))}
      </div>
      {cursor && hasData && (
        <div className="forecast-readout" aria-live="polite">
          <span className="forecast-readout__time">{cursor.label}</span>
          <b className="forecast-readout__value" style={{ color: meta.color }}>{readout(cursor.value)}</b>
          {hasAlt && cursor.alt != null && (
            <span className="forecast-readout__alt">{altLabel}: <b>{readout(cursor.alt)}</b></span>
          )}
          {hasArrows && cursor.windFrom && cursor.windFrom !== '-' && <span className="forecast-readout__alt">{cursor.windFrom}</span>}
        </div>
      )}
      <div className="forecast-chart-caption">
        <span><i className="pi pi-info-circle" /> {t('chart.caption', { metric: label, range: rangeText })}</span>
        <span className="forecast-chart-legends">
          <span className="forecast-chart-legend"><i style={{ background: meta.color }} /> {unit ? `${label} (${unit})` : label}</span>
          {hasAlt && (
            <span className="forecast-chart-legend forecast-chart-legend--dashed">
              <i style={{ borderColor: CHART_ALT_COLOR }} /> {altLabel} ({unit})
            </span>
          )}
          {hasArrows && (
            <span className="forecast-chart-legend"><b className="pi pi-arrow-up" /> {t('chart.directionLegend')}</span>
          )}
        </span>
      </div>
      <div className="forecast-svg-chart">
        <svg
          ref={svgRef}
          viewBox="0 0 960 240"
          role="img"
          aria-label={t('chart.aria', { metric: label })}
          className="is-interactive"
          onPointerMove={pickAt}
          onPointerDown={pickAt}
          onPointerLeave={() => setActive(null)}
        >
          {[0, 1, 2, 3, 4].map((tick) => (
            <line key={tick} x1="50" x2="930" y1={52 + tick * 39} y2={52 + tick * 39} />
          ))}
          {hasArrows && xPoints.map((p) => p.arrow != null && (
            <g
              key={`arrow-${p.key}`}
              className={`forecast-wind-arrow ${p.index === activeIndex ? 'is-active' : ''}`}
              transform={`translate(${p.x.toFixed(1)} ${CHART_ARROW_Y}) rotate(${p.arrow})`}
            >
              <path d="M0 -9 L6 5 L0 1.5 L-6 5 Z" />
            </g>
          ))}
          {metric !== 'rain' && <path d={area} fill={meta.color} opacity="0.12" />}
          {hasAlt && <path d={altPath} fill="none" stroke={CHART_ALT_COLOR} strokeWidth="2.4" strokeDasharray="6 5" strokeLinecap="round" />}
          {metric === 'rain'
            ? chartPoints.map((p) => <rect key={p.key} x={p.x - 10} y={p.y} width="20" height={208 - p.y} rx="5" fill={meta.color} opacity={p.value ? 0.9 : 0.25} />)
            : <path d={path} fill="none" stroke={meta.color} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />}
          {cursor && <line className="forecast-cursor" x1={cursor.x} x2={cursor.x} y1="40" y2="208" />}
          {chartPoints.map((p) => (
            <g key={p.key}>
              <circle cx={p.x} cy={p.y} r={p.index === activeIndex ? 7 : 4.5} fill="#fff" stroke={meta.color} strokeWidth="2.5" />
              {(!sparse || p.index % 2 === 0) && (
                <>
                  <text x={p.x} y={p.y - 10} textAnchor="middle">{Math.round(p.value)}{metric === 'temp' || metric === 'dewPoint' ? '°' : ''}</text>
                  <text x={p.x} y="226" textAnchor="middle" className="forecast-x-label">{p.label}</text>
                </>
              )}
            </g>
          ))}
          {hasAlt && cursor?.alt != null && (
            <circle cx={cursor.x} cy={yOf(cursor.alt)} r="5" fill="#fff" stroke={CHART_ALT_COLOR} strokeWidth="2.5" />
          )}
        </svg>
      </div>
      <div className="forecast-stat-grid">
        <StatCard label={t('chart.stats.max')} icon="pi pi-arrow-up-right" value={withUnit(statMax)} sub={t('chart.stats.maxSub')} />
        <StatCard label={t('chart.stats.min')} icon="pi pi-arrow-down-right" value={withUnit(statMin)} sub={t('chart.stats.minSub')} />
        <StatCard label={thirdStat.label} icon={thirdStat.icon} value={thirdStat.value} sub={t(`chart.stats.within.${range}`)} />
      </div>
    </section>
  );
}

function StatCard({ label, icon, value, sub }) {
  return (
    <div className="forecast-stat-card">
      <span>{label}<i className={icon} /></span>
      <b>{value}</b>
      <small>{sub}</small>
    </div>
  );
}

function ForecastHistoryPanel({ history, authenticated, selectedId, prefs, onSelect, onClear, t }) {
  const { mode } = useTheme();
  const menuRef = useRef(null);
  const items = history.items || [];
  const themeMode = THEME_MODES.find((m) => m.value === mode) || THEME_MODES[0];
  const menuItems = [{ label: t('history.clear'), icon: 'pi pi-trash', disabled: !items.length, command: onClear }];

  return (
    <section className="forecast-history-panel">
      <div className="forecast-history-panel__head">
        <div>
          <div className="forecast-kicker"><i className="pi pi-history" /> {t('history.kicker')}</div>
          <div className="forecast-metric-title">
            <h3>{t('history.title')}</h3>
            <span>{t('history.count', { count: items.length })}</span>
            <small>({t('history.sorted')})</small>
          </div>
        </div>
        <div className="forecast-history-actions">
          <div className="forecast-history-theme-tag" title={t('history.themeHint')}>
            <i className={themeMode.icon} />
            <span>{t('history.theme', { mode: t(themeMode.shortLabelKey || themeMode.labelKey) })}</span>
          </div>
          <Menu model={menuItems} popup ref={menuRef} />
          <button
            type="button"
            className="forecast-history-more"
            title={t('history.options')}
            disabled={!authenticated}
            onClick={(e) => menuRef.current?.toggle(e)}
          >
            <i className="pi pi-ellipsis-h" />
          </button>
        </div>
      </div>
      <div className="forecast-history-grid">
        {!authenticated && <span className="faint text-12-5">{t('history.guest')}</span>}
        {authenticated && history.status === 'loading' && !items.length && <span className="faint text-12-5"><i className="pi pi-spin pi-spinner mr-2" />{t('loading')}</span>}
        {authenticated && history.status === 'error' && <span className="faint text-12-5">{t('history.loadFailed')}</span>}
        {authenticated && history.status === 'ready' && !items.length && <span className="faint text-12-5">{t('history.empty')}</span>}
        {items.map((item) => (
          <button key={item.id} type="button" className={`forecast-city-card ${selectedId === item.id ? 'is-active' : ''}`} onClick={() => onSelect(item)}>
            {selectedId === item.id && (
              <span className="forecast-city-card__active">
                <i className="pi pi-circle-fill" /> {t('history.viewing')}
              </span>
            )}
            <div className="forecast-city-card__info">
              <div className="forecast-city-card__top">
                <b>{item.name}</b>
                <small>{historySubtitle(item, t)}</small>
              </div>
              <em>{item.condition && WEATHER_CONDITIONS[item.condition] ? t(WEATHER_CONDITIONS[item.condition].labelKey) : '-'}</em>
            </div>
            <div className="forecast-city-card__temp">
              <b>{formatTemp(item.temp, prefs.tempUnit, false)}</b>
              <small>{t('history.highLow', { max: formatTemp(item.max, prefs.tempUnit, false), min: formatTemp(item.min, prefs.tempUnit, false) })}</small>
            </div>
          </button>
        ))}
      </div>
    </section>
  );
}

/** Dòng phụ của thẻ lịch sử: phần còn lại của tên đầy đủ (tỉnh của xã), không có thì cấp hành chính. */
function historySubtitle(item, t) {
  if (item.fullName && item.name && item.fullName !== item.name && item.fullName.startsWith(item.name)) {
    return item.fullName.slice(item.name.length).replace(/^[,\s]+/, '');
  }
  return item.level ? t(`map:search.groups.${item.level}`, { defaultValue: t('history.searched') }) : t('history.searched');
}

const GLYPH_ICON = {
  sunny: 'pi-sun', partly: 'pi-cloud-sun', rain: 'pi-cloud', storm: 'pi-bolt', clear_night: 'pi-moon', cloudy_night: 'pi-cloud',
};

function WeatherGlyph({ condition, small = false }) {
  const icon = GLYPH_ICON[condition] || 'pi-cloud';
  return <i className={`pi ${icon} forecast-weather-glyph ${small ? 'is-small' : ''} forecast-weather-glyph--${condition}`} />;
}

function buildLayoutData(weather, prefs, t) {
  return {
    hourly: buildHourlyRows(weather, prefs, t),
    weekly: buildWeeklyRows(weather, prefs, t),
    compare: buildCompareRows(weather?.compare, prefs, t),
  };
}

function buildHourlyRows(weather, prefs, t) {
  return (weather?.hourly || []).slice(0, HOURLY_CARD_COUNT).map((h, i) => ({
    time: i === 0 ? t('layout.now') : h.label,
    icon: h.condition,
    temp: formatTemp(h.temp, prefs.tempUnit, false),
    rain: h.rainChance == null ? '-' : `${h.rainChance}%`,
    active: i === 0,
    rainBold: h.rainChance >= RAIN_CHANCE_BOLD,
  }));
}

function dayLabel(d, i, t) {
  if (i === 0) return t('layout.today');
  if (i === 1) return t('layout.tomorrow');
  return capitalize(formatWeekday(d.date, 'long'));
}

function buildWeeklyRows(weather, prefs, t) {
  return (weather?.daily || []).slice(0, WEEKLY_DAY_COUNT).map((d, i) => {
    const confidence = FORECAST_CONFIDENCE[d.confidence] || FORECAST_CONFIDENCE.MEDIUM;
    return {
      key: d.dateLabel || i,
      raw: d,
      day: dayLabel(d, i, t),
      condition: WEATHER_CONDITIONS[d.condition] ? t(WEATHER_CONDITIONS[d.condition].labelKey) : '-',
      icon: d.condition,
      maxTemp: formatTemp(d.max, prefs.tempUnit, false),
      minTemp: formatTemp(d.min, prefs.tempUnit, false),
      rain: d.rainChance == null ? '-' : `${d.rainChance}%`,
      humidity: d.humidity == null ? '-' : `${formatNumber(d.humidity, 0)}%`,
      wind: formatWind(d.windSpeed, prefs.windUnit),
      confidence: t(confidence.labelKey),
      confidenceTone: confidence.tone,
    };
  });
}

function buildCompareRows(compare, prefs, t) {
  if (!compare?.available || !compare.metrics?.length) return [];
  return COMPARE_METRICS
    .map((code) => compare.metrics.find((m) => m.metric === code))
    .filter(Boolean)
    .map((m) => {
      const isTemp = m.metric.startsWith('TEMP');
      const isWind = m.metric === 'WIND_SPEED_AVG';
      const digits = isWind ? windDigits(prefs.windUnit) : COMPARE_DIGITS[m.metric] ?? 0;
      const fmt = (v) => {
        if (v == null) return '-';
        if (isTemp) return formatTemp(v, prefs.tempUnit);
        if (isWind) return formatWind(v * 3.6, prefs.windUnit);
        return formatMeasure(v, digits, m.unit === '%' ? '%' : ` ${m.unit || ''}`.trimEnd());
      };
      // Chênh lệch: nhiệt độ đổi theo toTempDelta (không cộng 32), gió m/s -> đơn vị người dùng.
      const delta = m.delta == null ? null : isTemp ? toTempDelta(m.delta, prefs.tempUnit) : isWind ? toWindUnit(m.delta * 3.6, prefs.windUnit) : m.delta;
      const unit = isTemp ? tempUnitLabel(prefs.tempUnit) : isWind ? ` ${windUnitLabel(prefs.windUnit)}` : m.unit === '%' ? '%' : m.unit ? ` ${m.unit}` : '';
      const flat = m.trend === 'FLAT' || !delta;
      const trend = flat ? 'flat' : delta > 0 ? 'up' : 'down';
      const value = signed(Math.abs(delta ?? 0), digits, unit).replace('+', '');
      return {
        key: m.metric,
        metric: t(`compare.metrics.${m.metric}`),
        yesterday: fmt(m.yesterday),
        today: fmt(m.today),
        trend,
        trendText: flat ? t('layout.trend.flat') : t(`layout.trend.${trend}`, { value }),
        danger: trend === 'up' && (isTemp || isWind),
      };
    });
}

function metricUnit(metric, prefs) {
  if (metric === 'temp') return tempUnitLabel(prefs.tempUnit);
  if (metric === 'wind') return windUnitLabel(prefs.windUnit);
  if (metric === 'dewPoint') return tempUnitLabel(prefs.tempUnit);
  if (metric === 'rain') return 'mm';
  if (metric === 'pressure') return 'hPa';
  if (metric === 'visibility') return 'km';
  if (metric === 'uv') return '';
  return '%';
}

function buildMetricChartData(weather, prefs, range, t) {
  const daily = range === 'daily';
  const rows = daily ? (weather.daily || []).slice(0, CHART_DAILY_POINTS) : (weather.hourly || []).slice(0, CHART_HOURLY_POINTS);
  const label = (r, i) => (daily ? dayLabel(r, i, t) : i === 0 ? t('layout.now') : r.label);
  const series = (pick, convert = (v) => v, extra = () => ({})) => {
    const raw = rows.map(pick);
    return {
      points: rows.map((r, i) => ({
        key: `${range}-${i}`, index: i, label: label(r, i), value: raw[i] == null ? null : convert(raw[i]), ...extra(r),
      })),
    };
  };
  const wind = (v) => (v == null ? null : toWindUnit(v, prefs.windUnit));
  const temp = (v) => toTempUnit(v, prefs.tempUnit);
  return {
    humidity: series((r) => r.humidity ?? null),
    // Gió: tốc độ (theo giờ / trung bình ngày) + gió giật (theo giờ / lớn nhất ngày) + hướng gió (theo giờ / chủ đạo ngày).
    wind: series((r) => r.windSpeed ?? null, wind, (r) => ({
      alt: wind(daily ? r.windGustsMax : r.windGusts),
      arrow: windArrowAngle(r.windDegrees),
      windFrom: windFromText(t, r),
    })),
    rain: series((r) => (daily ? r.precipitationSum : r.precipitation) ?? null),
    // Nhiệt độ + nhiệt độ cảm nhận (theo giờ / cao nhất ngày).
    temp: series((r) => (daily ? r.max : r.temp) ?? null, temp, (r) => {
      const feels = daily ? r.feelsMax : r.feelsLike;
      return { alt: feels == null ? null : temp(feels) };
    }),
    pressure: series((r) => (daily ? r.pressureMean : r.pressure) ?? null),
    dewPoint: series((r) => (daily ? r.dewPointMean : r.dewPoint) ?? null, temp),
    visibility: series((r) => (daily ? r.visibilityMin : r.visibility) ?? null),
    uv: series((r) => (daily ? r.uvIndexMax : r.uvIndex) ?? null),
    cloud: series((r) => (daily ? r.cloudCoverMean : r.cloudCover) ?? null),
  };
}

function capitalize(value) {
  return value ? value.charAt(0).toLocaleUpperCase() + value.slice(1) : '-';
}
