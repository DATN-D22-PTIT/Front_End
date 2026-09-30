import { ProgressSpinner } from 'primereact/progressspinner';

export default function PageLoader({ message = 'Đang tải...' }) {
  return (
    <div className="flex flex-column align-items-center justify-content-center gap-3" style={{ minHeight: '60vh' }}>
      <ProgressSpinner style={{ width: 48, height: 48 }} strokeWidth="4" />
      <span className="text-600">{message}</span>
    </div>
  );
}
