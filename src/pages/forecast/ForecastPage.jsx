import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router-dom';
import { Button } from 'primereact/button';
import { usePreferences } from '@/hooks/usePreferences';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import { QUERY_PARAMS } from '@/constants/routes';
import { forecastApi } from '@/services/forecastApi';
import { getErrorMessage } from '@/utils/apiError';
import { WEATHER_CONDITIONS, FORECAST_CONFIDENCE } from '@/constants/weatherConditions';
import { formatMeasure, formatNumber, formatTemp, formatTime, formatWeekday, formatWind, signed, toTempUnit, windDigits, windUnitLabel } from '@/utils/format';
import LocationBar from './components/hero/LocationBar';
import CurrentHero from './components/hero/CurrentHero';
import { useForecast } from './hooks/useForecast';
import { useAirQuality } from './hooks/useAirQuality';
import { provinceCodeOf } from './utils/airQuality';
import { forecastMockCompare, forecastMockCurrent, forecastMockHourly, forecastMockStations, forecastMockWeekly } from '@/mocks/forecastMockData';
import './ForecastPage.css';

const TAB_KEYS = ['hourly', 'daily', 'compare'];
const METRIC_OPTIONS = [
  { id: 'humidity', label: 'Độ ẩm', icon: 'pi pi-cloud', unit: '%', color: '#0284c7' },
  { id: 'wind', label: 'Gió', icon: 'pi pi-compass', unit: 'km/h', color: '#0d9488' },
  { id: 'rain', label: 'Mưa', icon: 'pi pi-cloud', unit: 'mm', color: '#2563eb' },
  { id: 'temp', label: 'Nhiệt độ', icon: 'pi pi-sun', unit: '°C', color: '#d97706' },
];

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
  const [activeHeroMetric, setActiveHeroMetric] = useState(null);
  const [selectedHour, setSelectedHour] = useState(null);
  const [chartMetric, setChartMetric] = useState('humidity');
  const [chartRange, setChartRange] = useState('hourly');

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

  const changeLocation = (loc, from = 'manual') => {
    setSelectedHour(null);
    setSource(from);
    setLocation(loc);
    setParams({ [QUERY_PARAMS.REGION]: loc.id });
    if (isAuthenticated && loc.id) forecastApi.addRecent(loc.id).catch(() => { });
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
    updatePrefs({ defaultRegion: { code: location.id, name: location.name, lat: location.lat, lon: location.lon } });
    toast.success(t('toast.defaultSet', { name: location.name }));
  };

  const displayWeather = useMemo(
    () => ({
      observedAt: forecast.weather?.observedAt || new Date(),
      current: forecast.weather?.current || forecastMockCurrent,
      hourly: forecast.weather?.hourly || [],
      daily: forecast.weather?.daily || [],
      compare: forecast.weather?.compare || null,
      warnings: forecast.weather?.warnings || [],
    }),
    [forecast.weather],
  );

  const layoutData = useMemo(() => buildLayoutData(displayWeather, prefs, t), [displayWeather, prefs, t]);
  const selectedHourIndex = selectedHour?.hourly === displayWeather.hourly ? selectedHour.index : 0;
  const selectedForecast = selectedHourIndex > 0
    ? displayWeather.hourly[selectedHourIndex] || forecastMockHourly[selectedHourIndex]
    : null;
  const heroWeather = selectedForecast
    ? {
      ...displayWeather,
      current: displayWeather.hourly.length
        ? selectedForecast
        : { ...forecastMockCurrent, ...selectedForecast, condition: selectedForecast.icon, rainChance: selectedForecast.rain },
    }
    : displayWeather;
  const chartData = useMemo(() => buildMetricChartData(displayWeather, prefs, chartRange), [displayWeather, prefs, chartRange]);
  const noData = forecast.weather && (forecast.weather.current == null || (forecast.weather.warnings || []).includes('NO_DATA'));

  return (
    <div className="page forecast-page">
      <LocationBar
        location={location}
        source={source}
        isDefault={prefs.defaultRegion.code === location.id}
        onChange={changeLocation}
        onLocate={locate}
        locating={locating}
        onSetDefault={setDefault}
        authenticated={isAuthenticated}
      />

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
          <span>{t('loading')} · đang hiển thị dữ liệu mẫu</span>
        </div>
      )}

      <CurrentHero
        weather={heroWeather}
        selectedTime={selectedForecast?.time || selectedForecast?.label}
        prefs={prefs}
        air={selectedForecast ? null : airQuality.data?.current}
        activeMetric={activeHeroMetric}
        onMetricClick={(metric) => setActiveHeroMetric((prev) => (prev === metric ? null : metric))}
      />

      <div className="forecast-tabs-section">
        <ForecastTabs value={tab} onChange={setTab} t={t} />
        {noData && (
          <div className="faint text-12-5 mt-2">
            <i className="pi pi-exclamation-circle mr-2" />
            {t('errors.noData')} · đang dùng mock data cho phần thiếu
          </div>
        )}
        {tab === 'hourly' && (
          <LayoutHourly
            rows={layoutData.hourly}
            selectedIndex={selectedHourIndex}
            onSelect={(index) => setSelectedHour({ hourly: displayWeather.hourly, index })}
          />
        )}
        {tab === 'daily' && <LayoutWeekly rows={layoutData.weekly} />}
        {tab === 'compare' && <LayoutCompare rows={layoutData.compare} />}
      </div>

      <ForecastMetricPanel
        metric={chartMetric}
        range={chartRange}
        onMetricChange={setChartMetric}
        onRangeChange={setChartRange}
        data={chartData}
      />

      <ForecastHistoryPanel
        stations={forecastMockStations}
        selectedId={location?.id}
        onSelect={(station) => changeLocation({ id: station.id, name: station.province, lat: null, lon: null, level: 'PROVINCE', parentId: null }, 'manual')}
      />
    </div>
  );
}

