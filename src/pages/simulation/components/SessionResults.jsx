import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { SelectButton } from 'primereact/selectbutton';
import { Button } from 'primereact/button';
import { simulationApi } from '@/services/simulationApi';
import { DEFAULT_SIM_METRIC, RESULT_MODES, SIM_METRICS } from '@/constants/simulation';
import { getErrorMessage } from '@/utils/apiError';
import { toDate } from '@/utils/weatherCode';
import { usePreferences } from '@/hooks/usePreferences';
import { useAdminQuery } from '@/pages/admin/hooks/useAdminQuery';
import { usePlayback } from '../hooks/usePlayback';
import { useResultsAt } from '../hooks/useResultsAt';
import { isVisibleDelta, metricMeta } from '../utils/metrics';
import EvaluationPanel from './EvaluationPanel';
import MetricSwitch from './MetricSwitch';
import RegionChart from './RegionChart';
import RegionTable from './RegionTable';
import ResultMap from './ResultMap';
import SimTimeline from './SimTimeline';

/** Chỉ số mở sẵn: chỉ số đầu tiên kịch bản có điều chỉnh. */
function adjustedMetric(session) {
  return SIM_METRICS.find((m) => session.adjustedParams?.[m.param])?.key ?? DEFAULT_SIM_METRIC;
}

/**
 * Kết quả của một phiên đã hoàn tất (UC3.3, UC3.5): chọn chỉ số và chế độ (giá trị mô phỏng / chênh lệch so với nền), bản đồ
 * tô màu các tỉnh của kịch bản + thanh thời gian theo /timeline, bảng theo tỉnh, biểu đồ nền - mô phỏng của tỉnh đang chọn,
 * so sánh với thực tế.
 */
export default function SessionResults({ session, geojson, onEvaluated }) {
  const { t } = useTranslation('simulation');
  const { prefs } = usePreferences();
  const [metric, setMetric] = useState(() => adjustedMetric(session));
  const [mode, setMode] = useState(RESULT_MODES.DELTA);
  const [regionCode, setRegionCode] = useState(null);

  const timeline = useAdminQuery(simulationApi.timeline, session.id);
  const steps = useMemo(
    () =>
      (Array.isArray(timeline.data) ? timeline.data : [])
        .map((time) => ({ time, at: toDate(time) }))
        .filter((s) => s.at)
        .sort((a, b) => a.at - b.at),
    [timeline.data],
  );

  const [readyFlag, setReadyFlag] = useState(false);
  const playback = usePlayback(steps.length, readyFlag);
  const time = steps[playback.index]?.time ?? null;
  const results = useResultsAt(session.id, time);
  useEffect(() => setReadyFlag(results.ready), [results.ready]);

  // Chọn sẵn tỉnh đầu tiên (theo tên) của kịch bản để biểu đồ có nội dung (kết quả có cho mọi tỉnh).
  useEffect(() => {
    if (!regionCode && results.rows.length) {
      const inScenario = results.rows.filter((r) => session.regionCodes?.includes(r.regionCode));
      const pool = inScenario.length ? inScenario : results.rows;
      const first = [...pool].sort((a, b) => String(a.regionName).localeCompare(String(b.regionName), 'vi'))[0];
      setRegionCode(first.regionCode);
    }
  }, [regionCode, results.rows, session.regionCodes]);

  // Số tỉnh có chênh lệch ở giờ đang xem (theo độ chính xác hiển thị).
  const changedCount = useMemo(() => {
    const meta = metricMeta(metric);
    return results.rows.filter((r) => {
      const p = r.predicted?.[metric];
      const b = r.baseline?.[metric];
      return p != null && b != null && isVisibleDelta(meta, p - b, prefs);
    }).length;
  }, [results.rows, metric, prefs]);

  const selected = results.rows.find((r) => r.regionCode === regionCode);
  const canEvaluate = steps.length > 0 && steps[0].at.getTime() <= Date.now();
  const modeOptions = [
    { value: RESULT_MODES.PREDICTED, label: t('result.modes.predicted') },
    { value: RESULT_MODES.DELTA, label: t('result.modes.delta') },
  ];
  const onTime = (iso) => {
    const i = steps.findIndex((s) => s.time === iso || s.at.getTime() === toDate(iso)?.getTime());
    if (i >= 0) playback.setIndex(i);
  };

  if (timeline.error) {
    return (
      <div className="panel mt-4 empty">
        <i className="pi pi-exclamation-circle" />
        <div>{getErrorMessage(timeline.error, t('result.loadFailed'))}</div>
        <Button label={t('common:actions.retry')} icon="pi pi-refresh" size="small" text onClick={timeline.reload} />
      </div>
    );
  }

  return (
    <div className="stack gap-16 mt-4">
      <div className="panel">
        <div className="panel__header sim-panel-header">
          <MetricSwitch value={metric} onChange={setMetric} />
          <SelectButton value={mode} options={modeOptions} onChange={(e) => e.value && setMode(e.value)} aria-label={t('result.mode')} />
        </div>
        <div className="sim-result-grid">
          <div className="sim-result-grid__map">
            {geojson && <ResultMap geojson={geojson} rows={results.rows} metric={metric} mode={mode} selectedCode={regionCode} onSelect={setRegionCode} />}
            {results.error && <div className="sim-result-error tone-text-danger">{getErrorMessage(results.error, t('result.loadFailed'))}</div>}
          </div>
          <div className="sim-result-grid__table">
            {results.rows.length > 0 && (
              <div className="sim-impact-note">
                {changedCount ? t('result.impact', { changed: changedCount, total: results.rows.length }) : t('result.noImpact')}
              </div>
            )}
            <RegionTable rows={results.rows} metric={metric} scenarioCodes={session.regionCodes} selectedCode={regionCode} onSelect={setRegionCode} loading={results.loading} />
          </div>
        </div>
        {steps.length > 0 ? (
          <div className="sim-timeline-wrap">
            <SimTimeline
              steps={steps}
              index={playback.index}
              onChange={playback.setIndex}
              playing={playback.playing}
              onTogglePlay={playback.togglePlay}
              loading={results.loading}
            />
          </div>
        ) : (
          !timeline.loading && <div className="empty">{t('result.noTimeline')}</div>
        )}
      </div>

      <div className="sim-detail-grid">
        <RegionChart sessionId={session.id} regionCode={regionCode} regionName={selected?.regionName} metric={metric} time={time} onTime={onTime} />
        <EvaluationPanel sessionId={session.id} metric={metric} canEvaluate={canEvaluate} onEvaluated={onEvaluated} />
      </div>
    </div>
  );
}
