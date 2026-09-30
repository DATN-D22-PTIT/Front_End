import { useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from 'primereact/button';
import { Menu } from 'primereact/menu';
import { Tooltip } from 'primereact/tooltip';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import { ROUTES } from '@/constants/routes';
import { ROLE_LABELS, primaryRole } from '@/constants/navigation';
import UserAvatar from '@/components/common/UserAvatar';
import ThemeSwitcher from '@/components/layout/ThemeSwitcher';
import NotificationBell from '@/components/layout/NotificationBell';

export default function Topbar({ onToggleMenu }) {
  const { user, isAuthenticated, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const menuRef = useRef(null);

  const handleLogout = async () => {
    await logout();
    toast.info('Bạn đã đăng xuất');
    navigate(ROUTES.MAP);
  };

  const userMenu = [
    {
      template: () => (
        <div className="user-menu__head">
          <b>{user?.fullName}</b>
          <span className="faint">{user?.email || user?.phone}</span>
        </div>
      ),
    },
    { separator: true },
    { label: 'Tài khoản', icon: 'pi pi-user', command: () => navigate(ROUTES.ACCOUNT) },
    { label: 'Thông báo', icon: 'pi pi-bell', command: () => navigate(ROUTES.NOTIFICATIONS) },
    { separator: true },
    { label: 'Đăng xuất', icon: 'pi pi-sign-out', command: handleLogout },
  ];

  return (
    <header className="topbar">
      <div className="row gap-10">
        <button type="button" className="icon-btn lg:hidden" aria-label="Mở menu" onClick={onToggleMenu}>
          <i className="pi pi-bars" />
        </button>
        <Link to={ROUTES.MAP} className="topbar__brand">
          WeatherTwin <span>AI</span>
        </Link>
      </div>

      <div className="topbar__actions">
        <Tooltip target=".live-indicator" position="bottom" />
        <span className="icon-btn live-indicator" data-pr-tooltip="Dữ liệu cập nhật trực tuyến" role="status">
          <i className="pi pi-wifi" />
          <span className="live-dot" />
        </span>
        <ThemeSwitcher />
        {isAuthenticated && <NotificationBell />}

        {isAuthenticated ? (
          <>
            <button type="button" className="user-chip" onClick={(e) => menuRef.current.toggle(e)} aria-label="Tài khoản">
              <UserAvatar user={user} />
              <span className="stack hidden md:flex" style={{ lineHeight: 1.2, textAlign: 'left' }}>
                <span style={{ fontWeight: 600, fontSize: 13 }}>{user.fullName}</span>
                <span className="faint" style={{ fontSize: 11.5 }}>{ROLE_LABELS[primaryRole(user.roles)]}</span>
              </span>
            </button>
            <Menu model={userMenu} popup ref={menuRef} className="user-menu" />
          </>
        ) : (
          <Button label="Đăng nhập" icon="pi pi-sign-in" size="small" className="ml-2 topbar-login" aria-label="Đăng nhập" onClick={() => navigate(ROUTES.LOGIN)} />
        )}
      </div>
    </header>
  );
}
