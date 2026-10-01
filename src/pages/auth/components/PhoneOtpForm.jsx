import { useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import { InputText } from 'primereact/inputtext';
import { InputOtp } from 'primereact/inputotp';
import { Button } from 'primereact/button';
import { Message } from 'primereact/message';
import { IconField } from 'primereact/iconfield';
import { InputIcon } from 'primereact/inputicon';
import FormField from '@/components/ui/FormField';
import { authApi } from '@/services/authApi';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import { useCountdown } from '@/hooks/useCountdown';
import { fieldErrorText, isPhone, validationError } from '@/utils/validators';
import { getErrorMessage } from '@/utils/apiError';

const OTP_LENGTH = 6;

/**
 * Đăng nhập bằng số điện thoại: B1 nhập SĐT -> nhận OTP qua SMS, B2 nhập mã OTP.
 * SĐT chưa có tài khoản sẽ được tự động đăng ký.
 */
export default function PhoneOtpForm({ onSuccess }) {
  const { t } = useTranslation('auth');
  const { loginWithOtp } = useAuth();
  const toast = useToast();
  const countdown = useCountdown();

  const [step, setStep] = useState('phone');
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [fullName, setFullName] = useState('');
  const [otpInfo, setOtpInfo] = useState(null);
  // Lỗi validate lưu khóa i18n (dịch lúc render); lỗi backend là chuỗi đã dịch.
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const sendOtp = async (e) => {
    e?.preventDefault();
    if (!isPhone(phone)) {
      setError(validationError('phoneInvalidExample'));
      return;
    }
    setError('');
    setLoading(true);
    try {
      const info = await authApi.sendOtp(phone.trim());
      setOtpInfo(info);
      setCode('');
      setStep('otp');
      countdown.start(info.resendAfter);
      toast.success(t('otp.sent', { phone: info.phone }));
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const verifyOtp = async (e) => {
    e.preventDefault();
    if (code.length !== OTP_LENGTH) {
      setError(validationError('otpLength', { count: OTP_LENGTH }));
      return;
    }
    setError('');
    setLoading(true);
    try {
      const user = await loginWithOtp(phone.trim(), code, fullName.trim() || undefined);
      toast.success(t('otp.hello', { name: user.fullName }));
      onSuccess?.(user);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  if (step === 'phone') {
    return (
      <form onSubmit={sendOtp} noValidate>
        <FormField id="phone" label={t('fields.phone')} error={error} hint={t('otp.phoneHint')}>
          <IconField iconPosition="left">
            <InputIcon className="pi pi-phone" />
            <InputText
              id="phone"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder={t('fields.phonePlaceholder')}
              inputMode="tel"
              autoComplete="tel"
              className={`w-full ${error ? 'p-invalid' : ''}`}
            />
          </IconField>
        </FormField>
        <Button type="submit" label={t('otp.send')} icon="pi pi-send" className="w-full" loading={loading} />
      </form>
    );
  }

  return (
    <form onSubmit={verifyOtp} noValidate>
      <p className="mt-0 text-700">
        <Trans t={t} i18nKey="otp.enterCode" values={{ count: OTP_LENGTH, phone: otpInfo?.phone }} components={{ b: <b /> }} />
        <Button type="button" link label={t('otp.changePhone')} className="p-0 ml-2 text-sm" onClick={() => setStep('phone')} />
      </p>

      {otpInfo?.devOtp && (
        <Message
          severity="info"
          className="w-full justify-content-start mb-3"
          text={t('otp.devCode', { code: otpInfo.devOtp })}
        />
      )}

      <div className="flex justify-content-center mb-2">
        <InputOtp value={code} onChange={(e) => setCode(e.value || '')} length={OTP_LENGTH} integerOnly />
      </div>
      {error && <small className="p-error block text-center mb-2">{fieldErrorText(error, t)}</small>}

      {otpInfo && !otpInfo.registered && (
        <FormField id="fullName" label={t('fields.fullNameShort')} hint={t('otp.newAccountHint')}>
          <InputText
            id="fullName"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder={t('fields.fullNamePlaceholder')}
            className="w-full"
          />
        </FormField>
      )}

      <Button type="submit" label={t('common:actions.confirm')} icon="pi pi-check" className="w-full mt-2" loading={loading} />

      <div className="text-center mt-3 text-sm">
        {countdown.running ? (
          <span className="text-500">{t('otp.resendIn', { count: countdown.seconds })}</span>
        ) : (
          <Button type="button" link label={t('otp.resend')} className="p-0 text-sm" onClick={sendOtp} disabled={loading} />
        )}
      </div>
    </form>
  );
}
