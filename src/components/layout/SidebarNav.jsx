import { NavLink } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/hooks/useAuth';
import { NAV_ITEMS, canAccess } from '@/constants/navigation';
import { ROUTES } from '@/constants/routes';
import AppLogo from '@/components/ui/AppLogo';

/** Menu trái. Mục chưa có quyền vẫn hiện (kèm ổ khóa) để người dùng biết hệ thống có gì. */
export default function SidebarNav({ onNavigate, className = '' }) {
  const { t } = useTranslation('layout');
  const { user } = useAuth();

  return (
    <nav className={`sidebar ${className}`} aria-label={t('sidebar.ariaLabel')}>
      <div className="sidebar__brand">
        <AppLogo />
      </div>

      {NAV_ITEMS.map((item) => {
        const allowed = canAccess(item, user);
        return (
          <NavLink
            key={item.key}
            to={item.to}
            end={item.to === ROUTES.MAP}
            className="nav-item"
            onClick={onNavigate}
            title={allowed ? undefined : t('sidebar.locked')}
          >
            <i className={item.icon} />
            <span>{t(item.labelKey)}</span>
            {!allowed && <i className="pi pi-lock nav-item__lock" />}
          </NavLink>
        );
      })}

      <div className="sidebar__footer">
        {t('sidebar.footer.map')}
        <br />
        {t('sidebar.footer.forecast')}
        <br />
        {t('sidebar.footer.demo')}
        <br />
        {t('sidebar.footer.boundaries')}
      </div>
    </nav>
  );
}
