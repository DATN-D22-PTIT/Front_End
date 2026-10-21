import { useTranslation } from 'react-i18next';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Skeleton } from 'primereact/skeleton';
import { INGESTION_SUMMARY_CARDS } from '@/constants/data';
import { formatDateTime, formatNumber } from '@/utils/format';
import { toDate } from '@/utils/weatherCode';
import DataErrorState from '../common/DataErrorState';

/** Số của một thẻ: tổng (statuses = null) hoặc cộng các trạng thái trong byStatus. */
const cardValue = (data, card) =>
  card.statuses ? card.statuses.reduce((sum, s) => sum + (data.byStatus?.[s] ?? 0), 0) : data.total ?? 0;

/** Tỉ lệ lỗi (%) của một nguồn; chưa có bản ghi -> null. */
const failureRate = (s) => (s.total ? (s.failed / s.total) * 100 : null);

/**
 * Tổng hợp dữ liệu đầu vào (GET /data/ingestions/summary) trong khoảng ngày đang lọc: thẻ số bản ghi theo trạng thái và
 * bảng theo nguồn (tổng, lỗi, tỉ lệ lỗi, lần thu thập gần nhất).
 * @param summary  kết quả useAdminQuery { data, error, loading, reload }
 */
export default function IngestionSummary({ summary }) {
  const { t } = useTranslation('data');
  const { data, error, loading, reload } = summary;

  if (error && !data) {
    return (
      <div className="panel">
        <DataErrorState error={error} onRetry={reload} />
      </div>
    );
  }

  return (
    <div className="data-summary">
      <div className="data-stats" aria-busy={loading}>
        {INGESTION_SUMMARY_CARDS.map((c) => (
          <div key={c.key} className="panel data-stat">
            <span className={`data-stat__icon tone-${c.tone}`}>
              <i className={c.icon} />
            </span>
            <div className="stack min-w-0">
              <span className="data-stat__label">{t(`ingestion.summary.${c.key}`)}</span>
              {data ? <b className="data-stat__value tabular">{formatNumber(cardValue(data, c))}</b> : <Skeleton className="data-stat__skeleton" />}
            </div>
          </div>
        ))}
      </div>

      <div className="panel">
        <div className="panel__header">
          <h3 className="panel__title">{t('ingestion.summary.bySource')}</h3>
        </div>
        <DataTable
          value={data?.bySource ?? []}
          dataKey="sourceCode"
          className="data-table"
          loading={loading && !data}
          emptyMessage={t('ingestion.summary.empty')}
        >
          <Column
            header={t('ingestion.columns.source')}
            body={(s) => (
              <span className="stack min-w-0">
                <b>{s.sourceName || s.sourceCode}</b>
                {s.sourceName && <span className="faint text-12">{s.sourceCode}</span>}
              </span>
            )}
          />
          <Column header={t('ingestion.summary.total')} body={(s) => <span className="tabular">{formatNumber(s.total)}</span>} />
          <Column
            header={t('ingestion.summary.failed')}
            body={(s) => <span className={`tabular ${s.failed ? 'tone-text-danger' : ''}`}>{formatNumber(s.failed ?? 0)}</span>}
          />
          <Column
            header={t('ingestion.summary.failureRate')}
            body={(s) => {
              const rate = failureRate(s);
              return <span className="tabular">{rate == null ? '-' : `${formatNumber(rate, 1)}%`}</span>;
            }}
          />
          <Column
            header={t('ingestion.summary.lastCollectedAt')}
            body={(s) => <span className="tabular nowrap">{formatDateTime(toDate(s.lastCollectedAt))}</span>}
          />
        </DataTable>
      </div>
    </div>
  );
}
