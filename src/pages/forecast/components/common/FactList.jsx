import WindArrow from './WindArrow';
import './FactList.css';

/**
 * Danh sách chỉ số dạng dòng "tên - giá trị" (dòng phụ như mức, hướng nằm dưới giá trị). Dùng trong nhóm chỉ số
 * (MetricGroups) và các thẻ Mặt trời & Mặt trăng, Biển, Nông nghiệp.
 *
 * @param items [{ key, label, value, sub?, color?, arrow?, icon?, title? }]
 *              - color: màu chấm mức (token CSS); arrow: hướng kiểu khí tượng (độ) để vẽ mũi tên; icon: class PrimeIcons
 *                trước tên; title: chú thích khi rê chuột
 *              - onSelect (tùy chọn): bấm cả dòng để chọn chỉ số (vd. mở biểu đồ); active: dòng đang chọn
 */
export default function FactList({ items }) {
  return (
    <dl className="fact-list">
      {items.map((item) => (
        <div
          key={item.key}
          className={`fact-list__row ${item.onSelect ? 'is-selectable' : ''} ${item.active ? 'is-active' : ''}`}
          title={item.title}
        >
          <dt className="fact-list__label">
            {item.icon && <i className={item.icon} />}
            {item.onSelect ? (
              <button type="button" className="fact-list__pick" aria-pressed={Boolean(item.active)} onClick={item.onSelect}>
                {item.label}&nbsp;<i className="pi pi-chart-line" />
              </button>
            ) : item.label}
          </dt>
          <dd className="fact-list__value">
            <b className="tabular row gap-6px">
              {item.color && <span className="level-dot" style={{ '--level-color': item.color }} />}
              {item.value}
              {item.arrow != null && <WindArrow degrees={item.arrow} />}
            </b>
            {item.sub && <span className="fact-list__sub">{item.sub}</span>}
          </dd>
        </div>
      ))}
    </dl>
  );
}
