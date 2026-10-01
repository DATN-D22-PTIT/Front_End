import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { InputText } from 'primereact/inputtext';
import { Button } from 'primereact/button';
import { IconField } from 'primereact/iconfield';
import { InputIcon } from 'primereact/inputicon';
import UserAvatar from '@/components/ui/UserAvatar';
import Pill from '@/components/ui/Pill';
import { primaryRole, roleLabelKey } from '@/constants/navigation';
import { fieldErrorText, validateProfile } from '@/utils/validators';
import { getErrorMessage, getFieldErrors } from '@/utils/apiError';
import { formatDate } from '@/utils/format';

const PROVIDER_LABELS = { GOOGLE: 'Google', MICROSOFT: 'Microsoft' };

const toForm = (u) => ({ fullName: u.fullName || '', phone: u.phone || '', organization: u.organization || '' });

/** Thông tin cá nhân (UC6.1). */
export default function ProfileTab({ user, updateProfile, toast }) {
  const { t } = useTranslation('account');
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
    const v = validateProfile(form);
    setErrors(v);
    if (Object.keys(v).length) return;

    setSaving(true);
    try {
      const me = await updateProfile({ fullName: form.fullName.trim(), phone: form.phone.trim() || null, organization: form.organization.trim() || null });
      setForm(toForm(me));
      toast.success(t('profile.saved'));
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
        <div className="panel__body stack align-items-center text-center">
          <div className="profile-card__avatar">
            <UserAvatar user={user} size="xlarge" />
          </div>
          <h3 className="profile-card__name">{user.fullName}</h3>
          <span className="muted">{t(roleLabelKey(primaryRole(user.roles)))}</span>
          {user.organization && <span className="faint text-12-5 profile-card__org">{user.organization}</span>}

          <dl className="profile-card__meta">
            <dt>{t('profile.status')}</dt>
            <dd>
              <Pill tone="success">{t('profile.active')}</Pill>
            </dd>
            <dt>{t('profile.joined')}</dt>
            <dd className="tabular">{formatDate(new Date(user.createdAt))}</dd>
            <dt>{t('profile.linked')}</dt>
            <dd>{user.linkedProviders.length ? user.linkedProviders.map((p) => PROVIDER_LABELS[p] || p).join(', ') : t('profile.notLinked')}</dd>
          </dl>
        </div>
      </div>

      <form className="panel" onSubmit={save} noValidate>
        <div className="panel__header">
          <h3 className="panel__title">{t('profile.details')}</h3>
        </div>
        <div className="panel__body form-grid">
          <div className="field form-grid__full">
            <label htmlFor="p-name">{t('profile.fullName')}</label>
            <InputText id="p-name" value={form.fullName} onChange={set('fullName')} className={errors.fullName ? 'p-invalid' : ''} />
            {errors.fullName && <small className="p-error">{fieldErrorText(errors.fullName, t)}</small>}
          </div>

          <div className="field">
            <label htmlFor="p-email">{t('profile.email')}</label>
            <IconField iconPosition="right">
              <InputIcon className="pi pi-lock" />
              <InputText id="p-email" value={user.email || t('profile.noEmail')} disabled className="w-full" />
            </IconField>
            <small className="faint">{user.email ? t(user.emailVerified ? 'profile.verified' : 'profile.unverified') : t('profile.phoneLogin')}</small>
          </div>

          <div className="field">
            <label htmlFor="p-phone">{t('profile.phone')}</label>
            <InputText id="p-phone" value={form.phone} onChange={set('phone')} placeholder={t('auth:fields.phonePlaceholder')} inputMode="tel" className={errors.phone ? 'p-invalid' : ''} />
            {errors.phone ? (
              <small className="p-error">{fieldErrorText(errors.phone, t)}</small>
            ) : (
              <small className="faint">{user.phone ? t(user.phoneVerified ? 'profile.phoneVerified' : 'profile.unverified') : t('common:state.optional')}</small>
            )}
          </div>

          <div className="field form-grid__full">
            <label htmlFor="p-org">{t('profile.organization')}</label>
            <InputText id="p-org" value={form.organization} onChange={set('organization')} placeholder={t('profile.organizationPlaceholder')} />
          </div>

          <div className="field form-grid__full">
            <span className="field-label">{t('profile.roles')}</span>
            <div className="row gap-6px">
              {user.roles.map((r) => (
                <Pill key={r} tone="brand" icon="pi pi-shield">{t(roleLabelKey(r))}</Pill>
              ))}
            </div>
            <small className="faint">{t('profile.rolesHint')}</small>
          </div>
        </div>
        <div className="panel__footer">
          <Button type="button" label={t('common:actions.cancel')} text disabled={!dirty || saving} onClick={() => setForm(toForm(user))} />
          <Button type="submit" label={t('common:actions.saveChanges')} icon="pi pi-check" loading={saving} disabled={!dirty} />
        </div>
      </form>
    </div>
  );
}
