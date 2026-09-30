export default function PageHeader({ title, subtitle, badge, actions }) {
  return (
    <div className="page-header">
      <div>
        <div className="row gap-10">
          <h1>{title}</h1>
          {badge}
        </div>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {actions && <div className="row gap-10">{actions}</div>}
    </div>
  );
}
