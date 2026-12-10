import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from 'primereact/button';
import { confirmDialog } from 'primereact/confirmdialog';
import { useToast } from '@/hooks/useToast';
import { simulationApi } from '@/services/simulationApi';
import { AREA_TYPES, SESSION_DONE, SIM_EXPORT } from '@/constants/simulation';
import { getErrorMessage } from '@/utils/apiError';
import { formatDateTime } from '@/utils/format';
import { toDate } from '@/utils/weatherCode';
import { useAdminQuery } from '@/pages/admin/hooks/useAdminQuery';
import { EXPORT_OUTCOME, useExportJob } from '../hooks/useExportJob';
import { useSessionPoll } from '../hooks/useSessionPoll';
import { strengthLabel } from '../utils/event';
import { scenarioArea, scenarioPeriod } from '../utils/scenario';
import { isNotFound } from '../utils/errors';
import { modelLabel } from '../utils/run';
import NotePanel from './NotePanel';
import ParamChips from './ParamChips';
import RunProgress from './RunProgress';
import SessionResults from './SessionResults';
import StatusPill from './StatusPill';

/**
 * Chi tiết một phiên mô phỏng (UC3.3 - UC3.5): thông tin phiên và kịch bản, tiến độ khi còn chạy, kết quả khi hoàn tất,
 * ghi chú; xuất kết quả ra Excel (POST /data/exports dataset SIMULATION_RESULTS), sửa kịch bản, xóa phiên.
 *
 * @param onBack            về danh sách
 * @param onEditScenario    (scenarioId) => void
 */
