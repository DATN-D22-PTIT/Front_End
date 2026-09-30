/** Thanh tab gạch chân như mockup. tabs: [{ key, label, icon? }] */
export default function UnderlineTabs({ tabs, value, onChange }) {
  return (
    <div className="u-tabs" role="tablist">
      {tabs.map((t) => (
        <button
          key={t.key}
          type="button"
          role="tab"
          aria-selected={value === t.key}
          className={`u-tab ${value === t.key ? 'active' : ''}`}
          onClick={() => onChange(t.key)}
        >
          {t.icon && <i className={`${t.icon} mr-2`} />}
          {t.label}
        </button>
      ))}
    </div>
  );
}
