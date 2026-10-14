import { useTranslation } from 'react-i18next';
import { Dialog } from 'primereact/dialog';
import { Button } from 'primereact/button';
import { ProgressSpinner } from 'primereact/progressspinner';
import { adminApi } from '@/services/adminApi';
import { formatDateTime } from '@/utils/format';
import { toDate } from '@/utils/weatherCode';
import UserAvatar from '@/components/ui/UserAvatar';
import { PROVIDERS } from '../../constants/admin';
import { useAdminQuery } from '../../hooks/useAdminQuery';
import { useLastValue } from '../../hooks/useLastValue';
import AdminErrorState from '../common/AdminErrorState';
import UserRoles from './UserRoles';
import UserStatusPill from './UserStatusPill';

const fetchUser = (params, options) => adminApi.getUser(params.id, options);

/** Chi tiết một người dùng (GET /admin/users/{id}); nút "Xem nhật ký" mở thẻ Nhật ký lọc theo người này. */
export default function UserDetailDialog({ userId, onHide, onShowAudit }) {
  const { t } = useTranslation('admin');
  const id = useLastValue(userId);
  const detail = useAdminQuery(fetchUser, { id }, { enabled: Boolean(userId) });
  const u = detail.data?.id === id ? detail.data : null;

  const verified = (ok) => (
    <span className={`admin-detail__verify ${ok ? 'admin-detail__verify--ok' : ''}`}>
      <i className={ok ? 'pi pi-verified' : 'pi pi-minus-circle'} />
      {t(ok ? 'users.detail.verified' : 'users.detail.unverified')}
    </span>
  );
  const date = (v) => (v ? formatDateTime(toDate(v)) : t('users.never'));

  const rows = u
    ? [
        { key: 'email', value: u.email ? <span className="row gap-10 flex-wrap">{u.email}{verified(u.emailVerified)}</span> : '-' },
        { key: 'phone', value: u.phone ? <span className="row gap-10 flex-wrap">{u.phone}{verified(u.phoneVerified)}</span> : '-' },
        { key: 'organization', value: u.organization || '-' },
        { key: 'roles', value: <UserRoles roles={u.roles} /> },
        { key: 'status', value: <UserStatusPill status={u.status} /> },
        // Chỉ có khi tài khoản đang bị khóa.
        ...(u.status === 'LOCKED'
          ? [
              { key: 'lockedAt', value: <span className="tabular">{u.lockedAt ? formatDateTime(toDate(u.lockedAt)) : '-'}</span> },
              { key: 'lockReason', value: u.lockReason || t('users.detail.noReason') },
            ]
          : []),
        {
          key: 'providers',
          value: u.providers?.length ? (
            <span className="row gap-10 flex-wrap">
              {u.providers.map((p) => (
                <span key={p} className="row gap-6px">
                  <i className={PROVIDERS[p]?.icon || 'pi pi-link'} />
                  {PROVIDERS[p]?.name || p}
                </span>
              ))}
            </span>
          ) : (
            t('users.detail.noProviders')
          ),
        },
        { key: 'lastLoginAt', value: <span className="tabular">{date(u.lastLoginAt)}</span> },
        { key: 'createdAt', value: <span className="tabular">{date(u.createdAt)}</span> },
      ]
    : [];

  return (
    <Dialog
      header={t('users.detail.header')}
      visible={Boolean(userId)}
      onHide={onHide}
      className="admin-dialog admin-dialog--detail"
      modal
      dismissableMask
      footer={
        <>
          <Button label={t('users.menu.auditLog')} icon="pi pi-history" text disabled={!u} onClick={() => onShowAudit?.(u)} />
          <Button label={t('common:actions.close')} onClick={onHide} />
        </>
      }
    >
      {detail.error && !u && <AdminErrorState error={detail.error} onRetry={detail.reload} compact />}
      {!detail.error && !u && (
        <div className="admin-dialog__loading">
          <ProgressSpinner className="admin-dialog__spinner" strokeWidth="4" />
        </div>
      )}
      {u && (
        <div className="stack gap-16">
          <div className="row gap-10">
            <UserAvatar user={u} size="large" />
            <div className="stack min-w-0">
              <b className="admin-detail__name">{u.fullName}</b>
              <span className="faint text-12 admin-detail__id">{t('users.detail.id', { id: u.id })}</span>
            </div>
          </div>
          <dl className="admin-detail">
            {rows.map((r) => (
              <div key={r.key} className="admin-detail__row">
                <dt>{t(`users.detail.fields.${r.key}`)}</dt>
                <dd>{r.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}
    </Dialog>
  );
}