export default function SessionDetail({ sessionId, meta, geojson, provinces, onBack, onEditScenario }) {
  const { t } = useTranslation('simulation');
  const toast = useToast();
  const { session, error, loading, reload, patchSession } = useSessionPoll(sessionId, {
    onFinish: (s) => (s.status === SESSION_DONE ? toast.success(t('toast.runDone')) : toast.error(s.errorMessage || t('run.failed'))),
  });
  const scenario = useAdminQuery(simulationApi.getScenario, session?.scenarioId, { enabled: Boolean(session?.scenarioId) });
  const exportJob = useExportJob();
  const [deleting, setDeleting] = useState(false);

  if (error && !session) {
    return (
      <div className="panel">
        <div className="empty">
          <i className="pi pi-exclamation-circle" />
          <div>{isNotFound(error) ? t('detail.notFound') : getErrorMessage(error, t('detail.loadFailed'))}</div>
          <div className="row gap-10 justify-content-center mt-3">
            <Button label={t('detail.back')} icon="pi pi-arrow-left" size="small" text onClick={onBack} />
            {!isNotFound(error) && <Button label={t('common:actions.retry')} icon="pi pi-refresh" size="small" text onClick={reload} />}
          </div>
        </div>
      </div>
    );
  }
  if (loading && !session) {
    return (
      <div className="panel empty">
        <i className="pi pi-spin pi-spinner" />
        {t('common:state.loading')}
      </div>
    );
  }
  if (!session) return null;

  const done = session.status === SESSION_DONE;
  const s = scenario.data;
  const area = s ? scenarioArea(s) : null;
  const period = s ? scenarioPeriod(s) : null;
  let areaText = session.event ? t('event.wholeCountry') : '-';
  if (!session.event && area?.type === AREA_TYPES.PROVINCE) areaText = provinces.find((p) => p.code === area.regionCode)?.name || area.regionCode;
  if (area?.type === AREA_TYPES.ZONE) areaText = meta.zones.data?.find((z) => z.code === area.zoneCode)?.name || area.zoneCode;
  if (area?.type === AREA_TYPES.CUSTOM) areaText = t('area.customSummary', { count: area.customAreas.length });

  const exportExcel = async () => {
    try {
      const outcome = await exportJob.start({ dataset: SIM_EXPORT.DATASET, sessionId: session.id });
      if (outcome === EXPORT_OUTCOME.DOWNLOADED) toast.success(t('export.done'));
      if (outcome === EXPORT_OUTCOME.TIMEOUT) toast.warn(t('export.timeout'));
    } catch (err) {
      toast.error(err?.job ? err.job.errorMessage || t('export.failed') : getErrorMessage(err, t('export.failed')));
    }
  };

  const remove = () =>
    confirmDialog({
      header: t('sessions.deleteTitle'),
      message: t('sessions.deleteMessage', { name: session.scenarioName || session.id }),
      icon: 'pi pi-exclamation-triangle',
      acceptClassName: 'p-button-danger',
      acceptLabel: t('common:actions.delete'),
      rejectLabel: t('common:actions.cancel'),
      accept: async () => {
        setDeleting(true);
        try {
          await simulationApi.deleteSession(session.id);
          toast.success(t('toast.sessionDeleted'));
          onBack();
        } catch (err) {
          toast.error(getErrorMessage(err, t('toast.deleteFailed')));
          setDeleting(false);
        }
      },
    });

  return (
    <div className="stack">
      <div className="panel">
        <div className="panel__header sim-panel-header">
          <div className="row gap-10 min-w-0">
            <Button icon="pi pi-arrow-left" text rounded onClick={onBack} aria-label={t('detail.back')} tooltip={t('detail.back')} tooltipOptions={{ position: 'top' }} />
            <div className="stack gap-6px min-w-0">
              <div className="row gap-10 flex-wrap">
                <h3 className="panel__title sim-ellipsis">{session.scenarioName || s?.name || t('detail.untitled')}</h3>
                <StatusPill status={session.status} progress={session.progress} />
              </div>
              <span className="faint text-12-5">
                {t('detail.meta', {
                  model: modelLabel(session) || '-',
                  created: formatDateTime(toDate(session.createdAt)),
                  hours: session.forecastHours ?? period?.hours ?? '-',
                })}
              </span>
            </div>
          </div>
          <div className="row gap-6px flex-wrap">
            <Button
              label={t('export.button')}
              icon="pi pi-file-excel"
              size="small"
              outlined
              onClick={exportExcel}
              loading={exportJob.exporting}
              disabled={!done}
              tooltip={exportJob.exporting ? t('export.generating') : undefined}
              tooltipOptions={{ position: 'top' }}
            />
            {session.scenarioId && !session.event && (
              <Button label={t('detail.editScenario')} icon="pi pi-pencil" size="small" text onClick={() => onEditScenario(session.scenarioId)} />
            )}
            <Button icon="pi pi-trash" size="small" text severity="danger" onClick={remove} loading={deleting} aria-label={t('common:actions.delete')} tooltip={t('common:actions.delete')} tooltipOptions={{ position: 'top' }} />
          </div>
        </div>
        <div className="panel__body">
          <dl className="sim-summary">
            <div>
              <dt>{t('detail.area')}</dt>
              <dd>
                {areaText}
                {Array.isArray(s?.regionCodes) && <span className="faint"> · {t('area.provinceCount', { count: s.regionCodes.length })}</span>}
              </dd>
            </div>
            <div>
              <dt>{t('detail.period')}</dt>
              <dd className="tabular">
                {formatDateTime(period?.start)} → {formatDateTime(period?.end)}
              </dd>
            </div>
            <div>
              <dt>{session.event ? t('event.strengthLabel') : t('detail.params')}</dt>
              <dd>{session.event ? <b>{strengthLabel(session.event.strength, t)}</b> : s ? <ParamChips values={s.adjustedParams} params={meta.params.data} /> : '-'}</dd>
            </div>
            <div>
              <dt>{t('detail.timing')}</dt>
              <dd className="tabular">
                {t('detail.startedFinished', { started: formatDateTime(toDate(session.startedAt)), finished: formatDateTime(toDate(session.finishedAt)) })}
              </dd>
            </div>
          </dl>
          {!done && <RunProgress session={session} error={error} />}
        </div>
      </div>

      {done && <SessionResults session={session} geojson={geojson} onEvaluated={() => patchSession({ hasEvaluation: true })} />}

      <div className="mt-4">
        <NotePanel session={session} onSaved={(note) => patchSession({ note })} />
      </div>
    </div>
  );
}
