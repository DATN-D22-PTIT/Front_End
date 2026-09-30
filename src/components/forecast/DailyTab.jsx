import { useState } from 'react';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { SelectButton } from 'primereact/selectbutton';
import WeatherIcon from '@/components/common/WeatherIcon';
import Pill from '@/components/common/Pill';
import { CONDITIONS, CONFIDENCE } from '@/mocks/weatherData';
import { formatTemp, formatWind } from '@/utils/format';

const RANGE_OPTIONS = [
  { label: '7 ngày', value: 7 },
  { label: '10 ngày', value: 10 },
];

/** Dự báo 7-10 ngày tới (UC2.4). */
export default function DailyTab({ weather, prefs }) {
  const [days, setDays] = useState(7);
  const rows = weather.daily.slice(0, days);
  const low = Math.min(...rows.map((d) => d.min));
  const high = Math.max(...rows.map((d) => d.max));

  return (
    <div className="panel">
      <div className="panel__header">
        <h3 className="panel__title">Dự báo {days} ngày tới</h3>
        <SelectButton value={days} options={RANGE_OPTIONS} onChange={(e) => e.value && setDays(e.value)} className="p-button-sm" />
      </div>
      <DataTable value={rows} className="data-table" dataKey="dateLabel" rowHover>
        <Column
          header="Ngày"
          body={(d) => (
            <div className="stack">
              <b>{d.label}</b>
              <span className="faint" style={{ fontSize: 12 }}>{d.dateLabel}</span>
            </div>
          )}
        />
        <Column
          header="Thời tiết"
          body={(d) => (
            <span className="row gap-10">
              <WeatherIcon condition={d.condition} size={30} />
              {CONDITIONS[d.condition].label}
            </span>
          )}
        />
        <Column
          header="Nhiệt độ"
          style={{ minWidth: 220 }}
          body={(d) => (
            <div className="row gap-10 tabular">
              <span className="faint" style={{ width: 34, textAlign: 'right' }}>{formatTemp(d.min, prefs.tempUnit, false)}</span>
              <span className="temp-range">
                <span
                  className="temp-range__fill"
                  style={{ left: `${((d.min - low) / (high - low || 1)) * 100}%`, right: `${100 - ((d.max - low) / (high - low || 1)) * 100}%` }}
                />
              </span>
              <b style={{ width: 34 }}>{formatTemp(d.max, prefs.tempUnit, false)}</b>
            </div>
          )}
        />
        <Column header="Mưa" body={(d) => <span className="tone-text-info tabular">{d.rainChance}%</span>} />
        <Column header="Độ ẩm" body={(d) => <span className="tabular">{d.humidity}%</span>} />
        <Column header="Gió" body={(d) => <span className="tabular nowrap">{formatWind(d.windSpeed, prefs.windUnit)}</span>} />
        <Column header="Độ tin cậy" body={(d) => <Pill tone={CONFIDENCE[d.confidence].tone}>{CONFIDENCE[d.confidence].label}</Pill>} />
      </DataTable>
    </div>
  );
}
