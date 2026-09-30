import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Button } from 'primereact/button';
import Pill from '@/components/common/Pill';
import { DATA_SOURCES, SOURCE_TYPE_LABELS } from '@/mocks/systemData';
import { timeAgo } from '@/utils/format';

const STATUS = {
  ACTIVE: { label: 'Hoạt động', tone: 'success' },
  INACTIVE: { label: 'Tạm dừng', tone: 'neutral' },
  ERROR: { label: 'Lỗi kết nối', tone: 'danger' },
};

/** Nguồn dữ liệu khí tượng (UC5.5, Quản trị viên). */
export default function SourcesTab({ isAdmin, toast }) {
  return (
    <div className="panel">
      <div className="panel__header">
        <h3 className="panel__title">Nguồn dữ liệu</h3>
        {isAdmin && <Button label="Thêm nguồn" icon="pi pi-plus" size="small" onClick={() => toast.info('Chức năng thêm nguồn đang phát triển')} />}
      </div>
      <DataTable value={DATA_SOURCES} className="data-table" dataKey="id" rowHover>
        <Column header="Nguồn" body={(s) => <span className="stack"><b>{s.name}</b><span className="faint" style={{ fontSize: 12 }}>{s.code}</span></span>} />
        <Column header="Loại" body={(s) => SOURCE_TYPE_LABELS[s.type]} />
        <Column field="method" header="Kết nối" />
        <Column field="coverage" header="Phạm vi" />
        <Column header="Trạng thái" body={(s) => <Pill tone={STATUS[s.status].tone}>{STATUS[s.status].label}</Pill>} />
        <Column header="Đồng bộ gần nhất" body={(s) => timeAgo(-s.lastSync)} />
        {isAdmin && (
          <Column
            header=""
            body={(s) => (
              <Button icon="pi pi-sync" rounded text aria-label="Đồng bộ ngay" tooltip="Đồng bộ ngay" tooltipOptions={{ position: 'left' }} onClick={() => toast.success(`Đã gửi yêu cầu đồng bộ ${s.name} (demo)`)} />
            )}
          />
        )}
      </DataTable>
    </div>
  );
}
