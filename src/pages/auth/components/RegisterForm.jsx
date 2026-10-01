import { useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import { InputText } from 'primereact/inputtext';
import { Password } from 'primereact/password';
import { Button } from 'primereact/button';
import { Checkbox } from 'primereact/checkbox';
import { Divider } from 'primereact/divider';
import FormField from '@/components/ui/FormField';
import { fieldErrorText, validateRegister } from '@/utils/validators';
import { getErrorMessage, getFieldErrors } from '@/utils/apiError';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';

const INITIAL = {
  fullName: '',
  email: '',
  phone: '',
  organization: '',
  password: '',
  confirmPassword: '',
  acceptTerms: false,
};

function PasswordFooter() {
  const { t } = useTranslation('auth');
  return (
    <>
      <Divider />
      <ul className="pl-3 ml-1 mt-0 line-height-3 text-sm">
        <li>{t('register.passwordRules.minLength')}</li>
        <li>{t('register.passwordRules.letter')}</li>
        <li>{t('register.passwordRules.digit')}</li>
      </ul>
    </>
  );
}

export default function RegisterForm({ onSuccess }) {
  const { t } = useTranslation('auth');
  const { register } = useAuth();
  const toast = useToast();
  const [form, setForm] = useState(INITIAL);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const set = (field, value) => {
    setForm((f) => ({ ...f, [field]: value }));
    setErrors((er) => ({ ...er, [field]: undefined }));
  };
  const bind = (field) => ({ value: form[field], onChange: (e) => set(field, e.target.value) });
  const invalid = (field) => (errors[field] ? 'p-invalid' : '');

  const handleSubmit = async (e) => {
    e.preventDefault();
    const v = validateRegister(form);
    setErrors(v);
    if (Object.keys(v).length) return;

    setLoading(true);
    try {
      const { acceptTerms, ...payload } = form;
      const user = await register({
        ...payload,
        fullName: payload.fullName.trim(),
        email: payload.email.trim(),
        phone: payload.phone.trim() || null,
        organization: payload.organization.trim() || null,
      });
      toast.success(t('register.success', { name: user.fullName }));
      onSuccess?.(user);
    } catch (err) {
      setErrors(getFieldErrors(err));
      toast.error(getErrorMessage(err, t('register.failed')));
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate>
      <FormField id="fullName" label={t('fields.fullName')} required error={errors.fullName}>
        <InputText id="fullName" {...bind('fullName')} placeholder={t('fields.fullNamePlaceholder')} className={`w-full ${invalid('fullName')}`} />
      </FormField>

      <div className="grid">
        <div className="col-12 md:col-6 pb-0">
          <FormField id="email" label={t('fields.email')} required error={errors.email}>
            <InputText id="email" type="email" {...bind('email')} placeholder={t('fields.emailPlaceholder')} autoComplete="email" className={`w-full ${invalid('email')}`} />
          </FormField>
        </div>
        <div className="col-12 md:col-6 pb-0">
          <FormField id="phone" label={t('fields.phone')} error={errors.phone}>
            <InputText id="phone" {...bind('phone')} placeholder={t('fields.phonePlaceholder')} inputMode="tel" autoComplete="tel" className={`w-full ${invalid('phone')}`} />
          </FormField>
        </div>
      </div>

      <FormField id="organization" label={t('fields.organization')} error={errors.organization}>
        <InputText id="organization" {...bind('organization')} placeholder={t('common:state.optional')} className="w-full" />
      </FormField>

      <FormField id="password" label={t('fields.password')} required error={errors.password}>
        <Password
          inputId="password"
          {...bind('password')}
          toggleMask
          footer={<PasswordFooter />}
          promptLabel={t('register.strength.prompt')}
          weakLabel={t('register.strength.weak')}
          mediumLabel={t('register.strength.medium')}
          strongLabel={t('register.strength.strong')}
          autoComplete="new-password"
          className="w-full"
          inputClassName={`w-full ${invalid('password')}`}
        />
      </FormField>

      <FormField id="confirmPassword" label={t('fields.confirmPassword')} required error={errors.confirmPassword}>
        <Password
          inputId="confirmPassword"
          {...bind('confirmPassword')}
          feedback={false}
          toggleMask
          autoComplete="new-password"
          className="w-full"
          inputClassName={`w-full ${invalid('confirmPassword')}`}
        />
      </FormField>

      <div className="flex align-items-center gap-2 mb-1">
        <Checkbox inputId="acceptTerms" checked={form.acceptTerms} onChange={(e) => set('acceptTerms', e.checked)} invalid={!!errors.acceptTerms} />
        <label htmlFor="acceptTerms" className="text-sm">
          <Trans t={t} i18nKey="register.terms" components={{ terms: <a className="text-primary" />, privacy: <a className="text-primary" /> }} />
        </label>
      </div>
      {errors.acceptTerms && <small className="p-error block mb-2">{fieldErrorText(errors.acceptTerms, t)}</small>}

      <Button type="submit" label={t('register.submit')} icon="pi pi-user-plus" className="w-full mt-3" loading={loading} />
    </form>
  );
}
