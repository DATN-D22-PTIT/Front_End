import { useTranslation } from 'react-i18next';
import { formatMeasure, formatNumber, formatTemp, formatWind, signed, toTempUnit, windDigits, windUnitLabel } from '@/utils/format';

/**
 * Đối chiếu hôm qua và hôm nay (UC2.5) - dữ liệu thật từ service2 /forecast/compare-yesterday.
 * metrics[]: { metric, unit, yesterday, today, delta, trend } (trend UP|DOWN|FLAT).
 */
const DIGITS = { PRECIP_TOTAL: 1, WIND_SPEED_AVG: 1, HUMIDITY_AVG: 0, PRESSURE_AVG: 0 };

const isTemp = (metric) => metric.startsWith('TEMP');
const isWind = (metric) => metric === 'WIND_SPEED_AVG';

function unitLabel(unit) {
  if (!unit) return '';
  return unit === '%' ? '%' : ` ${unit}`;
}

export default function CompareTab({ compare, prefs }) {
  const { t } = useTranslation('forecast');
  const metrics = compare?.metrics ?? [];
  const byKey = Object.fromEntries(metrics.map((m) => [m.metric, m]));

  const fmt = (m, v) => {
    if (v == null) return '-';
    if (isTemp(m.metric)) return formatTemp(v, prefs.tempUnit);
    if (isWind(m.metric)) return formatWind(v * 3.6, prefs.windUnit);
    return formatMeasure(v, DIGITS[m.metric] ?? 0, unitLabel(m.unit));
  };

  const shownDelta = (m) => {
    if (m.delta == null) return null;
    if (isTemp(m.metric)) return toTempUnit(m.delta, prefs.tempUnit);
    if (isWind(m.metric)) return prefs.windUnit === 'ms' ? m.delta : m.delta * 3.6;
    return m.delta;
  };

  const deltaDigits = (m) => {
    if (isTemp(m.metric)) return 1;
    if (isWind(m.metric)) return windDigits(prefs.windUnit);
    return DIGITS[m.metric] ?? 0;
  };

  const deltaUnit = (m) => {
    if (isTemp(m.metric)) return `°${prefs.tempUnit}`;
    if (isWind(m.metric)) return ` ${windUnitLabel(prefs.windUnit)}`;
    return unitLabel(m.unit);
  };

  const notes = buildNotes(byKey, t, prefs.tempUnit);

  if (!compare?.available) {
    return (
      <div className="panel">
        <div className="panel__header">
          <h3 className="panel__title">{t('compare.title')}</h3>
        </div>
        <div className="panel__body row gap-10 align-items-center">
          <i className="pi pi-info-circle faint" />
          <span>{t('compare.noData')}</span>
        </div>
      </div>
    );
  }

  return (
    <div className="stack gap-16">
      <div className="panel">
        <div className="panel__header">
          <h3 className="panel__title">{t('compare.title')}</h3>
          <span className="faint text-12-5">
            {compare.yesterdayDate} → {compare.todayDate}
          </span>
        </div>
        <div className="compare-table" role="table">
          <div className="compare-row compare-row--head" role="row">
            <span>{t('compare.columns.metric')}</span>
            <span>{t('common:time.yesterday')}</span>
            <span>{t('common:time.today')}</span>
            <span>{t('compare.columns.change')}</span>
          </div>
          {metrics.map((m) => {
            const diff = shownDelta(m);
            const up = diff > 0;
            const flat = m.trend === 'FLAT' || diff === 0;
            return (
              <div key={m.metric} className="compare-row" role="row">
                <span className="row gap-10">
                  <i className="pi pi-chart-line faint" />
                  {t(`compare.metrics.${m.metric}`)}
                </span>
                <span className="tabular muted">{fmt(m, m.yesterday)}</span>
                <b className="tabular">{fmt(m, m.today)}</b>
                <span className={`tabular compare-diff ${flat ? '' : up ? 'compare-diff--up' : 'compare-diff--down'}`}>
                  {!flat && <i className={`pi ${up ? 'pi-arrow-up-right' : 'pi-arrow-down-right'}`} />}
                  {m.delta == null ? '-' : signed(diff, deltaDigits(m), deltaUnit(m))}
                </span>
              </div>
            );
          })}
        </div>
        <div className="panel__body row gap-16 flex-wrap faint text-12-5">
          {compare.todayBasis && (
            <span className="row gap-6 align-items-center">
              <i className="pi pi-info-circle" />
              {t('compare.basis', { value: t(`compare.basisValue.${compare.todayBasis}`, compare.todayBasis) })}
            </span>
          )}
          {compare.stationDistanceKm != null && (
            <span>
              <i className="pi pi-map-marker mr-2" />
              {t('compare.stationDistance', { km: formatNumber(compare.stationDistanceKm, 1) })}
            </span>
          )}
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
  );
}

/**
 * Nhận xét chỉ nêu chênh lệch số so với hôm qua (không tự đặt ngưỡng "rõ rệt" / "tương đương"). Nắng nóng theo QĐ 18/2021/QĐ-TTg
 * Điều 5 khoản 21: nhiệt độ cao nhất trong ngày vượt quá 35 °C (docs/tieu-chuan-khi-tuong.md của backend).
 */
function buildNotes(byKey, t, tempUnit) {
  const notes = [];
  const max = byKey.TEMP_MAX;
  if (max && max.delta != null) {
    const shown = Math.abs(toTempUnit(max.delta, tempUnit));
    if (Math.round(shown * 10) !== 0) {
      notes.push(t(max.delta > 0 ? 'compare.notes.warmer' : 'compare.notes.cooler', { value: formatNumber(shown, 1), unit: tempUnit }));
    } else {
      notes.push(t('compare.notes.sameMax'));
    }
  }
  const rain = byKey.PRECIP_TOTAL;
  if (rain && rain.delta != null && Math.abs(rain.delta) >= 0.05) {
    notes.push(t(rain.delta > 0 ? 'compare.notes.moreRain' : 'compare.notes.lessRain', { value: formatNumber(Math.abs(rain.delta), 1) }));
  }
  const hum = byKey.HUMIDITY_AVG;
  if (hum && hum.delta != null && Math.round(hum.delta) !== 0) {
    notes.push(t(hum.delta > 0 ? 'compare.notes.humider' : 'compare.notes.drier', { value: signed(hum.delta, 0, '%') }));
  }
  if (max && max.today != null && max.today > 35) notes.push(t('compare.notes.heat'));
  if (!notes.length) notes.push(t('compare.notes.similar'));
  return notes;
}
