import { useState, useEffect } from 'react';
import { NavLink } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Tooltip } from 'primereact/tooltip';
import { useAuth } from '@/hooks/useAuth';
import { NAV_ITEMS, canAccess } from '@/constants/navigation';
import { ROUTES } from '@/constants/routes';
import { LEGACY_STORAGE_KEYS, STORAGE_KEYS } from '@/constants/storageKeys';
import AppLogo from '@/components/ui/AppLogo';

/** Trạng thái thu gọn đã lưu; giá trị còn ở khóa cũ (wt_) được chuyển sang khóa mới một lần rồi xóa. */
function readCollapsed() {
  try {
    const legacy = localStorage.getItem(LEGACY_STORAGE_KEYS.SIDEBAR_COLLAPSED);
    if (legacy != null) {
      if (localStorage.getItem(STORAGE_KEYS.SIDEBAR_COLLAPSED) == null) {
        localStorage.setItem(STORAGE_KEYS.SIDEBAR_COLLAPSED, legacy);
      }
      localStorage.removeItem(LEGACY_STORAGE_KEYS.SIDEBAR_COLLAPSED);
    }
    return localStorage.getItem(STORAGE_KEYS.SIDEBAR_COLLAPSED) === 'true';
  } catch {
    return false;
  }
}

/** Menu trái. Mục chưa có quyền vẫn hiện (kèm ổ khóa) để người dùng biết hệ thống có gì. */
export default function SidebarNav({
  onNavigate,
  className = '',
  collapsed: controlledCollapsed,
  onToggleCollapse,
}) {
  const { t } = useTranslation('layout');
  const { user } = useAuth();

  // Kiểm tra xem có đang ở trong drawer mobile hay không
  const isMobile = Boolean(onNavigate);

  const [internalCollapsed, setInternalCollapsed] = useState(readCollapsed);

  const isControlled = controlledCollapsed !== undefined;
  const isCollapsed = isMobile ? false : (isControlled ? controlledCollapsed : internalCollapsed);

  const handleToggle = () => {
    const next = !isCollapsed;
    if (isControlled) {
      onToggleCollapse?.(next);
    } else {
      setInternalCollapsed(next);
      try {
        localStorage.setItem(STORAGE_KEYS.SIDEBAR_COLLAPSED, String(next));
      } catch {
        // ignore
      }
    }
  };

  // Kích hoạt event resize sau khi hiệu ứng mở/thu kết thúc để các biểu đồ và bản đồ thích ứng mượt mà
  useEffect(() => {
    const timer = setTimeout(() => {
      window.dispatchEvent(new Event('resize'));
    }, 300);
    return () => clearTimeout(timer);
  }, [isCollapsed]);

  const toggleTitle = isCollapsed ? t('sidebar.expand') : t('sidebar.collapse');

  return (
    <nav
      className={`sidebar ${isCollapsed ? 'sidebar--collapsed' : ''} ${className}`}
      aria-label={t('sidebar.ariaLabel')}
    >
      {/* Tooltip khi thu gọn cho các mục menu và nút toggle */}
      {isCollapsed && (
        <Tooltip
          target=".sidebar--collapsed .nav-item, .sidebar--collapsed .sidebar__toggle, .sidebar--collapsed .sidebar__brand-main"
          position="right"
          showDelay={120}
          hideDelay={50}
        />
      )}

      {!isMobile && (
        <button
          type="button"
          className="sidebar__toggle"
          onClick={handleToggle}
          aria-label={toggleTitle}
          data-pr-tooltip={toggleTitle}
          data-pr-position="right"
          title={!isCollapsed ? toggleTitle : undefined}
        >
          <i className="pi pi-chevron-left sidebar__toggle-icon" />
        </button>
      )}

      <div className="sidebar__brand">
        <div
          className="sidebar__brand-main"
          onClick={isCollapsed ? handleToggle : undefined}
          style={{ cursor: isCollapsed ? 'pointer' : 'default' }}
          data-pr-tooltip={isCollapsed ? t('sidebar.expand') : undefined}
          data-pr-position="right"
        >
          <AppLogo />
        </div>
      </div>

      <div className="sidebar__menu">
        {NAV_ITEMS.map((item) => {
          const allowed = canAccess(item, user);
          const label = t(item.labelKey);
          const tooltipText = allowed ? label : `${label} (${t('sidebar.locked')})`;

          return (
            <NavLink
              key={item.key}
              to={item.to}
              end={item.to === ROUTES.MAP}
              className="nav-item"
              onClick={onNavigate}
              data-pr-tooltip={isCollapsed ? tooltipText : undefined}
              data-pr-position="right"
              title={!isCollapsed && !allowed ? t('sidebar.locked') : undefined}
              aria-label={label}
            >
              <i className={item.icon} />
              <span className="nav-item__label">{label}</span>
              {!allowed && <i className="pi pi-lock nav-item__lock" />}
            </NavLink>
          );
        })}
      </div>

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
