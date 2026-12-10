import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Calendar } from 'primereact/calendar';
import { Dropdown } from 'primereact/dropdown';
import { Button } from 'primereact/button';
import { dataApi } from '@/services/dataApi';
import { useToast } from '@/hooks/useToast';
import { DATA_PAGE, FILTER_ALL, INGESTION_STATUS } from '@/constants/data';
import { formatDateTime } from '@/utils/format';
import { getErrorMessage } from '@/utils/apiError';
import { toDate } from '@/utils/weatherCode';
import { useAdminQuery } from '@/pages/admin/hooks/useAdminQuery';
import { dateRangeParams } from '@/pages/admin/utils/audit';
import DataErrorState from '../common/DataErrorState';
import FilterActions from '../common/FilterActions';
import StatusPill from '../common/StatusPill';
import IngestionSummary from './IngestionSummary';

const EMPTY_FILTERS = { range: null, region: FILTER_ALL, source: FILTER_ALL, status: FILTER_ALL };
const value = (v) => (v === FILTER_ALL ? undefined : v);

/**
 * Dữ liệu đầu vào (UC5.1): thẻ tổng hợp theo trạng thái / nguồn (GET /data/ingestions/summary) và bảng bản ghi thu thập
 * (GET /data/ingestions) lọc theo khoảng ngày, khu vực, nguồn, trạng thái (bố cục thanh lọc giữ như thiết kế của nhóm);
 * phân trang phía server.
 * "Xuất Excel" tạo yêu cầu xuất bộ dữ liệu INGESTIONS theo khoảng ngày / khu vực đang lọc rồi mở thẻ Xuất dữ liệu.
 * @param provinces       danh sách tỉnh / thành (useProvinceBoundaries) cho ô Khu vực
 * @param onExportCreated sau khi tạo yêu cầu xuất
 */
