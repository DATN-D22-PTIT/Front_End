import FactList from './FactList';
import './MetricGroups.css';

/**
 * Các nhóm chỉ số dạng thẻ (dùng cho "Chi tiết giờ" và chi tiết một ngày ở bảng 7 ngày): mỗi nhóm một khung có tiêu đề,
 * bên trong là danh sách dòng "tên - giá trị" (FactList).
 *
 * @param groups [{ key, title, icon, items: [{ key, label, value, sub?, color?, arrow?, title? }] }]
 *               - nhóm không còn chỉ số nào thì không hiện
 */
export default function MetricGroups({ groups }) {
  return (
    <div className="metric-groups">
      {groups
        .filter((g) => g.items.length)
        .map((g) => (
          <section key={g.key} className="metric-group" aria-label={g.title}>
            <h4 className="metric-group__title">
              {g.icon && <i className={g.icon} />}
              {g.title}
            </h4>
            <FactList items={g.items} />
          </section>
        ))}
    </div>
  );
}
