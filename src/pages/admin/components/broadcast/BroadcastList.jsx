import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Button } from 'primereact/button';
import { useAuth } from '@/hooks/useAuth';
import { adminApi } from '@/services/adminApi';
import { formatDateTime } from '@/utils/format';
import { toDate } from '@/utils/weatherCode';
import Pill from '@/components/ui/Pill';
import { ADMIN_PAGE, BROADCAST_SEVERITY } from '../../constants/admin';
import { useAdminQuery } from '../../hooks/useAdminQuery';
import AdminErrorState from '../common/AdminErrorState';

/**
 * Thông báo hệ thống đã gửi (GET /notifications/broadcasts), mới nhất trước, phân trang phía server. createdBy là mã
 * quản trị viên gửi (của chính mình thì hiện "bởi bạn").
 * @param version  tăng sau mỗi lần gửi: tải lại và về trang đầu
 */
export default function BroadcastList({ version }) {
  const { t } = useTranslation('admin');
  const { user: me } = useAuth();
  const [page, setPage] = useState({ first: 0, rows: ADMIN_PAGE.SIZES[0] });
  const list = useAdminQuery(adminApi.broadcasts, { page: Math.floor(page.first / page.rows), size: page.rows });
  const { reload } = list;

  useEffect(() => {
    if (!version) return;
    setPage((p) => ({ ...p, first: 0 }));
    reload();
  }, [version, reload]);

  return (
    <div className="panel admin-broadcast__list">
      <div className="panel__header">
        <h3 className="panel__title">{t('broadcast.listTitle')}</h3>
        <Button icon="pi pi-refresh" rounded text aria-label={t('common:actions.retry')} onClick={reload} disabled={list.loading} />
      </div>
      {list.error ? (
        <AdminErrorState error={list.error} onRetry={reload} compact />
      ) : (
        <DataTable
          value={list.data?.items ?? []}
          lazy
          dataKey="id"
          className="data-table"
          loading={list.loading}
          paginator
          first={page.first}
          rows={page.rows}
          totalRecords={list.data?.total ?? 0}
          onPage={(e) => setPage({ first: e.first, rows: e.rows })}
          rowHover
          emptyMessage={t('broadcast.empty')}
          paginatorTemplate="CurrentPageReport PrevPageLink NextPageLink"
          currentPageReportTemplate={t('broadcast.pageReport')}
        >
          <Column
            header={t('broadcast.columns.title')}
            body={(b) => (
              <span className="stack gap-6px min-w-0">
                <b className="admin-broadcast__title">{b.title}</b>
                {b.content && <span className="faint text-12-5 admin-broadcast__content">{b.content}</span>}
              </span>
            )}
          />
          <Column
            header={t('broadcast.columns.severity')}
            body={(b) => {
              const s = BROADCAST_SEVERITY[b.severity];
              return <Pill tone={s?.tone || 'neutral'}>{s ? t(s.labelKey) : b.severity}</Pill>;
            }}
          />
          <Column
            header={t('broadcast.columns.createdAt')}
            body={(b) => (
              <span className="stack">
                <span className="tabular nowrap">{formatDateTime(toDate(b.createdAt))}</span>
                {b.createdBy && (
                  <span className="faint text-12 admin-broadcast__by">
                    {b.createdBy === me?.id ? t('broadcast.byYou') : t('broadcast.by', { name: b.createdByName || b.createdBy })}
                  </span>
                )}
              </span>
            )}
          />
        </DataTable>
      )}
    </div>
  );
}
