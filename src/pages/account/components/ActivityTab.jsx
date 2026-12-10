import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Calendar } from 'primereact/calendar';
import { Dropdown } from 'primereact/dropdown';
import { Button } from 'primereact/button';
import Pill from '@/components/ui/Pill';
import { authApi } from '@/services/authApi';
import { formatDateTime } from '@/utils/format';
import { toDate } from '@/utils/weatherCode';
import { getErrorMessage } from '@/utils/apiError';
import { AUDIT_ACTIONS, AUDIT_RESULT, FILTER_ALL } from '@/pages/admin/constants/admin';
import { useAdminQuery } from '@/pages/admin/hooks/useAdminQuery';
import { auditChanges, auditValueText, dateRangeParams } from '@/pages/admin/utils/audit';
import { ACTIVITY_PAGE } from '../constants/activity';
import { describeUserAgent } from '../utils/userAgent';
import ActivityDetailDialog from './ActivityDetailDialog';

/** Số trường thay đổi hiện gọn trong cột Chi tiết; đầy đủ ở hộp thoại chi tiết. */
const SUMMARY_CHANGES = 2;

/**
 * Lịch sử hoạt động của chính người dùng (UC6.6, GET /auth/me/audit-logs): lọc theo khoảng ngày và loại hành động, phân
 * trang phía server, nhãn kết quả; bấm một dòng để xem chi tiết và so sánh trước / sau.
 * Nhãn hành động / kết quả / trường dùng chung với nhật ký của trang Quản trị (namespace admin).
 */
export default function ActivityTab() {
  const { t, i18n } = useTranslation('account');
  const [range, setRange] = useState(null);
  const [action, setAction] = useState(FILTER_ALL);
  const [page, setPage] = useState({ first: 0, rows: ACTIVITY_PAGE.SIZE });
  const [selected, setSelected] = useState(null);

  const logs = useAdminQuery(authApi.myAuditLogs, {
    ...dateRangeParams(range),
    action: action === FILTER_ALL ? undefined : action,
    page: Math.floor(page.first / page.rows),
    size: page.rows,
  });

  const filter = (setter) => (value) => {
    setter(value);
    setPage((p) => ({ ...p, first: 0 }));
  };
  const hasFilter = Boolean(range || action !== FILTER_ALL);

  const actionOptions = useMemo(
    () => [
      { label: t('admin:audit.filters.allActions'), value: FILTER_ALL },
      ...AUDIT_ACTIONS.map((value) => ({ value, label: t(`admin:auditActions.${value}`) })),
    ],
    [t],
  );

  // Đối tượng (khi thao tác trên tài khoản khác, vd. quản trị viên khóa tài khoản) và tối đa SUMMARY_CHANGES trường.
  const detailCell = (l) => {
    const changes = auditChanges(l).slice(0, SUMMARY_CHANGES);
    const value = (field, v) => auditValueText(t, field, v);
    // Thao tác trên chính tài khoản của mình (đổi hồ sơ, mật khẩu...) không cần nhắc lại tên đối tượng.
    const target = l.targetId && l.targetId !== l.userId ? l.targetName || l.targetId : null;
    if (!target && !changes.length) return <span className="faint">-</span>;
    return (
      <span className="stack gap-6px min-w-0">
        {target && <b className="account-activity__wrap">{target}</b>}
        {changes.map((c) => (
          <span key={c.field} className="faint text-12 account-activity__wrap">
            {`${t(`admin:auditFields.${c.field}`, { defaultValue: c.field })}: `}
            {c.changed ? `${value(c.field, c.before)} → ${value(c.field, c.after)}` : value(c.field, c.after ?? c.before)}
          </span>
        ))}
      </span>
    );
  };

  const resultCell = (l) => {
    const result = AUDIT_RESULT[l.result];
    return <Pill tone={result?.tone || 'neutral'}>{result ? t(result.labelKey) : l.result}</Pill>;
  };

  return (
    <div className="panel">
      <div className="panel__header">
        <div className="stack gap-6px min-w-0">
          <h3 className="panel__title">
            <i className="pi pi-history mr-2 faint" />
            {t('activity.title')}
          </h3>
          <span className="faint text-12-5">{t('activity.hint')}</span>
        </div>
      </div>
      <div className="panel__body stack gap-10">
        <div className="filter-bar">
          <div className="field">
            <label htmlFor="act-range">{t('admin:audit.filters.range')}</label>
            <Calendar
              inputId="act-range"
              locale={i18n.language}
              value={range}
              onChange={(e) => filter(setRange)(e.value)}
              selectionMode="range"
              placeholder={t('admin:audit.filters.rangePlaceholder')}
              maxDate={new Date()}
              showIcon
              readOnlyInput
              showButtonBar
            />
          </div>
          <div className="field">
            <label htmlFor="act-action">{t('admin:audit.filters.action')}</label>
            <Dropdown inputId="act-action" value={action} options={actionOptions} onChange={(e) => filter(setAction)(e.value)} />
          </div>
        </div>
        {hasFilter && (
          <div className="row">
            <Button
              label={t('common:actions.clearFilter')}
              icon="pi pi-filter-slash"
              size="small"
              text
              onClick={() => {
                setRange(null);
                setAction(FILTER_ALL);
                setPage((p) => ({ ...p, first: 0 }));
              }}
            />
          </div>
        )}
      </div>

      {logs.error ? (
        <div className="account-activity__error" role="alert">
          <i className="pi pi-exclamation-circle" />
          <span className="flex-1 min-w-0">{getErrorMessage(logs.error, t('activity.loadError'))}</span>
          <Button label={t('common:actions.retry')} icon="pi pi-refresh" size="small" outlined onClick={logs.reload} />
        </div>
      ) : (
        <DataTable
          value={logs.data?.items ?? []}
          lazy
          dataKey="id"
          className="data-table account-activity__table"
          loading={logs.loading}
          paginator
          first={page.first}
          rows={page.rows}
          rowsPerPageOptions={ACTIVITY_PAGE.SIZES}
          totalRecords={logs.data?.total ?? 0}
          onPage={(e) => setPage({ first: e.first, rows: e.rows })}
          onRowClick={(e) => setSelected(e.data)}
          rowHover
          emptyMessage={t('activity.empty')}
          paginatorTemplate="CurrentPageReport PrevPageLink PageLinks NextPageLink RowsPerPageDropdown"
          currentPageReportTemplate={t('admin:audit.pageReport')}
        >
          <Column header={t('admin:audit.columns.at')} body={(l) => <span className="tabular nowrap">{formatDateTime(toDate(l.createdAt))}</span>} />
          <Column header={t('admin:audit.columns.action')} body={(l) => t(`admin:auditActions.${l.action}`, { defaultValue: l.action })} />
          <Column header={t('activity.columns.details')} body={detailCell} />
          <Column header={t('admin:audit.columns.ip')} body={(l) => <span className="tabular faint">{l.ipAddress || '-'}</span>} />
          <Column header={t('activity.columns.device')} body={(l) => <span className="faint">{describeUserAgent(l.userAgent) || '-'}</span>} />
          <Column header={t('admin:audit.columns.result')} body={resultCell} />
          <Column
            className="account-activity__open"
            body={(l) => (
              <Button
                icon="pi pi-eye"
                rounded
                text
                size="small"
                aria-label={t('activity.view')}
                title={t('activity.view')}
                onClick={(e) => {
                  e.stopPropagation();
                  setSelected(l);
                }}
              />
            )}
          />
        </DataTable>
      )}

      <ActivityDetailDialog log={selected} onHide={() => setSelected(null)} />
    </div>
  );
}
