import { useMemo, useRef, useState } from 'react';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { InputText } from 'primereact/inputtext';
import { Dropdown } from 'primereact/dropdown';
import { Button } from 'primereact/button';
import { Menu } from 'primereact/menu';
import { Dialog } from 'primereact/dialog';
import { IconField } from 'primereact/iconfield';
import { InputIcon } from 'primereact/inputicon';
import { confirmDialog } from 'primereact/confirmdialog';
import Pill from '@/components/common/Pill';
import UserAvatar from '@/components/common/UserAvatar';
import { ROLE_LABELS } from '@/constants/navigation';
import { ADMIN_USERS, ORGANIZATIONS } from '@/mocks/systemData';
import { isEmail } from '@/utils/validators';

const ALL = '__all';
const ROLE_TONE = { ADMIN: 'danger', RESEARCHER: 'info', USER: 'neutral' };
const STATUS = { ACTIVE: { label: 'Hoạt động', tone: 'success' }, LOCKED: { label: 'Đã khóa', tone: 'danger' } };
const ROLE_OPTIONS = Object.entries(ROLE_LABELS).map(([value, label]) => ({ value, label }));

/** Danh sách người dùng (UC6.3). Dữ liệu giả lập, thao tác chỉ thay đổi trên trình duyệt. */
export default function UsersTab({ toast, onAudit }) {
  const [users, setUsers] = useState(ADMIN_USERS);
  const [q, setQ] = useState('');
  const [org, setOrg] = useState(ALL);
  const [role, setRole] = useState(ALL);
  const [status, setStatus] = useState(ALL);
  const [roleDialog, setRoleDialog] = useState(null); // { user, role }
  const [addOpen, setAddOpen] = useState(false);
  const [draft, setDraft] = useState({ fullName: '', email: '', organization: null, role: 'USER' });
  const menuRef = useRef(null);
  const [menuUser, setMenuUser] = useState(null);

  const rows = useMemo(() => {
    const k = q.trim().toLowerCase();
    return users.filter(
      (u) =>
        (!k || u.fullName.toLowerCase().includes(k) || u.email.toLowerCase().includes(k)) &&
        (org === ALL || u.organization === org) &&
        (role === ALL || u.role === role) &&
        (status === ALL || u.status === status),
    );
  }, [users, q, org, role, status]);

  const patch = (id, changes) => setUsers((xs) => xs.map((u) => (u.id === id ? { ...u, ...changes } : u)));

  const toggleLock = (u) => {
    const locking = u.status === 'ACTIVE';
    confirmDialog({
      header: locking ? 'Khóa tài khoản' : 'Mở khóa tài khoản',
      message: locking ? `Khóa tài khoản ${u.fullName}? Người dùng sẽ bị đăng xuất khỏi mọi thiết bị.` : `Mở khóa tài khoản ${u.fullName}?`,
      icon: locking ? 'pi pi-lock' : 'pi pi-lock-open',
      acceptLabel: locking ? 'Khóa' : 'Mở khóa',
      rejectLabel: 'Hủy',
      acceptClassName: locking ? 'p-button-danger' : undefined,
      accept: () => {
        patch(u.id, { status: locking ? 'LOCKED' : 'ACTIVE' });
        onAudit(locking ? 'USER_LOCK' : 'USER_UNLOCK', `${u.fullName}`);
        toast.success(locking ? `Đã khóa ${u.fullName}` : `Đã mở khóa ${u.fullName}`);
      },
    });
  };

  const menuItems = menuUser
    ? [
        { label: 'Đổi vai trò', icon: 'pi pi-shield', command: () => setRoleDialog({ user: menuUser, role: menuUser.role }) },
        {
          label: menuUser.status === 'ACTIVE' ? 'Khóa tài khoản' : 'Mở khóa',
          icon: menuUser.status === 'ACTIVE' ? 'pi pi-lock' : 'pi pi-lock-open',
          command: () => toggleLock(menuUser),
        },
      ]
    : [];

  const saveRole = () => {
    const { user, role: next } = roleDialog;
    patch(user.id, { role: next });
    onAudit('ROLE_CHANGE', `${user.fullName} → ${ROLE_LABELS[next]}`);
    toast.success(`${user.fullName} giờ là ${ROLE_LABELS[next]}`);
    setRoleDialog(null);
  };

  const addUser = () => {
    if (!draft.fullName.trim() || !isEmail(draft.email)) {
      toast.warn('Nhập họ tên và email hợp lệ');
      return;
    }
    const u = { ...draft, id: Date.now(), fullName: draft.fullName.trim(), email: draft.email.trim(), status: 'ACTIVE', lastLogin: '-' };
    setUsers((xs) => [u, ...xs]);
    onAudit('USER_CREATE', u.fullName);
    toast.success(`Đã thêm ${u.fullName}. Email mời kích hoạt sẽ được gửi khi có backend.`);
    setAddOpen(false);
    setDraft({ fullName: '', email: '', organization: null, role: 'USER' });
  };

  return (
    <div className="panel">
      <div className="panel__body">
        <div className="filter-bar">
          <IconField iconPosition="left">
            <InputIcon className="pi pi-search" />
            <InputText value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm theo tên, email..." className="w-full" />
          </IconField>
          <Dropdown value={org} options={[{ label: 'Tất cả đơn vị', value: ALL }, ...ORGANIZATIONS.map((o) => ({ label: o, value: o }))]} onChange={(e) => setOrg(e.value)} />
          <Dropdown value={role} options={[{ label: 'Tất cả vai trò', value: ALL }, ...ROLE_OPTIONS]} onChange={(e) => setRole(e.value)} />
          <Dropdown value={status} options={[{ label: 'Tất cả trạng thái', value: ALL }, ...Object.entries(STATUS).map(([value, s]) => ({ value, label: s.label }))]} onChange={(e) => setStatus(e.value)} />
          <Button label="Thêm người dùng" icon="pi pi-plus" onClick={() => setAddOpen(true)} />
        </div>
      </div>

      <DataTable
        value={rows}
        className="data-table"
        dataKey="id"
        paginator
        rows={6}
        rowHover
        emptyMessage="Không tìm thấy người dùng"
        paginatorTemplate="CurrentPageReport PrevPageLink PageLinks NextPageLink"
        currentPageReportTemplate="Hiển thị {first}–{last} của {totalRecords} người dùng"
      >
        <Column
          header="Người dùng"
          body={(u) => (
            <span className="row gap-10">
              <UserAvatar user={u} />
              <span className="stack">
                <b>{u.fullName}</b>
                <span className="faint" style={{ fontSize: 12 }}>Đăng nhập: {u.lastLogin}</span>
              </span>
            </span>
          )}
        />
        <Column field="email" header="Email" />
        <Column header="Đơn vị" body={(u) => u.organization || <span className="faint">-</span>} />
        <Column header="Vai trò" body={(u) => <Pill tone={ROLE_TONE[u.role]} plain>{ROLE_LABELS[u.role]}</Pill>} />
        <Column header="Trạng thái" body={(u) => <Pill tone={STATUS[u.status].tone}>{STATUS[u.status].label}</Pill>} />
        <Column
          header="Thao tác"
          style={{ width: 90 }}
          body={(u) => (
            <Button
              icon="pi pi-ellipsis-h"
              rounded
              text
              aria-label={`Thao tác với ${u.fullName}`}
              onClick={(e) => {
                setMenuUser(u);
                menuRef.current.toggle(e);
              }}
            />
          )}
        />
      </DataTable>
      <Menu model={menuItems} popup ref={menuRef} />

      <Dialog header="Đổi vai trò" visible={!!roleDialog} onHide={() => setRoleDialog(null)} style={{ width: 420 }} modal
        footer={<><Button label="Hủy" text onClick={() => setRoleDialog(null)} /><Button label="Lưu" icon="pi pi-check" onClick={saveRole} /></>}>
        {roleDialog && (
          <div className="stack gap-10">
            <span>
              Người dùng: <b>{roleDialog.user.fullName}</b>
            </span>
            <Dropdown value={roleDialog.role} options={ROLE_OPTIONS} onChange={(e) => setRoleDialog((d) => ({ ...d, role: e.value }))} />
          </div>
        )}
      </Dialog>

      <Dialog header="Thêm người dùng" visible={addOpen} onHide={() => setAddOpen(false)} style={{ width: 460 }} modal
        footer={<><Button label="Hủy" text onClick={() => setAddOpen(false)} /><Button label="Thêm" icon="pi pi-plus" onClick={addUser} /></>}>
        <div className="stack gap-16">
          <div className="field">
            <label htmlFor="nu-name">Họ và tên</label>
            <InputText id="nu-name" value={draft.fullName} onChange={(e) => setDraft((d) => ({ ...d, fullName: e.target.value }))} />
          </div>
          <div className="field">
            <label htmlFor="nu-email">Email</label>
            <InputText id="nu-email" value={draft.email} onChange={(e) => setDraft((d) => ({ ...d, email: e.target.value }))} />
          </div>
          <div className="field">
            <label htmlFor="nu-org">Đơn vị</label>
            <Dropdown inputId="nu-org" value={draft.organization} options={ORGANIZATIONS} onChange={(e) => setDraft((d) => ({ ...d, organization: e.value }))} placeholder="Chọn đơn vị" showClear />
          </div>
          <div className="field">
            <label htmlFor="nu-role">Vai trò</label>
            <Dropdown inputId="nu-role" value={draft.role} options={ROLE_OPTIONS} onChange={(e) => setDraft((d) => ({ ...d, role: e.value }))} />
          </div>
        </div>
      </Dialog>
    </div>
  );
}