export default function IngestionTab({ provinces, onExportCreated }) {
  const { t, i18n } = useTranslation('data');
  const toast = useToast();
  const [draft, setDraft] = useState(EMPTY_FILTERS);
  const [applied, setApplied] = useState(EMPTY_FILTERS);
  const [page, setPage] = useState({ first: 0, rows: DATA_PAGE.SIZE });
  const [exporting, setExporting] = useState(false);

  const range = useMemo(() => dateRangeParams(applied.range), [applied.range]);
  const sources = useAdminQuery(dataApi.sources);
  const summary = useAdminQuery(dataApi.ingestionSummary, range);
  const records = useAdminQuery(dataApi.ingestions, {
    ...range,
    regionCode: value(applied.region),
    sourceCode: value(applied.source),
    status: value(applied.status),
    page: Math.floor(page.first / page.rows),
    size: page.rows,
  });
  const total = records.data?.total ?? 0;

  const set = (field) => (v) => setDraft((d) => ({ ...d, [field]: v }));
  // Bấm Lọc với điều kiện cũ vẫn tải lại (xem bản ghi mới thu thập).
  const apply = (filters) => {
    setApplied(filters);
    setPage((p) => ({ ...p, first: 0 }));
    records.reload();
    summary.reload();
  };

  const regionOptions = useMemo(() => [{ code: FILTER_ALL, name: t('filters.allRegions') }, ...provinces], [provinces, t]);
  const sourceOptions = useMemo(
    () => [{ code: FILTER_ALL, name: t('filters.allSources') }, ...(sources.data ?? []).map((s) => ({ code: s.code, name: s.name || s.code }))],
    [sources.data, t],
  );
  const statusOptions = useMemo(
    () => [{ value: FILTER_ALL, label: t('filters.allStatuses') }, ...Object.entries(INGESTION_STATUS).map(([v, s]) => ({ value: v, label: t(s.labelKey) }))],
    [t],
  );

  const exportExcel = async () => {
    setExporting(true);
    try {
      await dataApi.createExport({
        dataset: 'INGESTIONS',
        regionCodes: applied.region === FILTER_ALL ? undefined : [applied.region],
        ...range,
      });
      toast.success(t('exports.created'));
      onExportCreated?.();
    } catch (err) {
      toast.error(getErrorMessage(err, t('exports.createFailed')));
    } finally {
      setExporting(false);
    }
  };

  const sourceCell = (r) => (
    <span className="stack min-w-0">
      <b>{r.sourceName || r.sourceCode}</b>
      {r.sourceName && <span className="faint text-12">{r.sourceCode}</span>}
    </span>
  );
  const typeCell = (r) => (
    <span className="stack min-w-0">
      <span>{t(`dataTypes.${r.dataType}`, { defaultValue: r.dataType || '-' })}</span>
      {r.dataPath && (
        <span className="faint text-12 data-ellipsis" title={r.dataPath}>
          {r.dataPath}
        </span>
      )}
    </span>
  );
  const statusCell = (r) => (
    <span className="stack gap-6px min-w-0 align-items-start">
      <StatusPill map={INGESTION_STATUS} status={r.status} />
      {r.errorMessage && (
        <span className="text-12 tone-text-danger data-ellipsis" title={r.errorMessage}>
          {r.errorMessage}
        </span>
      )}
    </span>
  );
  const dateCell = (field) => (r) => <span className="tabular nowrap">{formatDateTime(toDate(r[field]))}</span>;

  return (
    <div className="stack gap-16">
      <div className="panel">
        <div className="panel__body">
          <div className="filter-bar data-filter-bar">
            <div className="field">
              <label htmlFor="ing-range">{t('filters.range')}</label>
              <Calendar
                inputId="ing-range"
                locale={i18n.language}
                value={draft.range}
                onChange={(e) => set('range')(e.value)}
                selectionMode="range"
                placeholder={t('filters.rangePlaceholder')}
                maxDate={new Date()}
                showIcon
                readOnlyInput
                showButtonBar
                className="w-full"
              />
            </div>
            <div className="field">
              <label htmlFor="ing-region">{t('filters.region')}</label>
              <Dropdown
                inputId="ing-region"
                value={draft.region}
                options={regionOptions}
                optionLabel="name"
                optionValue="code"
                filter
                onChange={(e) => set('region')(e.value)}
                className="w-full"
              />
            </div>
            <div className="field">
              <label htmlFor="ing-source">{t('filters.source')}</label>
              <Dropdown
                inputId="ing-source"
                value={draft.source}
                options={sourceOptions}
                optionLabel="name"
                optionValue="code"
                onChange={(e) => set('source')(e.value)}
                className="w-full"
              />
            </div>
            <div className="field">
              <label htmlFor="ing-status">{t('filters.status')}</label>
              <Dropdown inputId="ing-status" value={draft.status} options={statusOptions} onChange={(e) => set('status')(e.value)} className="w-full" />
            </div>
            <FilterActions
              onApply={() => apply(draft)}
              onReset={() => {
                setDraft(EMPTY_FILTERS);
                apply(EMPTY_FILTERS);
              }}
            />
          </div>
        </div>
      </div>

      <IngestionSummary summary={summary} />

      <div className="panel">
        <div className="panel__header">
          <h3 className="panel__title">{t('ingestion.records', { count: total })}</h3>
          <Button
            label={t('common:actions.exportExcel')}
            icon="pi pi-file-excel"
            size="small"
            outlined
            onClick={exportExcel}
            loading={exporting}
            disabled={total === 0}
            tooltip={t('ingestion.exportHint')}
            tooltipOptions={{ position: 'left', showOnDisabled: true }}
          />
        </div>
        {records.error ? (
          <DataErrorState error={records.error} onRetry={records.reload} />
        ) : (
          <DataTable
            value={records.data?.items ?? []}
            lazy
            dataKey="id"
            className="data-table"
            loading={records.loading}
            paginator
            first={page.first}
            rows={page.rows}
            rowsPerPageOptions={DATA_PAGE.SIZES}
            totalRecords={total}
            onPage={(e) => setPage({ first: e.first, rows: e.rows })}
            rowHover
            emptyMessage={t('ingestion.empty')}
            paginatorTemplate="CurrentPageReport PrevPageLink PageLinks NextPageLink RowsPerPageDropdown"
            currentPageReportTemplate={t('pageReport')}
          >
            <Column header={t('ingestion.columns.source')} body={sourceCell} />
            <Column header={t('ingestion.columns.dataType')} body={typeCell} className="data-col--wide" />
            <Column header={t('ingestion.columns.region')} body={(r) => r.regionName || r.regionCode || <span className="faint">{t('ingestion.allRegions')}</span>} />
            <Column header={t('ingestion.columns.collectedAt')} body={dateCell('collectedAt')} />
            <Column header={t('ingestion.columns.processedAt')} body={(r) => (r.processedAt ? dateCell('processedAt')(r) : <span className="faint">-</span>)} />
            <Column header={t('ingestion.columns.status')} body={statusCell} className="data-col--status" />
          </DataTable>
        )}
      </div>
    </div>
  );
}
