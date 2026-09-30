import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Button } from 'primereact/button';
import Pill from '@/components/common/Pill';
import { AI_MODELS, MODEL_STATUS } from '@/mocks/systemData';

/** Phiên bản model AI (UC5.4). Nhà nghiên cứu chỉ xem, Quản trị viên được kích hoạt / ngừng. */
export default function ModelsTab({ isAdmin, toast }) {
  return (
    <div className="panel">
      <div className="panel__header">
        <h3 className="panel__title">Phiên bản model AI</h3>
        {isAdmin && <Button label="Thêm phiên bản" icon="pi pi-plus" size="small" onClick={() => toast.info('Chức năng tải model lên đang phát triển')} />}
      </div>
      <DataTable value={AI_MODELS} className="data-table" dataKey="id" rowHover>
        <Column header="Model" body={(m) => <span className="stack"><b>{m.name}</b><span className="faint tabular" style={{ fontSize: 12 }}>v{m.version}</span></span>} />
        <Column field="purpose" header="Mục đích" />
        <Column header="Trạng thái" body={(m) => <Pill tone={MODEL_STATUS[m.status].tone}>{MODEL_STATUS[m.status].label}</Pill>} />
        <Column header="Sai số (MAE)" body={(m) => <span className="tabular">{m.mae != null ? `${m.mae} °C` : '-'}</span>} />
        <Column header="Triển khai" body={(m) => <span className="tabular">{m.deployedAt || '-'}</span>} />
        <Column field="changelog" header="Ghi chú thay đổi" style={{ maxWidth: 280 }} />
        {isAdmin && (
          <Column
            header=""
            body={(m) =>
              m.status === 'TESTING' ? (
                <Button label="Kích hoạt" size="small" text onClick={() => toast.success(`Đã kích hoạt ${m.name} ${m.version} (demo)`)} />
              ) : null
            }
          />
        )}
      </DataTable>
    </div>
  );
}