function ForecastTabs({ value, onChange, t }) {
  return (
    <div className="forecast-tabs" role="tablist">
      {TAB_KEYS.map((key) => (
        <button key={key} type="button" className={value === key ? 'is-active' : ''} role="tab" aria-selected={value === key} onClick={() => onChange(key)}>
          {key === 'daily' ? '7 ngày' : key === 'compare' ? 'Đối chiếu hôm qua' : t(`tabs.${key}`)}
        </button>
      ))}
    </div>
  );
}

function LayoutHourly({ rows, selectedIndex, onSelect }) {
  return (
    <section className="forecast-panel forecast-hourly-panel">
      <h3>Dự báo thời tiết theo vị trí</h3>
      <div className="forecast-hourly-wrap">
        <span className="forecast-edge forecast-edge--left" />
        <div className="forecast-hourly-strip">
          {rows.map((item, index) => (
            <button
              key={`${index}-${item.time}`}
              type="button"
              className={`forecast-hour-card ${index === selectedIndex ? 'is-active' : ''}`}
              aria-pressed={index === selectedIndex}
              aria-label={`${item.time}, ${item.temp}, mưa ${item.rain}`}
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
    </section>
  );
}

function LayoutWeekly({ rows }) {
  return (
    <section className="forecast-panel">
      <h3>Dự báo 7 ngày tới</h3>
      <div className="forecast-table-wrap">
        <table className="forecast-table">
          <thead>
            <tr>
              <th>Ngày</th>
              <th>Thời tiết</th>
              <th>Nhiệt độ</th>
              <th>Mưa</th>
              <th>Độ ẩm</th>
              <th>Gió</th>
              <th>Độ tin cậy</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.day}>
                <td><b>{row.day}</b></td>
                <td><span className="forecast-weather-cell"><WeatherGlyph condition={row.icon} small />{row.condition}</span></td>
                <td><b className="tone-text-brand">{row.maxTemp}</b> / <span className="faint">{row.minTemp}</span></td>
                <td className="tone-text-info">{row.rain}</td>
                <td>{row.humidity}</td>
                <td>{row.wind}</td>
                <td><span className={`forecast-confidence forecast-confidence--${row.confidenceTone}`}>{row.confidence}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function LayoutCompare({ rows }) {
  return (
    <section className="forecast-panel">
      <h3>Đối chiếu dữ liệu hôm qua và hôm nay</h3>
      <div className="forecast-table-wrap">
        <table className="forecast-table">
          <thead>
            <tr>
              <th>Chỉ số</th>
              <th>Hôm qua</th>
              <th>Hôm nay</th>
              <th>Xu hướng</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((item) => (
              <tr key={item.metric}>
                <td><b>{item.metric}</b></td>
                <td>{item.yesterday}</td>
                <td>{item.today}</td>
                <td><span className={`forecast-trend ${item.danger ? 'is-danger' : 'is-good'}`}><i className={`pi ${item.trend === 'up' ? 'pi-arrow-up-right' : 'pi-arrow-down-right'}`} />{item.trendText}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function ForecastMetricPanel({ metric, range, onMetricChange, onRangeChange, data }) {
  const meta = METRIC_OPTIONS.find((m) => m.id === metric) || METRIC_OPTIONS[0];
  const points = data[metric] || [];
  const max = Math.max(...points.map((p) => p.value), 1);
  const min = Math.min(...points.map((p) => p.value), 0);
  const span = max - min || 1;
  const chartPoints = points.map((p, i) => {
    const x = 50 + (i / Math.max(points.length - 1, 1)) * 860;
    const y = 198 - ((p.value - min) / span) * 145;
    return { ...p, x, y };
  });
  const path = chartPoints.map((p, i) => `${i ? 'L' : 'M'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  const area = chartPoints.length ? `${path} L ${chartPoints.at(-1).x.toFixed(1)} 208 L ${chartPoints[0].x.toFixed(1)} 208 Z` : '';
  const avg = points.length ? points.reduce((sum, p) => sum + p.value, 0) / points.length : 0;

  return (
    <section className="forecast-metric-panel">
      <div className="forecast-metric-panel__head">
        <div>
          <div className="forecast-kicker"><i className="pi pi-chart-line" /> PHÂN TÍCH CHUYÊN SÂU THEO DÕI KHÍ TƯỢNG</div>
          <div className="forecast-metric-title">
            <h3>Biểu đồ diễn biến:</h3>
            <span style={{ '--metric-color': meta.color }}><i className={meta.icon} />{meta.label}</span>
            <small>({metric === 'rain' ? 'Biểu đồ cột lượng mưa & xác suất' : metric === 'wind' ? 'Biểu đồ vận tốc & vector hướng gió' : metric === 'temp' ? 'Biểu đồ nhiệt độ chu kỳ ngày đêm' : 'Biểu đồ miền sóng biến thiên độ ẩm'})</small>
          </div>
        </div>
        <div className="forecast-metric-controls">
          <div className="forecast-segment">
            {METRIC_OPTIONS.map((opt) => (
              <button key={opt.id} type="button" className={metric === opt.id ? 'is-active' : ''} onClick={() => onMetricChange(opt.id)} style={{ '--metric-color': opt.color }}>
                <i className={opt.icon} />
                {opt.label}
              </button>
            ))}
          </div>
          <div className="forecast-segment forecast-segment--compact">
            <button type="button" className={range === 'hourly' ? 'is-active' : ''} onClick={() => onRangeChange('hourly')}>24 Giờ</button>
            <button type="button" className={range === 'daily' ? 'is-active' : ''} onClick={() => onRangeChange('daily')}>7 Ngày</button>
          </div>
        </div>
      </div>
      <div className="forecast-chart-caption">
        <span><i className="pi pi-info-circle" /> {meta.label} dự báo theo chu kỳ {range === 'hourly' ? '24 giờ' : '7 ngày'}.</span>
        <span className="forecast-chart-legend"><i style={{ background: meta.color }} /> {meta.label} ({meta.unit})</span>
      </div>
      <div className="forecast-svg-chart">
        <svg viewBox="0 0 960 240" role="img" aria-label={`Biểu đồ ${meta.label}`}>
          {[0, 1, 2, 3, 4].map((tick) => (
            <line key={tick} x1="50" x2="930" y1={52 + tick * 39} y2={52 + tick * 39} />
          ))}
          {metric !== 'rain' && <path d={area} fill={meta.color} opacity="0.12" />}
          {metric === 'rain'
            ? chartPoints.map((p) => <rect key={p.label} x={p.x - 10} y={p.y} width="20" height={208 - p.y} rx="5" fill={meta.color} opacity={p.value ? 0.9 : 0.25} />)
            : <path d={path} fill="none" stroke={meta.color} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />}
          {chartPoints.map((p) => (
            <g key={p.label}>
              <circle cx={p.x} cy={p.y} r="4.5" fill="#fff" stroke={meta.color} strokeWidth="2.5" />
              <text x={p.x} y={p.y - 10} textAnchor="middle">{Math.round(p.value)}{metric === 'temp' ? '°' : ''}</text>
              <text x={p.x} y="226" textAnchor="middle" className="forecast-x-label">{p.label}</text>
            </g>
          ))}
        </svg>
      </div>
      <div className="forecast-stat-grid">
        <StatCard label="Giá trị cao nhất" icon="pi pi-arrow-up-right" value={`${formatNumber(max, 1)} ${meta.unit}`} sub="Đỉnh trong chu kỳ" />
        <StatCard label="Giá trị thấp nhất" icon="pi pi-arrow-down-right" value={`${formatNumber(min, 1)} ${meta.unit}`} sub="Mức tối thiểu" />
        <StatCard label={metric === 'rain' ? 'Tổng mưa dự kiến' : 'Trung bình chu kỳ'} icon="pi pi-chart-bar" value={`${formatNumber(metric === 'rain' ? points.reduce((s, p) => s + p.value, 0) : avg, 1)} ${meta.unit}`} sub={range === 'hourly' ? 'Trong 24 giờ' : 'Trong 7 ngày'} />
        <StatCard label="Đánh giá từ AI Twin" icon="pi pi-sparkles" value={metric === 'rain' && max > 2 ? 'Có đợt mưa rào' : metric === 'wind' && max > 20 ? 'Gió giật chiều tối' : 'Ổn định'} sub="Dự báo mô hình phân giải cao" />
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

function ForecastHistoryPanel({ stations, selectedId, onSelect }) {
  return (
    <section className="forecast-history-panel">
      <div className="forecast-history-panel__head">
        <div>
          <div className="forecast-kicker"><i className="pi pi-history" /> KHU VỰC ĐÃ TÌM KIẾM (LỊCH SỬ)</div>
          <div className="forecast-metric-title">
            <h3>Thời tiết</h3>
            <span>{stations.length} địa điểm</span>
            <small>(Sắp xếp theo thời gian mới nhất)</small>
          </div>
        </div>
        <div className="forecast-history-actions">
          <div className="forecast-history-theme-tag" title="Tự động đồng bộ theo chế độ hiển thị">
            <i className="pi pi-sun" />
            <span>Theo Web (Sáng)</span>
          </div>
          <button type="button" className="forecast-history-more" title="Tùy chọn lịch sử"><i className="pi pi-ellipsis-h" /></button>
        </div>
      </div>
      <div className="forecast-history-grid">
        {stations.map((station) => (
          <button key={station.id} type="button" className={`forecast-city-card ${selectedId === station.id ? 'is-active' : ''}`} onClick={() => onSelect(station)}>
            {selectedId === station.id && (
              <span className="forecast-city-card__active">
                <i className="pi pi-circle-fill" /> Đang xem
              </span>
            )}
            <div className="forecast-city-card__info">
              <div className="forecast-city-card__top">
                <b>{station.province}</b>
                <small>{station.region || 'Vị trí đã tìm'}</small>
              </div>
              <em>{station.forecastSummary}</em>
            </div>
            <div className="forecast-city-card__temp">
              <b>{station.temp}°</b>
              <small>C:{station.temp + 2}° T:{station.temp - 5}°</small>
            </div>
          </button>
        ))}
      </div>
    </section>
  );
}

function WeatherGlyph({ condition, small = false }) {
  const icon = condition === 'sunny' ? 'pi-sun' : condition === 'rain' ? 'pi-cloud' : condition === 'storm' ? 'pi-bolt' : condition === 'partly' ? 'pi-cloud-sun' : 'pi-cloud';
  return <i className={`pi ${icon} forecast-weather-glyph ${small ? 'is-small' : ''} forecast-weather-glyph--${condition}`} />;
}

function buildLayoutData(weather, prefs, t) {
  return {
    hourly: buildHourlyRows(weather, prefs),
    weekly: buildWeeklyRows(weather, prefs, t),
    compare: buildCompareRows(weather?.compare, prefs, t),
  };
}

function buildHourlyRows(weather, prefs) {
  const rows = (weather?.hourly || []).slice(0, 11).map((h, i) => ({
    time: i === 0 ? 'Bây giờ' : h.label,
    icon: h.condition,
    temp: formatTemp(h.temp, prefs.tempUnit, false),
    rain: h.rainChance == null ? '-' : `${h.rainChance}%`,
    active: i === 0,
    rainBold: h.rainChance >= 60,
  }));
  return rows.length ? rows : forecastMockHourly.map((h) => ({ ...h, temp: `${h.temp}°`, rain: `${h.rain}%` }));
}

function buildWeeklyRows(weather, prefs, t) {
  const rows = (weather?.daily || []).slice(0, 7).map((d, i) => {
    const confidence = FORECAST_CONFIDENCE[d.confidence] || FORECAST_CONFIDENCE.MEDIUM;
    return {
      day: i === 0 ? 'Hôm nay' : i === 1 ? 'Ngày mai' : capitalize(formatWeekday(d.date, 'long')),
      condition: WEATHER_CONDITIONS[d.condition] ? t(WEATHER_CONDITIONS[d.condition].labelKey) : d.condition,
      icon: d.condition,
      maxTemp: formatTemp(d.max, prefs.tempUnit, false),
      minTemp: formatTemp(d.min, prefs.tempUnit, false),
      rain: d.rainChance == null ? '-' : `${d.rainChance}%`,
      humidity: d.humidityAvg == null ? '-' : `${formatNumber(d.humidityAvg, 0)}%`,
      wind: formatWind(d.windSpeed, prefs.windUnit),
      confidence: t(confidence.labelKey),
      confidenceTone: confidence.tone,
    };
  });
  return rows.length ? rows : forecastMockWeekly.map((d) => ({ ...d, maxTemp: `${d.maxTemp}°`, minTemp: `${d.minTemp}°`, rain: `${d.rain}%`, humidity: `${d.humidity}%`, wind: `${d.wind} km/h` }));
}

function buildCompareRows(compare, prefs, t) {
  if (!compare?.available || !compare.metrics?.length) return forecastMockCompare;
  const digits = { PRECIP_TOTAL: 1, WIND_SPEED_AVG: 1, HUMIDITY_AVG: 0, PRESSURE_AVG: 0 };
  return compare.metrics.slice(0, 4).map((m) => {
    const isTemp = m.metric.startsWith('TEMP');
    const isWind = m.metric === 'WIND_SPEED_AVG';
    const fmt = (v) => {
      if (v == null) return '-';
      if (isTemp) return formatTemp(v, prefs.tempUnit);
      if (isWind) return formatWind(v * 3.6, prefs.windUnit);
      return formatMeasure(v, digits[m.metric] ?? 0, m.unit === '%' ? '%' : ` ${m.unit || ''}`.trimEnd());
    };
    const delta = isTemp ? toTempUnit(m.delta, prefs.tempUnit) : isWind ? (prefs.windUnit === 'ms' ? m.delta : m.delta * 3.6) : m.delta;
    const unit = isTemp ? `°${prefs.tempUnit}` : isWind ? ` ${windUnitLabel(prefs.windUnit)}` : m.unit === '%' ? '%' : m.unit ? ` ${m.unit}` : '';
    const flat = m.trend === 'FLAT' || delta === 0;
    return {
      metric: t(`compare.metrics.${m.metric}`),
      yesterday: fmt(m.yesterday),
      today: fmt(m.today),
      trend: delta > 0 ? 'up' : 'down',
      trendText: flat ? 'Không đổi' : signed(delta, isWind ? windDigits(prefs.windUnit) : digits[m.metric] ?? 0, unit).replace('+', 'Tăng ').replace('-', 'Giảm '),
      danger: delta > 0 && (isTemp || isWind),
    };
  });
}

function buildMetricChartData(weather, prefs, range) {
  const source = range === 'daily' ? (weather.daily || []).slice(0, 7) : (weather.hourly || []).slice(0, 12);
  const fallback = range === 'daily' ? forecastMockWeekly : forecastMockHourly;
  const rows = source.length ? source : fallback;
  return {
    humidity: rows.map((r, i) => ({ label: labelOf(r, i, range), value: Number(r.humidity ?? r.humidityAvg ?? 62 + (i % 4) * 5) })),
    wind: rows.map((r, i) => ({ label: labelOf(r, i, range), value: Number(r.windSpeed ?? r.wind ?? 10 + (i % 5) * 3) })),
    rain: rows.map((r, i) => ({ label: labelOf(r, i, range), value: Number(r.precipitation ?? r.precipitationSum ?? (r.rain ? Number.parseFloat(r.rain) / 12 : i % 3 ? 1.5 : 0)) })),
    temp: rows.map((r, i) => ({ label: labelOf(r, i, range), value: Number(r.temp ?? r.max ?? r.maxTemp ?? 28 + (i % 4)) })),
  };
}

function labelOf(row, index, range) {
  if (range === 'daily') return row.day || row.dayName || row.label || `Ngày ${index + 1}`;
  return index === 0 ? 'Bây giờ' : row.label || row.time || `${String(index + 12).padStart(2, '0')}:00`;
}

function capitalize(value) {
  return value ? value.charAt(0).toLocaleUpperCase() + value.slice(1) : '-';
}
