import LineChart from '@/components/common/LineChart';
import { formatTemp, signed } from '@/utils/format';

/**
 * Đối chiếu hôm qua và hôm nay (UC2.5): bảng chỉ số, biểu đồ 24 giờ, nhận xét tự động.
 * tone: tăng là tốt hay xấu cho chỉ số đó (để tô màu mũi tên).
 */
const METRICS = [
  { key: 'tempMax', label: 'Nhiệt độ cao nhất', unit: '°C', icon: 'pi pi-sun', temp: true },
  { key: 'tempMin', label: 'Nhiệt độ thấp nhất', unit: '°C', icon: 'pi pi-sun', temp: true },
  { key: 'humidity', label: 'Độ ẩm trung bình', unit: '%', icon: 'pi pi-percentage' },
  { key: 'precipitation', label: 'Tổng lượng mưa', unit: ' mm', icon: 'pi pi-cloud', digits: 1 },
  { key: 'windSpeed', label: 'Gió trung bình', unit: ' km/h', icon: 'pi pi-directions' },
  { key: 'rainChance', label: 'Khả năng mưa cao nhất', unit: '%', icon: 'pi pi-cloud-download' },
];

function buildNotes(y, t) {
  const notes = [];
  const dMax = t.tempMax - y.tempMax;
  if (Math.abs(dMax) >= 1) notes.push(`Hôm nay ${dMax > 0 ? 'nóng hơn' : 'mát hơn'} hôm qua ${Math.abs(dMax)}°C (nhiệt độ cao nhất).`);
  else notes.push('Nhiệt độ cao nhất tương đương hôm qua.');
  const dRain = t.precipitation - y.precipitation;
  if (Math.abs(dRain) >= 1) notes.push(`Lượng mưa ${dRain > 0 ? 'nhiều hơn' : 'ít hơn'} ${Math.abs(dRain).toFixed(1)} mm.`);
  const dHum = t.humidity - y.humidity;
  if (Math.abs(dHum) >= 5) notes.push(`Không khí ${dHum > 0 ? 'ẩm hơn' : 'khô hơn'} rõ rệt (${signed(dHum, 0, '%')}).`);
  if (t.tempMax >= 35) notes.push('Có nắng nóng, hạn chế ra ngoài trời từ 11h đến 15h.');
  if (t.rainChance >= 70) notes.push('Khả năng mưa cao, nên mang theo áo mưa.');
  return notes;
}

export default function CompareTab({ weather, prefs }) {
  const { yesterday: y, today: t, yesterdayHourly, todayHourly } = weather.compare;
  const toUnit = (v) => (prefs.tempUnit === 'F' ? Math.round((v * 9) / 5 + 32) : v);
  const notes = buildNotes(y, t);

  return (
    <div className="stack gap-16">
      <div className="panel">
        <div className="panel__header">
          <h3 className="panel__title">Đối chiếu dữ liệu hôm qua và hôm nay</h3>
        </div>
        <div className="compare-table" role="table">
          <div className="compare-row compare-row--head" role="row">
            <span>Chỉ số</span>
            <span>Hôm qua</span>
            <span>Hôm nay</span>
            <span>Thay đổi</span>
          </div>
          {METRICS.map((m) => {
            const diff = t[m.key] - y[m.key];
            const fmt = (v) => (m.temp ? formatTemp(v, prefs.tempUnit) : `${v.toLocaleString('vi-VN', { maximumFractionDigits: m.digits || 0 })}${m.unit}`);
            const up = diff > 0;
            const shownDiff = m.temp && prefs.tempUnit === 'F' ? (diff * 9) / 5 : diff;
            return (
              <div key={m.key} className="compare-row" role="row">
                <span className="row gap-10">
                  <i className={`${m.icon} faint`} />
                  {m.label}
                </span>
                <span className="tabular muted">{fmt(y[m.key])}</span>
                <b className="tabular">{fmt(t[m.key])}</b>
                <span className={`tabular compare-diff ${diff === 0 ? '' : up ? 'compare-diff--up' : 'compare-diff--down'}`}>
                  {diff !== 0 && <i className={`pi ${up ? 'pi-arrow-up-right' : 'pi-arrow-down-right'}`} />}
                  {signed(shownDiff, m.digits || 0, m.temp ? '°' : m.unit)}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="grid-2-1">
        <div className="panel">
          <div className="panel__header">
            <h3 className="panel__title">Nhiệt độ 24 giờ</h3>
            <span className="faint" style={{ fontSize: 12.5 }}>00:00 – 23:00</span>
          </div>
          <div className="panel__body">
            <LineChart
              labels={todayHourly.map((h) => h.label)}
              series={[
                { key: 'y', label: 'Hôm qua', color: 'var(--text-3)', dashed: true, unit: `°${prefs.tempUnit}`, values: yesterdayHourly.map((h) => toUnit(h.temp)) },
                { key: 't', label: 'Hôm nay', color: 'var(--brand)', unit: `°${prefs.tempUnit}`, values: todayHourly.map((h) => toUnit(h.temp)) },
              ]}
              yUnit="°"
              height={230}
            />
          </div>
        </div>

        <div className="panel">
          <div className="panel__header">
            <h3 className="panel__title">
              <i className="pi pi-pencil mr-2 faint" />
              Nhận xét
            </h3>
          </div>
          <ul className="notes">
            {notes.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
