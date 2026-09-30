import { useState } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { Button } from 'primereact/button';
import { useAuth } from '@/hooks/useAuth';
import { ROUTES } from '@/constants/routes';
import { ROLE_LABELS } from '@/constants/navigation';
import PageLoader from '@/components/common/PageLoader';

const DEMO_KEY = 'wf_demo_access';
const demoEnabled = () => {
  try {
    return import.meta.env.DEV && sessionStorage.getItem(DEMO_KEY) === '1';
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
  const { user, isAuthenticated, initializing } = useAuth();
  const location = useLocation();
  const [demo, setDemo] = useState(demoEnabled);

  if (initializing) return <PageLoader />;
  if (!isAuthenticated) return <Navigate to={ROUTES.LOGIN} replace state={{ from: location.pathname }} />;
  if (!roles || roles.some((r) => user.roles.includes(r))) return <Outlet />;

  const needed = roles.map((r) => ROLE_LABELS[r]).join(' hoặc ');

  if (demo) {
    return (
      <>
        <div className="demo-banner">
          <span>
            <i className="pi pi-eye mr-2" />
            Chế độ xem demo: tài khoản của bạn chưa có quyền {needed}. Dữ liệu trên trang là dữ liệu giả lập.
          </span>
          <Button
            label="Thoát demo"
            size="small"
            text
            onClick={() => {
              sessionStorage.removeItem(DEMO_KEY);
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
      <div className="panel empty" style={{ maxWidth: 560, margin: '48px auto' }}>
        <i className="pi pi-lock" />
        <h2 style={{ margin: '4px 0 8px', fontSize: 20 }}>Bạn chưa có quyền truy cập</h2>
        <p className="muted" style={{ margin: 0 }}>
          Chức năng này dành cho <b>{needed}</b>. Liên hệ quản trị viên để được cấp quyền.
        </p>
        {import.meta.env.DEV && (
          <Button
            label="Xem giao diện demo"
            icon="pi pi-eye"
            outlined
            className="mt-4"
            onClick={() => {
              sessionStorage.setItem(DEMO_KEY, '1');
              setDemo(true);
            }}
          />
        )}
      </div>
    </div>
  );
}
