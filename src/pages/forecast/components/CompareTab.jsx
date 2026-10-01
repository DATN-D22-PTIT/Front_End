import { useTranslation } from 'react-i18next';
import LineChart from '@/components/ui/LineChart';
import { formatNumber, formatTemp, formatWind, signed, toTempUnit, toWindUnit, windDigits, windUnitLabel } from '@/utils/format';

/**
 * Đối chiếu hôm qua và hôm nay (UC2.5): bảng chỉ số, biểu đồ 24 giờ, nhận xét tự động.
 * temp / wind: hiển thị theo đơn vị người dùng chọn (UC6.4); unit chỉ dùng cho chỉ số không đổi đơn vị.
 * Tên chỉ số: forecast:compare.metrics.<key>
 */
const METRICS = [
  { key: 'tempMax', icon: 'pi pi-sun', temp: true },
  { key: 'tempMin', icon: 'pi pi-sun', temp: true },
  { key: 'humidity', unit: '%', icon: 'pi pi-percentage' },
  { key: 'precipitation', unit: ' mm', icon: 'pi pi-cloud', digits: 1 },
  { key: 'windSpeed', icon: 'pi pi-directions', wind: true },
  { key: 'rainChance', unit: '%', icon: 'pi pi-cloud-download' },
];

function buildNotes(y, today, t, tempUnit) {
  const notes = [];
  const dMax = today.tempMax - y.tempMax;
  // Ngưỡng so sánh theo °C; con số hiển thị theo đơn vị người dùng chọn.
  const shownMax = Math.abs(toTempUnit(today.tempMax, tempUnit) - toTempUnit(y.tempMax, tempUnit));
  if (Math.abs(dMax) >= 1) notes.push(t(dMax > 0 ? 'compare.notes.warmer' : 'compare.notes.cooler', { value: formatNumber(shownMax, 1), unit: tempUnit }));
  else notes.push(t('compare.notes.sameMax'));
  const dRain = today.precipitation - y.precipitation;
  if (Math.abs(dRain) >= 1) notes.push(t(dRain > 0 ? 'compare.notes.moreRain' : 'compare.notes.lessRain', { value: formatNumber(Math.abs(dRain), 1) }));
  const dHum = today.humidity - y.humidity;
  if (Math.abs(dHum) >= 5) notes.push(t(dHum > 0 ? 'compare.notes.humider' : 'compare.notes.drier', { value: signed(dHum, 0, '%') }));
  if (today.tempMax >= 35) notes.push(t('compare.notes.heat'));
  if (today.rainChance >= 70) notes.push(t('compare.notes.rainLikely'));
  return notes;
}

export default function CompareTab({ weather, prefs }) {
  const { t } = useTranslation('forecast');
  const { yesterday: y, today, yesterdayHourly, todayHourly } = weather.compare;
  const toUnit = (v) => (prefs.tempUnit === 'F' ? Math.round(toTempUnit(v, 'F')) : v);
  const notes = buildNotes(y, today, t, prefs.tempUnit);

  return (
    <div className="stack gap-16">
      <div className="panel">
        <div className="panel__header">
          <h3 className="panel__title">{t('compare.title')}</h3>
        </div>
        <div className="compare-table" role="table">
          <div className="compare-row compare-row--head" role="row">
            <span>{t('compare.columns.metric')}</span>
            <span>{t('common:time.yesterday')}</span>
            <span>{t('common:time.today')}</span>
            <span>{t('compare.columns.change')}</span>
          </div>
          {METRICS.map((m) => {
            const diff = today[m.key] - y[m.key];
            const fmt = (v) =>
              m.temp ? formatTemp(v, prefs.tempUnit) : m.wind ? formatWind(v, prefs.windUnit) : `${formatNumber(v, m.digits || 0)}${m.unit}`;
            const up = diff > 0;
            // Chênh lệch theo đơn vị hiển thị (°F, m/s) để khớp với hai cột giá trị.
            const inUnit = (v) => (m.temp ? toTempUnit(v, prefs.tempUnit) : m.wind ? toWindUnit(v, prefs.windUnit) : v);
            const shownDiff = inUnit(today[m.key]) - inUnit(y[m.key]);
            const diffDigits = m.wind ? windDigits(prefs.windUnit) : m.digits || 0;
            const diffUnit = m.temp ? '°' : m.wind ? ` ${windUnitLabel(prefs.windUnit)}` : m.unit;
            return (
              <div key={m.key} className="compare-row" role="row">
                <span className="row gap-10">
                  <i className={`${m.icon} faint`} />
                  {t(`compare.metrics.${m.key}`)}
                </span>
                <span className="tabular muted">{fmt(y[m.key])}</span>
                <b className="tabular">{fmt(today[m.key])}</b>
                <span className={`tabular compare-diff ${diff === 0 ? '' : up ? 'compare-diff--up' : 'compare-diff--down'}`}>
                  {diff !== 0 && <i className={`pi ${up ? 'pi-arrow-up-right' : 'pi-arrow-down-right'}`} />}
                  {signed(shownDiff, diffDigits, diffUnit)}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="grid-2-1">
        <div className="panel">
          <div className="panel__header">
            <h3 className="panel__title">{t('compare.chartTitle')}</h3>
            <span className="faint text-12-5">00:00 – 23:00</span>
          </div>
          <div className="panel__body">
            <LineChart
              labels={todayHourly.map((h) => h.label)}
              series={[
                { key: 'y', label: t('common:time.yesterday'), color: 'var(--text-3)', dashed: true, unit: `°${prefs.tempUnit}`, values: yesterdayHourly.map((h) => toUnit(h.temp)) },
                { key: 't', label: t('common:time.today'), color: 'var(--brand)', unit: `°${prefs.tempUnit}`, values: todayHourly.map((h) => toUnit(h.temp)) },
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
              {t('compare.notesTitle')}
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
