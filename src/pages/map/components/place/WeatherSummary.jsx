import { useTranslation } from 'react-i18next';
import WeatherIcon from '@/components/ui/WeatherIcon';
import { formatMeasure, formatTemp, formatWind } from '@/utils/format';
import { describeWeather, windDirectionLabel } from '@/utils/weatherCode';

/** Khối chỉ số thời tiết hiện tại (dùng chung cho popup tỉnh và popup địa điểm). */
export default function WeatherSummary({ metrics, prefs, compact = false }) {
  const { t } = useTranslation('weather');
  const m = metrics || {};
  const cond = describeWeather(m.weatherCode, m.isDay);
  return (
    <>
      {m.weatherCode != null && (
        <div className="row gap-10 prov-popup__cond">
          <WeatherIcon condition={cond.icon} size={34} />
          <span>{cond.label}</span>
        </div>
      )}

      <div className="prov-popup__tiles">
        <div className="prov-tile">
          <i className="pi pi-sun" />
          <b>{formatTemp(m.temp, prefs.tempUnit)}</b>
          <span>{t('metrics.temperature')}</span>
        </div>
        <div className="prov-tile">
          <i className="pi pi-percentage" />
          <b>{formatMeasure(m.humidity, 0, '%')}</b>
          <span>{t('metrics.humidity')}</span>
        </div>
        <div className="prov-tile">
          <i className="pi pi-directions" />
          <b>{formatWind(m.windSpeed, prefs.windUnit)}</b>
          <span>{t('metrics.windWithDirection', { direction: windDirectionLabel(m.windDirection) })}</span>
        </div>
      </div>

      <dl className="prov-popup__rows">
        {!compact && m.feelsLike != null && (
          <>
            <dt>{t('metrics.feelsLike')}</dt>
            <dd>{formatTemp(m.feelsLike, prefs.tempUnit)}</dd>
          </>
        )}
        {m.windGusts != null && (
          <>
            <dt>{t('metrics.windGusts')}</dt>
            <dd>{formatWind(m.windGusts, prefs.windUnit)}</dd>
          </>
        )}
        <dt>{t('metrics.precipitation')}</dt>
        <dd className="tone-text-info">{formatMeasure(m.precipitation, 1, ' mm')}</dd>
        {m.precipitationProbability != null && (
          <>
            <dt>{t('metrics.rainChance')}</dt>
            <dd>{formatMeasure(m.precipitationProbability, 0, '%')}</dd>
          </>
        )}
        <dt>{t('metrics.cloudCover')}</dt>
        <dd>{formatMeasure(m.cloudCover, 0, '%')}</dd>
      </dl>
    </>
  );
}
