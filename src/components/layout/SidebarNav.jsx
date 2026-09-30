import { NavLink } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { NAV_ITEMS, canAccess } from '@/constants/navigation';
import { ROUTES } from '@/constants/routes';
import AppLogo from '@/components/common/AppLogo';

/** Menu trái. Mục chưa có quyền vẫn hiện (kèm ổ khóa) để người dùng biết hệ thống có gì. */
export default function SidebarNav({ onNavigate, className = '' }) {
  const { user } = useAuth();

  return (
    <nav className={`sidebar ${className}`} aria-label="Menu chính">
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
            title={allowed ? undefined : 'Cần đăng nhập hoặc quyền phù hợp'}
          >
            <i className={item.icon} />
            <span>{item.label}</span>
            {!allowed && <i className="pi pi-lock nav-item__lock" />}
          </NavLink>
        );
      })}

      <div className="sidebar__footer">
        Bản đồ: thời tiết thực từ Open-Meteo.
        <br />
        Dự báo, mô phỏng: dữ liệu minh họa.
        <br />
        Ranh giới: 34 tỉnh, 3.321 xã (2025).
      </div>
    </nav>
  );
}
