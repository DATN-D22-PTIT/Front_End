import { useMemo, useState } from 'react';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Calendar } from 'primereact/calendar';
import { Dropdown } from 'primereact/dropdown';
import { Button } from 'primereact/button';
import Pill from '@/components/common/Pill';
import { DATA_SOURCES, INGESTION_STATUS, buildIngestions } from '@/mocks/systemData';
import { formatDateTime } from '@/utils/format';
import { exportCsv } from '@/utils/exportCsv';

const ALL = '__all';

/** Tra cứu dữ liệu khí tượng đầu vào theo thời gian, khu vực, nguồn (UC5.1, UC5.2, UC5.3). */
export default function IngestionTab({ provinces, toast }) {
  const records = useMemo(() => buildIngestions(provinces), [provinces]);
  const [range, setRange] = useState(null);
  const [region, setRegion] = useState(ALL);
  const [source, setSource] = useState(ALL);
  const [status, setStatus] = useState(ALL);
  const [applied, setApplied] = useState({ range: null, region: ALL, source: ALL, status: ALL });

  const regionOptions = [{ code: ALL, name: 'Tất cả khu vực' }, { code: 'SEA', name: 'Biển Đông' }, ...provinces];
  const sourceOptions = [{ id: ALL, name: 'Tất cả nguồn' }, ...DATA_SOURCES];
  const statusOptions = [{ value: ALL, label: 'Tất cả trạng thái' }, ...Object.entries(INGESTION_STATUS).map(([value, s]) => ({ value, label: s.label }))];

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
      `du-lieu-khi-tuong-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        { header: 'Mã', value: (r) => r.id },
        { header: 'Nguồn', value: (r) => r.sourceName },
        { header: 'Loại dữ liệu', value: (r) => r.dataKind },
        { header: 'Vùng', value: (r) => r.regionName },
        { header: 'Thời gian', value: (r) => formatDateTime(r.collectedAt) },
        { header: 'Trạng thái', value: (r) => INGESTION_STATUS[r.status].label },
      ],
      rows,
    );
    toast.success(`Đã xuất ${rows.length} bản ghi`);
  };

  return (
    <div className="stack gap-16">
      <div className="panel">
        <div className="panel__body">
          <div className="filter-bar">
            <div className="field">
              <label htmlFor="f-range">Khoảng thời gian</label>
              <Calendar inputId="f-range" value={range} onChange={(e) => setRange(e.value)} selectionMode="range" dateFormat="dd/mm/yy" placeholder="Chọn ngày" showIcon readOnlyInput showButtonBar />
            </div>
            <div className="field">
              <label htmlFor="f-region">Khu vực</label>
              <Dropdown inputId="f-region" value={region} options={regionOptions} optionLabel="name" optionValue="code" filter onChange={(e) => setRegion(e.value)} />
            </div>
            <div className="field">
              <label htmlFor="f-source">Nguồn dữ liệu</label>
              <Dropdown inputId="f-source" value={source} options={sourceOptions} optionLabel="name" optionValue="id" onChange={(e) => setSource(e.value)} />
            </div>
            <div className="field">
              <label htmlFor="f-status">Trạng thái</label>
              <Dropdown inputId="f-status" value={status} options={statusOptions} onChange={(e) => setStatus(e.value)} />
            </div>
            <div className="row gap-6px">
              <Button label="Lọc dữ liệu" icon="pi pi-filter" className="flex-1" onClick={() => setApplied({ range, region, source, status })} />
              <Button icon="pi pi-filter-slash" outlined onClick={reset} aria-label="Xóa bộ lọc" tooltip="Xóa bộ lọc" tooltipOptions={{ position: 'top' }} />
            </div>
          </div>
        </div>
      </div>

      <div className="panel">
        <div className="panel__header">
          <h3 className="panel__title">{rows.length} bản ghi</h3>
          <Button label="Xuất Excel" icon="pi pi-download" size="small" outlined onClick={exportData} disabled={rows.length === 0} />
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
          emptyMessage="Không có bản ghi phù hợp bộ lọc"
          paginatorTemplate="CurrentPageReport PrevPageLink PageLinks NextPageLink"
          currentPageReportTemplate="Hiển thị {first}–{last} của {totalRecords} kết quả"
        >
          <Column field="sourceName" header="Nguồn" sortable body={(r) => <b>{r.sourceName}</b>} />
          <Column field="dataKind" header="Loại dữ liệu" />
          <Column field="regionName" header="Vùng" sortable />
          <Column field="collectedAt" header="Thời gian" sortable body={(r) => <span className="tabular nowrap">{formatDateTime(r.collectedAt)}</span>} />
          <Column field="status" header="Trạng thái" body={(r) => <Pill tone={INGESTION_STATUS[r.status].tone}>{INGESTION_STATUS[r.status].label}</Pill>} />
        </DataTable>
      </div>
    </div>
  );
}
