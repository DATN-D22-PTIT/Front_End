import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ROUTES } from '@/constants/routes';

/** Lời nhắc đăng nhập kèm liên kết tới trang đăng nhập (đăng nhập xong quay lại Bản đồ). Dùng trong toast và bảng. */
export default function LoginHint({ text }) {
  const { t } = useTranslation('map');
  return (
    <span className="login-hint">
      {text}{' '}
      <Link to={ROUTES.LOGIN} state={{ from: ROUTES.MAP }} className="login-hint__link">
        {t('favorites.loginLink')}
      </Link>
    </span>
  );
}
