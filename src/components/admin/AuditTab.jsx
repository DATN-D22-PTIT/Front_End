import { useMemo, useState } from 'react';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Calendar } from 'primereact/calendar';
import { Dropdown } from 'primereact/dropdown';
import { InputText } from 'primereact/inputtext';
import { IconField } from 'primereact/iconfield';
import { InputIcon } from 'primereact/inputicon';
import Pill from '@/components/common/Pill';
import { ROLE_LABELS } from '@/constants/navigation';
import { AUDIT_ACTIONS, AUDIT_RESULT } from '@/mocks/systemData';

const ALL = '__all';

/** Lịch sử thao tác toàn hệ thống (UC6.6, Quản trị viên). */
export default function AuditTab({ logs }) {
  const [range, setRange] = useState(null);
  const [who, setWho] = useState('');
  const [action, setAction] = useState(ALL);
  const [result, setResult] = useState(ALL);

  const rows = useMemo(() => {
    const k = who.trim().toLowerCase();
    const [from, to] = range || [];
    return logs.filter((l) => {
      const at = new Date(l.at.replace(' ', 'T'));
      if (from && at < from) return false;
      if (to) {
        const end = new Date(to);
        end.setHours(23, 59, 59, 999);
        if (at > end) return false;
      }
      return (!k || l.user.toLowerCase().includes(k)) && (action === ALL || l.action === action) && (result === ALL || l.result === result);
    });
  }, [logs, range, who, action, result]);

  return (
    <div className="panel">
      <div className="panel__body">
        <div className="filter-bar">
          <div className="field">
            <label htmlFor="a-range">Khoảng thời gian</label>
            <Calendar inputId="a-range" value={range} onChange={(e) => setRange(e.value)} selectionMode="range" dateFormat="dd/mm/yy" placeholder="Chọn ngày" showIcon readOnlyInput showButtonBar />
          </div>
          <div className="field">
            <label htmlFor="a-who">Người thực hiện</label>
            <IconField iconPosition="left">
              <InputIcon className="pi pi-search" />
              <InputText id="a-who" value={who} onChange={(e) => setWho(e.target.value)} placeholder="Tìm kiếm người dùng" className="w-full" />
            </IconField>
          </div>
          <div className="field">
            <label htmlFor="a-action">Loại hành động</label>
            <Dropdown inputId="a-action" value={action} options={[{ label: 'Tất cả hành động', value: ALL }, ...Object.entries(AUDIT_ACTIONS).map(([value, label]) => ({ value, label }))]} onChange={(e) => setAction(e.value)} />
          </div>
          <div className="field">
            <label htmlFor="a-result">Kết quả</label>
            <Dropdown inputId="a-result" value={result} options={[{ label: 'Tất cả kết quả', value: ALL }, ...Object.entries(AUDIT_RESULT).map(([value, r]) => ({ value, label: r.label }))]} onChange={(e) => setResult(e.value)} />
          </div>
        </div>
      </div>
      <DataTable
        value={rows}
        className="data-table"
        dataKey="id"
        paginator
        rows={8}
        rowHover
        emptyMessage="Không có thao tác phù hợp"
        paginatorTemplate="CurrentPageReport PrevPageLink PageLinks NextPageLink"
        currentPageReportTemplate="Hiển thị {first}–{last} của {totalRecords} bản ghi"
      >
        <Column header="Thời điểm" body={(l) => <span className="tabular nowrap">{l.at}</span>} />
        <Column
          header="Người thực hiện"
          body={(l) => (
            <span className="stack">
              <b>{l.user}</b>
              <span className="faint" style={{ fontSize: 12 }}>{l.role ? ROLE_LABELS[l.role] : 'Tự động'}</span>
            </span>
          )}
        />
        <Column header="Hành động" body={(l) => AUDIT_ACTIONS[l.action] || l.action} />
        <Column field="target" header="Đối tượng" />
        <Column header="IP" body={(l) => <span className="tabular faint">{l.ip || '-'}</span>} />
        <Column header="Kết quả" body={(l) => <Pill tone={AUDIT_RESULT[l.result].tone}>{AUDIT_RESULT[l.result].label}</Pill>} />
      </DataTable>
    </div>
  );
}
