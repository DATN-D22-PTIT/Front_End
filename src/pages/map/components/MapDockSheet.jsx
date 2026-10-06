import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Sidebar } from 'primereact/sidebar';
import { levelTone } from '../utils/advisory';

/**
 * Màn hẹp: nút mở các bảng (Cảnh báo, Địa điểm của tôi) cạnh ô tìm kiếm, nội dung mở dạng bảng trượt từ dưới lên có lớp
 * phủ (không đè cố định lên bản đồ, nên nhãn chủ quyền không bị che khi xem bản đồ).
 * panels: [{ key, icon, title, count, level, content }]; active: key bảng đang mở hoặc null.
 */
export default function MapDockSheet({ panels, active, onOpen, onClose }) {
  const { t } = useTranslation('map');
  const current = panels.find((p) => p.key === active) || null;
  // Giữ nội dung bảng vừa đóng trong lúc chạy hiệu ứng trượt xuống.
  const lastRef = useRef(null);
  if (current) lastRef.current = current;
  const shown = current || lastRef.current;

  return (
    <>
      <div className="map-float map-dock-toggles">
        {panels.map((p) => {
          const tone = p.level ? levelTone(p.level) : null;
          return (
            <button
              key={p.key}
              type="button"
              className="map-ctrl map-dock-toggle"
              aria-label={p.count > 0 ? t('dock.openWithCount', { title: p.title, count: p.count }) : p.title}
              aria-haspopup="dialog"
              aria-expanded={active === p.key}
              title={p.title}
              onClick={() => onOpen(p.key)}
            >
              <i className={`${p.icon} ${tone ? `adv-text--${tone}` : ''}`} aria-hidden="true" />
              {p.count > 0 && <span className={`map-dock-toggle__count ${tone ? `adv-bg--${tone}` : ''}`}>{p.count}</span>}
            </button>
          );
        })}
      </div>
      <Sidebar
        visible={Boolean(current)}
        position="bottom"
        onHide={onClose}
        className="map-sheet"
        blockScroll
        header={
          shown && (
            <span className="map-sheet__title">
              <i className={shown.icon} aria-hidden="true" />
              {shown.title}
            </span>
          )
        }
      >
        {shown?.content}
      </Sidebar>
    </>
  );
}
