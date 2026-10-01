import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Calendar } from 'primereact/calendar';
import { Dropdown } from 'primereact/dropdown';
import { InputText } from 'primereact/inputtext';
import { IconField } from 'primereact/iconfield';
import { InputIcon } from 'primereact/inputicon';
import Pill from '@/components/ui/Pill';
import { roleLabelKey } from '@/constants/navigation';
import { AUDIT_ACTIONS, AUDIT_RESULT } from '@/mocks/systemData';
import { formatDateTime } from '@/utils/format';

const ALL = '__all';

/** Thời điểm nhật ký: Date hoặc chuỗi 'yyyy-mm-dd hh:mm' (giờ địa phương). */
const toDate = (v) => (v instanceof Date ? v : new Date(String(v).replace(' ', 'T')));

/** Lịch sử thao tác toàn hệ thống (UC6.6, Quản trị viên). */
export default function AuditTab({ logs }) {
  const { t } = useTranslation('admin');
  const [range, setRange] = useState(null);
  const [who, setWho] = useState('');
  const [action, setAction] = useState(ALL);
  const [result, setResult] = useState(ALL);

  const userName = (l) => (l.system ? t('audit.system') : l.user);
  const targetText = (l) => {
    if (!l.targetKey) return l.target;
    const params = { ...l.params };
    if (params.role) params.role = t(roleLabelKey(params.role));
    return t(l.targetKey, params);
  };

  const rows = useMemo(() => {
    const k = who.trim().toLowerCase();
    const [from, to] = range || [];
    return logs.filter((l) => {
      const at = toDate(l.at);
      if (from && at < from) return false;
      if (to) {
        const end = new Date(to);
        end.setHours(23, 59, 59, 999);
        if (at > end) return false;
      }
      const name = (l.system ? t('audit.system') : l.user || '').toLowerCase();
      return (!k || name.includes(k)) && (action === ALL || l.action === action) && (result === ALL || l.result === result);
    });
  }, [logs, range, who, action, result, t]);

  const actionOptions = useMemo(
    () => [{ label: t('audit.filters.allActions'), value: ALL }, ...AUDIT_ACTIONS.map((value) => ({ value, label: t(`auditActions.${value}`) }))],
    [t],
  );
  const resultOptions = useMemo(
    () => [{ label: t('audit.filters.allResults'), value: ALL }, ...Object.entries(AUDIT_RESULT).map(([value, r]) => ({ value, label: t(r.labelKey) }))],
    [t],
  );

  return (
    <div className="panel">
      <div className="panel__body">
        <div className="filter-bar">
          <div className="field">
            <label htmlFor="a-range">{t('audit.filters.range')}</label>
            <Calendar inputId="a-range" value={range} onChange={(e) => setRange(e.value)} selectionMode="range" placeholder={t('audit.filters.rangePlaceholder')} showIcon readOnlyInput showButtonBar />
          </div>
          <div className="field">
            <label htmlFor="a-who">{t('audit.filters.who')}</label>
            <IconField iconPosition="left">
              <InputIcon className="pi pi-search" />
              <InputText id="a-who" value={who} onChange={(e) => setWho(e.target.value)} placeholder={t('audit.filters.whoPlaceholder')} className="w-full" />
            </IconField>
          </div>
          <div className="field">
            <label htmlFor="a-action">{t('audit.filters.action')}</label>
            <Dropdown inputId="a-action" value={action} options={actionOptions} onChange={(e) => setAction(e.value)} />
          </div>
          <div className="field">
            <label htmlFor="a-result">{t('audit.filters.result')}</label>
            <Dropdown inputId="a-result" value={result} options={resultOptions} onChange={(e) => setResult(e.value)} />
          </div>
        </div>
      </div>
      <DataTable
        value={rows}
        className="data-table"
        dataKey="id"
        paginator
        rows={8}
        rowHover
        emptyMessage={t('audit.empty')}
        paginatorTemplate="CurrentPageReport PrevPageLink PageLinks NextPageLink"
        currentPageReportTemplate={t('audit.pageReport')}
      >
        <Column header={t('audit.columns.at')} body={(l) => <span className="tabular nowrap">{formatDateTime(toDate(l.at))}</span>} />
        <Column
          header={t('audit.columns.user')}
          body={(l) => (
            <span className="stack">
              <b>{userName(l)}</b>
              <span className="faint text-12">{l.role ? t(roleLabelKey(l.role)) : t('audit.automatic')}</span>
            </span>
          )}
        />
        <Column header={t('audit.columns.action')} body={(l) => t(`auditActions.${l.action}`, { defaultValue: l.action })} />
        <Column header={t('audit.columns.target')} body={targetText} />
        <Column header={t('audit.columns.ip')} body={(l) => <span className="tabular faint">{l.ip || '-'}</span>} />
        <Column header={t('audit.columns.result')} body={(l) => <Pill tone={AUDIT_RESULT[l.result].tone}>{t(AUDIT_RESULT[l.result].labelKey)}</Pill>} />
      </DataTable>
    </div>
  );
}
