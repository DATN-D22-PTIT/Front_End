import { Suspense, lazy } from 'react';
import { Route, Routes } from 'react-router-dom';
import { ROUTES } from '@/constants/routes';
import AppLayout from '@/layouts/AppLayout';
import AuthLayout from '@/layouts/AuthLayout';
import RequireAccess from '@/router/RequireAccess';
import GuestRoute from '@/router/GuestRoute';
import LoginPage from '@/pages/auth/LoginPage';
import RegisterPage from '@/pages/auth/RegisterPage';
import OAuth2CallbackPage from '@/pages/auth/OAuth2CallbackPage';
import NotFoundPage from '@/pages/not-found/NotFoundPage';
import PageLoader from '@/components/ui/PageLoader';

// Tách mỗi trang thành file JS riêng, chỉ tải khi mở trang đó.
const MapPage = lazy(() => import('@/pages/map/MapPage'));
const ForecastPage = lazy(() => import('@/pages/forecast/ForecastPage'));
const NewsPage = lazy(() => import('@/pages/news/NewsPage'));
const SimulationPage = lazy(() => import('@/pages/simulation/SimulationPage'));
const DataPage = lazy(() => import('@/pages/data/DataPage'));
const NotificationsPage = lazy(() => import('@/pages/notifications/NotificationsPage'));
const AccountPage = lazy(() => import('@/pages/account/AccountPage'));
const AdminPage = lazy(() => import('@/pages/admin/AdminPage'));

export default function AppRouter() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route element={<AppLayout />}>
          {/* Khách xem được bản đồ và dự báo */}
          <Route path={ROUTES.MAP} element={<MapPage />} />
          <Route path={ROUTES.FORECAST} element={<ForecastPage />} />
          <Route path={ROUTES.NEWS} element={<NewsPage />} />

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
