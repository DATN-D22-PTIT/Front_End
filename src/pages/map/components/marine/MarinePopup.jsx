import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { ProgressSpinner } from 'primereact/progressspinner';
import Pill from '@/components/ui/Pill';
import LineChart from '@/components/ui/LineChart';
import { formatAxisDayTime, formatDateTime, formatMeasure, formatNumber, formatTemp, formatWeekday } from '@/utils/format';
import { toDate, windDirectionLabel } from '@/utils/weatherCode';
import { MARINE_WARNING_TONE } from '../../constants/marine';
import { formatSeaLevel, formatWave, seaStateLabel, seaStateTone, towards, waveColor } from '../../utils/marine';
import DirectionArrow from './DirectionArrow';
import PopupHead from '../place/PopupHead';
import './MarinePopup.css';

const isNum = (v) => v != null && Number.isFinite(Number(v));

/**
 * Popup một điểm biển (Open-Meteo Marine): trạng thái biển + cảnh báo, sóng (độ cao, hướng, chu kỳ), nhiệt độ nước (đơn vị
 * người dùng chọn), sóng gió / sóng lừng, dòng chảy, mực nước; biểu đồ 72 giờ (sóng, sóng lừng, mũi tên hướng sóng) và độ
 * cao sóng lớn nhất theo ngày. series: { data: { point, hourly, daily }, loading, error } của useMarineSeries.
 */
