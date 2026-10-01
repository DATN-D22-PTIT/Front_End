import { useTranslation } from 'react-i18next';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Button } from 'primereact/button';
import Pill from '@/components/ui/Pill';
import { DATA_SOURCES, SOURCE_STATUS, SOURCE_TYPE_KEYS, sourceCoverage, sourceName } from '@/mocks/systemData';
import { timeAgo } from '@/utils/format';

/** Nguồn dữ liệu khí tượng (UC5.5, Quản trị viên). */
export default function SourcesTab({ isAdmin, toast }) {
  const { t } = useTranslation('data');

  return (
    <div className="panel">
      <div className="panel__header">
        <h3 className="panel__title">{t('sources.title')}</h3>
        {isAdmin && <Button label={t('sources.add')} icon="pi pi-plus" size="small" onClick={() => toast.info(t('sources.addPending'))} />}
      </div>
      <DataTable value={DATA_SOURCES} className="data-table" dataKey="id" rowHover>
        <Column header={t('sources.columns.source')} body={(s) => <span className="stack"><b>{sourceName(s)}</b><span className="faint text-12">{s.code}</span></span>} />
        <Column header={t('sources.columns.type')} body={(s) => t(SOURCE_TYPE_KEYS[s.type])} />
        <Column field="method" header={t('sources.columns.method')} />
        <Column header={t('sources.columns.coverage')} body={(s) => sourceCoverage(s)} />
        <Column header={t('sources.columns.status')} body={(s) => <Pill tone={SOURCE_STATUS[s.status].tone}>{t(SOURCE_STATUS[s.status].labelKey)}</Pill>} />
        <Column header={t('sources.columns.lastSync')} body={(s) => timeAgo(-s.lastSync)} />
        {isAdmin && (
          <Column
            header=""
            body={(s) => (
              <Button icon="pi pi-sync" rounded text aria-label={t('sources.syncNow')} tooltip={t('sources.syncNow')} tooltipOptions={{ position: 'left' }} onClick={() => toast.success(t('sources.syncRequested', { name: sourceName(s) }))} />
            )}
          />
        )}
      </DataTable>
    </div>
  );
}
