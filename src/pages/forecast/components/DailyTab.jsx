import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { SelectButton } from 'primereact/selectbutton';
import WeatherIcon from '@/components/ui/WeatherIcon';
import Pill from '@/components/ui/Pill';
import { CONDITIONS, CONFIDENCE } from '@/mocks/weatherData';
import { currentIntl, formatTemp, formatWeekday, formatWind } from '@/utils/format';

const RANGES = [7, 10];

/** Nhãn ngày: hôm nay / ngày mai / thứ trong tuần theo ngôn ngữ hiện tại. */
function dayLabel(d, t) {
  if (d.dayOffset === 0) return t('common:time.today');
  if (d.dayOffset === 1) return t('common:time.tomorrow');
  const w = formatWeekday(d.date, 'long');
  return w.charAt(0).toLocaleUpperCase(currentIntl()) + w.slice(1);
}

const shortDate = (d) => new Intl.DateTimeFormat(currentIntl(), { day: 'numeric', month: 'numeric' }).format(d);

/** Dự báo 7-10 ngày tới (UC2.4). */
export default function DailyTab({ weather, prefs }) {
  const { t } = useTranslation('forecast');
  const [days, setDays] = useState(7);
  const rangeOptions = RANGES.map((n) => ({ label: t('daily.range', { count: n }), value: n }));
  const rows = weather.daily.slice(0, days);
  const low = Math.min(...rows.map((d) => d.min));
  const high = Math.max(...rows.map((d) => d.max));

  return (
    <div className="panel">
      <div className="panel__header">
        <h3 className="panel__title">{t('daily.title', { count: days })}</h3>
        <SelectButton value={days} options={rangeOptions} onChange={(e) => e.value && setDays(e.value)} className="p-button-sm" />
      </div>
      <DataTable value={rows} className="data-table" dataKey="dateLabel" rowHover>
        <Column
          header={t('daily.columns.day')}
          body={(d) => (
            <div className="stack">
              <b>{dayLabel(d, t)}</b>
              <span className="faint text-12">{shortDate(d.date)}</span>
            </div>
          )}
        />
        <Column
          header={t('daily.columns.weather')}
          body={(d) => (
            <span className="row gap-10">
              <WeatherIcon condition={d.condition} size={30} />
              {t(CONDITIONS[d.condition].labelKey)}
            </span>
          )}
        />
        <Column
          header={t('weather:metrics.temperature')}
          className="daily-table__temp"
          headerClassName="daily-table__temp"
          body={(d) => (
            <div className="row gap-10 tabular">
              <span className="faint text-right daily-temp">{formatTemp(d.min, prefs.tempUnit, false)}</span>
              <span className="temp-range">
                <span
                  className="temp-range__fill"
                  style={{ left: `${((d.min - low) / (high - low || 1)) * 100}%`, right: `${100 - ((d.max - low) / (high - low || 1)) * 100}%` }}
                />
              </span>
              <b className="daily-temp">{formatTemp(d.max, prefs.tempUnit, false)}</b>
            </div>
          )}
        />
        <Column header={t('weather:metrics.rain')} body={(d) => <span className="tone-text-info tabular">{d.rainChance}%</span>} />
        <Column header={t('weather:metrics.humidity')} body={(d) => <span className="tabular">{d.humidity}%</span>} />
        <Column header={t('weather:metrics.wind')} body={(d) => <span className="tabular nowrap">{formatWind(d.windSpeed, prefs.windUnit)}</span>} />
        <Column
          header={t('daily.columns.confidence')}
          body={(d) => <Pill tone={CONFIDENCE[d.confidence].tone}>{t(CONFIDENCE[d.confidence].labelKey)}</Pill>}
        />
      </DataTable>
    </div>
  );
}
