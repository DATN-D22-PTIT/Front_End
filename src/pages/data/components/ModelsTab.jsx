import { useTranslation } from 'react-i18next';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Button } from 'primereact/button';
import Pill from '@/components/ui/Pill';
import { AI_MODELS, MODEL_STATUS } from '@/mocks/systemData';
import { formatDate, formatNumber, tempUnitLabel, toTempDelta } from '@/utils/format';
import { usePreferences } from '@/hooks/usePreferences';

/** Ngày dạng yyyy-mm-dd theo giờ địa phương. */
const toLocalDate = (s) => (s ? new Date(`${s}T00:00:00`) : null);

/** Phiên bản model AI (UC5.4). Nhà nghiên cứu chỉ xem, Quản trị viên được kích hoạt / ngừng. */
export default function ModelsTab({ isAdmin, toast }) {
  const { t } = useTranslation('data');
  const { prefs } = usePreferences();

  return (
    <div className="panel">
      <div className="panel__header">
        <h3 className="panel__title">{t('models.title')}</h3>
        {isAdmin && <Button label={t('models.add')} icon="pi pi-plus" size="small" onClick={() => toast.info(t('models.addPending'))} />}
      </div>
      <DataTable value={AI_MODELS} className="data-table" dataKey="id" rowHover>
        <Column header={t('models.columns.model')} body={(m) => <span className="stack"><b>{m.name}</b><span className="faint tabular text-12">v{m.version}</span></span>} />
        <Column header={t('models.columns.purpose')} body={(m) => t(m.purposeKey)} />
        <Column header={t('models.columns.status')} body={(m) => <Pill tone={MODEL_STATUS[m.status].tone}>{t(MODEL_STATUS[m.status].labelKey)}</Pill>} />
        <Column header={t('models.columns.mae')} body={(m) => <span className="tabular">{m.mae != null ? `${formatNumber(toTempDelta(m.mae, prefs.tempUnit), 2)} ${tempUnitLabel(prefs.tempUnit)}` : '-'}</span>} />
        <Column header={t('models.columns.deployedAt')} body={(m) => <span className="tabular">{formatDate(toLocalDate(m.deployedAt))}</span>} />
        <Column header={t('models.columns.changelog')} body={(m) => t(m.changelogKey)} className="models-table__changelog" headerClassName="models-table__changelog" />
        {isAdmin && (
          <Column
            header=""
            body={(m) =>
              m.status === 'TESTING' ? (
                <Button label={t('models.activate')} size="small" text onClick={() => toast.success(t('models.activated', { name: m.name, version: m.version }))} />
              ) : null
            }
          />
        )}
      </DataTable>
    </div>
  );
}
