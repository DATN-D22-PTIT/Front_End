import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Calendar } from 'primereact/calendar';
import { Dropdown } from 'primereact/dropdown';
import { InputText } from 'primereact/inputtext';
import { IconField } from 'primereact/iconfield';
import { InputIcon } from 'primereact/inputicon';
import { Button } from 'primereact/button';
import { adminApi } from '@/services/adminApi';
import { formatDateTime } from '@/utils/format';
import { toDate } from '@/utils/weatherCode';
import Pill from '@/components/ui/Pill';
import { ADMIN_PAGE, AUDIT_ACTIONS, AUDIT_RESULT, FILTER_ALL, SEARCH_DEBOUNCE_MS } from '../../constants/admin';
import { useAdminQuery } from '../../hooks/useAdminQuery';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { auditChanges, auditValueText, dateRangeParams } from '../../utils/audit';
import AdminErrorState from '../common/AdminErrorState';
import AuditDetail from './AuditDetail';

/**
 * Nhật ký thao tác (UC6.6, GET /admin/audit-logs): lọc theo khoảng ngày, người thực hiện (tìm theo tên / email), hành động,
 * kết quả; phân trang phía server; mở một dòng để xem trước / sau, trình duyệt.
 * @param user         { id, fullName } lọc theo một người dùng (mở từ thẻ Người dùng), null = tất cả
 * @param onClearUser  bỏ lọc theo người dùng
 */
