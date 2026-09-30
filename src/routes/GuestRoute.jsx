import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { ROUTES } from '@/constants/routes';
import PageLoader from '@/components/common/PageLoader';

/** Trang chỉ dành cho khách (login/register). Đã đăng nhập thì về trang chủ. */
export default function GuestRoute() {
  const { isAuthenticated, initializing } = useAuth();

  if (initializing) return <PageLoader />;
  if (isAuthenticated) return <Navigate to={ROUTES.MAP} replace />;
  return <Outlet />;
}
