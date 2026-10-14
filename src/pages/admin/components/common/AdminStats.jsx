import { useTranslation } from 'react-i18next';
import { Skeleton } from 'primereact/skeleton';
import { ROLES, roleLabelKey } from '@/constants/navigation';
import { formatNumber } from '@/utils/format';
import { ADMIN_STAT_CARDS } from '../../constants/admin';
import AdminErrorState from './AdminErrorState';

const valueAt = (data, path) => path.reduce((v, k) => (v == null ? v : v[k]), data);

/** Thẻ thống kê tài khoản (GET /admin/stats); thẻ Tổng kèm số người theo vai trò. */
export default function AdminStats({ stats }) {
  const { t } = useTranslation('admin');
  const { data, error, loading, reload } = stats;

  if (error && !data) {
    return (
      <div className="panel admin-stats__error">
        <AdminErrorState error={error} onRetry={reload} compact />
      </div>
    );
  }

  const byRole = ROLES.filter((r) => data?.byRole?.[r] != null)
    .map((r) => t('stats.roleCount', { count: data.byRole[r], role: t(roleLabelKey(r)) }))
    .join(' · ');

  return (
    <div className="admin-stats" aria-busy={loading}>
      {ADMIN_STAT_CARDS.map((c) => {
        const value = valueAt(data, c.path);
        return (
          <div key={c.key} className="panel admin-stat">
            <span className={`admin-stat__icon admin-stat__icon--${c.tone}`}>
              <i className={c.icon} />
            </span>
            <div className="stack min-w-0">
              <span className="admin-stat__label">{t(`stats.${c.key}`)}</span>
              {data ? (
                <b className="admin-stat__value tabular">{value == null ? '-' : formatNumber(value)}</b>
              ) : (
                <Skeleton className="admin-stat__skeleton" />
              )}
              {c.key === 'total' && byRole && <span className="admin-stat__hint">{byRole}</span>}
            </div>
          </div>
        );
      })}
    </div>
  );
}
