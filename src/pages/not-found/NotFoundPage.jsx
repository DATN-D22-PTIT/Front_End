import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Button } from 'primereact/button';
import { ROUTES } from '@/constants/routes';

export default function NotFoundPage() {
  const { t } = useTranslation('errors');
  const navigate = useNavigate();
  return (
    <div className="flex flex-column align-items-center justify-content-center gap-3 text-center p-4 min-h-screen">
      <span className="not-found__icon">🌫️</span>
      <h1 className="m-0 text-6xl text-900">404</h1>
      <p className="m-0 text-600 text-xl">{t('notFound.message')}</p>
      <Button label={t('notFound.home')} icon="pi pi-home" onClick={() => navigate(ROUTES.MAP)} />
    </div>
  );
}
