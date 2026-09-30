import { useState } from 'react';
import { InputText } from 'primereact/inputtext';
import { Password } from 'primereact/password';
import { Button } from 'primereact/button';
import { Checkbox } from 'primereact/checkbox';
import { Divider } from 'primereact/divider';
import FormField from '@/components/common/FormField';
import { validateRegister } from '@/utils/validators';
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

const passwordFooter = (
  <>
    <Divider />
    <ul className="pl-3 ml-1 mt-0 line-height-3 text-sm">
      <li>Tối thiểu 8 ký tự</li>
      <li>Có ít nhất 1 chữ cái</li>
      <li>Có ít nhất 1 chữ số</li>
    </ul>
  </>
);

export default function RegisterForm({ onSuccess }) {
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
      toast.success(`Tạo tài khoản thành công. Xin chào ${user.fullName}!`);
      onSuccess?.(user);
    } catch (err) {
      setErrors(getFieldErrors(err));
      toast.error(getErrorMessage(err, 'Đăng ký thất bại'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate>
      <FormField id="fullName" label="Họ và tên" required error={errors.fullName}>
        <InputText id="fullName" {...bind('fullName')} placeholder="Nguyễn Văn A" className={`w-full ${invalid('fullName')}`} />
      </FormField>

      <div className="grid">
        <div className="col-12 md:col-6 pb-0">
          <FormField id="email" label="Email" required error={errors.email}>
            <InputText id="email" type="email" {...bind('email')} placeholder="email@gmail.com" autoComplete="email" className={`w-full ${invalid('email')}`} />
          </FormField>
        </div>
        <div className="col-12 md:col-6 pb-0">
          <FormField id="phone" label="Số điện thoại" error={errors.phone}>
            <InputText id="phone" {...bind('phone')} placeholder="09xxxxxxxx" inputMode="tel" autoComplete="tel" className={`w-full ${invalid('phone')}`} />
          </FormField>
        </div>
      </div>

      <FormField id="organization" label="Đơn vị công tác" error={errors.organization}>
        <InputText id="organization" {...bind('organization')} placeholder="Không bắt buộc" className="w-full" />
      </FormField>

      <FormField id="password" label="Mật khẩu" required error={errors.password}>
        <Password
          inputId="password"
          {...bind('password')}
          toggleMask
          footer={passwordFooter}
          promptLabel="Nhập mật khẩu"
          weakLabel="Yếu"
          mediumLabel="Trung bình"
          strongLabel="Mạnh"
          autoComplete="new-password"
          className="w-full"
          inputClassName={`w-full ${invalid('password')}`}
        />
      </FormField>

      <FormField id="confirmPassword" label="Nhập lại mật khẩu" required error={errors.confirmPassword}>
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
          Tôi đồng ý với <a className="text-primary">Điều khoản sử dụng</a> và <a className="text-primary">Chính sách bảo mật</a>
        </label>
      </div>
      {errors.acceptTerms && <small className="p-error block mb-2">{errors.acceptTerms}</small>}

      <Button type="submit" label="Tạo tài khoản" icon="pi pi-user-plus" className="w-full mt-3" loading={loading} />
    </form>
  );
}
