import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Button } from 'primereact/button';
import { InputSwitch } from 'primereact/inputswitch';
import { Menu } from 'primereact/menu';
import { confirmDialog } from 'primereact/confirmdialog';
import { dataApi } from '@/services/dataApi';
import { useToast } from '@/hooks/useToast';
import { INGESTION_STATUS, SOURCE_STATUS } from '@/constants/data';
import { formatDateTime, timeAgo } from '@/utils/format';
import { getErrorMessage } from '@/utils/apiError';
import { toDate } from '@/utils/weatherCode';
import { useAdminQuery } from '@/pages/admin/hooks/useAdminQuery';
import DataErrorState from '../common/DataErrorState';
import StatusPill from '../common/StatusPill';
import SourceFormDialog from './SourceFormDialog';

const MINUTE_MS = 60000;

/** "x phút trước" kèm ngày giờ đầy đủ khi rê chuột; chưa có -> '-'. */
function Ago({ value }) {
  const d = toDate(value);
  if (!d) return <span className="faint">-</span>;
  return (
    <span className="nowrap" title={formatDateTime(d)}>
      {timeAgo(Math.max(0, Math.round((Date.now() - d.getTime()) / MINUTE_MS)))}
    </span>
  );
}

/** Xóa được: không có job thu thập và chưa có bản ghi thu thập nào (backend kiểm tra lại, ngược lại 409). */
const deletable = (s) => !s.syncSupported && !s.lastIngestion;

/**
 * Nguồn dữ liệu khí tượng (UC5.5, GET /data/sources). Nhà nghiên cứu chỉ xem; Quản trị viên thêm / sửa, bật / tạm dừng
 * (job bỏ qua nguồn tạm dừng), "Đồng bộ ngay" với nguồn có job thu thập, xóa nguồn chưa dùng.
 */
