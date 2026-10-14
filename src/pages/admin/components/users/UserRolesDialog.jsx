import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Dialog } from 'primereact/dialog';
import { Button } from 'primereact/button';
import { MultiSelect } from 'primereact/multiselect';
import { useToast } from '@/hooks/useToast';
import { adminApi } from '@/services/adminApi';
import { ROLES, roleLabelKey } from '@/constants/navigation';
import { getErrorMessage } from '@/utils/apiError';
import FormField from '@/components/ui/FormField';
import { ADMIN_ROLE } from '../../constants/admin';
import { useLastValue } from '../../hooks/useLastValue';

/**
 * Đổi vai trò (PUT /admin/users/{id}/roles), chọn nhiều. Quản trị viên không tự bỏ được vai trò Quản trị viên của mình
 * (bỏ chọn thì tự chọn lại, kèm gợi ý); backend còn chặn trường hợp hệ thống không còn quản trị viên đang hoạt động.
 * @param self  người được sửa là chính người đang đăng nhập
 */
export default function UserRolesDialog({ user, self, onHide, onSaved }) {
  const { t } = useTranslation('admin');
  const toast = useToast();
  const shown = useLastValue(user);
  const [roles, setRoles] = useState([]);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) return;
    setRoles(user.roles || []);
    setError(null);
  }, [user]);

  const options = useMemo(() => ROLES.map((value) => ({ value, label: t(roleLabelKey(value)) })), [t]);

  const save = async () => {
    if (!roles.length) {
      setError({ key: 'admin:users.create.rolesRequired' });
      return;
    }
    setSaving(true);
    try {
      await adminApi.updateRoles(user.id, ROLES.filter((r) => roles.includes(r)));
      toast.success(t('users.rolesDialog.done', { name: user.fullName }));
      onSaved?.();
      onHide();
    } catch (err) {
      toast.error(getErrorMessage(err, t('users.rolesDialog.failed')));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog
      header={t('users.rolesDialog.header')}
      visible={Boolean(user)}
      onHide={onHide}
      className="admin-dialog admin-dialog--sm"
      modal
      footer={
        <>
          <Button label={t('common:actions.cancel')} text onClick={onHide} disabled={saving} />
          <Button label={t('common:actions.save')} icon="pi pi-check" onClick={save} loading={saving} />
        </>
      }
    >
      {shown && (
        <div className="stack gap-10">
          <span>
            {t('users.rolesDialog.user')} <b>{shown.fullName}</b>
          </span>
          <FormField id="ur-roles" label={t('users.rolesDialog.roles')} error={error} hint={self ? t('users.rolesDialog.selfHint') : undefined}>
            <MultiSelect
              inputId="ur-roles"
              value={roles}
              options={options}
              onChange={(e) => {
                // Bỏ chip "Quản trị viên" của chính mình (nút x của chip) cũng không có tác dụng.
                setRoles(self && !e.value.includes(ADMIN_ROLE) ? [...e.value, ADMIN_ROLE] : e.value);
                setError(null);
              }}
              display="chip"
              showSelectAll={false}
              className={`w-full ${error ? 'p-invalid' : ''}`}
            />
          </FormField>
        </div>
      )}
    </Dialog>
  );
}
