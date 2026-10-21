import { useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Dropdown } from 'primereact/dropdown';
import { Button } from 'primereact/button';
import { Menu } from 'primereact/menu';
import { confirmDialog } from 'primereact/confirmdialog';
import Pill from '@/components/ui/Pill';
import { dataApi } from '@/services/dataApi';
import { useToast } from '@/hooks/useToast';
import {
  DATA_PAGE,
  FILTER_ALL,
  MODEL_DELETABLE_STATUSES,
  MODEL_METRIC_DIGITS,
  MODEL_METRICS_PREVIEW,
  MODEL_PURPOSES,
  MODEL_STATUS,
  MODEL_STATUS_TARGETS,
} from '@/constants/data';
import { formatDateTime, formatNumber } from '@/utils/format';
import { getErrorMessage } from '@/utils/apiError';
import { toDate } from '@/utils/weatherCode';
import { useAdminQuery } from '@/pages/admin/hooks/useAdminQuery';
import { valueText } from '../../utils/keyValue';
import DataErrorState from '../common/DataErrorState';
import StatusPill from '../common/StatusPill';
import EngineStatusCard from './EngineStatusCard';
import ModelDetailDialog from './ModelDetailDialog';
import ModelFormDialog from './ModelFormDialog';

const value = (v) => (v === FILTER_ALL ? undefined : v);

/**
 * Phiên bản model AI (UC5.4): trạng thái ai-engine, danh sách model lọc theo mục đích / trạng thái (GET /data/models).
 * Nhà nghiên cứu chỉ xem chi tiết; Quản trị viên đăng ký, sửa, chuyển trạng thái (Triển khai: model đang triển khai cùng
 * mục đích chuyển Ngừng sử dụng, ai-engine nạp lại), xóa (chỉ Nháp / Ngừng sử dụng).
 */
