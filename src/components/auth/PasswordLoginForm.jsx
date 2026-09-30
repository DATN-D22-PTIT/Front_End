import { useState } from 'react';
import { InputText } from 'primereact/inputtext';
import { Password } from 'primereact/password';
import { Button } from 'primereact/button';
import { IconField } from 'primereact/iconfield';
import { InputIcon } from 'primereact/inputicon';
import FormField from '@/components/common/FormField';
import { validateLogin } from '@/utils/validators';
import { getErrorMessage } from '@/utils/apiError';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';

export default function PasswordLoginForm({ onSuccess }) {
  const { login } = useAuth();
  const toast = useToast();
  const [form, setForm] = useState({ identifier: '', password: '' });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const update = (field) => (e) => {
    setForm((f) => ({ ...f, [field]: e.target.value }));
    setErrors((er) => ({ ...er, [field]: undefined }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const v = validateLogin(form);
    setErrors(v);
    if (Object.keys(v).length) return;

    setLoading(true);
    try {
      const user = await login(form.identifier.trim(), form.password);
      toast.success(`Chào mừng ${user.fullName} quay trở lại!`);
      onSuccess?.(user);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate>
      <FormField id="identifier" label="Email hoặc số điện thoại" error={errors.identifier}>
        <IconField iconPosition="left">
          <InputIcon className="pi pi-user" />
          <InputText
            id="identifier"
            value={form.identifier}
            onChange={update('identifier')}
            placeholder="email@gmail.com hoặc 09xxxxxxxx"
            autoComplete="username"
            className={`w-full ${errors.identifier ? 'p-invalid' : ''}`}
          />
        </IconField>
      </FormField>

      <FormField id="password" label="Mật khẩu" error={errors.password}>
        <Password
          inputId="password"
          value={form.password}
          onChange={update('password')}
          feedback={false}
          toggleMask
          placeholder="Nhập mật khẩu"
          autoComplete="current-password"
          className="w-full"
          inputClassName={`w-full ${errors.password ? 'p-invalid' : ''}`}
        />
      </FormField>

      <div className="flex justify-content-end mb-3">
        <a className="text-sm text-primary cursor-pointer" onClick={() => toast.info('Chức năng quên mật khẩu đang được phát triển')}>
          Quên mật khẩu?
        </a>
      </div>

      <Button type="submit" label="Đăng nhập" icon="pi pi-sign-in" className="w-full" loading={loading} />
    </form>
  );
}