export default function SourcesTab({ isAdmin }) {
  const { t } = useTranslation('data');
  const toast = useToast();
  const sources = useAdminQuery(dataApi.sources);
  const [form, setForm] = useState(null); // { source: null } = thêm, { source } = sửa
  const [busy, setBusy] = useState(null); // mã nguồn đang đổi trạng thái / đồng bộ
  const [menuSource, setMenuSource] = useState(null);
  const menuRef = useRef(null);

  const run = async (code, action, done, failedKey) => {
    setBusy(code);
    try {
      const res = await action();
      done(res);
      sources.reload();
    } catch (err) {
      toast.error(getErrorMessage(err, t(failedKey)));
    } finally {
      setBusy(null);
    }
  };

  const setStatus = (s, next) =>
    run(
      s.code,
      () => dataApi.updateSourceStatus(s.code, next),
      () => toast.success(t(`sources.status.${next}`, { name: s.name })),
      'sources.status.failed',
    );

  const toggle = (s, active) => {
    if (active) {
      setStatus(s, 'ACTIVE');
      return;
    }
    confirmDialog({
      header: t('sources.status.confirmHeader'),
      message: t('sources.status.confirmMessage', { name: s.name }),
      icon: 'pi pi-pause-circle',
      acceptLabel: t('sources.status.confirmAccept'),
      rejectLabel: t('common:actions.cancel'),
      accept: () => setStatus(s, 'INACTIVE'),
    });
  };

  const sync = (s) =>
    run(
      s.code,
      () => dataApi.syncSource(s.code),
      (res) =>
        res?.started === false
          ? toast.info(t('sources.sync.alreadyRunning', { name: s.name }))
          : toast.success(t('sources.sync.started', { name: s.name })),
      'sources.sync.failed',
    );

  const askDelete = (s) =>
    confirmDialog({
      header: t('sources.delete.header'),
      message: t('sources.delete.message', { name: s.name, code: s.code }),
      icon: 'pi pi-trash',
      acceptLabel: t('common:actions.delete'),
      rejectLabel: t('common:actions.cancel'),
      acceptClassName: 'p-button-danger',
      accept: () => run(s.code, () => dataApi.deleteSource(s.code), () => toast.success(t('sources.delete.done', { name: s.name })), 'sources.delete.failed'),
    });

  const menuItems = menuSource
    ? [
        { label: t('common:actions.edit'), icon: 'pi pi-pencil', command: () => setForm({ source: menuSource }) },
        { separator: true },
        {
          label: deletable(menuSource) ? t('common:actions.delete') : t('sources.delete.inUse'),
          icon: 'pi pi-trash',
          disabled: !deletable(menuSource),
          command: () => askDelete(menuSource),
        },
      ]
    : [];

  const sourceCell = (s) => (
    <span className="stack min-w-0">
      <b>{s.name || s.code}</b>
      <span className="faint text-12 data-mono">{s.code}</span>
      {s.endpointUrl && (
        <span className="faint text-12 data-ellipsis" title={s.endpointUrl}>
          {s.endpointUrl}
        </span>
      )}
    </span>
  );
  const kindCell = (s) => (
    <span className="stack min-w-0">
      <span>{t(`sourceTypes.${s.type}`, { defaultValue: s.type || '-' })}</span>
      <span className="faint text-12">{t(`connectionMethods.${s.connectionMethod}`, { defaultValue: s.connectionMethod || '-' })}</span>
    </span>
  );
  const syncCell = (s) => (
    <span className="stack gap-6px min-w-0">
      <Ago value={s.lastSyncAt} />
      <span className="faint text-12 row gap-6px">
        <i className={s.syncSupported ? 'pi pi-sync text-11' : 'pi pi-minus-circle text-11'} />
        {t(s.syncSupported ? 'sources.syncSupported' : 'sources.syncUnsupported')}
      </span>
    </span>
  );
  const ingestionCell = (s) =>
    s.lastIngestion ? (
      <span className="stack gap-6px min-w-0 align-items-start">
        <StatusPill map={INGESTION_STATUS} status={s.lastIngestion.status} />
        <span className="text-12">
          <Ago value={s.lastIngestion.collectedAt} />
        </span>
      </span>
    ) : (
      <span className="faint">{t('sources.noIngestion')}</span>
    );
  const actionsCell = (s) => (
    <span className="row gap-6px data-actions">
      <InputSwitch
        checked={s.status !== 'INACTIVE'}
        onChange={(e) => toggle(s, e.value)}
        disabled={busy === s.code}
        aria-label={t('sources.status.toggle', { name: s.name })}
        tooltip={t(s.status === 'INACTIVE' ? 'sources.status.activate' : 'sources.status.deactivate')}
        tooltipOptions={{ position: 'top' }}
      />
      {s.syncSupported && (
        <Button
          icon="pi pi-sync"
          rounded
          text
          loading={busy === s.code}
          disabled={busy != null && busy !== s.code}
          aria-label={t('sources.sync.action')}
          tooltip={t('sources.sync.action')}
          tooltipOptions={{ position: 'top' }}
          onClick={() => sync(s)}
        />
      )}
      <Button
        icon="pi pi-ellipsis-h"
        rounded
        text
        aria-label={t('actions.actionsFor', { name: s.name })}
        onClick={(e) => {
          setMenuSource(s);
          menuRef.current.toggle(e);
        }}
      />
    </span>
  );

  return (
    <div className="panel">
      <div className="panel__header">
        <h3 className="panel__title">{t('sources.title')}</h3>
        {isAdmin && <Button label={t('sources.add')} icon="pi pi-plus" size="small" onClick={() => setForm({ source: null })} />}
      </div>
      {sources.error ? (
        <DataErrorState error={sources.error} onRetry={sources.reload} />
      ) : (
        <DataTable value={sources.data ?? []} dataKey="code" className="data-table" loading={sources.loading} rowHover emptyMessage={t('sources.empty')}>
          <Column header={t('sources.columns.source')} body={sourceCell} className="data-col--wide" />
          <Column header={t('sources.columns.kind')} body={kindCell} />
          <Column header={t('sources.fields.coverageArea')} body={(s) => s.coverageArea || <span className="faint">-</span>} />
          <Column header={t('sources.columns.status')} body={(s) => <StatusPill map={SOURCE_STATUS} status={s.status} />} />
          <Column header={t('sources.columns.lastSync')} body={syncCell} />
          <Column header={t('sources.columns.lastIngestion')} body={ingestionCell} />
          {isAdmin && <Column header={t('sources.columns.actions')} body={actionsCell} />}
        </DataTable>
      )}
      {isAdmin && (
        <>
          <Menu model={menuItems} popup ref={menuRef} />
          <SourceFormDialog state={form} onHide={() => setForm(null)} onSaved={sources.reload} />
        </>
      )}
    </div>
  );
}
