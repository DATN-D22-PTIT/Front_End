import { useTranslation } from 'react-i18next';
import { Button } from 'primereact/button';
import WeatherIcon from '@/components/ui/WeatherIcon';
import { WEATHER_CONDITIONS } from '@/constants/weatherConditions';
import { formatNumber, formatTemp, formatWind } from '@/utils/format';
import { windDirectionText } from '@/utils/weatherCode';
import { CONCENTRATION_UNIT } from '../../constants/airQuality';
import { dayText, hpa, jkg, km, kpa, meters, minutesText, mm, pct, wm2 } from '../../utils/display';
import {
  humidityLevelOf,
  rainLevelOf,
  soilMoistureLevelOf,
  thunderLevelOf,
  uvLevelOf,
  visibilityLevelOf,
  vpdLevelOf,
} from '../../utils/levels';
import { windFromText } from '../../utils/hourlyChart';
import MetricGroups from '../common/MetricGroups';

const label = (t, level) => (level ? t(level.labelKey) : null);

/**
 * "Chi tiết giờ HH:00": mọi chỉ số của giờ đang chọn / đang rê chuột trên biểu đồ, chia nhóm Nhiệt & ẩm, Mưa, Gió,
 * Mây & tầm nhìn, Áp suất & khí quyển, Dông sét, Bức xạ & UV, Nông nghiệp, Không khí.
 * air: dữ liệu không khí cùng giờ (null nếu chưa có); airStatus: trạng thái tải của useAirQuality.
 * showHint: hiện dòng gợi ý cách chọn giờ; onClose: có thì hiện nút đóng ở đầu thẻ.
 */
