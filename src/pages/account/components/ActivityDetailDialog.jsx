import { useTranslation } from 'react-i18next';
import { Dialog } from 'primereact/dialog';
import { Button } from 'primereact/button';
import Pill from '@/components/ui/Pill';
import { formatDateTime } from '@/utils/format';
import { toDate } from '@/utils/weatherCode';
import { AUDIT_RESULT } from '@/pages/admin/constants/admin';
import { auditChanges, auditValueText } from '@/pages/admin/utils/audit';
import { describeUserAgent } from '../utils/userAgent';

/**
 * Chi tiết một dòng Lịch sử hoạt động (UC6.6): thời điểm, kết quả, đối tượng, IP, thiết bị, mã lỗi và bảng so sánh
 * trước / sau theo từng trường (giá trị dịch như nhật ký của trang Quản trị: auditChanges, auditValueText).
 * @param log     một mục của GET /auth/me/audit-logs, null = đóng
 * @param onHide  đóng hộp thoại
 */
export default function ActivityDetailDialog({ log, onHide }) {
  const { t } = useTranslation('account');
  const changes = log ? auditChanges(log) : [];
  const value = (field, v) => auditValueText(t, field, v);
  const result = log && AUDIT_RESULT[log.result];

  const facts = log
    ? [
        { key: 'at', label: t('admin:audit.columns.at'), value: <span className="tabular">{formatDateTime(toDate(log.createdAt))}</span> },
        {
          key: 'result',
          label: t('admin:audit.columns.result'),
          value: <Pill tone={result?.tone || 'neutral'}>{result ? t(result.labelKey) : log.result}</Pill>,
        },
        (log.targetEntity || log.targetName || log.targetId) && {
          key: 'target',
          label: t('admin:audit.columns.target'),
          value: [log.targetEntity && t(`admin:auditEntities.${log.targetEntity}`, { defaultValue: log.targetEntity }), log.targetName || log.targetId]
            .filter(Boolean)
            .join(' · '),
        },
        { key: 'ip', label: t('admin:audit.columns.ip'), value: <span className="tabular">{log.ipAddress || '-'}</span> },
        log.userAgent && {
          key: 'device',
          label: t('activity.columns.device'),
          value: (
            <span className="stack gap-6px min-w-0">
              {describeUserAgent(log.userAgent) && <b>{describeUserAgent(log.userAgent)}</b>}
              <span className="faint text-12 account-activity__ua">{log.userAgent}</span>
            </span>
          ),
        },
        log.errorCode && {
          key: 'errorCode',
          label: t('admin:audit.detail.errorCode'),
          value: <code className="account-activity__code">{log.errorCode}</code>,
        },
      ].filter(Boolean)
    : [];

  return (
    <Dialog
      header={log ? t(`admin:auditActions.${log.action}`, { defaultValue: log.action }) : ''}
      visible={Boolean(log)}
      onHide={onHide}
      className="account-dialog"
      modal
      dismissableMask
      footer={<Button label={t('common:actions.close')} onClick={onHide} />}
    >
      {log && (
        <div className="stack gap-16">
          <dl className="account-facts">
            {facts.map((f) => (
              <div key={f.key} className="account-facts__row">
                <dt>{f.label}</dt>
                <dd>{f.value}</dd>
              </div>
            ))}
          </dl>

          <div className="stack gap-6px">
            <span className="field-label">{t('activity.detail.changes')}</span>
            {changes.length ? (
              <table className="account-diff">
                <thead>
                  <tr>
                    <th scope="col">{t('activity.detail.field')}</th>
                    <th scope="col">{t('activity.detail.before')}</th>
                    <th scope="col">{t('activity.detail.after')}</th>
                  </tr>
                </thead>
                <tbody>
                  {changes.map((c) => (
                    <tr key={c.field} className={c.changed ? 'is-changed' : ''}>
                      <th scope="row">{t(`admin:auditFields.${c.field}`, { defaultValue: c.field })}</th>
                      <td className="account-diff__before">{value(c.field, c.before)}</td>
                      <td className="account-diff__after">{value(c.field, c.after)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <span className="faint text-12-5">{t('activity.detail.noChanges')}</span>
            )}
          </div>
        </div>
      )}
    </Dialog>
  );
}
