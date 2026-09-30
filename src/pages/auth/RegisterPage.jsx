import { Link, useNavigate } from 'react-router-dom';
import { ROUTES } from '@/constants/routes';
import RegisterForm from '@/pages/auth/components/RegisterForm';
import SocialLoginButtons from '@/pages/auth/components/SocialLoginButtons';
import AuthDivider from '@/pages/auth/components/AuthDivider';

export default function RegisterPage() {
  const navigate = useNavigate();

  return (
    <div className="auth-card auth-card--wide">
      <h2 className="text-3xl font-bold text-900 m-0">Tạo tài khoản</h2>
      <p className="text-600 mt-2 mb-4">
        Đã có tài khoản?{' '}
        <Link to={ROUTES.LOGIN} className="text-primary font-medium no-underline">
          Đăng nhập
        </Link>
      </p>

      <SocialLoginButtons />
      <AuthDivider text="hoặc đăng ký bằng email" />

      <RegisterForm onSuccess={() => navigate(ROUTES.MAP, { replace: true })} />
    </div>
  );
}
