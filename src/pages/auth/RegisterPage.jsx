import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ROUTES } from '@/constants/routes';
import RegisterForm from './components/RegisterForm';
import SocialLoginButtons from './components/SocialLoginButtons';
import AuthDivider from './components/AuthDivider';

export default function RegisterPage() {
  const { t } = useTranslation('auth');
  const navigate = useNavigate();

  return (
    <div className="auth-card auth-card--wide">
      <h2 className="text-3xl font-bold text-900 m-0">{t('register.title')}</h2>
      <p className="text-600 mt-2 mb-4">
        {t('register.haveAccount')}{' '}
        <Link to={ROUTES.LOGIN} className="text-primary font-medium no-underline">
          {t('register.loginLink')}
        </Link>
      </p>

      <SocialLoginButtons />
      <AuthDivider text={t('divider.orRegisterWithEmail')} />

      <RegisterForm onSuccess={() => navigate(ROUTES.MAP, { replace: true })} />
    </div>
  );
}
