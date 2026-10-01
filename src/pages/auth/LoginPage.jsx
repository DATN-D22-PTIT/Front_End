import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { TabView, TabPanel } from 'primereact/tabview';
import { ROUTES } from '@/constants/routes';
import PasswordLoginForm from './components/PasswordLoginForm';
import PhoneOtpForm from './components/PhoneOtpForm';
import SocialLoginButtons from './components/SocialLoginButtons';
import AuthDivider from './components/AuthDivider';

export default function LoginPage() {
  const { t } = useTranslation('auth');
  const navigate = useNavigate();
  const location = useLocation();
  const goNext = () => navigate(location.state?.from || ROUTES.MAP, { replace: true });

  return (
    <div className="auth-card">
      <h2 className="text-3xl font-bold text-900 m-0">{t('login.title')}</h2>
      <p className="text-600 mt-2 mb-4">
        {t('login.noAccount')}{' '}
        <Link to={ROUTES.REGISTER} className="text-primary font-medium no-underline">
          {t('login.registerNow')}
        </Link>
      </p>

      <SocialLoginButtons />
      <AuthDivider text={t('divider.orLoginWith')} />

      <TabView className="auth-tabs">
        <TabPanel header={t('login.tabPassword')} leftIcon="pi pi-key mr-2">
          <PasswordLoginForm onSuccess={goNext} />
        </TabPanel>
        <TabPanel header={t('login.tabOtp')} leftIcon="pi pi-mobile mr-2">
          <PhoneOtpForm onSuccess={goNext} />
        </TabPanel>
      </TabView>
    </div>
  );
}
