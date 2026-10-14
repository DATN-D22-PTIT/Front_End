import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Calendar } from 'primereact/calendar';
import { Dropdown } from 'primereact/dropdown';
import { Button } from 'primereact/button';
import Pill from '@/components/ui/Pill';
import { DATA_SOURCES, INGESTION_STATUS, SEA_REGION, buildIngestions, sourceName } from '@/mocks/systemData';
import { formatDateTime } from '@/utils/format';
import { exportCsv } from '@/utils/exportCsv';

const ALL = '__all';
const SOURCE_BY_ID = Object.fromEntries(DATA_SOURCES.map((s) => [s.id, s]));

/** Tra cứu dữ liệu khí tượng đầu vào theo thời gian, khu vực, nguồn (UC5.1, UC5.2, UC5.3). */
export default function IngestionTab({ provinces, toast }) {
  const { t } = useTranslation('data');
  const raw = useMemo(() => buildIngestions(provinces), [provinces]);
  // Gắn chữ đã dịch vào bản ghi để bảng sắp xếp / xuất file theo đúng ngôn ngữ đang chọn.
  const records = useMemo(
    () =>
      raw.map((r) => ({
        ...r,
        sourceName: sourceName(SOURCE_BY_ID[r.sourceId]),
        dataKind: t(r.dataKindKey),
        regionName: r.regionKey ? t(r.regionKey) : r.regionName,
      })),
    [raw, t],
  );
  const [range, setRange] = useState(null);
  const [region, setRegion] = useState(ALL);
  const [source, setSource] = useState(ALL);
  const [status, setStatus] = useState(ALL);
  const [applied, setApplied] = useState({ range: null, region: ALL, source: ALL, status: ALL });

  const regionOptions = useMemo(
    () => [{ code: ALL, name: t('ingestion.filters.allRegions') }, { code: SEA_REGION.code, name: t(SEA_REGION.nameKey) }, ...provinces],
    [provinces, t],
  );
  const sourceOptions = useMemo(
    () => [{ id: ALL, name: t('ingestion.filters.allSources') }, ...DATA_SOURCES.map((s) => ({ id: s.id, name: sourceName(s) }))],
    [t],
  );
  const statusOptions = useMemo(
    () => [{ value: ALL, label: t('ingestion.filters.allStatuses') }, ...Object.entries(INGESTION_STATUS).map(([value, s]) => ({ value, label: t(s.labelKey) }))],
    [t],
  );

  const rows = useMemo(
    () =>
      records.filter((r) => {
        const [from, to] = applied.range || [];
        if (from && r.collectedAt < from) return false;
        if (to) {
          const end = new Date(to);
          end.setHours(23, 59, 59, 999);
          if (r.collectedAt > end) return false;
        }
        if (applied.region !== ALL && r.regionCode !== applied.region) return false;
        if (applied.source !== ALL && r.sourceId !== applied.source) return false;
        if (applied.status !== ALL && r.status !== applied.status) return false;
        return true;
      }),
    [records, applied],
  );

  const reset = () => {
    setRange(null);
    setRegion(ALL);
    setSource(ALL);
    setStatus(ALL);
    setApplied({ range: null, region: ALL, source: ALL, status: ALL });
  };

  const exportData = () => {
    exportCsv(
      t('ingestion.exportFile', { date: new Date().toISOString().slice(0, 10) }),
      [
        { header: t('ingestion.columns.id'), value: (r) => r.id },
        { header: t('ingestion.columns.source'), value: (r) => r.sourceName },
        { header: t('ingestion.columns.dataKind'), value: (r) => r.dataKind },
        { header: t('ingestion.columns.region'), value: (r) => r.regionName },
        { header: t('ingestion.columns.time'), value: (r) => formatDateTime(r.collectedAt) },
        { header: t('ingestion.columns.status'), value: (r) => t(INGESTION_STATUS[r.status].labelKey) },
      ],
      rows,
    );
    toast.success(t('ingestion.exported', { count: rows.length }));
  };

  return (
    <div className="stack gap-16">
      <div className="panel">
        <div className="panel__body">
          <div className="filter-bar data-filter-bar">
            <div className="field">
              <label htmlFor="f-range">{t('ingestion.filters.range')}</label>
              <Calendar
                inputId="f-range"
                value={range}
                onChange={(e) => setRange(e.value)}
                selectionMode="range"
                placeholder={t('ingestion.filters.rangePlaceholder')}
                showIcon
                readOnlyInput
                showButtonBar
                className="w-full"
              />
            </div>
            <div className="field">
              <label htmlFor="f-region">{t('ingestion.filters.region')}</label>
              <Dropdown
                inputId="f-region"
                value={region}
                options={regionOptions}
                optionLabel="name"
                optionValue="code"
                filter
                onChange={(e) => setRegion(e.value)}
                className="w-full"
              />
            </div>
            <div className="field">
              <label htmlFor="f-source">{t('ingestion.filters.source')}</label>
              <Dropdown
                inputId="f-source"
                value={source}
                options={sourceOptions}
                optionLabel="name"
                optionValue="id"
                onChange={(e) => setSource(e.value)}
                className="w-full"
              />
            </div>
            <div className="field">
              <label htmlFor="f-status">{t('ingestion.filters.status')}</label>
              <Dropdown
                inputId="f-status"
                value={status}
                options={statusOptions}
                onChange={(e) => setStatus(e.value)}
                className="w-full"
              />
            </div>
            <div className="field data-filter-bar__actions-field">
              <label className="data-filter-bar__label-placeholder" aria-hidden="true">&nbsp;</label>
              <div className="data-filter-bar__actions row">
                <Button
                  label={t('ingestion.filters.apply')}
                  icon="pi pi-filter"
                  className="data-filter-bar__btn-apply"
                  onClick={() => setApplied({ range, region, source, status })}
                />
                <Button
                  icon="pi pi-filter-slash"
                  outlined
                  className="data-filter-bar__btn-reset"
                  onClick={reset}
                  aria-label={t('common:actions.clearFilter')}
                  tooltip={t('common:actions.clearFilter')}
                  tooltipOptions={{ position: 'top' }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="panel">
        <div className="panel__header">
          <h3 className="panel__title">{t('ingestion.records', { count: rows.length })}</h3>
          <Button label={t('common:actions.exportExcel')} icon="pi pi-download" size="small" outlined onClick={exportData} disabled={rows.length === 0} />
        </div>
        <DataTable
          value={rows}
          className="data-table"
          dataKey="id"
          paginator
          rows={8}
          rowHover
          sortField="collectedAt"
          sortOrder={-1}
          emptyMessage={t('ingestion.empty')}
          paginatorTemplate="CurrentPageReport PrevPageLink PageLinks NextPageLink"
          currentPageReportTemplate={t('ingestion.pageReport')}
        >
          <Column field="sourceName" header={t('ingestion.columns.source')} sortable body={(r) => <b>{r.sourceName}</b>} />
          <Column field="dataKind" header={t('ingestion.columns.dataKind')} />
          <Column field="regionName" header={t('ingestion.columns.region')} sortable />
          <Column field="collectedAt" header={t('ingestion.columns.time')} sortable body={(r) => <span className="tabular nowrap">{formatDateTime(r.collectedAt)}</span>} />
          <Column field="status" header={t('ingestion.columns.status')} body={(r) => <Pill tone={INGESTION_STATUS[r.status].tone}>{t(INGESTION_STATUS[r.status].labelKey)}</Pill>} />
        </DataTable>
      </div>
    </div>
  );
}
