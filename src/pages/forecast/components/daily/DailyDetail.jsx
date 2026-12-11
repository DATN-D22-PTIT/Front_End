import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { formatMeasure, formatNumber, formatTemp, formatTime, formatWind } from '@/utils/format';
import { windDirectionText } from '@/utils/weatherCode';
import { durationText, hpa, jkg, km, mm, pct } from '../../utils/display';
import { uvLevelOf } from '../../utils/levels';
import { CHART_METRICS } from '../../constants/layout';
import FactList from '../common/FactList';
import WindArrow from '../common/WindArrow';
import DayCharts from './DayCharts';
import './DailyDetail.css';

/**
 * Chi tiết một ngày (mở rộng dòng ở bảng 7 ngày): 4 ô tóm tắt (nhiệt độ, mưa, gió, nắng & UV), biểu đồ nhiệt độ và mưa theo
 * giờ, các chỉ số còn lại của /forecast/daily nằm sau nút "Xem thêm chỉ số". Bấm một chỉ số có số liệu theo giờ thì khung
 * biểu đồ chuyển sang chỉ số đó, bấm lại để bỏ chọn.
 */
export default function DailyDetail({ day, prefs, locationId }) {
  const { t } = useTranslation('forecast');
  const [showMore, setShowMore] = useState(false);
  // Chỉ số đang xem biểu đồ: { id, view, label }; null = hai biểu đồ mặc định.
  const [picked, setPicked] = useState(null);
  const chartsRef = useRef(null);
  const temp = (v) => formatTemp(v, prefs.tempUnit);
  const wind = (v) => formatWind(v, prefs.windUnit);
  const range = (a, b, fn) => (a == null && b == null ? '-' : `${fn(a)} – ${fn(b)}`);
  const uv = uvLevelOf(day.uvIndexMax);
  const d = (key) => t(`daily.items.${key}`);
  const pick = (id, view, label) => ({
    active: picked?.id === id,
    onSelect: () => {
      setPicked((prev) => (prev?.id === id ? null : { id, view, label }));
      requestAnimationFrame(() => chartsRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }));
    },
  });
  /** view: biểu đồ mở khi bấm; null = chỉ số không có số liệu theo giờ. */
  const item = (key, label, value, view, extra = {}) => ({ key, label, value, ...(view ? pick(key, view, label) : {}), ...extra });

  const tiles = [
    {
      key: 'temp',
      icon: 'pi pi-sun',
      title: t('weather:metrics.temperature'),
      value: range(day.min, day.max, temp),
      view: 'temp',
      lines: [
        item('feels', t('weather:metrics.feelsLike'), range(day.feelsMin, day.feelsMax, temp), 'temp'),
        item('humidity', t('weather:metrics.humidity'), pct(day.humidity), 'humidity'),
      ],
    },
    {
      key: 'rain',
      icon: 'pi pi-cloud-download',
      title: t('weather:metrics.rainChance'),
      value: pct(day.rainChance),
      view: 'rainChance',
      lines: [
        item('rainTotal', d('precipitationSum'), mm(day.precipitationSum), 'rainAmount'),
        item('rainHours', d('precipitationHours'), day.precipitationHours == null ? '-' : t('units.hours', { value: formatNumber(day.precipitationHours, 0) }), 'rainAmount'),
      ],
    },
    {
      key: 'wind',
      icon: 'pi pi-compass',
      title: day.windDirection
        ? t('weather:metrics.windWithDirection', { direction: windDirectionText(day.windDirection) })
        : t('weather:metrics.wind'),
      value: wind(day.windSpeed),
      arrow: day.windDegrees,
      view: 'wind',
      lines: [
        item('windMax', t('daily.tiles.windMax'), wind(day.windSpeedMax), 'wind'),
        item('gusts', t('weather:metrics.windGusts'), wind(day.windGustsMax), 'wind'),
      ],
    },
    {
      key: 'uv',
      icon: 'pi pi-shield',
      title: d('uvMax'),
      value: day.uvIndexMax == null ? '-' : formatNumber(day.uvIndexMax, 1),
      color: uv?.color,
      sub: uv ? t(uv.labelKey) : null,
      view: 'uv',
      lines: [
        item('sun', d('sunriseSunset'), day.sunrise || day.sunset ? `${formatTime(day.sunrise)} – ${formatTime(day.sunset)}` : '-'),
        item('sunshine', t('sunMoon.sunshine'), durationText(day.sunshine), 'sunshine'),
      ],
    },
  ];

  const more = [
    item('tempMean', d('tempMean'), temp(day.mean), 'temp'),
    item('dewPoint', d('dewPointMean'), temp(day.dewPointMean), 'dewPoint'),
    ...(day.humidityMin != null || day.humidityMax != null
      ? [item('humidityRange', t('daily.tiles.humidityRange'), range(day.humidityMin, day.humidityMax, pct), 'humidity')]
      : []),
    item('rainSum', t('detail.items.rain'), mm(day.rainSum), 'rainAmount'),
    item('showersSum', t('detail.items.showers'), mm(day.showersSum), 'rainAmount'),
    ...(day.snowfallSum > 0 ? [item('snowfall', t('detail.items.snowfall'), `${formatNumber(day.snowfallSum, 1)} cm`)] : []),
    item('cloudMean', d('cloudMean'), pct(day.cloudCoverMean), 'cloud'),
    item('visibilityMin', d('visibilityMin'), km(day.visibilityMin), 'visibility'),
    item('pressureMean', d('pressureMean'), hpa(day.pressureMean), 'pressure'),
    item('pressureMin', d('pressureMin'), hpa(day.pressureMin), 'pressure'),
    item('daylight', t('sunMoon.daylight'), durationText(day.daylight)),
    item('shortwaveSum', d('shortwaveSum'), formatMeasure(day.shortwaveSum, 1, ' MJ/m²'), 'radiation'),
    item('uvClearSkyMax', d('uvClearSkyMax'), day.uvIndexClearSkyMax == null ? '-' : formatNumber(day.uvIndexClearSkyMax, 1), 'uvClear'),
    item('capeMax', d('capeMax'), jkg(day.capeMax), 'cape'),
    item('et0', d('et0Sum'), mm(day.et0Sum), 'et0', { title: t('detail.hints.et0') }),
    item('moon', t('sunMoon.moon'), day.moon?.key ? t(`sunMoon.moonPhases.${day.moon.key}`) : '-', null, {
      sub: day.moon?.illumination != null ? t('sunMoon.illuminationValue', { value: formatNumber(day.moon.illumination, 0) }) : null,
    }),
  ];

  return (
    <div className="daily-detail">
      <div className="day-tiles">
        {tiles.map((tile) => (
          <section key={tile.key} className="day-tile">
            <div className={`day-pick ${picked?.id === tile.key ? 'is-active' : ''}`}>
              <h4>
                <button type="button" className="day-pick__btn" aria-pressed={picked?.id === tile.key} onClick={pick(tile.key, tile.view, tile.title).onSelect}>
                  <i className={tile.icon} /> {tile.title}
                </button>
              </h4>
              <div className="day-tile__value tabular">
                {tile.color && <span className="level-dot" style={{ '--level-color': tile.color }} />}
                {tile.value}
                {tile.arrow != null && <WindArrow degrees={tile.arrow} />}
                {tile.sub && <small>{tile.sub}</small>}
              </div>
            </div>
            {tile.lines.map((line) => (
              <div key={line.key} className={`day-tile__line ${line.onSelect ? 'day-pick' : ''} ${line.active ? 'is-active' : ''}`}>
                {line.onSelect ? (
                  <button type="button" className="day-pick__btn" aria-pressed={line.active} onClick={line.onSelect}>{line.label}</button>
                ) : (
                  <span>{line.label}</span>
                )}
                <b className="tabular">{line.value}</b>
              </div>
            ))}
          </section>
        ))}
      </div>

      <div className="forecast-metric-chips daily-detail__chips" role="group" aria-label={t('daily.tiles.hint')} title={t('daily.tiles.hint')}>
        {CHART_METRICS.map((m) => {
          const active = picked?.view === m.dayView;
          return (
            <button
              key={m.id}
              type="button"
              className={active ? 'is-active' : ''}
              aria-pressed={active}
              style={{ '--metric-color': m.color }}
              onClick={() => setPicked(active ? null : { id: `chip-${m.id}`, view: m.dayView, label: t(m.labelKey) })}
            >
              <i className={m.icon} />
              {t(m.labelKey)}
            </button>
          );
        })}
      </div>

      <div ref={chartsRef} className="daily-detail__charts">
        <DayCharts
          locationId={locationId}
          date={day.date}
          prefs={prefs}
          view={picked?.view}
          viewLabel={picked?.label}
          onClose={() => setPicked(null)}
        />
      </div>

      <button type="button" className="daily-detail__more" aria-expanded={showMore} onClick={() => setShowMore((v) => !v)}>
        {t(showMore ? 'daily.tiles.less' : 'daily.tiles.more')} <i className={`pi pi-chevron-${showMore ? 'up' : 'down'}`} />
      </button>
      {showMore && <div className="daily-detail__facts"><FactList items={more} /></div>}
    </div>
  );
}
