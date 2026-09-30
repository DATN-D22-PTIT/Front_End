import { useNavigate } from 'react-router-dom';
import { Button } from 'primereact/button';
import { ROUTES } from '@/constants/routes';

export default function NotFoundPage() {
  const navigate = useNavigate();
  return (
    <div className="flex flex-column align-items-center justify-content-center gap-3 text-center p-4" style={{ minHeight: '100vh' }}>
      <span style={{ fontSize: '5rem' }}>🌫️</span>
      <h1 className="m-0 text-6xl text-900">404</h1>
      <p className="m-0 text-600 text-xl">Trang bạn tìm không tồn tại</p>
      <Button label="Về trang chủ" icon="pi pi-home" onClick={() => navigate(ROUTES.MAP)} />
    </div>
  );
}
