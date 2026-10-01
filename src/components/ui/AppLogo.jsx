import { useTranslation } from 'react-i18next';
import BrandMark from '@/components/ui/BrandMark';

/** Logo đầy đủ: dùng ở sidebar và trang đăng nhập. */
export default function AppLogo({ light = false }) {
  const { t } = useTranslation();
  return (
    <span className={`row gap-10 ${light ? 'app-logo--light' : ''}`}>
      <BrandMark />
      <span className="stack">
        <span className="sidebar__title">WeatherTwin</span>
        <span className="sidebar__subtitle">{t('appTagline')}</span>
      </span>
    </span>
  );
}
