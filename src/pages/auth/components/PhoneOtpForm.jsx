import { useState } from 'react';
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
import { isPhone } from '@/utils/validators';
import { getErrorMessage } from '@/utils/apiError';

const OTP_LENGTH = 6;

/**
 * Đăng nhập bằng số điện thoại: B1 nhập SĐT -> nhận OTP qua SMS, B2 nhập mã OTP.
 * SĐT chưa có tài khoản sẽ được tự động đăng ký.
 */
export default function PhoneOtpForm({ onSuccess }) {
  const { loginWithOtp } = useAuth();
  const toast = useToast();
  const countdown = useCountdown();

  const [step, setStep] = useState('phone');
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [fullName, setFullName] = useState('');
  const [otpInfo, setOtpInfo] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const sendOtp = async (e) => {
    e?.preventDefault();
    if (!isPhone(phone)) {
      setError('Số điện thoại không hợp lệ (vd: 0987654321)');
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
      toast.success(`Đã gửi mã OTP tới ${info.phone}`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const verifyOtp = async (e) => {
    e.preventDefault();
    if (code.length !== OTP_LENGTH) {
      setError(`Vui lòng nhập đủ ${OTP_LENGTH} số`);
      return;
    }
    setError('');
    setLoading(true);
    try {
      const user = await loginWithOtp(phone.trim(), code, fullName.trim() || undefined);
      toast.success(`Xin chào ${user.fullName}!`);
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
        <FormField id="phone" label="Số điện thoại" error={error} hint="Chúng tôi sẽ gửi mã xác thực qua SMS">
          <IconField iconPosition="left">
            <InputIcon className="pi pi-phone" />
            <InputText
              id="phone"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="09xxxxxxxx"
              inputMode="tel"
              autoComplete="tel"
              className={`w-full ${error ? 'p-invalid' : ''}`}
            />
          </IconField>
        </FormField>
        <Button type="submit" label="Gửi mã OTP" icon="pi pi-send" className="w-full" loading={loading} />
      </form>
    );
  }

  return (
    <form onSubmit={verifyOtp} noValidate>
      <p className="mt-0 text-700">
        Nhập mã gồm {OTP_LENGTH} số đã gửi tới <b>{otpInfo?.phone}</b>
        <Button type="button" link label="Đổi số" className="p-0 ml-2 text-sm" onClick={() => setStep('phone')} />
      </p>

      {otpInfo?.devOtp && (
        <Message
          severity="info"
          className="w-full justify-content-start mb-3"
          text={`Chế độ dev (SMS in ra log backend) — mã OTP: ${otpInfo.devOtp}`}
        />
      )}

      <div className="flex justify-content-center mb-2">
        <InputOtp value={code} onChange={(e) => setCode(e.value || '')} length={OTP_LENGTH} integerOnly />
      </div>
      {error && <small className="p-error block text-center mb-2">{error}</small>}

      {otpInfo && !otpInfo.registered && (
        <FormField id="fullName" label="Họ tên" hint="Số điện thoại chưa có tài khoản, hệ thống sẽ tự tạo mới">
          <InputText
            id="fullName"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Nguyễn Văn A"
            className="w-full"
          />
        </FormField>
      )}

      <Button type="submit" label="Xác nhận" icon="pi pi-check" className="w-full mt-2" loading={loading} />

      <div className="text-center mt-3 text-sm">
        {countdown.running ? (
          <span className="text-500">Gửi lại mã sau {countdown.seconds}s</span>
        ) : (
          <Button type="button" link label="Gửi lại mã OTP" className="p-0 text-sm" onClick={sendOtp} disabled={loading} />
        )}
      </div>
    </form>
  );
}
