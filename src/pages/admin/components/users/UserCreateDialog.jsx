import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Dialog } from 'primereact/dialog';
import { Button } from 'primereact/button';
import { InputText } from 'primereact/inputtext';
import { Password } from 'primereact/password';
import { MultiSelect } from 'primereact/multiselect';
import { useToast } from '@/hooks/useToast';
import { adminApi } from '@/services/adminApi';
import { ROLES, roleLabelKey } from '@/constants/navigation';
import { getErrorMessage, getFieldErrors } from '@/utils/apiError';
import FormField from '@/components/ui/FormField';
import { CREATE_USER_ERROR_FIELDS } from '../../constants/admin';
import { validateNewUser } from '../../utils/adminForms';

const INITIAL = { fullName: '', email: '', phone: '', organization: '', roles: ['USER'], password: '', confirmPassword: '' };

/**
 * Tạo người dùng (POST /admin/users → 201 + user): cần email hoặc SĐT, mật khẩu theo quy tắc đăng ký; backend kiểm tra
 * trùng email / SĐT (409 auth.email.exists / auth.phone.exists, hiện dưới ô tương ứng).
 */
export default function UserCreateDialog({ visible, onHide, onCreated }) {
  const { t } = useTranslation('admin');
  const toast = useToast();
  const [form, setForm] = useState(INITIAL);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (visible) {
      setForm(INITIAL);
      setErrors({});
    }
  }, [visible]);

  const roleOptions = useMemo(() => ROLES.map((value) => ({ value, label: t(roleLabelKey(value)) })), [t]);
  const set = (field, value) => {
    setForm((f) => ({ ...f, [field]: value }));
    setErrors((er) => ({ ...er, [field]: undefined }));
  };
  const bind = (field) => ({ id: `uc-${field}`, value: form[field], onChange: (e) => set(field, e.target.value) });
  const invalid = (field) => (errors[field] ? 'p-invalid' : '');

  const submit = async (e) => {
    e?.preventDefault();
    const v = validateNewUser(form);
    setErrors(v);
    if (Object.keys(v).length) return;
    setSaving(true);
    try {
      const user = await adminApi.createUser({
        fullName: form.fullName.trim(),
        email: form.email.trim() || null,
        phone: form.phone.trim() || null,
        organization: form.organization.trim() || null,
        roles: ROLES.filter((r) => form.roles.includes(r)),
        password: form.password,
      });
      toast.success(t('users.create.done', { name: user?.fullName || form.fullName.trim() }));
      onCreated?.(user);
      onHide();
    } catch (err) {
      // Lỗi theo ô (validate của backend) + lỗi nghiệp vụ có mã gắn với một ô (trùng email / SĐT, thiếu cả hai).
      const field = CREATE_USER_ERROR_FIELDS[err?.response?.data?.code];
      const message = getErrorMessage(err, t('users.create.failed'));
      setErrors({ ...getFieldErrors(err), ...(field ? { [field]: message } : {}) });
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog
      header={t('users.create.header')}
      visible={visible}
      onHide={onHide}
      className="admin-dialog admin-dialog--form"
      modal
      footer={
        <>
          <Button label={t('common:actions.cancel')} text onClick={onHide} disabled={saving} />
          <Button label={t('users.create.submit')} icon="pi pi-user-plus" onClick={submit} loading={saving} />
        </>
      }
    >
      <form onSubmit={submit} noValidate className="admin-form">
        <FormField id="uc-fullName" label={t('users.create.fullName')} error={errors.fullName} required>
          <InputText {...bind('fullName')} className={invalid('fullName')} autoComplete="off" />
        </FormField>
        <div className="admin-form__pair">
          <FormField id="uc-email" label={t('users.create.email')} error={errors.email} hint={t('users.create.contactHint')}>
            <InputText {...bind('email')} type="email" className={invalid('email')} autoComplete="off" />
          </FormField>
          <FormField id="uc-phone" label={t('users.create.phone')} error={errors.phone}>
            <InputText {...bind('phone')} type="tel" className={invalid('phone')} autoComplete="off" />
          </FormField>
        </div>
        <FormField id="uc-organization" label={t('users.create.organization')} error={errors.organization}>
          <InputText {...bind('organization')} className={invalid('organization')} />
        </FormField>
        <FormField id="uc-roles" label={t('users.create.roles')} error={errors.roles} required>
          <MultiSelect
            inputId="uc-roles"
            value={form.roles}
            options={roleOptions}
            onChange={(e) => set('roles', e.value)}
            display="chip"
            showSelectAll={false}
            className={`w-full ${invalid('roles')}`}
          />
        </FormField>
        <div className="admin-form__pair">
          <FormField id="uc-password" label={t('users.create.password')} error={errors.password} required>
            <Password
              inputId="uc-password"
              value={form.password}
              onChange={(e) => set('password', e.target.value)}
              feedback={false}
              toggleMask
              autoComplete="new-password"
              className="w-full"
              inputClassName={`w-full ${invalid('password')}`}
            />
          </FormField>
          <FormField id="uc-confirmPassword" label={t('users.create.confirmPassword')} error={errors.confirmPassword} required>
            <Password
              inputId="uc-confirmPassword"
              value={form.confirmPassword}
              onChange={(e) => set('confirmPassword', e.target.value)}
              feedback={false}
              toggleMask
              autoComplete="new-password"
              className="w-full"
              inputClassName={`w-full ${invalid('confirmPassword')}`}
            />
          </FormField>
        </div>
        <small className="faint">{t('users.create.passwordRules')}</small>
        {/* Enter trong ô nhập gửi form (nút Tạo nằm ở footer của Dialog, ngoài thẻ form). */}
        <button type="submit" hidden aria-hidden="true" tabIndex={-1} />
      </form>
    </Dialog>
  );
}
