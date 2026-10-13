import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { SelectButton } from 'primereact/selectbutton';
import WeatherIcon from '@/components/ui/WeatherIcon';
import Pill from '@/components/ui/Pill';
import { FORECAST_CONFIDENCE, WEATHER_CONDITIONS } from '@/constants/weatherConditions';
import { currentIntl, formatNumber, formatTemp, formatTime, formatWeekday, formatWind } from '@/utils/format';
import { windDirectionText } from '@/utils/weatherCode';
import { mm, pct, shortDate } from '../../utils/display';
import { notableThunderOf, uvLevelOf } from '../../utils/levels';
import DailyDetail from './DailyDetail';
import MoonPhaseIcon from '../sun-moon/MoonPhaseIcon';
import WindArrow from '../common/WindArrow';
import './DailyTab.css';

const RANGES = [7, 10];

/** Nhãn ngày: hôm nay / ngày mai / thứ trong tuần theo ngôn ngữ hiện tại. */
function dayLabel(d, t) {
  if (d.dayOffset === 0) return t('common:time.today');
  if (d.dayOffset === 1) return t('common:time.tomorrow');
  const w = formatWeekday(d.date, 'long');
  return w.charAt(0).toLocaleUpperCase(currentIntl()) + w.slice(1);
}

const isNum = (v) => v != null && Number.isFinite(Number(v));

/**
 * Dự báo 7-10 ngày tới (UC2.4): thời tiết + huy hiệu nguy cơ dông, nhiệt độ thấp - cao, khả năng mưa + tổng lượng mưa
 * và số giờ mưa, gió trung bình + hướng chủ đạo + gió giật mạnh nhất, UV cao nhất (màu theo mức), giờ mọc / lặn và pha
 * trăng, độ tin cậy. Bấm một dòng để xem mọi chỉ số của ngày đó (DailyDetail).
 */
