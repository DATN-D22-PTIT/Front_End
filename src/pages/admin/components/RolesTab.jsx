import { useTranslation } from 'react-i18next';
import { PERMISSIONS } from '@/mocks/systemData';
import { ROLES, roleLabelKey } from '@/constants/navigation';

/** Cột vai trò của ma trận: Khách (chưa đăng nhập) + các vai trò hệ thống. */
const MATRIX_ROLES = [{ key: 'GUEST', labelKey: 'admin:roles.guest' }, ...ROLES.map((r) => ({ key: r, labelKey: roleLabelKey(r) }))];

/** Ma trận vai trò - quyền theo tài liệu phân tích (mục Actor). */
export default function RolesTab() {
  const { t } = useTranslation('admin');
  const groups = [...new Set(PERMISSIONS.map((p) => p.group))];

  return (
    <div className="panel">
      <div className="panel__header">
        <h3 className="panel__title">{t('roles.title')}</h3>
        <span className="faint text-12-5">{t('roles.hint')}</span>
      </div>
      <div className="perm-table">
        <div className="perm-row perm-row--head">
          <span>{t('roles.permission')}</span>
          {MATRIX_ROLES.map((r) => (
            <span key={r.key}>{t(r.labelKey)}</span>
          ))}
        </div>
        {groups.map((g) => (
          <div key={g}>
            <div className="perm-group">{t(`permissions.groups.${g}`)}</div>
            {PERMISSIONS.filter((p) => p.group === g).map((p) => (
              <div key={p.key} className="perm-row">
                <span>{t(`permissions.items.${p.id}`)}</span>
                {MATRIX_ROLES.map((r) => (
                  <span key={r.key} aria-label={p.roles.includes(r.key) ? t('roles.granted') : t('roles.denied')}>
                    {p.roles.includes(r.key) ? <i className="pi pi-check-circle tone-text-success" /> : <i className="pi pi-minus faint" />}
                  </span>
                ))}
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
