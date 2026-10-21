import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Button } from 'primereact/button';
import { InputSwitch } from 'primereact/inputswitch';
import { dataApi } from '@/services/dataApi';
import { useToast } from '@/hooks/useToast';
import { DATA_PAGE, EXPORT_STATUS } from '@/constants/data';
import { formatDate, formatDateTime, formatNumber } from '@/utils/format';
import { getErrorMessage } from '@/utils/apiError';
import { toDate } from '@/utils/weatherCode';
import { exportCriteria, isActiveExport } from '../../utils/exports';
import DataErrorState from '../common/DataErrorState';
import StatusPill from '../common/StatusPill';

const ALL_SWITCH_ID = 'ex-all';

/**
 * Danh sách yêu cầu xuất (GET /data/exports, mới trước): bộ dữ liệu + điều kiện, trạng thái (tự làm mới khi còn yêu cầu
 * đang chạy, do ExportsTab), nút Tải về khi hoàn tất (axios blob để gửi kèm token). Quản trị viên xem được của mọi người.
 * @param jobs      kết quả useAdminQuery của dataApi.exports
 * @param page      { first, rows }; onPage(page)
 * @param all       đang xem của mọi người (chỉ ADMIN); onAllChange(bool) — null = không hiện công tắc
 */
export default function ExportJobs({ jobs, page, onPage, all, onAllChange, provinceName }) {
  const { t } = useTranslation('data');
  const toast = useToast();
  const [downloading, setDownloading] = useState(null);
  const items = jobs.data?.items ?? [];
  // Còn yêu cầu đang chạy thì ExportsTab tự làm mới: không phủ lớp "đang tải" lên bảng mỗi lần.
  const polling = items.some(isActiveExport);

  const download = async (job) => {
    setDownloading(job.id);
    try {
      const fileName = await dataApi.downloadExport(job.id, exportCriteria(job).dataset);
      toast.success(t('exports.downloaded', { name: fileName }));
    } catch (err) {
      toast.error(getErrorMessage(err, t('exports.downloadFailed')));
      jobs.reload();
    } finally {
      setDownloading(null);
    }
  };

  const regionsText = (codes) => {
    if (!codes?.length) return t('filters.allProvinces');
    if (codes.length === 1) return provinceName(codes[0]);
    return t('exports.regionsSelected', { count: codes.length });
  };

  const datasetCell = (job) => {
    const c = exportCriteria(job);
    const range = c.from || c.to ? `${formatDate(toDate(c.from))} – ${formatDate(toDate(c.to))}` : t('exports.rangeAll');
    return (
      <span className="stack gap-6px min-w-0">
        <b>{c.dataset ? t(`datasets.${c.dataset}`, { defaultValue: c.dataset }) : '-'}</b>
        <span className="faint text-12">
          {c.sessionId ? t('exports.session', { id: c.sessionId }) : `${regionsText(c.regionCodes)} · ${range}`}
        </span>
      </span>
    );
  };

  const statusCell = (job) => (
    <span className="stack gap-6px min-w-0 align-items-start">
      <StatusPill map={EXPORT_STATUS} status={job.status} icon={isActiveExport(job) ? 'pi pi-spin pi-spinner' : undefined} />
      {job.errorMessage && (
        <span className="text-12 tone-text-danger data-ellipsis" title={job.errorMessage}>
          {job.errorMessage}
        </span>
      )}
      {job.status === 'COMPLETED' && job.expiresAt && (
        <span className="faint text-12">{t('exports.expiresAt', { date: formatDateTime(toDate(job.expiresAt)) })}</span>
      )}
    </span>
  );

  return (
    <div className="panel">
      <div className="panel__header">
        <h3 className="panel__title">{t('exports.listTitle')}</h3>
        <span className="row gap-10">
          {polling && (
            <span className="faint text-12 row gap-6px">
              <i className="pi pi-sync pi-spin text-11" />
              {t('exports.autoRefresh')}
            </span>
          )}
          {onAllChange && (
            <span className="row gap-6px">
              <InputSwitch inputId={ALL_SWITCH_ID} checked={all} onChange={(e) => onAllChange(e.value)} />
              <label htmlFor={ALL_SWITCH_ID} className="text-12-5">
                {t('exports.allUsers')}
              </label>
            </span>
          )}
          <Button
            icon="pi pi-refresh"
            rounded
            text
            aria-label={t('actions.refresh')}
            tooltip={t('actions.refresh')}
            tooltipOptions={{ position: 'top' }}
            onClick={jobs.reload}
          />
        </span>
      </div>
      {jobs.error && !jobs.data ? (
        <DataErrorState error={jobs.error} onRetry={jobs.reload} />
      ) : (
        <DataTable
          value={items}
          lazy
          dataKey="id"
          className="data-table"
          loading={jobs.loading && !polling}
          paginator
          first={page.first}
          rows={page.rows}
          rowsPerPageOptions={DATA_PAGE.SIZES}
          totalRecords={jobs.data?.total ?? 0}
          onPage={(e) => onPage({ first: e.first, rows: e.rows })}
          rowHover
          emptyMessage={t('exports.empty')}
          paginatorTemplate="CurrentPageReport PrevPageLink PageLinks NextPageLink RowsPerPageDropdown"
          currentPageReportTemplate={t('pageReport')}
        >
          <Column header={t('exports.columns.dataset')} body={datasetCell} className="data-col--wide" />
          {all && <Column header={t('exports.columns.requestedBy')} body={(job) => <span className="data-ellipsis">{job.requestedByName || job.requestedBy || '-'}</span>} />}
          <Column header={t('exports.columns.createdAt')} body={(job) => <span className="tabular nowrap">{formatDateTime(toDate(job.createdAt))}</span>} />
          <Column header={t('exports.columns.status')} body={statusCell} className="data-col--status" />
          <Column header={t('exports.columns.rows')} body={(job) => <span className="tabular">{job.rowCount == null ? '-' : formatNumber(job.rowCount)}</span>} />
          <Column
            header=""
            className="data-col--actions"
            body={(job) =>
              job.status === 'COMPLETED' ? (
                <Button
                  icon="pi pi-download"
                  rounded
                  outlined
                  aria-label={t('exports.download')}
                  tooltip={t('exports.download')}
                  tooltipOptions={{ position: 'left' }}
                  loading={downloading === job.id}
                  disabled={downloading != null && downloading !== job.id}
                  onClick={() => download(job)}
                />
              ) : null
            }
          />
        </DataTable>
      )}
    </div>
  );
}
