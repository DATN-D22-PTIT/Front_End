import { useTranslation } from 'react-i18next';
import { formatMeasure, formatNumber, formatTemp, formatTime, formatWind } from '@/utils/format';
import { windDirectionText } from '@/utils/weatherCode';
import { durationText, hpa, jkg, km, mm, pct } from '../../utils/display';
import { thunderLevelOf, uvLevelOf } from '../../utils/levels';
import MetricGroups from '../common/MetricGroups';
import './DailyDetail.css';

/**
 * Chi tiết một ngày (mở rộng dòng ở bảng 7 ngày): nhiệt & ẩm, mưa, gió, mây & khí áp, mặt trời & UV, dông sét,
 * nông nghiệp & mặt trăng - mọi trường của /forecast/daily.
 */
export default function DailyDetail({ day, prefs }) {
  const { t } = useTranslation('forecast');
  const temp = (v) => formatTemp(v, prefs.tempUnit);
  const wind = (v) => formatWind(v, prefs.windUnit);
  const range = (a, b, fn) => (a == null && b == null ? '-' : `${fn(a)} – ${fn(b)}`);
  const uv = uvLevelOf(day.uvIndexMax);
  const thunder = thunderLevelOf(day.thunderRisk);
  const item = (key, label, value, extra = {}) => ({ key, label, value, ...extra });
  const d = (key) => t(`daily.items.${key}`);

  const groups = [
    {
      key: 'thermal',
      icon: 'pi pi-sun',
      title: t('detail.groups.thermal'),
      items: [
        item('tempRange', d('tempRange'), range(day.min, day.max, temp)),
        item('tempMean', d('tempMean'), temp(day.mean)),
        item('feels', d('feelsRange'), range(day.feelsMin, day.feelsMax, temp)),
        item('dewPoint', d('dewPointMean'), temp(day.dewPointMean)),
        item('humidity', d('humidityAvg'), pct(day.humidity), {
          sub: day.humidityMin != null || day.humidityMax != null ? range(day.humidityMin, day.humidityMax, pct) : null,
        }),
      ],
    },
    {
      key: 'rain',
      icon: 'pi pi-cloud-download',
      title: t('detail.groups.rain'),
      items: [
        item('rainChance', t('weather:metrics.rainChance'), pct(day.rainChance)),
        item('precipitationSum', d('precipitationSum'), mm(day.precipitationSum)),
        item('rainSum', t('detail.items.rain'), mm(day.rainSum)),
        item('showersSum', t('detail.items.showers'), mm(day.showersSum)),
        ...(day.snowfallSum > 0 ? [item('snowfall', t('detail.items.snowfall'), `${formatNumber(day.snowfallSum, 1)} cm`)] : []),
        item('precipitationHours', d('precipitationHours'), day.precipitationHours == null ? '-' : t('units.hours', { value: formatNumber(day.precipitationHours, 0) })),
      ],
    },
    {
      key: 'wind',
      icon: 'pi pi-compass',
      title: t('detail.groups.wind'),
      items: [
        item('windAvg', d('windAvg'), wind(day.windSpeed), {
          sub: day.windDirection ? t('daily.dominantWind', { direction: windDirectionText(day.windDirection) }) : null,
          arrow: day.windDegrees,
        }),
        item('windMax', d('windMax'), wind(day.windSpeedMax)),
        item('gustsMax', d('gustsMax'), wind(day.windGustsMax)),
      ],
    },
    {
      key: 'cloud',
      icon: 'pi pi-cloud',
      title: t('detail.groups.cloudPressure'),
      items: [
        item('cloudMean', d('cloudMean'), pct(day.cloudCoverMean)),
        item('visibilityMin', d('visibilityMin'), km(day.visibilityMin)),
        item('pressureMean', d('pressureMean'), hpa(day.pressureMean)),
        item('pressureMin', d('pressureMin'), hpa(day.pressureMin)),
      ],
    },
    {
      key: 'solar',
      icon: 'pi pi-sun',
      title: t('detail.groups.sunUv'),
      items: [
        item('sun', d('sunriseSunset'), day.sunrise || day.sunset ? `${formatTime(day.sunrise)} – ${formatTime(day.sunset)}` : '-'),
        item('daylight', t('sunMoon.daylight'), durationText(day.daylight)),
        item('sunshine', t('sunMoon.sunshine'), durationText(day.sunshine)),
        item('shortwaveSum', d('shortwaveSum'), formatMeasure(day.shortwaveSum, 1, ' MJ/m²')),
        item('uvMax', d('uvMax'), day.uvIndexMax == null ? '-' : formatNumber(day.uvIndexMax, 1), { sub: uv ? t(uv.labelKey) : null, color: uv?.color }),
        item('uvClearSkyMax', d('uvClearSkyMax'), day.uvIndexClearSkyMax == null ? '-' : formatNumber(day.uvIndexClearSkyMax, 1)),
      ],
    },
    {
      key: 'thunder',
      icon: 'pi pi-bolt',
      title: t('detail.groups.thunder'),
      items: [
        item('thunderRisk', t('thunder.risk'), thunder ? t(thunder.labelKey) : '-', { color: thunder?.color }),
        item('capeMax', d('capeMax'), jkg(day.capeMax)),
      ],
    },
    {
      key: 'agri',
      icon: 'pi pi-sitemap',
      title: t('detail.groups.agriMoon'),
      items: [
        item('et0', d('et0Sum'), mm(day.et0Sum), { title: t('detail.hints.et0') }),
        item('moon', t('sunMoon.moon'), day.moon?.key ? t(`sunMoon.moonPhases.${day.moon.key}`) : '-', {
          sub: day.moon?.illumination != null ? t('sunMoon.illuminationValue', { value: formatNumber(day.moon.illumination, 0) }) : null,
        }),
      ],
    },
  ];

  return (
    <div className="daily-detail">
      <MetricGroups groups={groups} />
    </div>
  );
}