export default function DailyTab({ weather, prefs }) {
  const { t } = useTranslation('forecast');
  const [days, setDays] = useState(7);
  const [expanded, setExpanded] = useState({});
  const rangeOptions = RANGES.map((n) => ({ label: t('daily.range', { count: n }), value: n }));
  const rows = weather.daily.slice(0, days);
  const mins = rows.map((d) => d.min).filter(isNum);
  const maxs = rows.map((d) => d.max).filter(isNum);
  const low = mins.length ? Math.min(...mins) : 0;
  const high = maxs.length ? Math.max(...maxs) : 1;
  const span = high - low || 1;

  const toggle = (d) => setExpanded((prev) => (prev[d.dateLabel] ? {} : { [d.dateLabel]: true }));

  if (!rows.length) {
    return (
      <div className="panel">
        <div className="empty">
          <i className="pi pi-calendar" />
          {t('daily.empty')}
        </div>
      </div>
    );
  }

  return (
    <div className="panel">
      <div className="panel__header flex-wrap">
        <h3 className="panel__title">{t('daily.title', { count: days })}</h3>
        <SelectButton value={days} options={rangeOptions} onChange={(e) => e.value && setDays(e.value)} className="p-button-sm" />
      </div>
      <DataTable
        value={rows}
        className="data-table daily-table"
        dataKey="dateLabel"
        rowHover
        expandedRows={expanded}
        onRowToggle={(e) => setExpanded(e.data)}
        onRowClick={(e) => toggle(e.data)}
        rowExpansionTemplate={(d) => <DailyDetail day={d} prefs={prefs} />}
        rowClassName={() => 'daily-table__row'}
      >
        <Column
          header={t('daily.columns.day')}
          body={(d) => (
            <button
              type="button"
              className="daily-toggle"
              aria-expanded={Boolean(expanded[d.dateLabel])}
              title={t('daily.toggleDetail')}
              onClick={(e) => {
                e.stopPropagation();
                toggle(d);
              }}
            >
              <i className={`pi ${expanded[d.dateLabel] ? 'pi-chevron-down' : 'pi-chevron-right'} daily-toggle__icon`} />
              <span className="stack">
                <b>{dayLabel(d, t)}</b>
                <span className="faint text-12">{shortDate(d.date)}</span>
              </span>
            </button>
          )}
        />
        <Column
          header={t('daily.columns.weather')}
          body={(d) => {
            const thunder = notableThunderOf(d.thunderRisk);
            return (
              <span className="row gap-10">
                <WeatherIcon condition={d.condition} size={30} />
                <span className="stack align-items-start gap-6px">
                  <span>{t(WEATHER_CONDITIONS[d.condition].labelKey)}</span>
                  {thunder && (
                    <span className="thunder-badge" style={{ '--level-color': thunder.color }} title={t('thunder.riskValue', { level: t(thunder.labelKey) })}>
                      <i className="pi pi-bolt" />
                      {t('thunder.badge', { level: t(thunder.labelKey) })}
                    </span>
                  )}
                </span>
              </span>
            );
          }}
        />
        <Column
          header={t('weather:metrics.temperature')}
          className="daily-table__temp"
          headerClassName="daily-table__temp"
          body={(d) => (
            <div className="row gap-10 tabular">
              <span className="faint text-right daily-temp">{formatTemp(d.min, prefs.tempUnit, false)}</span>
              <span className="temp-range">
                {isNum(d.min) && isNum(d.max) && (
                  <span
                    className="temp-range__fill"
                    style={{ left: `${((d.min - low) / span) * 100}%`, right: `${100 - ((d.max - low) / span) * 100}%` }}
                  />
                )}
              </span>
              <b className="daily-temp">{formatTemp(d.max, prefs.tempUnit, false)}</b>
            </div>
          )}
        />
        <Column
          header={t('weather:metrics.rain')}
          body={(d) => (
            <div className="stack">
              <span className="tone-text-info tabular" title={t('weather:metrics.rainChance')}>
                {pct(d.rainChance)}
              </span>
              {d.precipitationSum != null && (
                <span className="faint text-12 nowrap tabular">
                  {mm(d.precipitationSum)}
                  {d.precipitationHours != null && d.precipitationHours > 0 ? ` · ${t('units.hours', { value: formatNumber(d.precipitationHours, 0) })}` : ''}
                </span>
              )}
            </div>
          )}
        />
        <Column
          header={t('weather:metrics.wind')}
          body={(d) => (
            <div className="stack">
              <span className="tabular nowrap row gap-6px">
                {formatWind(d.windSpeed, prefs.windUnit)}
                {d.windDirection && (
                  <span title={t('daily.dominantWind', { direction: windDirectionText(d.windDirection) })}>
                    <WindArrow degrees={d.windDegrees} />
                  </span>
                )}
              </span>
              {d.windGustsMax != null && (
                <span className="faint text-12 nowrap tabular">{t('daily.gusts', { value: formatWind(d.windGustsMax, prefs.windUnit) })}</span>
              )}
            </div>
          )}
        />
        <Column
          header={t('daily.columns.uv')}
          body={(d) => {
            const uv = uvLevelOf(d.uvIndexMax);
            if (!uv) return <span className="faint">-</span>;
            return (
              <div className="stack">
                <span className="row gap-6px tabular">
                  <span className="level-dot" style={{ '--level-color': uv.color }} />
                  <b>{formatNumber(d.uvIndexMax, 0)}</b>
                </span>
                <span className="faint text-12 nowrap">{t(uv.labelKey)}</span>
              </div>
            );
          }}
        />
        <Column
          header={t('daily.columns.sunMoon')}
          body={(d) => (
            <div className="row gap-10">
              <span className="stack text-12 tabular nowrap">
                <span title={t('sunMoon.sunrise')}>
                  <i className="pi pi-arrow-up sun-rise-icon text-11 mr-1" />
                  {formatTime(d.sunrise)}
                </span>
                <span title={t('sunMoon.sunset')}>
                  <i className="pi pi-arrow-down sun-set-icon text-11 mr-1" />
                  {formatTime(d.sunset)}
                </span>
              </span>
              {d.moon && (
                <MoonPhaseIcon
                  phase={d.moon.phase}
                  size={22}
                  title={[
                    d.moon.key ? t(`sunMoon.moonPhases.${d.moon.key}`) : null,
                    d.moon.illumination != null ? t('sunMoon.illuminationValue', { value: formatNumber(d.moon.illumination, 0) }) : null,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                />
              )}
            </div>
          )}
        />
        <Column
          header={t('daily.columns.confidence')}
          body={(d) => <Pill tone={FORECAST_CONFIDENCE[d.confidence].tone}>{t(FORECAST_CONFIDENCE[d.confidence].labelKey)}</Pill>}
        />
      </DataTable>
      <p className="faint text-12 m-0 daily-table__hint">{t('daily.hint')}</p>
    </div>
  );
}
