import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Button } from 'primereact/button';
import { confirmDialog } from 'primereact/confirmdialog';
import { useToast } from '@/hooks/useToast';
import { simulationApi } from '@/services/simulationApi';
import { AREA_TYPES, SIM_PAGE } from '@/constants/simulation';
import { getErrorMessage } from '@/utils/apiError';
import { formatDateTime } from '@/utils/format';
import { toDate } from '@/utils/weatherCode';
import { useAdminQuery } from '@/pages/admin/hooks/useAdminQuery';
import { strengthLabel } from '../utils/event';
import { scenarioArea, scenarioPeriod } from '../utils/scenario';
import { availabilityMessage, startRun } from '../utils/run';
import ParamChips from './ParamChips';

/**
 * Kịch bản đã lưu (UC3.1, GET /simulation/scenarios): phân trang phía server; Chạy lại (kiểm tra model trước, mở phiên mới),
 * Sửa (mở ở thẻ Kịch bản mới), Xem phiên (lọc danh sách phiên theo kịch bản), Xóa (kèm phiên / kết quả / đánh giá).
 *
 * @param all         ADMIN xem kịch bản của mọi người
 * @param onChanged   sau khi xóa kịch bản (danh sách phiên tải lại)
 */
export default function ScenariosTable({ all, params, provinces, zones, onEdit, onOpenSession, onShowSessions, onChanged }) {
  const { t } = useTranslation('simulation');
  const toast = useToast();
  const [page, setPage] = useState({ first: 0, rows: SIM_PAGE.SIZE });
  const [busy, setBusy] = useState(null);

  const scenarios = useAdminQuery(simulationApi.listScenarios, {
    page: Math.floor(page.first / page.rows),
    size: page.rows,
    all: all || undefined,
  });
  const { reload } = scenarios;

  useEffect(() => {
    setPage((p) => ({ ...p, first: 0 }));
  }, [all]);

  const provinceName = (code) => provinces.find((p) => p.code === code)?.name || code;

  const areaCell = (s) => {
    if (s.event) return <b>{t('event.wholeCountry')}</b>;
    const area = scenarioArea(s);
    let label = '-';
    if (area.type === AREA_TYPES.PROVINCE) label = provinceName(area.regionCode);
    if (area.type === AREA_TYPES.ZONE) label = zones?.find((z) => z.code === area.zoneCode)?.name || area.zoneCode;
    if (area.type === AREA_TYPES.CUSTOM) label = t('area.customSummary', { count: area.customAreas.length });
    return (
      <span className="stack min-w-0">
        <span>
          <span className="faint">{t(`area.types.${area.type}`)}: </span>
          <b>{label}</b>
        </span>
        {Array.isArray(s.regionCodes) && <span className="faint text-12">{t('area.provinceCount', { count: s.regionCodes.length })}</span>}
      </span>
    );
  };

  const periodCell = (s) => {
    const p = scenarioPeriod(s);
    return (
      <span className="stack">
        <span className="tabular nowrap">{formatDateTime(p.start)}</span>
        <span className="faint text-12">{t('scenarios.hours', { count: p.hours ?? 0 })}</span>
      </span>
    );
  };

  const rerun = async (s) => {
    setBusy(`run-${s.id}`);
    try {
      const res = await startRun(s.id);
      if (res.session) {
        toast.info(t('toast.runStarted'));
        onOpenSession(res.session.id);
      } else {
        toast.warn(availabilityMessage(res.availability), t('availability.unavailableTitle'));
      }
    } catch (err) {
      toast.error(getErrorMessage(err, t('toast.runFailed')));
    } finally {
      setBusy(null);
    }
  };

  const remove = (s) =>
    confirmDialog({
      header: t('scenarios.deleteTitle'),
      message: t('scenarios.deleteMessage', { name: s.name }),
      icon: 'pi pi-exclamation-triangle',
      acceptClassName: 'p-button-danger',
      acceptLabel: t('common:actions.delete'),
      rejectLabel: t('common:actions.cancel'),
      accept: async () => {
        setBusy(`delete-${s.id}`);
        try {
          await simulationApi.deleteScenario(s.id);
          toast.success(t('toast.scenarioDeleted'));
          reload();
          onChanged?.(s);
        } catch (err) {
          toast.error(getErrorMessage(err, t('toast.deleteFailed')));
        } finally {
          setBusy(null);
        }
      },
    });

  return (
    <div className="panel mt-4">
      <div className="panel__header sim-panel-header">
        <div className="stack gap-6px">
          <h3 className="panel__title">{t('scenarios.title')}</h3>
          <span className="faint text-12-5">{t('scenarios.subtitle')}</span>
        </div>
        <Button icon="pi pi-refresh" text rounded onClick={reload} aria-label={t('sessions.refresh')} loading={scenarios.loading} />
      </div>
      {scenarios.error ? (
        <div className="empty">
          <i className="pi pi-exclamation-circle" />
          <div>{getErrorMessage(scenarios.error, t('scenarios.loadFailed'))}</div>
          <Button label={t('common:actions.retry')} icon="pi pi-refresh" size="small" text onClick={reload} />
        </div>
      ) : (
        <DataTable
          cellMemo={false}
          value={scenarios.data?.items ?? []}
          lazy
          dataKey="id"
          className="data-table"
          loading={scenarios.loading && !scenarios.data}
          paginator
          first={page.first}
          rows={page.rows}
          rowsPerPageOptions={SIM_PAGE.SIZES}
          totalRecords={scenarios.data?.total ?? 0}
          onPage={(e) => setPage({ first: e.first, rows: e.rows })}
          rowHover
          emptyMessage={t('scenarios.empty')}
          paginatorTemplate="CurrentPageReport PrevPageLink PageLinks NextPageLink RowsPerPageDropdown"
          currentPageReportTemplate={t('pageReport')}
        >
          <Column
            header={t('scenarios.columns.name')}
            body={(s) => (
              <span className="stack min-w-0">
                <b>{s.name}</b>
                {s.description && <span className="faint text-12 sim-ellipsis">{s.description}</span>}
              </span>
            )}
          />
          <Column header={t('scenarios.columns.area')} body={areaCell} />
          <Column header={t('scenarios.columns.period')} body={periodCell} />
          <Column
            header={t('scenarios.columns.params')}
            body={(s) =>
              s.event ? (
                <span className="sim-chip">{strengthLabel(s.event.strength, t)}</span>
              ) : (
                <ParamChips values={s.adjustedParams} params={params} />
              )
            }
          />
          <Column
            header={t('scenarios.columns.updatedAt')}
            body={(s) => <span className="tabular nowrap">{formatDateTime(toDate(s.updatedAt || s.createdAt))}</span>}
          />
          <Column
            header=""
            bodyClassName="sim-actions-cell"
            body={(s) => (
              <span className="row gap-6px justify-content-end">
                <Button
                  label={t('scenarios.rerun')}
                  icon="pi pi-play"
                  size="small"
                  outlined
                  loading={busy === `run-${s.id}`}
                  disabled={Boolean(busy)}
                  onClick={() => rerun(s)}
                />
                {/* Kịch bản theo đợt thời tiết có thật không sửa được (backend 400): chạy lại với độ mạnh khác. */}
                {!s.event && <Button icon="pi pi-pencil" text rounded size="small" onClick={() => onEdit(s.id)} aria-label={t('common:actions.edit')} tooltip={t('common:actions.edit')} tooltipOptions={{ position: 'top' }} />}
                <Button
                  icon="pi pi-history"
                  text
                  rounded
                  size="small"
                  onClick={() => onShowSessions({ id: s.id, name: s.name })}
                  aria-label={t('scenarios.showSessions')}
                  tooltip={t('scenarios.showSessions')}
                  tooltipOptions={{ position: 'top' }}
                />
                <Button
                  icon="pi pi-trash"
                  text
                  rounded
                  size="small"
                  severity="danger"
                  loading={busy === `delete-${s.id}`}
                  disabled={Boolean(busy)}
                  onClick={() => remove(s)}
                  aria-label={t('common:actions.delete')}
                  tooltip={t('common:actions.delete')}
                  tooltipOptions={{ position: 'top' }}
                />
              </span>
            )}
          />
        </DataTable>
      )}
    </div>
  );
}
