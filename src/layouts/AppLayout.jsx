import { Suspense, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Sidebar } from 'primereact/sidebar';
import Topbar from '@/components/layout/Topbar';
import SidebarNav from '@/components/layout/SidebarNav';
import { ROUTES } from '@/constants/routes';
import PageLoader from '@/components/ui/PageLoader';
import ChatWidget from '@/components/chat/ChatWidget';

// Các trang cần toàn bộ diện tích (bản đồ) không có padding và không cuộn.
const FLUSH_ROUTES = [ROUTES.MAP];

export default function AppLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { pathname } = useLocation();
  const flush = FLUSH_ROUTES.includes(pathname);

  return (
    <div className="app-shell">
      <Topbar onToggleMenu={() => setMobileOpen(true)} />
      <div className="app-body">
        <SidebarNav className="sidebar--desktop" />
        <main className={`app-main ${flush ? 'app-main--flush' : ''}`}>
          <Suspense fallback={<PageLoader />}>
            <Outlet />
          </Suspense>
        </main>
      </div>

      <Sidebar visible={mobileOpen} onHide={() => setMobileOpen(false)} className="mobile-nav" showCloseIcon={false}>
        <SidebarNav onNavigate={() => setMobileOpen(false)} />
      </Sidebar>
      <ChatWidget />
    </div>
  );
}
