import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Password } from 'primereact/password';
import { Button } from 'primereact/button';
import { getErrorMessage } from '@/utils/apiError';
import { PASSWORD_MIN_LENGTH } from '@/constants/validation';

const EMPTY = { currentPassword: '', newPassword: '', confirmPassword: '' };

/** Đổi mật khẩu (UC6.2). Tài khoản SSO/OTP chưa có mật khẩu thì đặt mật khẩu lần đầu. */
export default function PasswordTab({ user, changePassword, toast }) {
  const { t } = useTranslation('account');
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const firstTime = !user.hasPassword;
  const pw = form.newPassword;

  const rules = [
    { key: 'minLength', ok: pw.length >= PASSWORD_MIN_LENGTH },
    { key: 'letter', ok: /[A-Za-z]/.test(pw) },
    { key: 'digit', ok: /\d/.test(pw) },
    { key: 'special', ok: /[^A-Za-z0-9]/.test(pw), optional: true },
    { key: 'match', ok: pw.length > 0 && pw === form.confirmPassword },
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
      toast.success(t(firstTime ? 'password.setDone' : 'password.changeDone'));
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
        <h3 className="panel__title">{t(firstTime ? 'password.setTitle' : 'password.changeTitle')}</h3>
      </div>
      <div className="panel__body password-grid">
        <div className="stack gap-16">
          {firstTime ? (
            <p className="muted m-0">
              {t('password.firstTimeHint')}
            </p>
          ) : (
            <div className="field">
              <label htmlFor="pw-current">{t('password.current')}</label>
              <Password inputId="pw-current" value={form.currentPassword} onChange={set('currentPassword')} placeholder={t('password.currentPlaceholder')} autoComplete="current-password" {...pwProps} />
            </div>
          )}
          <div className="field">
            <label htmlFor="pw-new">{t('password.new')}</label>
            <Password inputId="pw-new" value={form.newPassword} onChange={set('newPassword')} placeholder={t('password.newPlaceholder')} autoComplete="new-password" {...pwProps} />
          </div>
          <div className="field">
            <label htmlFor="pw-confirm">{t('password.confirm')}</label>
            <Password inputId="pw-confirm" value={form.confirmPassword} onChange={set('confirmPassword')} placeholder={t('password.confirmPlaceholder')} autoComplete="new-password" {...pwProps} />
          </div>
          {error && <small className="p-error">{error}</small>}
        </div>

        <aside className="pw-rules">
          <b>{t('password.rulesTitle')}</b>
          <p className="faint text-12-5 password-hint">
            {t('password.rulesHint')}
          </p>
          <ul>
            {rules.map((r) => (
              <li key={r.key} className={r.ok ? 'ok' : ''}>
                <i className={`pi ${r.ok ? 'pi-check-circle' : 'pi-circle'}`} />
                {t(`password.rules.${r.key}`)}
              </li>
            ))}
          </ul>
        </aside>
      </div>
      <div className="panel__footer">
        <Button type="button" label={t('password.cancel')} text onClick={() => setForm(EMPTY)} disabled={saving} />
        <Button type="submit" label={t(firstTime ? 'password.setTitle' : 'password.update')} icon="pi pi-lock" loading={saving} disabled={!valid} />
      </div>
    </form>
  );
}
