import { useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { InputText } from 'primereact/inputtext';
import { Dropdown } from 'primereact/dropdown';
import { Button } from 'primereact/button';
import { Menu } from 'primereact/menu';
import { IconField } from 'primereact/iconfield';
import { InputIcon } from 'primereact/inputicon';
import { useAuth } from '@/hooks/useAuth';
import { adminApi } from '@/services/adminApi';
import { ROLES, roleLabelKey } from '@/constants/navigation';
import { formatDateTime } from '@/utils/format';
import { toDate } from '@/utils/weatherCode';
import UserAvatar from '@/components/ui/UserAvatar';
import Pill from '@/components/ui/Pill';
import { ADMIN_PAGE, FILTER_ALL, SEARCH_DEBOUNCE_MS, USER_SORT, USER_STATUS } from '../../constants/admin';
import { useAdminQuery } from '../../hooks/useAdminQuery';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import AdminErrorState from '../common/AdminErrorState';
import UserRoles from './UserRoles';
import UserStatusPill from './UserStatusPill';
import UserDetailDialog from './UserDetailDialog';
import UserRolesDialog from './UserRolesDialog';
import UserStatusDialog from './UserStatusDialog';
import UserCreateDialog from './UserCreateDialog';

/**
 * Danh sách người dùng (UC6.3): bảng phân trang / sắp xếp phía server (GET /admin/users), tìm theo tên / email / SĐT,
 * lọc vai trò / trạng thái; xem chi tiết, đổi vai trò, khóa / mở khóa, tạo người dùng.
 * @param onChanged    sau khi thêm / sửa người dùng (tải lại thẻ thống kê)
 * @param onShowAudit  (user) => mở thẻ Nhật ký lọc theo người dùng
 */
export default function UsersTab({ onChanged, onShowAudit }) {
  const { t } = useTranslation('admin');
  const { user: me } = useAuth();
  const [q, setQ] = useState('');
  const [role, setRole] = useState(FILTER_ALL);
  const [status, setStatus] = useState(FILTER_ALL);
  const [page, setPage] = useState({ first: 0, rows: ADMIN_PAGE.SIZE });
  const [sort, setSort] = useState({ field: USER_SORT.DEFAULT_FIELD, order: USER_SORT.DEFAULT_ORDER });
  const [dialog, setDialog] = useState(null); // { kind: 'detail' | 'roles' | 'status', user } | { kind: 'create' }
  const [menuUser, setMenuUser] = useState(null);
  const menuRef = useRef(null);
  const search = useDebouncedValue(q.trim(), SEARCH_DEBOUNCE_MS);

  const users = useAdminQuery(adminApi.listUsers, {
    q: search || undefined,
    role: role === FILTER_ALL ? undefined : role,
    status: status === FILTER_ALL ? undefined : status,
    page: Math.floor(page.first / page.rows),
    size: page.rows,
    sort: `${USER_SORT.FIELDS[sort.field] || USER_SORT.DEFAULT_FIELD},${sort.order === 1 ? 'asc' : 'desc'}`,
  });
  const rows = users.data?.items ?? [];

  // Đổi bộ lọc thì về trang đầu.
  const filter = (setter) => (value) => {
    setter(value);
    setPage((p) => ({ ...p, first: 0 }));
  };

  const roleOptions = useMemo(
    () => [{ label: t('users.allRoles'), value: FILTER_ALL }, ...ROLES.map((value) => ({ value, label: t(roleLabelKey(value)) }))],
    [t],
  );
  const statusOptions = useMemo(
    () => [{ label: t('users.allStatuses'), value: FILTER_ALL }, ...Object.entries(USER_STATUS).map(([value, s]) => ({ value, label: t(s.labelKey) }))],
    [t],
  );

  const changed = () => {
    users.reload();
    onChanged?.();
  };
  const close = () => setDialog(null);
  const isMe = (u) => Boolean(u && me && u.id === me.id);

  const menuItems = menuUser
    ? [
        { label: t('users.menu.details'), icon: 'pi pi-eye', command: () => setDialog({ kind: 'detail', user: menuUser }) },
        { label: t('users.menu.changeRoles'), icon: 'pi pi-shield', command: () => setDialog({ kind: 'roles', user: menuUser }) },
        {
          label: menuUser.status === 'LOCKED' ? t('users.menu.unlock') : t('users.menu.lock'),
          icon: menuUser.status === 'LOCKED' ? 'pi pi-lock-open' : 'pi pi-lock',
          disabled: isMe(menuUser),
          command: () => setDialog({ kind: 'status', user: menuUser }),
        },
        { separator: true },
        { label: t('users.menu.auditLog'), icon: 'pi pi-history', command: () => onShowAudit?.(menuUser) },
      ]
    : [];

  const userCell = (u) => (
    <span className="row gap-10 min-w-0">
      <UserAvatar user={u} />
      <span className="stack min-w-0">
        <span className="row gap-6px">
          <b className="admin-users__name">{u.fullName}</b>
          {isMe(u) && (
            <Pill tone="brand" plain>
              {t('users.you')}
            </Pill>
          )}
        </span>
        <span className="faint text-12 admin-users__contact">{u.email || u.phone || '-'}</span>
      </span>
    </span>
  );
  const dateCell = (field) => (u) => <span className="tabular nowrap">{u[field] ? formatDateTime(toDate(u[field])) : t('users.never')}</span>;

  return (
    <div className="panel">
      <div className="panel__body">
        <div className="filter-bar">
          <IconField iconPosition="left">
            <InputIcon className="pi pi-search" />
            <InputText
              value={q}
              onChange={(e) => filter(setQ)(e.target.value)}
              placeholder={t('users.searchAnyPlaceholder')}
              aria-label={t('common:actions.search')}
              className="w-full"
            />
          </IconField>
          <Dropdown value={role} options={roleOptions} onChange={(e) => filter(setRole)(e.value)} aria-label={t('users.columns.roles')} />
          <Dropdown value={status} options={statusOptions} onChange={(e) => filter(setStatus)(e.value)} aria-label={t('users.columns.status')} />
          <Button label={t('users.add')} icon="pi pi-user-plus" onClick={() => setDialog({ kind: 'create' })} />
        </div>
      </div>

      {users.error ? (
        <AdminErrorState error={users.error} onRetry={users.reload} compact />
      ) : (
        <DataTable
          value={rows}
          lazy
          dataKey="id"
          className="data-table"
          loading={users.loading}
          paginator
          first={page.first}
          rows={page.rows}
          rowsPerPageOptions={ADMIN_PAGE.SIZES}
          totalRecords={users.data?.total ?? 0}
          onPage={(e) => setPage({ first: e.first, rows: e.rows })}
          sortField={sort.field}
          sortOrder={sort.order}
          onSort={(e) => {
            setSort({ field: e.sortField, order: e.sortOrder ?? USER_SORT.DEFAULT_ORDER });
            setPage((p) => ({ ...p, first: 0 }));
          }}
          rowHover
          emptyMessage={t('users.empty')}
          paginatorTemplate="CurrentPageReport PrevPageLink PageLinks NextPageLink RowsPerPageDropdown"
          currentPageReportTemplate={t('users.pageReport')}
        >
          <Column field="fullName" header={t('users.columns.user')} sortable body={userCell} />
          <Column header={t('users.columns.roles')} body={(u) => <UserRoles roles={u.roles} />} />
          <Column
            header={t('users.columns.status')}
            body={(u) => <UserStatusPill status={u.status} reason={u.status === 'LOCKED' ? u.lockReason : null} />}
          />
          <Column field="lastLoginAt" header={t('users.columns.lastLogin')} sortable body={dateCell('lastLoginAt')} />
          <Column field="createdAt" header={t('users.columns.createdAt')} sortable body={dateCell('createdAt')} />
          <Column
            header={t('users.columns.actions')}
            className="admin-users__actions"
            headerClassName="admin-users__actions"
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
      )}
      <Menu model={menuItems} popup ref={menuRef} />

      <UserDetailDialog
        userId={dialog?.kind === 'detail' ? dialog.user.id : null}
        onHide={close}
        onShowAudit={(u) => {
          close();
          onShowAudit?.(u);
        }}
      />
      <UserRolesDialog user={dialog?.kind === 'roles' ? dialog.user : null} self={isMe(dialog?.user)} onHide={close} onSaved={changed} />
      <UserStatusDialog user={dialog?.kind === 'status' ? dialog.user : null} onHide={close} onSaved={changed} />
      <UserCreateDialog visible={dialog?.kind === 'create'} onHide={close} onCreated={changed} />
    </div>
  );
}
