import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { ProgressSpinner } from 'primereact/progressspinner';
import LineChart from '@/components/ui/LineChart';
import { formatCompact, formatDate, formatDateTime, formatDayMonth, formatNumber } from '@/utils/format';
import { toDate } from '@/utils/weatherCode';
import { floodLevelLabel, floodTone, formatDischarge, peakAbove } from '../../utils/flood';
import PopupHead from '../place/PopupHead';
import './FloodPopup.css';

const isNum = (v) => v != null && Number.isFinite(Number(v));
const dayOf = (date) => toDate(date ? `${date}T12:00:00` : null);

/**
 * Popup một trạm lũ sông (GloFAS qua Open-Meteo Flood): lưu lượng hôm nay và mức (tương đối so với khí hậu 3 năm gần nhất,
 * không phải mức báo động chính thức BĐ1-BĐ3), đỉnh dự báo, ngưỡng P50 / P90 / P98, biểu đồ lưu lượng theo ngày (quan trắc
 * / tái phân tích nét liền, dự báo nét đứt, đường ngưỡng P90 / P98). series: { data: { station, daily }, loading, error };
 * generatedAt: thời điểm backend cập nhật danh sách trạm.
 */
export default function FloodPopup({ station, series, generatedAt, onClose }) {
  const { t } = useTranslation('map');
  const info = { ...station, ...(series?.data?.station || {}) };
  const th = info.thresholds || {};
  const daily = useMemo(() => (Array.isArray(series?.data?.daily) ? series.data.daily : []), [series?.data]);

  const chart = useMemo(() => {
    if (daily.length < 2) return null;
    const value = (d) => (isNum(d.discharge) ? Number(d.discharge) : null);
    const lastPast = daily.reduce((acc, d, i) => (d.forecast ? acc : i), -1);
    const flat = (v) => daily.map(() => Number(v));
    return {
      labels: daily.map((d) => formatDayMonth(dayOf(d.date))),
      today: lastPast >= 0 ? lastPast : null,
      series: [
        {
          key: 'observed',
          label: t('flood.observed'),
          color: 'var(--viz-1, #2a78d6)',
          values: daily.map((d) => (d.forecast ? null : value(d))),
          area: true,
          format: formatDischarge,
        },
        {
          key: 'forecast',
          label: t('flood.forecast'),
          color: 'var(--viz-1, #2a78d6)',
          values: daily.map((d, i) => (d.forecast || i === lastPast ? value(d) : null)),
          dashed: true,
          format: formatDischarge,
        },
        isNum(th.p90) && {
          key: 'p90',
          label: t('flood.thresholdP90'),
          color: 'var(--flood-high, #ea580c)',
          values: flat(th.p90),
          format: formatDischarge,
        },
        isNum(th.p98) && {
          key: 'p98',
          label: t('flood.thresholdP98'),
          color: 'var(--flood-very-high, #be123c)',
          values: flat(th.p98),
          format: formatDischarge,
        },
      ].filter(Boolean),
    };
    // t: đổi ngôn ngữ thì popup được dựng lại (deps của useSelectionPopup)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [daily, th.p90, th.p98]);

  const tone = floodTone(info.level);
  const peak = info.peak;
  const today = dayOf(info.today?.date);
  const generated = toDate(generatedAt);

  return (
    <div className="prov-popup map-flood-popup">
      <PopupHead
        title={info.name || info.id}
        subtitle={info.river ? t('flood.river', { name: info.river }) : null}
        onClose={onClose}
      />

      <div className="map-flood-popup__now">
        <div className="map-flood-popup__value">
          <b>{formatDischarge(info.today?.discharge)}</b>
          <span className="faint">{t('flood.today', { date: today ? formatDate(today) : '-' })}</span>
        </div>
        {info.level && (
          <span className={`map-flood-chip map-flood-l--${tone}`}>
            <span className="map-flood-chip__dot" aria-hidden="true" />
            {floodLevelLabel(info.level)}
          </span>
        )}
      </div>

      {peak && isNum(peak.discharge) && (
        <div className={`map-flood-popup__peak ${peakAbove(info) ? 'is-rising' : ''}`}>
          <i className={`pi ${peakAbove(info) ? 'pi-arrow-up' : 'pi-flag'}`} aria-hidden="true" />
          <span>
            {t('flood.peak', {
              date: dayOf(peak.date) ? formatDate(dayOf(peak.date)) : '-',
              discharge: formatDischarge(peak.discharge),
            })}
          </span>
          {peak.level && (
            <span className={`map-flood-chip map-flood-chip--sm map-flood-l--${floodTone(peak.level)}`}>
              <span className="map-flood-chip__dot" aria-hidden="true" />
              {floodLevelLabel(peak.level)}
            </span>
          )}
        </div>
      )}

      <div className="prov-popup__section">{t('flood.seriesTitle')}</div>
      {chart ? (
        <div className="map-flood-popup__chart">
          <LineChart
            labels={chart.labels}
            series={chart.series}
            height={150}
            yDomain={[0, null]}
            yFormat={(v) => (Math.abs(v) >= 10000 ? formatCompact(v) : formatNumber(v, 0))}
            activeIndex={chart.today}
            ariaLabel={t('flood.seriesTitle')}
          />
        </div>
      ) : (
        <div className="prov-popup__empty">
          {series?.loading ? (
            <>
              <ProgressSpinner className="prov-popup__spinner" strokeWidth="5" /> {t('flood.seriesLoading')}
            </>
          ) : (
            <>
              <i className="pi pi-info-circle" aria-hidden="true" /> {t(series?.error ? 'flood.seriesError' : 'flood.seriesEmpty')}
            </>
          )}
        </div>
      )}

      <dl className="prov-popup__rows">
        <dt>{t('flood.thresholdP50')}</dt>
        <dd>{formatDischarge(th.p50)}</dd>
        <dt>{t('flood.thresholdP90')}</dt>
        <dd className="map-flood-l--high map-flood-popup__th">{formatDischarge(th.p90)}</dd>
        <dt>{t('flood.thresholdP98')}</dt>
        <dd className="map-flood-l--very-high map-flood-popup__th">{formatDischarge(th.p98)}</dd>
      </dl>

      <p className="map-flood-popup__note">{t('flood.note')}</p>
      <div className="prov-popup__observed">
        <i className="pi pi-clock" aria-hidden="true" />
        {t('flood.source', { time: generated ? formatDateTime(generated) : '-' })}
      </div>
    </div>
  );
}
