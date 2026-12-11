import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import LineChart from '@/components/ui/LineChart';
import { useDayHours } from '../../hooks/useDayHours';
import { DAY_CHART_HEIGHT } from '../../constants/layout';
import { buildDayChart, dayRainChart, dayTempChart } from '../../utils/dayChart';
import LevelScale from '../common/LevelScale';

/**
 * Biểu đồ theo giờ của một ngày. Chưa chọn chỉ số: nhiệt độ và lượng mưa cạnh nhau; đã bấm một chỉ số (view): chỉ vẽ biểu
 * đồ của chỉ số đó, nút đóng quay về hai biểu đồ ban đầu.
 */
export default function DayCharts({ locationId, date, prefs, view, viewLabel, onClose }) {
  const { t } = useTranslation('forecast');
  const { status, hours } = useDayHours(locationId, date);
  const labels = useMemo(() => hours.map((h) => h.label), [hours]);
  const charts = useMemo(() => {
    if (!hours.length) return [];
    return view ? [buildDayChart(view, { hours, prefs, t })] : [dayTempChart(hours, prefs, t), dayRainChart(hours, t)];
  }, [view, hours, prefs, t]);

  if (status === 'none' || (status === 'ready' && hours.length < 2)) return null;
  if (status !== 'ready') {
    return (
      <div className="day-charts__state faint">
        {status === 'loading' ? <i className="pi pi-spin pi-spinner" /> : t('daily.charts.loadFailed')}
      </div>
    );
  }

  const body = (chart) => {
    if (!chart) return <p className="day-charts__dry faint">{t('hourly.noMetricData', { metric: viewLabel })}</p>;
    if (chart.dry) return <p className="day-charts__dry faint">{t('daily.charts.dry')}</p>;
    return (
      <>
        <LineChart height={DAY_CHART_HEIGHT} {...chart.props} labels={labels} ariaLabel={chart.title} />
        {chart.levels && <LevelScale levels={chart.levels} showRange />}
      </>
    );
  };

  return (
    <div className={`day-charts ${view ? 'day-charts--single' : ''}`}>
      {charts.map((chart, i) => (
        <section key={view || i} className="day-charts__item">
          <div className="day-charts__head">
            <h4>{chart?.title || viewLabel}</h4>
            {view && (
              <button type="button" className="day-charts__close" onClick={onClose} aria-label={t('common:actions.close')} title={t('common:actions.close')}>
                <i className="pi pi-times" />
              </button>
            )}
          </div>
          {body(chart)}
        </section>
      ))}
    </div>
  );
}
