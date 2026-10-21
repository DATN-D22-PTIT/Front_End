import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Dropdown } from 'primereact/dropdown';
import { Button } from 'primereact/button';
import { confirmDialog } from 'primereact/confirmdialog';
import { useToast } from '@/hooks/useToast';
import { simulationApi } from '@/services/simulationApi';
import { ACTIVE_SESSION_STATUSES, SESSION_STATUS_KEYS, SIM_PAGE, SIM_POLL } from '@/constants/simulation';
import { getErrorMessage } from '@/utils/apiError';
import { formatDateTime } from '@/utils/format';
import { toDate } from '@/utils/weatherCode';
import { useAdminQuery } from '@/pages/admin/hooks/useAdminQuery';
import { modelLabel } from '../utils/run';
import StatusPill from './StatusPill';

const ALL = 'ALL';

/**
 * Danh sách phiên mô phỏng đã chạy (UC3.4, GET /simulation/sessions): lọc theo trạng thái / kịch bản, phân trang phía server,
 * tự tải lại khi còn phiên đang chạy; mở chi tiết, xóa phiên.
 *
 * @param all             ADMIN xem phiên của mọi người
 * @param scenario        { id, name } lọc theo một kịch bản | null
 * @param refreshKey      đổi giá trị thì tải lại (vd. sau khi xóa kịch bản)
 */
export default function SessionsTable({ all, scenario, onClearScenario, onOpen, refreshKey }) {
  const { t } = useTranslation('simulation');
  const toast = useToast();
  const [status, setStatus] = useState(ALL);
  const [page, setPage] = useState({ first: 0, rows: SIM_PAGE.SIZE });
  const [deleting, setDeleting] = useState(null);

  const sessions = useAdminQuery(simulationApi.listSessions, {
    scenarioId: scenario?.id || undefined,
    status: status === ALL ? undefined : status,
    page: Math.floor(page.first / page.rows),
    size: page.rows,
    all: all || undefined,
  });
  const items = sessions.data?.items ?? [];
  const hasActive = items.some((s) => ACTIVE_SESSION_STATUSES.includes(s.status));
  const { reload } = sessions;

  useEffect(() => {
    setPage((p) => ({ ...p, first: 0 }));
  }, [scenario?.id, all]);

  useEffect(() => {
    if (refreshKey) reload();
  }, [refreshKey, reload]);

  // Còn phiên đang chạy: tải lại định kỳ để cập nhật tiến độ / trạng thái.
  useEffect(() => {
    if (!hasActive || sessions.loading) return undefined;
    const id = window.setTimeout(reload, SIM_POLL.LIST_MS);
    return () => window.clearTimeout(id);
  }, [hasActive, sessions.loading, reload]);

  const statusOptions = useMemo(
    () => [{ value: ALL, label: t('sessions.allStatuses') }, ...SESSION_STATUS_KEYS.map((value) => ({ value, label: t(`status.${value}`) }))],
    [t],
  );

  const remove = (s) =>
    confirmDialog({
      header: t('sessions.deleteTitle'),
      message: t('sessions.deleteMessage', { name: s.scenarioName || s.id }),
      icon: 'pi pi-exclamation-triangle',
      acceptClassName: 'p-button-danger',
      acceptLabel: t('common:actions.delete'),
      rejectLabel: t('common:actions.cancel'),
      accept: async () => {
        setDeleting(s.id);
        try {
          await simulationApi.deleteSession(s.id);
          toast.success(t('toast.sessionDeleted'));
          reload();
        } catch (err) {
          toast.error(getErrorMessage(err, t('toast.deleteFailed')));
        } finally {
          setDeleting(null);
        }
      },
    });

  return (
    <div className="panel">
      <div className="panel__header sim-panel-header">
        <div className="stack gap-6px">
          <h3 className="panel__title">{t('sessions.title')}</h3>
          <span className="faint text-12-5">{t('sessions.subtitle')}</span>
        </div>
        <div className="row gap-10 flex-wrap">
          {scenario && (
            <span className="sim-filter-chip">
              <i className="pi pi-filter" />
              {t('sessions.scenarioChip', { name: scenario.name })}
              <button type="button" className="sim-filter-chip__close" aria-label={t('sessions.clearScenario')} onClick={onClearScenario}>
                <i className="pi pi-times" />
              </button>
            </span>
          )}
          <Dropdown
            value={status}
            options={statusOptions}
            onChange={(e) => {
              setStatus(e.value);
              setPage((p) => ({ ...p, first: 0 }));
            }}
            aria-label={t('sessions.statusFilter')}
          />
          <Button icon="pi pi-refresh" text rounded onClick={reload} aria-label={t('sessions.refresh')} loading={sessions.loading} />
        </div>
      </div>
      {sessions.error ? (
        <div className="empty">
          <i className="pi pi-exclamation-circle" />
          <div>{getErrorMessage(sessions.error, t('sessions.loadFailed'))}</div>
          <Button label={t('common:actions.retry')} icon="pi pi-refresh" size="small" text onClick={reload} />
        </div>
      ) : (
        <DataTable
          cellMemo={false}
          value={items}
          lazy
          dataKey="id"
          className="data-table"
          loading={sessions.loading && !sessions.data}
          paginator
          first={page.first}
          rows={page.rows}
          rowsPerPageOptions={SIM_PAGE.SIZES}
          totalRecords={sessions.data?.total ?? 0}
          onPage={(e) => setPage({ first: e.first, rows: e.rows })}
          rowHover
          onRowClick={(e) => onOpen(e.data.id)}
          rowClassName={() => 'sim-row-link'}
          emptyMessage={t('sessions.empty')}
          paginatorTemplate="CurrentPageReport PrevPageLink PageLinks NextPageLink RowsPerPageDropdown"
          currentPageReportTemplate={t('pageReport')}
        >
          <Column
            header={t('sessions.columns.scenario')}
            body={(s) => (
              <span className="stack min-w-0">
                <b>{s.scenarioName || '-'}</b>
                {s.note && <span className="faint text-12 sim-ellipsis">{s.note}</span>}
              </span>
            )}
          />
          <Column header={t('sessions.columns.model')} body={(s) => modelLabel(s) || <span className="faint">-</span>} />
          <Column header={t('sessions.columns.status')} body={(s) => <StatusPill status={s.status} progress={s.progress} />} />
          <Column header={t('sessions.columns.hours')} body={(s) => <span className="tabular">{s.forecastHours ?? '-'}</span>} />
          <Column header={t('sessions.columns.createdAt')} body={(s) => <span className="tabular nowrap">{formatDateTime(toDate(s.createdAt))}</span>} />
          <Column
            header={t('sessions.columns.evaluation')}
            body={(s) => (s.hasEvaluation ? <i className="pi pi-check-circle tone-text-success" aria-label={t('common:state.yes')} /> : <span className="faint">-</span>)}
          />
          <Column
            header=""
            bodyClassName="sim-actions-cell"
            body={(s) => (
              <span className="row gap-6px justify-content-end" onClick={(e) => e.stopPropagation()} role="presentation">
                <Button icon="pi pi-eye" text rounded size="small" onClick={() => onOpen(s.id)} aria-label={t('sessions.open')} tooltip={t('sessions.open')} tooltipOptions={{ position: 'top' }} />
                <Button
                  icon="pi pi-trash"
                  text
                  rounded
                  size="small"
                  severity="danger"
                  loading={deleting === s.id}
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