export default function MarinePopup({ point, series, prefs, onClose }) {
  const { t } = useTranslation('map');
  const data = series?.data;
  const hourly = useMemo(() => (Array.isArray(data?.hourly) ? data.hourly : []), [data]);
  const daily = Array.isArray(data?.daily) ? data.daily.slice(0, 7) : [];
  const info = { ...point, ...(data?.point || {}) };
  const state = seaStateLabel(point.seaState);
  const tone = seaStateTone(point.seaState);
  const fromDir = (deg) => (isNum(deg) ? t('marine.fromDirection', { direction: windDirectionLabel(deg) }) : null);

  const chart = useMemo(() => {
    if (hourly.length < 2) return null;
    return {
      labels: hourly.map((h) => formatAxisDayTime(toDate(h.time))),
      series: [
        {
          key: 'wave',
          label: t('marine.waveHeight'),
          color: 'var(--viz-1, #2a78d6)',
          values: hourly.map((h) => (isNum(h.waveHeight) ? Number(h.waveHeight) : null)),
          area: true,
          format: formatWave,
        },
        {
          key: 'swell',
          label: t('marine.swellHeight'),
          color: 'var(--viz-3, #1baf7a)',
          values: hourly.map((h) => (isNum(h.swellWaveHeight) ? Number(h.swellWaveHeight) : null)),
          dashed: true,
          format: formatWave,
        },
      ],
      directions: {
        label: t('marine.waveDirection'),
        values: hourly.map((h) => towards(h.waveDirection)),
        format: (i) => fromDir(hourly[i]?.waveDirection) || '-',
      },
    };
    // t / fromDir: đổi ngôn ngữ thì popup được dựng lại (deps của useSelectionPopup)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hourly]);

  const time = toDate(point.time);
  return (
    <div className="prov-popup map-sea-popup">
      <PopupHead title={info.name || info.id} subtitle={t(`marine.kinds.${info.kind}`, { defaultValue: '' })} onClose={onClose} />

      <div className="map-sea-popup__chips">
        {state && <span className={`map-sea-state map-sea-tone--${tone || 'calm'}`}>{state}</span>}
        {point.warning && (
          <Pill tone={MARINE_WARNING_TONE[point.warning] || 'warning'} icon="pi pi-exclamation-triangle">
            {t(`marine.warnings.${point.warning}`, { defaultValue: point.warning })}
          </Pill>
        )}
      </div>

      <div className="prov-popup__tiles">
        <div className="prov-tile">
          <span className="map-sea-popup__swatch" style={{ background: waveColor(point.waveHeight) }} aria-hidden="true" />
          <b>{formatWave(point.waveHeight)}</b>
          <span>{t('marine.waveHeight')}</span>
        </div>
        <div className="prov-tile">
          <DirectionArrow deg={towards(point.waveDirection)} className="map-sea-popup__arrow" />
          <b className="map-sea-popup__dir">{isNum(point.waveDirection) ? windDirectionLabel(point.waveDirection) : '-'}</b>
          <span>{t('marine.waveFrom')}</span>
        </div>
        <div className="prov-tile">
          <i className="pi pi-sun" aria-hidden="true" />
          <b>{formatTemp(point.seaSurfaceTemperature, prefs?.tempUnit)}</b>
          <span>{t('marine.seaTemp')}</span>
        </div>
      </div>

      <div className="prov-popup__section">{t('marine.seriesTitle', { hours: hourly.length || 72 })}</div>
      {chart ? (
        <div className="map-sea-popup__chart">
          <LineChart
            labels={chart.labels}
            series={chart.series}
            directions={chart.directions}
            height={150}
            yDomain={[0, null]}
            yFormat={(v) => formatNumber(v, 1)}
            fineScale
            ariaLabel={t('marine.seriesTitle', { hours: hourly.length })}
          />
        </div>
      ) : (
        <div className="prov-popup__empty">
          {series?.loading ? (
            <>
              <ProgressSpinner className="prov-popup__spinner" strokeWidth="5" /> {t('marine.seriesLoading')}
            </>
          ) : (
            <>
              <i className="pi pi-info-circle" aria-hidden="true" /> {t(series?.error ? 'marine.seriesError' : 'marine.seriesEmpty')}
            </>
          )}
        </div>
      )}

      {daily.length > 0 && (
        <ul className="map-sea-days" aria-label={t('marine.dailyTitle')}>
          {daily.map((d) => {
            const day = toDate(`${d.date}T12:00:00`);
            return (
              <li key={d.date} className="map-sea-days__cell" title={t('marine.dailyMax', { value: formatWave(d.waveHeightMax) })}>
                <span className="map-sea-days__day">{day ? formatWeekday(day) : d.date}</span>
                <span className="map-sea-days__bar" style={{ background: waveColor(d.waveHeightMax) }} aria-hidden="true" />
                <b>{formatNumber(d.waveHeightMax, 1)}</b>
              </li>
            );
          })}
        </ul>
      )}

      <dl className="prov-popup__rows">
        <dt>{t('marine.wavePeriod')}</dt>
        <dd>{formatMeasure(point.wavePeriod, 1, ' s')}</dd>
        <dt>{t('marine.windWave')}</dt>
        <dd>{formatWave(point.windWaveHeight)}</dd>
        <dt>{t('marine.swell')}</dt>
        <dd>
          {[
            formatWave(point.swellWaveHeight),
            fromDir(point.swellWaveDirection),
            isNum(point.swellWavePeriod) ? formatMeasure(point.swellWavePeriod, 1, ' s') : null,
          ]
            .filter(Boolean)
            .join(' · ')}
        </dd>
        <dt>{t('marine.current')}</dt>
        <dd>
          {isNum(point.currentVelocity)
            ? [
                formatMeasure(point.currentVelocity, 2, ' m/s'),
                isNum(point.currentDirection) ? t('marine.towardsDirection', { direction: windDirectionLabel(point.currentDirection) }) : null,
              ]
                .filter(Boolean)
                .join(' · ')
            : '-'}
        </dd>
        <dt>{t('marine.seaLevel')}</dt>
        <dd>{formatSeaLevel(point.seaLevel)}</dd>
      </dl>

      <div className="prov-popup__observed">
        <i className="pi pi-clock" aria-hidden="true" />
        {t('marine.source', { time: time ? formatDateTime(time) : '-' })}
      </div>
    </div>
  );
}
