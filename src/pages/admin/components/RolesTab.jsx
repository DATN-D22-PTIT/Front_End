import { PERMISSIONS } from '@/mocks/systemData';

const ROLES = [
  { key: 'GUEST', label: 'Khách' },
  { key: 'USER', label: 'Người dùng' },
  { key: 'RESEARCHER', label: 'Nhà nghiên cứu' },
  { key: 'ADMIN', label: 'Quản trị viên' },
];

/** Ma trận vai trò - quyền theo tài liệu phân tích (mục Actor). */
export default function RolesTab() {
  const groups = [...new Set(PERMISSIONS.map((p) => p.group))];

  return (
    <div className="panel">
      <div className="panel__header">
        <h3 className="panel__title">Vai trò & Quyền</h3>
        <span className="faint" style={{ fontSize: 12.5 }}>Quyền được cấp theo vai trò, vai trò cao hơn có toàn bộ quyền của vai trò thấp hơn.</span>
      </div>
      <div className="perm-table">
        <div className="perm-row perm-row--head">
          <span>Quyền</span>
          {ROLES.map((r) => (
            <span key={r.key}>{r.label}</span>
          ))}
        </div>
        {groups.map((g) => (
          <div key={g}>
            <div className="perm-group">{g}</div>
            {PERMISSIONS.filter((p) => p.group === g).map((p) => (
              <div key={p.key} className="perm-row">
                <span>{p.label}</span>
                {ROLES.map((r) => (
                  <span key={r.key} aria-label={p.roles.includes(r.key) ? 'Có quyền' : 'Không có quyền'}>
                    {p.roles.includes(r.key) ? <i className="pi pi-check-circle tone-text-success" /> : <i className="pi pi-minus faint" />}
                  </span>
                ))}
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
