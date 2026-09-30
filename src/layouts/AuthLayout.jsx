import { Link, Outlet } from 'react-router-dom';
import { ROUTES } from '@/constants/routes';
import { useTheme } from '@/hooks/useTheme';
import AppLogo from '@/components/ui/AppLogo';
import ThemeSwitcher from '@/components/layout/ThemeSwitcher';
import './AuthLayout.css';

const GREETING = {
  dawn: 'Chào buổi sáng',
  day: 'Chào bạn',
  sunset: 'Chào buổi chiều',
  dusk: 'Chào buổi tối',
  night: 'Chào buổi tối',
};

/** Bố cục trang đăng nhập / đăng ký. Nửa trái đổi màu theo pha bầu trời. */
export default function AuthLayout() {
  const { phase } = useTheme();

  return (
    <div className="auth-layout">
      <aside className="auth-hero sky-card">
        <Link to={ROUTES.MAP} className="no-underline">
          <AppLogo light />
        </Link>
        <div>
          <div className="auth-hero__greet">{GREETING[phase]} 👋</div>
          <h1 className="auth-hero__title">
            Bản sao số thời tiết
            <br />
            Việt Nam bằng AI
          </h1>
          <p className="auth-hero__text">
            Theo dõi thời tiết 34 tỉnh, thành theo thời gian thực, dự báo theo giờ và 10 ngày, mô phỏng kịch bản khí tượng
            what-if.
          </p>
        </div>
        <div className="auth-hero__features">
          <span><i className="pi pi-map" /> Bản đồ thời gian thực</span>
          <span><i className="pi pi-chart-line" /> Dự báo bằng AI</span>
          <span><i className="pi pi-sliders-h" /> Mô phỏng what-if</span>
        </div>
      </aside>
      <section className="auth-panel">
        <div className="auth-panel__top">
          <Link to={ROUTES.MAP} className="row gap-6px muted no-underline" style={{ fontSize: 13 }}>
            <i className="pi pi-arrow-left" /> Về bản đồ
          </Link>
          <ThemeSwitcher />
        </div>
        <Outlet />
      </section>
    </div>
  );
}
