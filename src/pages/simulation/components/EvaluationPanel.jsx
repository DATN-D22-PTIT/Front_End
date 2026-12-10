import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { ColumnGroup } from 'primereact/columngroup';
import { Row } from 'primereact/row';
import { Button } from 'primereact/button';
import { useToast } from '@/hooks/useToast';
import { usePreferences } from '@/hooks/usePreferences';
import { simulationApi } from '@/services/simulationApi';
import { EVALUATION_TABLE_HEIGHT, SIM_ERROR_CODES } from '@/constants/simulation';
import { getErrorMessage } from '@/utils/apiError';
import { formatNumber, signed } from '@/utils/format';
import { useAdminQuery } from '@/pages/admin/hooks/useAdminQuery';
import { displayDigits, displayUnit, formatMetricError, metricLabel, metricMeta, toDisplayDelta, unitSuffix } from '../utils/metrics';
import { apiErrorCode, isNotFound } from '../utils/errors';

const bySelected = (metrics, metric) => (metrics || []).find((m) => metricMeta(m.metricType)?.key === metric);

/**
 * So sánh kết quả mô phỏng với thực tế (UC3.5): POST /sessions/{id}/evaluation đối chiếu các giờ đã có số liệu thực đo,
 * GET trả kết quả đã lưu. Hiện độ phủ (số giờ / tỉnh đã đối chiếu), MAE / RMSE / sai lệch trung bình của mô phỏng và của
 * dự báo gốc (baseline*) theo từng chỉ số và theo tỉnh cho chỉ số đang chọn (đơn vị theo tùy chọn người dùng), kèm nguồn
 * số liệu thực tế.
 *
 * @param canEvaluate  kỳ mô phỏng đã có giờ trong quá khứ (giờ tương lai chưa có số liệu thực đo)
 * @param context      ngữ cảnh i18n của phiên (resultContext); đợt thời tiết có thật: chấm bản AI tự tái hiện, không có dự báo gốc
 * @param onEvaluated  sau khi đánh giá xong (cập nhật hasEvaluation của phiên)
 */
