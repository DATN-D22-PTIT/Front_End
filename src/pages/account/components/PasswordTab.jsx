import { useState } from 'react';
import { Password } from 'primereact/password';
import { Button } from 'primereact/button';
import { getErrorMessage } from '@/utils/apiError';

const EMPTY = { currentPassword: '', newPassword: '', confirmPassword: '' };

/** Đổi mật khẩu (UC6.2). Tài khoản SSO/OTP chưa có mật khẩu thì đặt mật khẩu lần đầu. */
export default function PasswordTab({ user, changePassword, toast }) {
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const firstTime = !user.hasPassword;
  const pw = form.newPassword;

  const rules = [
    { ok: pw.length >= 8, text: 'Tối thiểu 8 ký tự' },
    { ok: /[A-Za-z]/.test(pw), text: 'Có ít nhất một chữ cái' },
    { ok: /\d/.test(pw), text: 'Có ít nhất một chữ số' },
    { ok: /[^A-Za-z0-9]/.test(pw), text: 'Có ký tự đặc biệt (khuyến nghị)', optional: true },
    { ok: pw.length > 0 && pw === form.confirmPassword, text: 'Mật khẩu nhập lại khớp' },
  ];
  const valid = rules.every((r) => r.ok || r.optional) && (firstTime || form.currentPassword);

  const set = (k) => (e) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    setError('');
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!valid) return;
    setSaving(true);
    try {
      await changePassword(firstTime ? { ...form, currentPassword: null } : form);
      setForm(EMPTY);
      toast.success(firstTime ? 'Đã đặt mật khẩu' : 'Đổi mật khẩu thành công. Các thiết bị khác đã bị đăng xuất.');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const pwProps = { feedback: false, toggleMask: true, className: 'w-full', inputClassName: 'w-full' };

  return (
    <form className="panel" onSubmit={submit} noValidate>
      <div className="panel__header">
        <h3 className="panel__title">{firstTime ? 'Đặt mật khẩu' : 'Đổi mật khẩu'}</h3>
      </div>
      <div className="panel__body password-grid">
        <div className="stack gap-16">
          {firstTime ? (
            <p className="muted" style={{ margin: 0 }}>
              Tài khoản của bạn đăng nhập bằng Google, Microsoft hoặc OTP. Đặt mật khẩu để có thể đăng nhập bằng email/SĐT.
            </p>
          ) : (
            <div className="field">
              <label htmlFor="pw-current">Mật khẩu hiện tại</label>
              <Password inputId="pw-current" value={form.currentPassword} onChange={set('currentPassword')} placeholder="Nhập mật khẩu hiện tại" autoComplete="current-password" {...pwProps} />
            </div>
          )}
          <div className="field">
            <label htmlFor="pw-new">Mật khẩu mới</label>
            <Password inputId="pw-new" value={form.newPassword} onChange={set('newPassword')} placeholder="Nhập mật khẩu mới" autoComplete="new-password" {...pwProps} />
          </div>
          <div className="field">
            <label htmlFor="pw-confirm">Xác nhận mật khẩu mới</label>
            <Password inputId="pw-confirm" value={form.confirmPassword} onChange={set('confirmPassword')} placeholder="Nhập lại mật khẩu mới" autoComplete="new-password" {...pwProps} />
          </div>
          {error && <small className="p-error">{error}</small>}
        </div>

        <aside className="pw-rules">
          <b>Yêu cầu bảo mật</b>
          <p className="faint" style={{ margin: '4px 0 12px', fontSize: 12.5 }}>
            Mật khẩu mạnh giúp bảo vệ tài khoản và dữ liệu mô phỏng của bạn.
          </p>
          <ul>
            {rules.map((r) => (
              <li key={r.text} className={r.ok ? 'ok' : ''}>
                <i className={`pi ${r.ok ? 'pi-check-circle' : 'pi-circle'}`} />
                {r.text}
              </li>
            ))}
          </ul>
        </aside>
      </div>
      <div className="panel__footer">
        <Button type="button" label="Hủy" text onClick={() => setForm(EMPTY)} disabled={saving} />
        <Button type="submit" label={firstTime ? 'Đặt mật khẩu' : 'Cập nhật mật khẩu'} icon="pi pi-lock" loading={saving} disabled={!valid} />
      </div>
    </form>
  );
}