export default function HourDetail({ hour, isNow, air, airStatus, prefs, showHint = true, onClose }) {
  const { t } = useTranslation('forecast');
  const temp = (v) => formatTemp(v, prefs.tempUnit);
  const wind = (v) => formatWind(v, prefs.windUnit);
  const uv = uvLevelOf(hour.uvIndex);
  const aqiLevel = air?.level ?? null;
  const thunder = thunderLevelOf(hour.thunderRisk);
  const vpd = vpdLevelOf(hour.vpd);
  const soil = soilMoistureLevelOf(hour.soilMoisture);
  const rain = rainLevelOf(hour.precipitation, null);

  const airSub = () => {
    if (air) {
      return [
        aqiLevel ? t(aqiLevel.labelKey) : null,
        air.pm25 != null ? `PM2.5 ${formatNumber(air.pm25, 1)}` : null,
        air.pm10 != null ? `PM10 ${formatNumber(air.pm10, 1)} ${CONCENTRATION_UNIT}` : null,
      ]
        .filter(Boolean)
        .join(' · ');
    }
    return airStatus === 'loading' ? t('common:state.loading') : t('airQuality.unavailableShort');
  };

  const item = (key, labelText, value, extra = {}) => ({ key, label: labelText, value, ...extra });
  const detail = (key) => t(`detail.items.${key}`);

  const groups = [
    {
      key: 'thermal',
      icon: 'pi pi-sun',
      title: t('detail.groups.thermal'),
      items: [
        item('temperature', t('weather:metrics.temperature'), temp(hour.temp)),
        item('feelsLike', t('weather:metrics.feelsLike'), temp(hour.feelsLike)),
        item('humidity', t('weather:metrics.humidity'), pct(hour.humidity), { sub: label(t, humidityLevelOf(hour.humidity)) }),
        item('dewPoint', t('weather:metrics.dewPoint'), temp(hour.dewPoint)),
        item('wetBulb', detail('wetBulb'), temp(hour.wetBulb), { title: t('detail.hints.wetBulb') }),
      ],
    },
    {
      key: 'rain',
      icon: 'pi pi-cloud-download',
      title: t('detail.groups.rain'),
      items: [
        item('rainChance', t('weather:metrics.rainChance'), pct(hour.rainChance)),
        item('precipitation', t('weather:metrics.precipitation'), mm(hour.precipitation), { sub: rain?.min > 0 ? label(t, rain) : null }),
        item('rain', detail('rain'), mm(hour.rain), { title: t('detail.hints.rain') }),
        item('showers', detail('showers'), mm(hour.showers), { title: t('detail.hints.showers') }),
        // Tuyết chỉ hiện khi có (vùng núi cao phía Bắc), tránh dòng "0 cm" thừa ở các vùng khác.
        ...(hour.snowfall > 0 ? [item('snowfall', detail('snowfall'), `${formatNumber(hour.snowfall, 1)} cm`)] : []),
      ],
    },
    {
      key: 'wind',
      icon: 'pi pi-compass',
      title: t('detail.groups.wind'),
      items: [
        item('wind', t('weather:metrics.wind'), wind(hour.windSpeed), { sub: windFromText(t, hour), arrow: hour.windDegrees }),
        item('gusts', t('weather:metrics.windGusts'), wind(hour.windGusts)),
        item('wind100m', detail('wind100m'), wind(hour.windSpeed100m), {
          sub: hour.windDirection100m ? windDirectionText(hour.windDirection100m) : null,
          arrow: hour.windDegrees100m,
          title: t('detail.hints.wind100m'),
        }),
      ],
    },
    {
      key: 'cloud',
      icon: 'pi pi-cloud',
      title: t('detail.groups.cloud'),
      items: [
        item('cloudCover', t('weather:metrics.cloudCover'), pct(hour.cloudCover)),
        item('cloudLow', detail('cloudLow'), pct(hour.cloudLow)),
        item('cloudMid', detail('cloudMid'), pct(hour.cloudMid)),
        item('cloudHigh', detail('cloudHigh'), pct(hour.cloudHigh)),
        item('cloudBase', detail('cloudBase'), meters(hour.cloudBase), { title: t('detail.hints.cloudBase') }),
        item('visibility', t('weather:metrics.visibility'), km(hour.visibility), { sub: label(t, visibilityLevelOf(hour.visibility)) }),
      ],
    },
    {
      key: 'atmosphere',
      icon: 'pi pi-gauge',
      title: t('detail.groups.atmosphere'),
      items: [
        item('pressure', detail('pressureMsl'), hpa(hour.pressure), { title: t('detail.hints.pressureMsl') }),
        item('surfacePressure', detail('surfacePressure'), hpa(hour.surfacePressure)),
        item('precipitableWater', detail('precipitableWater'), mm(hour.precipitableWater), { title: t('detail.hints.precipitableWater') }),
        item('freezingLevel', detail('freezingLevel'), meters(hour.freezingLevel)),
        item('boundaryLayer', detail('boundaryLayer'), meters(hour.boundaryLayer), { title: t('detail.hints.boundaryLayer') }),
      ],
    },
    {
      key: 'thunder',
      icon: 'pi pi-bolt',
      title: t('detail.groups.thunder'),
      items: [
        item('thunderRisk', t('thunder.risk'), thunder ? t(thunder.labelKey) : '-', { color: thunder?.color }),
        item('cape', detail('cape'), jkg(hour.cape), { title: t('detail.hints.cape') }),
        item('liftedIndex', detail('liftedIndex'), hour.liftedIndex == null ? '-' : formatNumber(hour.liftedIndex, 1), {
          title: t('detail.hints.liftedIndex'),
        }),
        item('cin', detail('cin'), jkg(hour.cin), { title: t('detail.hints.cin') }),
      ],
    },
    {
      key: 'solar',
      icon: 'pi pi-sun',
      title: t('detail.groups.solar'),
      items: [
        item('uv', t('weather:metrics.uv'), hour.uvIndex == null ? '-' : formatNumber(hour.uvIndex, 1), { sub: label(t, uv), color: uv?.color }),
        item('uvClearSky', detail('uvClearSky'), hour.uvIndexClearSky == null ? '-' : formatNumber(hour.uvIndexClearSky, 1)),
        item('sunshine', detail('sunshine'), minutesText(hour.sunshine)),
        item('shortwave', detail('shortwave'), wm2(hour.shortwave)),
        item('direct', detail('direct'), wm2(hour.direct)),
        item('diffuse', detail('diffuse'), wm2(hour.diffuse)),
      ],
    },
    {
      key: 'agri',
      icon: 'pi pi-sitemap',
      title: t('detail.groups.agri'),
      items: [
        item('et0', detail('et0'), mm(hour.et0, 2), { title: t('detail.hints.et0') }),
        item('vpd', detail('vpd'), kpa(hour.vpd), { sub: label(t, vpd), color: vpd?.color, title: t('detail.hints.vpd') }),
        item('soilTemp', detail('soilTemp'), temp(hour.soilTemp)),
        item('soilMoisture', detail('soilMoisture'), pct(hour.soilMoisture), { sub: label(t, soil), color: soil?.color }),
        item('soilMoistureDeep', detail('soilMoistureDeep'), pct(hour.soilMoistureDeep)),
      ],
    },
    {
      key: 'air',
      icon: 'pi pi-heart',
      title: t('detail.groups.air'),
      items: [
        item('aqi', t('weather:metrics.aqi'), air?.aqi == null ? '-' : formatNumber(air.aqi, 0), { sub: airSub(), color: aqiLevel?.color }),
      ],
    },
  ];

  return (
    <div className="panel">
      <div className="panel__header flex-wrap">
        <h3 className="panel__title">{t('hourly.detailTitle', { time: hour.label })}</h3>
        <span className="row gap-6px faint text-12-5">
          <WeatherIcon condition={hour.condition} size={22} />
          {t(WEATHER_CONDITIONS[hour.condition].labelKey)} · {isNow ? t('common:time.now') : dayText(hour.time)}
          {onClose && (
            <Button icon="pi pi-times" rounded text size="small" onClick={onClose} aria-label={t('common:actions.close')} title={t('common:actions.close')} />
          )}
        </span>
      </div>
      <div className="panel__body">
        <MetricGroups groups={groups} />
        {showHint && <p className="faint text-12 mt-3 mb-0">{t('hourly.hint')}</p>}
      </div>
    </div>
  );
}
