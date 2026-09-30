import WeatherIcon from '@/components/common/WeatherIcon';
import LineChart from '@/components/common/LineChart';
import { CONDITIONS } from '@/mocks/weatherData';
import { formatTemp } from '@/utils/format';

/** Dự báo theo giờ trong ngày (UC2.3). */
export default function HourlyTab({ weather, prefs }) {
  const hours = weather.hourly;
  const toUnit = (t) => (prefs.tempUnit === 'F' ? Math.round((t * 9) / 5 + 32) : t);

  return (
    <div className="panel">
      <div className="panel__header">
        <h3 className="panel__title">Dự báo thời tiết theo giờ</h3>
        <span className="faint" style={{ fontSize: 12.5 }}>24 giờ tới</span>
      </div>
      <div className="panel__body">
        <div className="hour-strip">
          {hours.map((h, i) => (
            <div key={h.label + i} className={`hour-cell ${i === 0 ? 'hour-cell--now' : ''}`} title={CONDITIONS[h.condition].label}>
              <span className="hour-cell__time">{i === 0 ? 'Bây giờ' : h.label}</span>
              <WeatherIcon condition={h.condition} size={30} />
              <b className="tabular">{formatTemp(h.temp, prefs.tempUnit, false)}</b>
              <span className="hour-cell__rain">
                <i className="pi pi-cloud" /> {h.rainChance}%
              </span>
            </div>
          ))}
        </div>

        <div className="mt-4">
          <LineChart
            labels={hours.map((h, i) => (i === 0 ? 'Bây giờ' : h.label))}
            series={[{ key: 'temp', label: `Nhiệt độ (°${prefs.tempUnit})`, color: 'var(--brand)', unit: `°${prefs.tempUnit}`, values: hours.map((h) => toUnit(h.temp)) }]}
            bars={{ label: 'Khả năng mưa', color: '#3b82f6', unit: '%', max: 100, values: hours.map((h) => h.rainChance) }}
            yUnit="°"
          />
        </div>
      </div>
    </div>
  );
}
