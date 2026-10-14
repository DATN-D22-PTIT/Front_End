import { Sidebar } from 'primereact/sidebar';
import MapSideTabs from './MapSideTabs';

const ID = 'map-sheet';

/**
 * Màn hẹp: bảng "Cảnh báo | Địa điểm của tôi" trượt từ dưới lên có lớp phủ (không đè cố định lên bản đồ, nên nhãn chủ
 * quyền không bị che khi xem bản đồ). Nút mở nằm trên thanh công cụ góc phải trên của trang.
 * Luôn giữ Sidebar (đóng / mở có hiệu ứng); không còn thẻ nào (vừa tắt cảnh báo, chưa có Địa điểm của tôi) thì bảng rỗng
 * và đóng.
 *
 * @param tabs  [{ key, icon, label, count, level, content }] (như MapSidePanel), có thể rỗng
 */
export default function MapDockSheet({ visible, onHide, tabs, active, onChange }) {
  const current = tabs.find((tab) => tab.key === active) || tabs[0] || null;
  return (
    <Sidebar
      visible={Boolean(visible && current)}
      position="bottom"
      onHide={onHide}
      className="map-sheet map-sheet--tabs"
      blockScroll
      header={current && <MapSideTabs tabs={tabs} active={current.key} onChange={onChange} idPrefix={ID} />}
    >
      {current && (
        <div id={`${ID}-panel`} role="tabpanel" aria-labelledby={`${ID}-tab-${current.key}`}>
          {current.content}
        </div>
      )}
    </Sidebar>
  );
}
