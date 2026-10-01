import { useTranslation } from 'react-i18next';
import { ProgressSpinner } from 'primereact/progressspinner';

export default function PageLoader({ message }) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-column align-items-center justify-content-center gap-3 page-loader">
      <ProgressSpinner className="page-loader__spinner" strokeWidth="4" />
      <span className="text-600">{message ?? t('state.loading')}</span>
    </div>
  );
}
