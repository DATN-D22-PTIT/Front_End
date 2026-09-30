import { Suspense, lazy } from 'react';
import { Route, Routes } from 'react-router-dom';
import { ROUTES } from '@/constants/routes';
import AppLayout from '@/layouts/AppLayout';
import AuthLayout from '@/layouts/AuthLayout';
import RequireAccess from '@/routes/RequireAccess';
import GuestRoute from '@/routes/GuestRoute';
import LoginPage from '@/pages/LoginPage';
import RegisterPage from '@/pages/RegisterPage';
import OAuth2CallbackPage from '@/pages/OAuth2CallbackPage';
import NotFoundPage from '@/pages/NotFoundPage';
import PageLoader from '@/components/common/PageLoader';

// Tách mỗi trang thành file JS riêng, chỉ tải khi mở trang đó.
const MapPage = lazy(() => import('@/pages/MapPage'));
const ForecastPage = lazy(() => import('@/pages/ForecastPage'));
const SimulationPage = lazy(() => import('@/pages/SimulationPage'));
const DataPage = lazy(() => import('@/pages/DataPage'));
const NotificationsPage = lazy(() => import('@/pages/NotificationsPage'));
const AccountPage = lazy(() => import('@/pages/AccountPage'));
const AdminPage = lazy(() => import('@/pages/AdminPage'));

export default function AppRouter() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route element={<AppLayout />}>
          {/* Khách xem được bản đồ và dự báo */}
          <Route path={ROUTES.MAP} element={<MapPage />} />
          <Route path={ROUTES.FORECAST} element={<ForecastPage />} />

          <Route element={<RequireAccess />}>
            <Route path={ROUTES.NOTIFICATIONS} element={<NotificationsPage />} />
            <Route path={ROUTES.ACCOUNT} element={<AccountPage />} />
          </Route>
          <Route element={<RequireAccess roles={['RESEARCHER', 'ADMIN']} />}>
            <Route path={ROUTES.SIMULATION} element={<SimulationPage />} />
            <Route path={ROUTES.DATA} element={<DataPage />} />
          </Route>
          <Route element={<RequireAccess roles={['ADMIN']} />}>
            <Route path={ROUTES.ADMIN} element={<AdminPage />} />
          </Route>
        </Route>

        <Route element={<GuestRoute />}>
          <Route element={<AuthLayout />}>
            <Route path={ROUTES.LOGIN} element={<LoginPage />} />
            <Route path={ROUTES.REGISTER} element={<RegisterPage />} />
          </Route>
        </Route>

        <Route path={ROUTES.OAUTH2_CALLBACK} element={<OAuth2CallbackPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
}
