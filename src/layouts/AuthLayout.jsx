import { Link, Outlet } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ROUTES } from '@/constants/routes';
import { useTheme } from '@/hooks/useTheme';
import AppLogo from '@/components/ui/AppLogo';
import ThemeSwitcher from '@/components/layout/ThemeSwitcher';
import LanguageSwitcher from '@/components/layout/LanguageSwitcher';
import './AuthLayout.css';

/** Bố cục trang đăng nhập / đăng ký. Nửa trái đổi màu theo pha bầu trời. */
export default function AuthLayout() {
  const { t } = useTranslation('auth');
  const { phase } = useTheme();

  return (
    <div className="auth-layout">
      <aside className="auth-hero sky-card">
        <Link to={ROUTES.MAP} className="no-underline">
          <AppLogo light />
        </Link>
        <div>
          <div className="auth-hero__greet">{t(`layout.greeting.${phase}`)} 👋</div>
          <h1 className="auth-hero__title">
            {t('layout.titleLine1')}
            <br />
            {t('layout.titleLine2')}
          </h1>
          <p className="auth-hero__text">
            {t('layout.text')}
          </p>
        </div>
        <div className="auth-hero__features">
          <span><i className="pi pi-map" /> {t('layout.features.map')}</span>
          <span><i className="pi pi-chart-line" /> {t('layout.features.ai')}</span>
          <span><i className="pi pi-sliders-h" /> {t('layout.features.whatIf')}</span>
        </div>
      </aside>
      <section className="auth-panel">
        <div className="auth-panel__top">
          <Link to={ROUTES.MAP} className="row gap-6px muted no-underline text-13">
            <i className="pi pi-arrow-left" /> {t('layout.backToMap')}
          </Link>
          <div className="row gap-6px">
            <LanguageSwitcher />
            <ThemeSwitcher />
          </div>
        </div>
        <Outlet />
      </section>
    </div>
  );
}
