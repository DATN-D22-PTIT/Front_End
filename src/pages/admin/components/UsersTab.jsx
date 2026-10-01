import { useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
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
import Pill from '@/components/ui/Pill';
import UserAvatar from '@/components/ui/UserAvatar';
import { ROLES, roleLabelKey } from '@/constants/navigation';
import { ADMIN_USERS, ORGANIZATIONS, USER_STATUS } from '@/mocks/systemData';
import { isEmail } from '@/utils/validators';
import { formatDateTime } from '@/utils/format';

const ALL = '__all';
const ROLE_TONE = { ADMIN: 'danger', RESEARCHER: 'info', USER: 'neutral' };

/** Lần đăng nhập cuối: chuỗi 'yyyy-mm-dd hh:mm' (giờ địa phương) hoặc null. */
const toDate = (v) => (v ? new Date(String(v).replace(' ', 'T')) : null);

/** Danh sách người dùng (UC6.3). Dữ liệu giả lập, thao tác chỉ thay đổi trên trình duyệt. */
export default function UsersTab({ toast, onAudit }) {
  const { t } = useTranslation('admin');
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

  const roleOptions = useMemo(() => ROLES.map((value) => ({ value, label: t(roleLabelKey(value)) })), [t]);
  const statusOptions = useMemo(
    () => [{ label: t('users.allStatuses'), value: ALL }, ...Object.entries(USER_STATUS).map(([value, s]) => ({ value, label: t(s.labelKey) }))],
    [t],
  );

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
    const k = locking ? 'users.lock' : 'users.unlock';
    confirmDialog({
      header: t(`${k}.header`),
      message: t(`${k}.message`, { name: u.fullName }),
      icon: locking ? 'pi pi-lock' : 'pi pi-lock-open',
      acceptLabel: t(`${k}.accept`),
      rejectLabel: t('common:actions.cancel'),
      acceptClassName: locking ? 'p-button-danger' : undefined,
      accept: () => {
        patch(u.id, { status: locking ? 'LOCKED' : 'ACTIVE' });
        onAudit(locking ? 'USER_LOCK' : 'USER_UNLOCK', { target: u.fullName });
        toast.success(t(`${k}.done`, { name: u.fullName }));
      },
    });
  };

  const menuItems = menuUser
    ? [
        { label: t('users.menu.changeRole'), icon: 'pi pi-shield', command: () => setRoleDialog({ user: menuUser, role: menuUser.role }) },
        {
          label: menuUser.status === 'ACTIVE' ? t('users.menu.lock') : t('users.menu.unlock'),
          icon: menuUser.status === 'ACTIVE' ? 'pi pi-lock' : 'pi pi-lock-open',
          command: () => toggleLock(menuUser),
        },
      ]
    : [];

  const saveRole = () => {
    const { user, role: next } = roleDialog;
    patch(user.id, { role: next });
    onAudit('ROLE_CHANGE', { targetKey: 'admin:auditTargets.roleChange', params: { user: user.fullName, role: next } });
    toast.success(t('users.roleDialog.done', { name: user.fullName, role: t(roleLabelKey(next)) }));
    setRoleDialog(null);
  };

  const addUser = () => {
    if (!draft.fullName.trim() || !isEmail(draft.email)) {
      toast.warn(t('users.addDialog.invalid'));
      return;
    }
    const u = { ...draft, id: Date.now(), fullName: draft.fullName.trim(), email: draft.email.trim(), status: 'ACTIVE', lastLogin: null };
    setUsers((xs) => [u, ...xs]);
    onAudit('USER_CREATE', { target: u.fullName });
    toast.success(t('users.addDialog.done', { name: u.fullName }));
    setAddOpen(false);
    setDraft({ fullName: '', email: '', organization: null, role: 'USER' });
  };

  return (
    <div className="panel">
      <div className="panel__body">
        <div className="filter-bar">
          <IconField iconPosition="left">
            <InputIcon className="pi pi-search" />
            <InputText value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('users.searchPlaceholder')} className="w-full" />
          </IconField>
          <Dropdown value={org} options={[{ label: t('users.allOrganizations'), value: ALL }, ...ORGANIZATIONS.map((o) => ({ label: o, value: o }))]} onChange={(e) => setOrg(e.value)} />
          <Dropdown value={role} options={[{ label: t('users.allRoles'), value: ALL }, ...roleOptions]} onChange={(e) => setRole(e.value)} />
          <Dropdown value={status} options={statusOptions} onChange={(e) => setStatus(e.value)} />
          <Button label={t('users.add')} icon="pi pi-plus" onClick={() => setAddOpen(true)} />
        </div>
      </div>

      <DataTable
        value={rows}
        className="data-table"
        dataKey="id"
        paginator
        rows={6}
        rowHover
        emptyMessage={t('users.empty')}
        paginatorTemplate="CurrentPageReport PrevPageLink PageLinks NextPageLink"
        currentPageReportTemplate={t('users.pageReport')}
      >
        <Column
          header={t('users.columns.user')}
          body={(u) => (
            <span className="row gap-10">
              <UserAvatar user={u} />
              <span className="stack">
                <b>{u.fullName}</b>
                <span className="faint text-12">{t('users.lastLogin', { time: formatDateTime(toDate(u.lastLogin)) })}</span>
              </span>
            </span>
          )}
        />
        <Column field="email" header={t('users.columns.email')} />
        <Column header={t('users.columns.organization')} body={(u) => u.organization || <span className="faint">-</span>} />
        <Column header={t('users.columns.role')} body={(u) => <Pill tone={ROLE_TONE[u.role]} plain>{t(roleLabelKey(u.role))}</Pill>} />
        <Column header={t('users.columns.status')} body={(u) => <Pill tone={USER_STATUS[u.status].tone}>{t(USER_STATUS[u.status].labelKey)}</Pill>} />
        <Column
          header={t('users.columns.actions')}
          className="users-table__actions"
          headerClassName="users-table__actions"
          body={(u) => (
            <Button
              icon="pi pi-ellipsis-h"
              rounded
              text
              aria-label={t('users.actionsFor', { name: u.fullName })}
              onClick={(e) => {
                setMenuUser(u);
                menuRef.current.toggle(e);
              }}
            />
          )}
        />
      </DataTable>
      <Menu model={menuItems} popup ref={menuRef} />

      <Dialog header={t('users.roleDialog.header')} visible={!!roleDialog} onHide={() => setRoleDialog(null)} className="users-dialog--role" modal
        footer={<><Button label={t('common:actions.cancel')} text onClick={() => setRoleDialog(null)} /><Button label={t('common:actions.save')} icon="pi pi-check" onClick={saveRole} /></>}>
        {roleDialog && (
          <div className="stack gap-10">
            <span>
              {t('users.roleDialog.user')} <b>{roleDialog.user.fullName}</b>
            </span>
            <Dropdown value={roleDialog.role} options={roleOptions} onChange={(e) => setRoleDialog((d) => ({ ...d, role: e.value }))} />
          </div>
        )}
      </Dialog>

      <Dialog header={t('users.addDialog.header')} visible={addOpen} onHide={() => setAddOpen(false)} className="users-dialog--add" modal
        footer={<><Button label={t('common:actions.cancel')} text onClick={() => setAddOpen(false)} /><Button label={t('common:actions.add')} icon="pi pi-plus" onClick={addUser} /></>}>
        <div className="stack gap-16">
          <div className="field">
            <label htmlFor="nu-name">{t('users.addDialog.fullName')}</label>
            <InputText id="nu-name" value={draft.fullName} onChange={(e) => setDraft((d) => ({ ...d, fullName: e.target.value }))} />
          </div>
          <div className="field">
            <label htmlFor="nu-email">{t('users.addDialog.email')}</label>
            <InputText id="nu-email" value={draft.email} onChange={(e) => setDraft((d) => ({ ...d, email: e.target.value }))} />
          </div>
          <div className="field">
            <label htmlFor="nu-org">{t('users.addDialog.organization')}</label>
            <Dropdown inputId="nu-org" value={draft.organization} options={ORGANIZATIONS} onChange={(e) => setDraft((d) => ({ ...d, organization: e.value }))} placeholder={t('users.addDialog.organizationPlaceholder')} showClear />
          </div>
          <div className="field">
            <label htmlFor="nu-role">{t('users.addDialog.role')}</label>
            <Dropdown inputId="nu-role" value={draft.role} options={roleOptions} onChange={(e) => setDraft((d) => ({ ...d, role: e.value }))} />
          </div>
        </div>
      </Dialog>
    </div>
  );
}
