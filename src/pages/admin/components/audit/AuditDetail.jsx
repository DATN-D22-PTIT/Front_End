import { useTranslation } from 'react-i18next';

const pretty = (v) => (v == null ? '-' : typeof v === 'object' ? JSON.stringify(v, null, 2) : String(v));

/**
 * Phần mở rộng của một dòng nhật ký: dữ liệu trước / sau thao tác, mã đối tượng, mã lỗi (khi thất bại) và trình duyệt
 * (User-Agent).
 */
export default function AuditDetail({ log }) {
  const { t } = useTranslation('admin');
  const facts = [
    { key: 'targetId', value: log.targetId },
    { key: 'errorCode', value: log.errorCode },
    { key: 'userAgent', value: log.userAgent },
  ].filter((f) => f.value);

  return (
    <div className="admin-audit-detail">
      <div className="admin-audit-detail__grid">
        <div className="stack gap-6px min-w-0">
          <span className="field-label">{t('audit.detail.before')}</span>
          <pre className="admin-audit-detail__json">{pretty(log.before)}</pre>
        </div>
        <div className="stack gap-6px min-w-0">
          <span className="field-label">{t('audit.detail.after')}</span>
          <pre className="admin-audit-detail__json">{pretty(log.after)}</pre>
        </div>
      </div>
      {facts.map((f) => (
        <div key={f.key} className="stack gap-6px">
          <span className="field-label">{t(`audit.detail.${f.key}`)}</span>
          <span className="faint text-12-5 admin-audit-detail__text">{f.value}</span>
        </div>
      ))}
    </div>
  );
}
