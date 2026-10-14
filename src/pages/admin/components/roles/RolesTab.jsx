import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { ProgressSpinner } from 'primereact/progressspinner';
import { adminApi } from '@/services/adminApi';
import { roleLabelKey } from '@/constants/navigation';
import { formatNumber } from '@/utils/format';
import Pill from '@/components/ui/Pill';
import { GUEST_ROLE, ROLE_TONE } from '../../constants/admin';
import { useAdminQuery } from '../../hooks/useAdminQuery';
import { groupPermissions, normalizeRoles, permissionGroupLabel, permissionLabel } from '../../utils/permissions';
import AdminErrorState from '../common/AdminErrorState';

const fetchRoles = (_params, options) => adminApi.roles(options);

/**
 * Vai trò & quyền (GET /admin/roles): số người mỗi vai trò + ma trận quyền theo nhóm (nhãn quyền dịch theo mã); cột
 * "Khách" khi backend cho biết quyền nào khách (chưa đăng nhập) cũng dùng được (guest).
 */
export default function RolesTab() {
  const { t } = useTranslation('admin');
  const query = useAdminQuery(fetchRoles);
  const { roles, catalog } = useMemo(() => normalizeRoles(query.data), [query.data]);
  const groups = useMemo(() => groupPermissions(catalog), [catalog]);
  const columns = useMemo(() => {
    const roleCols = roles.map((r) => ({ key: r.role, label: t(roleLabelKey(r.role), { defaultValue: r.role }), has: (p) => r.permissions.has(p.key) }));
    const guest = catalog.some((p) => typeof p.guest === 'boolean');
    return guest ? [{ key: GUEST_ROLE, label: t('roles.guest'), has: (p) => p.guest === true }, ...roleCols] : roleCols;
  }, [roles, catalog, t]);

  if (query.error && !query.data) return <AdminErrorState error={query.error} onRetry={query.reload} />;
  if (!query.data) {
    return (
      <div className="panel admin-dialog__loading">
        <ProgressSpinner className="admin-dialog__spinner" strokeWidth="4" />
      </div>
    );
  }

  return (
    <div className="stack gap-16">
      <div className="admin-role-cards">
        {roles.map((r) => (
          <div key={r.role} className="panel admin-role-card">
            <Pill tone={ROLE_TONE[r.role] || 'neutral'} plain>
              {t(roleLabelKey(r.role), { defaultValue: r.role })}
            </Pill>
            <b className="admin-role-card__count tabular">{formatNumber(r.userCount)}</b>
            <span className="faint text-12-5">
              {t('roles.summary', { users: r.userCount, permissions: r.permissions.size, count: r.userCount })}
            </span>
          </div>
        ))}
      </div>

      <div className="panel">
        <div className="panel__header">
          <h3 className="panel__title">{t('roles.title')}</h3>
          <span className="faint text-12-5">{t('roles.serverHint')}</span>
        </div>
        {catalog.length === 0 ? (
          <div className="empty">{t('roles.empty')}</div>
        ) : (
          // --admin-perm-roles: số cột vai trò (động, theo dữ liệu backend).
          <div className="admin-perm" style={{ '--admin-perm-roles': columns.length }} role="table" aria-label={t('roles.title')}>
            <div className="admin-perm__row admin-perm__row--head" role="row">
              <span role="columnheader">{t('roles.permission')}</span>
              {columns.map((c) => (
                <span key={c.key} role="columnheader">
                  {c.label}
                </span>
              ))}
            </div>
            {groups.map((g) => (
              <div key={g.group} role="rowgroup">
                <div className="admin-perm__group" role="row">
                  <span role="cell">{permissionGroupLabel(t, g.group)}</span>
                </div>
                {g.items.map((p) => (
                  <div key={p.key} className="admin-perm__row" role="row">
                    <span role="rowheader" className="stack">
                      <span>{permissionLabel(t, p.key)}</span>
                      <code className="admin-perm__key">{p.key}</code>
                    </span>
                    {columns.map((c) => {
                      const granted = c.has(p);
                      return (
                        <span key={c.key} role="cell" aria-label={t(granted ? 'roles.granted' : 'roles.denied')}>
                          <i className={granted ? 'pi pi-check-circle admin-perm__yes' : 'pi pi-minus admin-perm__no'} />
                        </span>
                      );
                    })}
                  </div>
                ))}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
