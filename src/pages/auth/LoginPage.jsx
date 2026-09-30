import { Link, useLocation, useNavigate } from 'react-router-dom';
import { TabView, TabPanel } from 'primereact/tabview';
import { ROUTES } from '@/constants/routes';
import PasswordLoginForm from '@/pages/auth/components/PasswordLoginForm';
import PhoneOtpForm from '@/pages/auth/components/PhoneOtpForm';
import SocialLoginButtons from '@/pages/auth/components/SocialLoginButtons';
import AuthDivider from '@/pages/auth/components/AuthDivider';

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const goNext = () => navigate(location.state?.from || ROUTES.MAP, { replace: true });

  return (
    <div className="auth-card">
      <h2 className="text-3xl font-bold text-900 m-0">Đăng nhập</h2>
      <p className="text-600 mt-2 mb-4">
        Chưa có tài khoản?{' '}
        <Link to={ROUTES.REGISTER} className="text-primary font-medium no-underline">
          Đăng ký ngay
        </Link>
      </p>

      <SocialLoginButtons />
      <AuthDivider text="hoặc đăng nhập bằng" />

      <TabView className="auth-tabs">
        <TabPanel header="Mật khẩu" leftIcon="pi pi-key mr-2">
          <PasswordLoginForm onSuccess={goNext} />
        </TabPanel>
        <TabPanel header="SĐT (OTP)" leftIcon="pi pi-mobile mr-2">
          <PhoneOtpForm onSuccess={goNext} />
        </TabPanel>
      </TabView>
    </div>
  );
}
