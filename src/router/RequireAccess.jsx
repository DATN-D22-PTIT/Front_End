import { useState } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { Trans, useTranslation } from 'react-i18next';
import { Button } from 'primereact/button';
import { useAuth } from '@/hooks/useAuth';
import { ROUTES } from '@/constants/routes';
import { STORAGE_KEYS } from '@/constants/storageKeys';
import { roleLabelKey } from '@/constants/navigation';
import PageLoader from '@/components/ui/PageLoader';

const demoEnabled = () => {
  try {
    return import.meta.env.DEV && sessionStorage.getItem(STORAGE_KEYS.DEMO_ACCESS) === '1';
  } catch {
    return false;
  }
};

/**
 * Chặn trang theo đăng nhập / vai trò.
 * Khi chạy dev (npm run dev) có nút "Xem giao diện demo" để xem trước các màn cần quyền
 * Nhà nghiên cứu / Quản trị viên, vì tài khoản mới đăng ký chỉ có vai trò USER.
 */
export default function RequireAccess({ roles }) {
  const { t } = useTranslation('layout');
  const { user, isAuthenticated, initializing } = useAuth();
  const location = useLocation();
  const [demo, setDemo] = useState(demoEnabled);

  if (initializing) return <PageLoader />;
  if (!isAuthenticated) return <Navigate to={ROUTES.LOGIN} replace state={{ from: location.pathname }} />;
  if (!roles || roles.some((r) => user.roles.includes(r))) return <Outlet />;

  const needed = roles.map((r) => t(roleLabelKey(r))).join(t('access.or'));

  if (demo) {
    return (
      <>
        <div className="demo-banner">
          <span>
            <i className="pi pi-eye mr-2" />
            {t('access.demoBanner', { roles: needed })}
          </span>
          <Button
            label={t('access.exitDemo')}
            size="small"
            text
            onClick={() => {
              sessionStorage.removeItem(STORAGE_KEYS.DEMO_ACCESS);
              setDemo(false);
            }}
          />
        </div>
        <Outlet />
      </>
    );
  }

  return (
    <div className="page">
      <div className="panel empty access-denied">
        <i className="pi pi-lock" />
        <h2 className="access-denied__title">{t('access.deniedTitle')}</h2>
        <p className="muted m-0">
          <Trans t={t} i18nKey="access.deniedText" values={{ roles: needed }} components={{ b: <b /> }} />
        </p>
        {import.meta.env.DEV && (
          <Button
            label={t('access.viewDemo')}
            icon="pi pi-eye"
            outlined
            className="mt-4"
            onClick={() => {
              sessionStorage.setItem(STORAGE_KEYS.DEMO_ACCESS, '1');
              setDemo(true);
            }}
          />
        )}
      </div>
    </div>
  );
}
