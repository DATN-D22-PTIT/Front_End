import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { formatMeasure, formatNumber, formatTemp, formatTime, formatWind } from '@/utils/format';
import { windDirectionText } from '@/utils/weatherCode';
import { durationText, hpa, jkg, km, mm, pct } from '../../utils/display';
import { uvLevelOf } from '../../utils/levels';
import FactList from '../common/FactList';
import WindArrow from '../common/WindArrow';
import DayCharts from './DayCharts';
import './DailyDetail.css';

/**
 * Chi tiết một ngày (mở rộng dòng ở bảng 7 ngày): 4 ô tóm tắt (nhiệt độ, mưa, gió, nắng & UV), biểu đồ nhiệt độ và mưa theo
 * giờ, các chỉ số còn lại của /forecast/daily nằm sau nút "Xem thêm chỉ số".
 */
export default function DailyDetail({ day, prefs, locationId }) {
  const { t } = useTranslation('forecast');
  const [showMore, setShowMore] = useState(false);
  const temp = (v) => formatTemp(v, prefs.tempUnit);
  const wind = (v) => formatWind(v, prefs.windUnit);
  const range = (a, b, fn) => (a == null && b == null ? '-' : `${fn(a)} – ${fn(b)}`);
  const uv = uvLevelOf(day.uvIndexMax);
  const d = (key) => t(`daily.items.${key}`);
  const item = (key, label, value, extra = {}) => ({ key, label, value, ...extra });

  const tiles = [
    {
      key: 'temp',
      icon: 'pi pi-sun',
      title: t('weather:metrics.temperature'),
      value: range(day.min, day.max, temp),
      lines: [
        [t('weather:metrics.feelsLike'), range(day.feelsMin, day.feelsMax, temp)],
        [t('weather:metrics.humidity'), pct(day.humidity)],
      ],
    },
    {
      key: 'rain',
      icon: 'pi pi-cloud-download',
      title: t('weather:metrics.rainChance'),
      value: pct(day.rainChance),
      lines: [
        [d('precipitationSum'), mm(day.precipitationSum)],
        [d('precipitationHours'), day.precipitationHours == null ? '-' : t('units.hours', { value: formatNumber(day.precipitationHours, 0) })],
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
      lines: [
        [t('daily.tiles.windMax'), wind(day.windSpeedMax)],
        [t('weather:metrics.windGusts'), wind(day.windGustsMax)],
      ],
    },
    {
      key: 'uv',
      icon: 'pi pi-shield',
      title: d('uvMax'),
      value: day.uvIndexMax == null ? '-' : formatNumber(day.uvIndexMax, 1),
      color: uv?.color,
      sub: uv ? t(uv.labelKey) : null,
      lines: [
        [d('sunriseSunset'), day.sunrise || day.sunset ? `${formatTime(day.sunrise)} – ${formatTime(day.sunset)}` : '-'],
        [t('sunMoon.sunshine'), durationText(day.sunshine)],
      ],
    },
  ];

  const more = [
    item('tempMean', d('tempMean'), temp(day.mean)),
    item('dewPoint', d('dewPointMean'), temp(day.dewPointMean)),
    ...(day.humidityMin != null || day.humidityMax != null
      ? [item('humidityRange', t('daily.tiles.humidityRange'), range(day.humidityMin, day.humidityMax, pct))]
      : []),
    item('rainSum', t('detail.items.rain'), mm(day.rainSum)),
    item('showersSum', t('detail.items.showers'), mm(day.showersSum)),
    ...(day.snowfallSum > 0 ? [item('snowfall', t('detail.items.snowfall'), `${formatNumber(day.snowfallSum, 1)} cm`)] : []),
    item('cloudMean', d('cloudMean'), pct(day.cloudCoverMean)),
    item('visibilityMin', d('visibilityMin'), km(day.visibilityMin)),
    item('pressureMean', d('pressureMean'), hpa(day.pressureMean)),
    item('pressureMin', d('pressureMin'), hpa(day.pressureMin)),
    item('daylight', t('sunMoon.daylight'), durationText(day.daylight)),
    item('shortwaveSum', d('shortwaveSum'), formatMeasure(day.shortwaveSum, 1, ' MJ/m²')),
    item('uvClearSkyMax', d('uvClearSkyMax'), day.uvIndexClearSkyMax == null ? '-' : formatNumber(day.uvIndexClearSkyMax, 1)),
    item('capeMax', d('capeMax'), jkg(day.capeMax)),
    item('et0', d('et0Sum'), mm(day.et0Sum), { title: t('detail.hints.et0') }),
    item('moon', t('sunMoon.moon'), day.moon?.key ? t(`sunMoon.moonPhases.${day.moon.key}`) : '-', {
      sub: day.moon?.illumination != null ? t('sunMoon.illuminationValue', { value: formatNumber(day.moon.illumination, 0) }) : null,
    }),
  ];

  return (
    <div className="daily-detail">
      <div className="day-tiles">
        {tiles.map((tile) => (
          <section key={tile.key} className="day-tile">
            <h4><i className={tile.icon} /> {tile.title}</h4>
            <div className="day-tile__value tabular">
              {tile.color && <span className="level-dot" style={{ '--level-color': tile.color }} />}
              {tile.value}
              {tile.arrow != null && <WindArrow degrees={tile.arrow} />}
              {tile.sub && <small>{tile.sub}</small>}
            </div>
            {tile.lines.map(([label, value]) => (
              <div key={label} className="day-tile__line"><span>{label}</span><b className="tabular">{value}</b></div>
            ))}
          </section>
        ))}
      </div>

      <DayCharts locationId={locationId} date={day.date} prefs={prefs} />

      <button type="button" className="daily-detail__more" aria-expanded={showMore} onClick={() => setShowMore((v) => !v)}>
        {t(showMore ? 'daily.tiles.less' : 'daily.tiles.more')} <i className={`pi pi-chevron-${showMore ? 'up' : 'down'}`} />
      </button>
      {showMore && <div className="daily-detail__facts"><FactList items={more} /></div>}
    </div>
  );
}