export default function ModelsTab({ isAdmin }) {
  const { t } = useTranslation('data');
  const toast = useToast();
  const [purpose, setPurpose] = useState(FILTER_ALL);
  const [status, setStatus] = useState(FILTER_ALL);
  const [detail, setDetail] = useState(null);
  const [form, setForm] = useState(null); // { model: null } = đăng ký, { model } = sửa
  const [menuModel, setMenuModel] = useState(null);
  const menuRef = useRef(null);
  const engine = useAdminQuery(dataApi.engine);
  const models = useAdminQuery(dataApi.models, { purpose: value(purpose), status: value(status) });

  const purposeLabel = (p) => t(`modelPurposes.${p}`, { defaultValue: p || '-' });
  const purposeOptions = useMemo(
    () => [{ value: FILTER_ALL, label: t('filters.allPurposes') }, ...MODEL_PURPOSES.map((v) => ({ value: v, label: t(`modelPurposes.${v}`) }))],
    [t],
  );
  const statusOptions = useMemo(
    () => [{ value: FILTER_ALL, label: t('filters.allStatuses') }, ...Object.entries(MODEL_STATUS).map(([v, s]) => ({ value: v, label: t(s.labelKey) }))],
    [t],
  );

  const changed = () => {
    models.reload();
    engine.reload();
  };

  const runStatus = async (m, next) => {
    try {
      await dataApi.updateModelStatus(m.id, next);
      toast.success(t(`models.statusChange.${next}.done`, { name: m.name, version: m.version }));
      changed();
    } catch (err) {
      toast.error(getErrorMessage(err, t('models.statusChange.failed')));
    }
  };

  // Triển khai: tìm model đang triển khai cùng mục đích để báo rõ model nào sẽ bị ngừng (lỗi thì vẫn cảnh báo chung).
  const askStatus = async (m, next) => {
    let current = null;
    if (next === 'DEPLOYED') {
      try {
        const deployed = await dataApi.models({ purpose: m.purpose, status: 'DEPLOYED' });
        current = (deployed ?? []).find((d) => d.id !== m.id) ?? null;
      } catch {
        current = null;
      }
    }
    const params = { name: m.name, version: m.version, purpose: purposeLabel(m.purpose) };
    const message =
      next === 'DEPLOYED' && current
        ? t('models.statusChange.DEPLOYED.retire', { ...params, currentName: current.name, currentVersion: current.version })
        : t(`models.statusChange.${next}.message`, params);
    confirmDialog({
      header: t(`models.statusChange.${next}.header`),
      message,
      icon: MODEL_STATUS_TARGETS.find((s) => s.status === next)?.icon,
      acceptLabel: t(`models.statusChange.${next}.accept`),
      rejectLabel: t('common:actions.cancel'),
      acceptClassName: next === 'RETIRED' ? 'p-button-danger' : undefined,
      accept: () => runStatus(m, next),
    });
  };

  const askDelete = (m) =>
    confirmDialog({
      header: t('models.delete.header'),
      message: t('models.delete.message', { name: m.name, version: m.version }),
      icon: 'pi pi-trash',
      acceptLabel: t('common:actions.delete'),
      rejectLabel: t('common:actions.cancel'),
      acceptClassName: 'p-button-danger',
      accept: async () => {
        try {
          await dataApi.deleteModel(m.id);
          toast.success(t('models.delete.done', { name: m.name, version: m.version }));
          changed();
        } catch (err) {
          toast.error(getErrorMessage(err, t('models.delete.failed')));
        }
      },
    });

  const menuItems = menuModel
    ? [
        { label: t('actions.details'), icon: 'pi pi-eye', command: () => setDetail(menuModel) },
        { label: t('common:actions.edit'), icon: 'pi pi-pencil', command: () => setForm({ model: menuModel }) },
        { separator: true },
        ...MODEL_STATUS_TARGETS.filter((s) => s.status !== menuModel.status).map((s) => ({
          label: t(`models.statusChange.${s.status}.menu`),
          icon: s.icon,
          command: () => askStatus(menuModel, s.status),
        })),
        { separator: true },
        {
          label: t('common:actions.delete'),
          icon: 'pi pi-trash',
          disabled: !MODEL_DELETABLE_STATUSES.includes(menuModel.status),
          command: () => askDelete(menuModel),
        },
      ]
    : [];

  const modelCell = (m) => (
    <span className="stack min-w-0">
      <b>{m.name}</b>
      <span className="faint tabular text-12">{t('models.versionLabel', { version: m.version })}</span>
    </span>
  );
  const statusCell = (m) => (
    <span className="row gap-6px flex-wrap">
      <StatusPill map={MODEL_STATUS} status={m.status} />
      {m.loaded && (
        <Pill tone="brand" plain icon="pi pi-bolt">
          {t('models.loaded')}
        </Pill>
      )}
    </span>
  );
  const metricsCell = (m) => {
    const entries = m.metrics && typeof m.metrics === 'object' ? Object.entries(m.metrics) : [];
    if (!entries.length) return <span className="faint">-</span>;
    return (
      <span className="stack min-w-0 text-12-5">
        {entries.slice(0, MODEL_METRICS_PREVIEW).map(([k, v]) => (
          <span key={k} className="tabular data-ellipsis">
            <span className="faint">{k}: </span>
            {valueText(v, (n) => formatNumber(n, MODEL_METRIC_DIGITS))}
          </span>
        ))}
        {entries.length > MODEL_METRICS_PREVIEW && <span className="faint">{t('models.moreMetrics', { count: entries.length - MODEL_METRICS_PREVIEW })}</span>}
      </span>
    );
  };
  const actionsCell = (m) =>
    isAdmin ? (
      <Button
        icon="pi pi-ellipsis-h"
        rounded
        text
        aria-label={t('actions.actionsFor', { name: `${m.name} ${m.version}` })}
        onClick={(e) => {
          setMenuModel(m);
          menuRef.current.toggle(e);
        }}
      />
    ) : (
      <Button icon="pi pi-eye" rounded text aria-label={t('actions.details')} tooltip={t('actions.details')} tooltipOptions={{ position: 'left' }} onClick={() => setDetail(m)} />
    );

  return (
    <div className="stack gap-16">
      <EngineStatusCard engine={engine} />

      <div className="panel">
        <div className="panel__header data-panel-header--wrap">
          <h3 className="panel__title">{t('models.title')}</h3>
          <div className="row gap-10 flex-wrap">
            <Dropdown value={purpose} options={purposeOptions} onChange={(e) => setPurpose(e.value)} aria-label={t('models.fields.purpose')} />
            <Dropdown value={status} options={statusOptions} onChange={(e) => setStatus(e.value)} aria-label={t('models.fields.status')} />
            {isAdmin && <Button label={t('models.add')} icon="pi pi-plus" onClick={() => setForm({ model: null })} />}
          </div>
        </div>
        {models.error ? (
          <DataErrorState error={models.error} onRetry={models.reload} />
        ) : (
          <DataTable
            value={models.data ?? []}
            dataKey="id"
            className="data-table"
            loading={models.loading}
            rowHover
            paginator={(models.data?.length ?? 0) > DATA_PAGE.SIZE}
            rows={DATA_PAGE.SIZE}
            emptyMessage={t('models.empty')}
            paginatorTemplate="CurrentPageReport PrevPageLink PageLinks NextPageLink"
            currentPageReportTemplate={t('pageReport')}
          >
            <Column header={t('models.columns.model')} body={modelCell} />
            <Column header={t('models.fields.purpose')} body={(m) => purposeLabel(m.purpose)} />
            <Column header={t('models.fields.status')} body={statusCell} />
            <Column header={t('models.fields.framework')} body={(m) => m.framework || <span className="faint">-</span>} />
            <Column header={t('models.fields.metrics')} body={metricsCell} />
            <Column header={t('models.fields.deployedAt')} body={(m) => <span className="tabular nowrap">{m.deployedAt ? formatDateTime(toDate(m.deployedAt)) : '-'}</span>} />
            <Column header="" body={actionsCell} className="data-col--icon" />
          </DataTable>
        )}
      </div>

      <Menu model={menuItems} popup ref={menuRef} />
      <ModelDetailDialog model={detail} onHide={() => setDetail(null)} />
      {isAdmin && <ModelFormDialog state={form} onHide={() => setForm(null)} onSaved={changed} />}
    </div>
  );
}
