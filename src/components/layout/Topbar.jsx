import { useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Button } from 'primereact/button';
import { Menu } from 'primereact/menu';
import { Tooltip } from 'primereact/tooltip';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import { ROUTES } from '@/constants/routes';
import { primaryRole, roleLabelKey } from '@/constants/navigation';
import UserAvatar from '@/components/ui/UserAvatar';
import ThemeSwitcher from '@/components/layout/ThemeSwitcher';
import LanguageSwitcher from '@/components/layout/LanguageSwitcher';
import NotificationBell from '@/components/layout/NotificationBell';

export default function Topbar({ onToggleMenu }) {
  const { t } = useTranslation('layout');
  const { user, isAuthenticated, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const menuRef = useRef(null);

  const handleLogout = async () => {
    await logout();
    toast.info(t('topbar.loggedOut'));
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
    { label: t('nav:items.account'), icon: 'pi pi-user', command: () => navigate(ROUTES.ACCOUNT) },
    { label: t('nav:items.notifications'), icon: 'pi pi-bell', command: () => navigate(ROUTES.NOTIFICATIONS) },
    { separator: true },
    { label: t('common:actions.logout'), icon: 'pi pi-sign-out', command: handleLogout },
  ];

  return (
    <header className="topbar">
      <div className="topbar__start">
        <button type="button" className="icon-btn lg:hidden" aria-label={t('topbar.openMenu')} onClick={onToggleMenu}>
          <i className="pi pi-bars" />
        </button>
        <Link to={ROUTES.MAP} className="topbar__brand">
          WeatherTwin <span>AI</span>
        </Link>
      </div>

      {/* Màn hẹp (app.css): ẩn chỉ báo trực tuyến, thu gọn nút ngôn ngữ / giao diện / người dùng để topbar vừa 360px. */}
      <div className="topbar__actions">
        <Tooltip target=".live-indicator" position="bottom" />
        <span className="icon-btn live-indicator topbar__live" data-pr-tooltip={t('topbar.live')} role="status">
          <i className="pi pi-wifi" />
          <span className="live-dot" />
        </span>
        <LanguageSwitcher />
        <ThemeSwitcher />
        {/* Khách: chuông tự hiện gợi ý đăng nhập (NotificationBell). */}
        <NotificationBell />

        {isAuthenticated ? (
          <>
            <button type="button" className="user-chip" onClick={(e) => menuRef.current.toggle(e)} aria-label={t('topbar.account')}>
              <UserAvatar user={user} />
              <span className="stack hidden md:flex text-left user-chip__meta">
                <span className="font-semibold text-13">{user.fullName}</span>
                <span className="faint text-11-5">{t(roleLabelKey(primaryRole(user.roles)))}</span>
              </span>
            </button>
            <Menu model={userMenu} popup ref={menuRef} className="user-menu" />
          </>
        ) : (
          <Button label={t('common:actions.login')} icon="pi pi-sign-in" size="small" className="ml-2 topbar-login" aria-label={t('common:actions.login')} onClick={() => navigate(ROUTES.LOGIN)} />
        )}
      </div>
    </header>
  );
}