export default function EvaluationPanel({ sessionId, metric, canEvaluate, context, onEvaluated }) {
  const { t } = useTranslation('simulation');
  const toast = useToast();
  const { prefs } = usePreferences();
  const stored = useAdminQuery(simulationApi.getEvaluation, sessionId);
  const [result, setResult] = useState(null);
  const [running, setRunning] = useState(false);

  useEffect(() => setResult(null), [sessionId]);

  const data = result || stored.data;
  const loadError = stored.error && !isNotFound(stored.error) ? stored.error : null;
  const meta = metricMeta(metric);
  const hasBaseline = !context;

  const evaluate = async () => {
    setRunning(true);
    try {
      const res = await simulationApi.evaluate(sessionId);
      setResult(res);
      onEvaluated?.();
      toast.success(t('evaluation.done'));
    } catch (err) {
      if (apiErrorCode(err) === SIM_ERROR_CODES.NO_OBSERVATIONS) toast.info(getErrorMessage(err, t('evaluation.noObservations')));
      else toast.error(getErrorMessage(err, t('evaluation.failed')));
    } finally {
      setRunning(false);
    }
  };

  const metricRows = useMemo(() => (data?.metrics || []).map((m) => ({ ...m, meta: metricMeta(m.metricType) })), [data]);
  const regionRows = useMemo(
    () =>
      (data?.byRegion || [])
        .map((r) => ({ regionCode: r.regionCode, regionName: r.regionName, m: bySelected(r.metrics, metric) }))
        .filter((r) => r.m),
    [data, metric],
  );

  const err = (m, key) => <span className="tabular">{formatMetricError(m.meta || meta, m[key], prefs)}</span>;
  const bias = (m, key = 'bias') => {
    const mt = m.meta || meta;
    const v = toDisplayDelta(mt, m[key], prefs);
    return (
      <span className={`tabular ${v > 0 ? 'tone-text-danger' : v < 0 ? 'tone-text-info' : ''}`}>
        {signed(v, Math.max(1, displayDigits(mt, prefs)), unitSuffix(displayUnit(mt, prefs)))}
      </span>
    );
  };
  // Số mẫu: một số khi mô phỏng và dự báo gốc cùng tập giờ, "mô phỏng / dự báo gốc" khi khác.
  const samples = (m) => (
    <span className="tabular faint">
      {!hasBaseline || m.baselineN == null || m.baselineN === m.n ? formatNumber(m.n) : `${formatNumber(m.n)} / ${formatNumber(m.baselineN)}`}
    </span>
  );
  const groupHeader = (firstHeader) => (
    <ColumnGroup>
      <Row>
        <Column header={firstHeader} rowSpan={2} />
        <Column header={t('evaluation.groups.simulation', { context })} colSpan={3} />
        {hasBaseline && <Column header={t('evaluation.groups.baseline')} colSpan={3} />}
        <Column header={t('evaluation.columns.n')} rowSpan={2} />
      </Row>
      <Row>
        <Column header={t('evaluation.columns.mae')} />
        <Column header={t('evaluation.columns.rmse')} />
        <Column header={t('evaluation.columns.bias')} />
        {hasBaseline && <Column header={t('evaluation.columns.mae')} />}
        {hasBaseline && <Column header={t('evaluation.columns.rmse')} />}
        {hasBaseline && <Column header={t('evaluation.columns.bias')} />}
      </Row>
    </ColumnGroup>
  );
  const coverage = data?.coverage;
  const regionCount = Array.isArray(coverage?.regions) ? coverage.regions.length : coverage?.regions;

  return (
    <div className="panel">
      <div className="panel__header sim-panel-header">
        <div className="stack gap-6px">
          <h3 className="panel__title">{t('evaluation.title')}</h3>
          <span className="faint text-12-5">{t('evaluation.subtitle', { context })}</span>
        </div>
        <Button
          label={data ? t('evaluation.rerun') : t('evaluation.run')}
          icon="pi pi-chart-line"
          size="small"
          outlined
          loading={running}
          disabled={!canEvaluate}
          onClick={evaluate}
          tooltip={canEvaluate ? undefined : t('evaluation.futureOnly')}
          tooltipOptions={{ showOnDisabled: true, position: 'top' }}
        />
      </div>
      <div className="panel__body stack gap-16">
        {loadError && (
          <div className="empty">
            <i className="pi pi-exclamation-circle" />
            <div>{getErrorMessage(loadError, t('evaluation.loadFailed'))}</div>
            <Button label={t('common:actions.retry')} icon="pi pi-refresh" size="small" text onClick={stored.reload} />
          </div>
        )}
        {!loadError && !data && (
          <div className="empty">
            <i className="pi pi-chart-bar" />
            {stored.loading ? t('common:state.loading') : t('evaluation.empty')}
          </div>
        )}
        {data && (
          <>
            {coverage && (
              <div className="row gap-10 flex-wrap">
                <span className="sim-stat">
                  <span className="faint">{t('evaluation.hours')}</span>
                  <b className="tabular">
                    {formatNumber(coverage.hoursEvaluated)} / {formatNumber(coverage.hoursTotal)}
                  </b>
                </span>
                {regionCount != null && (
                  <span className="sim-stat">
                    <span className="faint">{t('evaluation.regions')}</span>
                    <b className="tabular">{formatNumber(regionCount)}</b>
                  </span>
                )}
              </div>
            )}
            <DataTable
              cellMemo={false}
              value={metricRows}
              dataKey="metricType"
              className="data-table"
              emptyMessage={t('evaluation.noMetrics')}
              headerColumnGroup={groupHeader(t('evaluation.columns.metric'))}
            >
              <Column body={(m) => <b>{metricLabel(m.meta, m.metricType)}</b>} />
              <Column body={(m) => err(m, 'mae')} />
              <Column body={(m) => err(m, 'rmse')} />
              <Column body={(m) => bias(m)} />
              {hasBaseline && <Column body={(m) => err(m, 'baselineMae')} />}
              {hasBaseline && <Column body={(m) => err(m, 'baselineRmse')} />}
              {hasBaseline && <Column body={(m) => bias(m, 'baselineBias')} />}
              <Column body={samples} />
            </DataTable>
            {regionRows.length > 0 && (
              <div className="stack gap-6px">
                <span className="field-label">{t('evaluation.byRegion', { metric: metricLabel(meta) })}</span>
                <DataTable
                  cellMemo={false}
                  value={regionRows}
                  dataKey="regionCode"
                  className="data-table"
                  scrollable
                  scrollHeight={EVALUATION_TABLE_HEIGHT}
                  headerColumnGroup={groupHeader(t('result.province'))}
                >
                  <Column body={(r) => <b>{r.regionName || r.regionCode}</b>} />
                  <Column body={(r) => err(r.m, 'mae')} />
                  <Column body={(r) => err(r.m, 'rmse')} />
                  <Column body={(r) => bias(r.m)} />
                  {hasBaseline && <Column body={(r) => err(r.m, 'baselineMae')} />}
                  {hasBaseline && <Column body={(r) => err(r.m, 'baselineRmse')} />}
                  {hasBaseline && <Column body={(r) => bias(r.m, 'baselineBias')} />}
                  <Column body={(r) => samples(r.m)} />
                </DataTable>
              </div>
            )}
            {hasBaseline && <small className="faint">{t('evaluation.nHint')}</small>}
          </>
        )}
        <small className="faint">
          <i className="pi pi-info-circle mr-1" />
          {t('evaluation.source', { context })}
        </small>
      </div>
    </div>
  );
}
