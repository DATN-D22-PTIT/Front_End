import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from 'primereact/button';
import LineChart from '@/components/ui/LineChart';
import Pill from '@/components/ui/Pill';
import { formatMeasure, formatNumber, formatTemp, formatTime, formatWeekday } from '@/utils/format';
import { windDirectionLabel } from '@/utils/weatherCode';
import { MARINE_ANCHOR, MARINE_CHART_HEIGHT, MARINE_CHART_HOURS, MARINE_COLORS } from '../../constants/marine';
import { MARINE_WARNINGS } from '../../constants/levels';
import { seaStateOf } from '../../utils/levels';
import { peakWave, worstWarning } from '../../utils/marine';
import { shortDate } from '../../utils/display';
import FactList from '../common/FactList';
import WindArrow from '../common/WindArrow';
import './MarineCard.css';

const meters = (v, digits = 1) => formatMeasure(v, digits, ' m');
const seconds = (v) => formatMeasure(v, 0, ' s');

/** Nhãn trục giờ của biểu đồ 48 giờ: 0 giờ hiện ngày ("8/10"), các giờ khác "14:00". */
const hourLabel = (d) => (d.getHours() === 0 ? shortDate(d) : `${String(d.getHours()).padStart(2, '0')}:00`);

/**
 * Thẻ "Biển" cho tỉnh ven biển: trạng thái biển ở điểm ngoài khơi của tỉnh (độ cao, hướng, chu kỳ sóng; sóng lừng,
 * sóng gió; nhiệt độ nước; dòng chảy; mực nước), cảnh báo sóng trong 48 giờ, biểu đồ sóng + mực nước 48 giờ và sóng
 * cao nhất các ngày tới. Tỉnh không giáp biển -> không hiện; API lỗi -> chỉ thẻ này báo lỗi (kèm thử lại).
 *
 * @param marine kết quả useMarine ({ status, data, retry })
 */