export default function AuditTab({ user, onClearUser }) {
  const { t, i18n } = useTranslation('admin');
  const [range, setRange] = useState(null);
  const [who, setWho] = useState('');
  const [action, setAction] = useState(FILTER_ALL);
  const [result, setResult] = useState(FILTER_ALL);
  const [page, setPage] = useState({ first: 0, rows: ADMIN_PAGE.SIZE });
  const [expanded, setExpanded] = useState(null);
  const search = useDebouncedValue(who.trim(), SEARCH_DEBOUNCE_MS);

  const logs = useAdminQuery(adminApi.auditLogs, {
    ...dateRangeParams(range),
    q: search || undefined,
    userId: user?.id || undefined,
    action: action === FILTER_ALL ? undefined : action,
    result: result === FILTER_ALL ? undefined : result,
    page: Math.floor(page.first / page.rows),
    size: page.rows,
  });

  const filter = (setter) => (value) => {
    setter(value);
    setPage((p) => ({ ...p, first: 0 }));
  };

  const actionOptions = useMemo(
    () => [{ label: t('audit.filters.allActions'), value: FILTER_ALL }, ...AUDIT_ACTIONS.map((value) => ({ value, label: t(`auditActions.${value}`) }))],
    [t],
  );
  const resultOptions = useMemo(
    () => [{ label: t('audit.filters.allResults'), value: FILTER_ALL }, ...Object.entries(AUDIT_RESULT).map(([value, r]) => ({ value, label: t(r.labelKey) }))],
    [t],
  );
  const hasFilter = Boolean(range || who || action !== FILTER_ALL || result !== FILTER_ALL);

  // Đối tượng (loại + tên / mã) và tối đa 2 trường thay đổi / thông tin kèm theo; đầy đủ ở phần mở rộng của dòng.
  const targetCell = (l) => {
    const changes = auditChanges(l);
    const value = (c, v) => auditValueText(t, c.field, v);
    return (
      <span className="stack gap-6px min-w-0">
        {(l.targetEntity || l.targetName || l.targetId) && (
          <span className="admin-audit__target">
            {l.targetEntity && <span className="faint">{t(`auditEntities.${l.targetEntity}`, { defaultValue: l.targetEntity })}</span>}
            {l.targetName ? <b>{l.targetName}</b> : l.targetId && <code className="admin-audit__id">{l.targetId}</code>}
          </span>
        )}
        {changes.slice(0, 2).map((c) => (
          <span key={c.field} className="faint text-12 admin-audit__change">
            {`${t(`auditFields.${c.field}`, { defaultValue: c.field })}: `}
            {c.changed ? `${value(c, c.before)} → ${value(c, c.after)}` : value(c, c.after ?? c.before)}
          </span>
        ))}
        {!l.targetEntity && !l.targetName && !l.targetId && !changes.length && <span className="faint">-</span>}
      </span>
    );
  };

  return (
    <div className="panel">
      <div className="panel__body stack gap-10">
        <div className="filter-bar">
          <div className="field">
            <label htmlFor="a-range">{t('audit.filters.range')}</label>
            <Calendar
              inputId="a-range"
              locale={i18n.language}
              value={range}
              onChange={(e) => filter(setRange)(e.value)}
              selectionMode="range"
              placeholder={t('audit.filters.rangePlaceholder')}
              maxDate={new Date()}
              showIcon
              readOnlyInput
              showButtonBar
            />
          </div>
          <div className="field">
            <label htmlFor="a-who">{t('audit.filters.who')}</label>
            <IconField iconPosition="left">
              <InputIcon className="pi pi-search" />
              <InputText id="a-who" value={who} onChange={(e) => filter(setWho)(e.target.value)} placeholder={t('audit.filters.whoAnyPlaceholder')} className="w-full" />
            </IconField>
          </div>
          <div className="field">
            <label htmlFor="a-action">{t('audit.filters.action')}</label>
            <Dropdown inputId="a-action" value={action} options={actionOptions} onChange={(e) => filter(setAction)(e.value)} />
          </div>
          <div className="field">
            <label htmlFor="a-result">{t('audit.filters.result')}</label>
            <Dropdown inputId="a-result" value={result} options={resultOptions} onChange={(e) => filter(setResult)(e.value)} />
          </div>
        </div>
        {(user || hasFilter) && (
          <div className="row gap-10 flex-wrap">
            {user && (
              <span className="admin-audit__chip">
                <i className="pi pi-user" />
                {t('audit.filters.userChip', { name: user.fullName || user.id })}
                <button type="button" className="admin-audit__chip-close" aria-label={t('audit.filters.clearUser')} onClick={onClearUser}>
                  <i className="pi pi-times" />
                </button>
              </span>
            )}
            {hasFilter && (
              <Button
                label={t('common:actions.clearFilter')}
                icon="pi pi-filter-slash"
                size="small"
                text
                onClick={() => {
                  setRange(null);
                  setWho('');
                  setAction(FILTER_ALL);
                  setResult(FILTER_ALL);
                  setPage((p) => ({ ...p, first: 0 }));
                }}
              />
            )}
          </div>
        )}
      </div>

      {logs.error ? (
        <AdminErrorState error={logs.error} onRetry={logs.reload} compact />
      ) : (
        <DataTable
          value={logs.data?.items ?? []}
          lazy
          dataKey="id"
          className="data-table"
          loading={logs.loading}
          paginator
          first={page.first}
          rows={page.rows}
          rowsPerPageOptions={ADMIN_PAGE.SIZES}
          totalRecords={logs.data?.total ?? 0}
          onPage={(e) => setPage({ first: e.first, rows: e.rows })}
          expandedRows={expanded}
          onRowToggle={(e) => setExpanded(e.data)}
          rowExpansionTemplate={(l) => <AuditDetail log={l} />}
          rowHover
          emptyMessage={t('audit.empty')}
          paginatorTemplate="CurrentPageReport PrevPageLink PageLinks NextPageLink RowsPerPageDropdown"
          currentPageReportTemplate={t('audit.pageReport')}
        >
          <Column expander className="admin-audit__expander" headerClassName="admin-audit__expander" />
          <Column header={t('audit.columns.at')} body={(l) => <span className="tabular nowrap">{formatDateTime(toDate(l.createdAt))}</span>} />
          <Column
            header={t('audit.columns.user')}
            body={(l) => (
              <span className="stack min-w-0">
                <b className="admin-audit__user">{l.userName || t('audit.unknownUser')}</b>
                {l.userId && <code className="admin-audit__id">{l.userId}</code>}
              </span>
            )}
          />
          <Column header={t('audit.columns.action')} body={(l) => t(`auditActions.${l.action}`, { defaultValue: l.action })} />
          <Column header={t('audit.columns.target')} body={targetCell} />
          <Column header={t('audit.columns.ip')} body={(l) => <span className="tabular faint">{l.ipAddress || '-'}</span>} />
          <Column
            header={t('audit.columns.result')}
            body={(l) => (
              <Pill tone={AUDIT_RESULT[l.result]?.tone || 'neutral'}>{AUDIT_RESULT[l.result] ? t(AUDIT_RESULT[l.result].labelKey) : l.result}</Pill>
            )}
          />
        </DataTable>
      )}
    </div>
  );
}
