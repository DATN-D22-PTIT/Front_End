import { useState } from 'react';
import { InputText } from 'primereact/inputtext';
import { Button } from 'primereact/button';
import { IconField } from 'primereact/iconfield';
import { InputIcon } from 'primereact/inputicon';
import UserAvatar from '@/components/common/UserAvatar';
import Pill from '@/components/common/Pill';
import { ROLE_LABELS, primaryRole } from '@/constants/navigation';
import { isPhone } from '@/utils/validators';
import { getErrorMessage, getFieldErrors } from '@/utils/apiError';
import { formatDate } from '@/utils/format';

const PROVIDER_LABELS = { GOOGLE: 'Google', MICROSOFT: 'Microsoft' };

const toForm = (u) => ({ fullName: u.fullName || '', phone: u.phone || '', organization: u.organization || '' });

/** Thông tin cá nhân (UC6.1). */
export default function ProfileTab({ user, updateProfile, toast }) {
  const [form, setForm] = useState(() => toForm(user));
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const dirty = JSON.stringify(form) !== JSON.stringify(toForm(user));

  const set = (k) => (e) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    setErrors((x) => ({ ...x, [k]: undefined }));
  };

  const save = async (e) => {
    e.preventDefault();
    const v = {};
    if (!form.fullName.trim()) v.fullName = 'Vui lòng nhập họ tên';
    if (form.phone.trim() && !isPhone(form.phone)) v.phone = 'Số điện thoại không hợp lệ';
    setErrors(v);
    if (Object.keys(v).length) return;

    setSaving(true);
    try {
      const me = await updateProfile({ fullName: form.fullName.trim(), phone: form.phone.trim() || null, organization: form.organization.trim() || null });
      setForm(toForm(me));
      toast.success('Đã lưu thông tin cá nhân');
    } catch (err) {
      setErrors(getFieldErrors(err));
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="account-grid">
      <div className="panel profile-card">
        <div className="panel__body stack" style={{ alignItems: 'center', textAlign: 'center' }}>
          <div className="profile-card__avatar">
            <UserAvatar user={user} size="xlarge" />
          </div>
          <h3 style={{ margin: '12px 0 2px' }}>{user.fullName}</h3>
          <span className="muted">{ROLE_LABELS[primaryRole(user.roles)]}</span>
          {user.organization && <span className="faint" style={{ fontSize: 12.5, marginTop: 2 }}>{user.organization}</span>}

          <dl className="profile-card__meta">
            <dt>Trạng thái</dt>
            <dd>
              <Pill tone="success">Đang hoạt động</Pill>
            </dd>
            <dt>Ngày tham gia</dt>
            <dd className="tabular">{formatDate(new Date(user.createdAt))}</dd>
            <dt>Liên kết</dt>
            <dd>{user.linkedProviders.length ? user.linkedProviders.map((p) => PROVIDER_LABELS[p] || p).join(', ') : 'Chưa liên kết'}</dd>
          </dl>
        </div>
      </div>

      <form className="panel" onSubmit={save} noValidate>
        <div className="panel__header">
          <h3 className="panel__title">Chi tiết hồ sơ</h3>
        </div>
        <div className="panel__body form-grid">
          <div className="field form-grid__full">
            <label htmlFor="p-name">Họ và tên</label>
            <InputText id="p-name" value={form.fullName} onChange={set('fullName')} className={errors.fullName ? 'p-invalid' : ''} />
            {errors.fullName && <small className="p-error">{errors.fullName}</small>}
          </div>

          <div className="field">
            <label htmlFor="p-email">Địa chỉ email</label>
            <IconField iconPosition="right">
              <InputIcon className="pi pi-lock" />
              <InputText id="p-email" value={user.email || 'Chưa có email'} disabled className="w-full" />
            </IconField>
            <small className="faint">{user.email ? (user.emailVerified ? 'Đã xác thực' : 'Chưa xác thực') : 'Đăng nhập bằng SĐT'}</small>
          </div>

          <div className="field">
            <label htmlFor="p-phone">Số điện thoại</label>
            <InputText id="p-phone" value={form.phone} onChange={set('phone')} placeholder="09xxxxxxxx" inputMode="tel" className={errors.phone ? 'p-invalid' : ''} />
            {errors.phone ? (
              <small className="p-error">{errors.phone}</small>
            ) : (
              <small className="faint">{user.phone ? (user.phoneVerified ? 'Đã xác thực qua OTP' : 'Chưa xác thực') : 'Không bắt buộc'}</small>
            )}
          </div>

          <div className="field form-grid__full">
            <label htmlFor="p-org">Đơn vị công tác</label>
            <InputText id="p-org" value={form.organization} onChange={set('organization')} placeholder="Trung tâm Dự báo KTTV Quốc gia" />
          </div>

          <div className="field form-grid__full">
            <span className="field-label">Vai trò hệ thống</span>
            <div className="row gap-6px">
              {user.roles.map((r) => (
                <Pill key={r} tone="brand" icon="pi pi-shield">{ROLE_LABELS[r]}</Pill>
              ))}
            </div>
            <small className="faint">Vai trò do quản trị viên cấp, liên hệ quản trị viên nếu cần thay đổi.</small>
          </div>
        </div>
        <div className="panel__footer">
          <Button type="button" label="Hủy bỏ" text disabled={!dirty || saving} onClick={() => setForm(toForm(user))} />
          <Button type="submit" label="Lưu thay đổi" icon="pi pi-check" loading={saving} disabled={!dirty} />
        </div>
      </form>
    </div>
  );
}