export default function MarineCard({ marine, prefs }) {
  const { t } = useTranslation('forecast');
  const { status, data, retry } = marine;
  const [hovered, setHovered] = useState(null);
  const [selected, setSelected] = useState(0);

  const hours = useMemo(() => (data?.upcoming ?? []).slice(0, MARINE_CHART_HOURS), [data]);
  const labels = useMemo(() => hours.map((h, i) => (i === 0 ? t('common:time.now') : hourLabel(h.time))), [hours, t]);

  if (status === 'none' || status === 'inland') return null;

  const header = (
    <div className="panel__header flex-wrap">
      <h3 className="panel__title">
        <i className="pi pi-wave-pulse mr-2 faint" />
        {t('marine.title')}
      </h3>
      {data && (
        <span className="faint text-12-5">
          {[t('marine.point', { name: data.point.name }), data.current?.time && t('marine.at', { time: formatTime(data.current.time) })]
            .filter(Boolean)
            .join(' · ')}
        </span>
      )}
    </div>
  );

  if (!data) {
    const loading = status === 'loading';
    return (
      <section className="panel" id={MARINE_ANCHOR}>
        {header}
        <div className="panel__body row gap-10 align-items-center flex-wrap">
          <i className={`pi ${loading ? 'pi-spin pi-spinner' : 'pi-info-circle'} faint`} />
          <span className="flex-1">{loading ? t('marine.loading') : t('marine.unavailable')}</span>
          {!loading && <Button label={t('common:actions.retry')} icon="pi pi-refresh" size="small" text onClick={retry} />}
        </div>
      </section>
    );
  }

  const c = data.current ?? {};
  const state = seaStateOf(c.seaState, c.waveHeight);
  const warning = worstWarning(hours);
  const warningInfo = warning ? MARINE_WARNINGS[warning.warning] : null;
  const peak = peakWave(hours);
  const dirText = (deg) => (deg == null ? null : windDirectionLabel(deg));

  const facts = [
    {
      key: 'direction',
      label: t('marine.waveDirection'),
      value: dirText(c.waveDirection) ?? '-',
      arrow: c.waveDirection,
      sub: c.waveDirection == null ? null : `${Math.round(c.waveDirection)}°`,
    },
    { key: 'period', label: t('marine.wavePeriod'), value: seconds(c.wavePeriod) },
    {
      key: 'swell',
      label: t('marine.swell'),
      value: meters(c.swellWaveHeight),
      sub: [dirText(c.swellWaveDirection), c.swellWavePeriod != null ? seconds(c.swellWavePeriod) : null].filter(Boolean).join(' · ') || null,
      arrow: c.swellWaveDirection,
    },
    { key: 'windWave', label: t('marine.windWave'), value: meters(c.windWaveHeight) },
    { key: 'sst', label: t('marine.seaTemp'), value: formatTemp(c.seaSurfaceTemperature, prefs.tempUnit) },
    {
      key: 'current',
      label: t('marine.current'),
      value: formatMeasure(c.currentVelocity, 2, ' m/s'),
      // Dòng chảy ghi hướng nước chảy TỚI: WindArrow vẽ chiều ngược hướng truyền vào nên đảo 180° để mũi tên chỉ đúng.
      arrow: c.currentDirection == null ? null : (c.currentDirection + 180) % 360,
      sub: c.currentDirection == null ? null : t('marine.currentTowards', { direction: dirText(c.currentDirection) }),
    },
    { key: 'seaLevel', label: t('marine.seaLevel'), value: meters(c.seaLevel, 2), title: t('marine.seaLevelHint') },
  ];

  const waveSeries = [
    { key: 'wave', label: t('marine.series.wave'), color: MARINE_COLORS.wave, values: hours.map((h) => h.waveHeight), area: true },
    { key: 'swell', label: t('marine.series.swell'), color: MARINE_COLORS.swell, values: hours.map((h) => h.swellWaveHeight), dashed: true },
    { key: 'windWave', label: t('marine.series.windWave'), color: MARINE_COLORS.windWave, values: hours.map((h) => h.windWaveHeight) },
  ]
    .filter((s) => s.values.some((v) => v != null))
    .map((s) => ({ ...s, format: (v) => meters(v) }));
  const seaLevel = hours.map((h) => h.seaLevel);
  const chartCommon = { labels, activeIndex: hovered ?? selected, onHover: setHovered, onSelect: setSelected };

  return (
    <section className="panel" id={MARINE_ANCHOR}>
      {header}
      <div className="panel__body stack gap-16">
        {warningInfo && (
          <div className={`marine-alert marine-alert--${warningInfo.tone}`} role="status">
            <i className="pi pi-exclamation-triangle" />
            <span>
              {t(`marine.alert.${warning.warning}`, {
                height: meters(peak?.waveHeight),
                time: peak ? `${formatTime(peak.time)} ${formatWeekday(peak.time, 'short')}` : '-',
              })}
            </span>
          </div>
        )}

        <div className="marine">
          <div className="marine__now">
            <div className="marine__wave">
              <span className="faint text-12">{t('marine.waveHeight')}</span>
              <span className="row gap-10">
                <b className="marine__wave-value tabular">{meters(c.waveHeight)}</b>
                <WindArrow degrees={c.waveDirection} title={dirText(c.waveDirection) ?? undefined} />
              </span>
              <span className="row gap-6px flex-wrap">
                {state && (
                  <span className="marine__state" style={{ '--level-color': state.color }}>
                    <span className="level-dot" />
                    {t(state.labelKey)}
                  </span>
                )}
                {c.warning && MARINE_WARNINGS[c.warning] && (
                  <Pill tone={MARINE_WARNINGS[c.warning].tone}>{t(MARINE_WARNINGS[c.warning].labelKey)}</Pill>
                )}
                {data.stale && (
                  <Pill tone="neutral" icon="pi pi-history">
                    {t('marine.stale')}
                  </Pill>
                )}
              </span>
            </div>
            <FactList items={facts} />
          </div>

          <div className="min-w-0">
            {waveSeries.length ? (
              <>
                <div className="marine__chart-title">{t('marine.chartTitle', { hours: MARINE_CHART_HOURS })}</div>
                <LineChart
                  {...chartCommon}
                  series={waveSeries}
                  height={MARINE_CHART_HEIGHT.main}
                  yDomain={[0, null]}
                  fineScale
                  yFormat={(v) => formatNumber(v, 1)}
                  ariaLabel={t('marine.chartTitle', { hours: MARINE_CHART_HOURS })}
                />
              </>
            ) : (
              <div className="empty">
                <i className="pi pi-info-circle" />
                {t('marine.noSeries')}
              </div>
            )}
            {seaLevel.some((v) => v != null) && (
              <>
                <div className="marine__chart-title mt-3">{t('marine.series.seaLevel')}</div>
                <LineChart
                  {...chartCommon}
                  series={[{ key: 'seaLevel', label: t('marine.series.seaLevel'), color: MARINE_COLORS.seaLevel, values: seaLevel, format: (v) => meters(v, 2) }]}
                  height={MARINE_CHART_HEIGHT.secondary}
                  fineScale
                  yFormat={(v) => formatNumber(v, 1)}
                  legend={false}
                  ariaLabel={t('marine.series.seaLevel')}
                />
              </>
            )}
          </div>
        </div>

        {data.daily.length > 0 && (
          <div>
            <div className="faint text-12 mb-2">{t('marine.dailyTitle')}</div>
            <div className="marine__days">
              {data.daily.map((d) => {
                const dayState = seaStateOf(null, d.waveHeightMax);
                return (
                  <div key={d.date.getTime()} className="marine__day" style={dayState ? { '--level-color': dayState.color } : undefined}>
                    <span className="faint text-12">{`${formatWeekday(d.date, 'short')} ${shortDate(d.date)}`}</span>
                    <b className="tabular row gap-6px">
                      <span className="level-dot" />
                      {meters(d.waveHeightMax)}
                      <WindArrow degrees={d.waveDirectionDominant} />
                    </b>
                    <span className="faint text-11">{dayState ? t(dayState.labelKey) : '-'}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
      <div className="forecast-card__footer faint text-12">
        <i className="pi pi-database mr-2" />
        {t('marine.source')}
      </div>
    </section>
  );
}
