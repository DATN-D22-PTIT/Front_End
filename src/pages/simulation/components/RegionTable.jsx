import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { usePreferences } from '@/hooks/usePreferences';
import { formatMetric, formatMetricDelta, metricMeta } from '../utils/metrics';

/**
 * Bảng theo tỉnh của giờ đang xem (UC3.3): giá trị nền, mô phỏng và chênh lệch của chỉ số đang chọn (đơn vị theo tùy chọn
 * người dùng); bấm một dòng để chọn tỉnh (biểu đồ, tô viền trên bản đồ).
 * Chữ hiển thị tính sẵn vào từng dòng: ô của DataTable chỉ vẽ lại khi dữ liệu dòng đổi (đổi chỉ số / đơn vị phải ra dòng mới).
 */
export default function RegionTable({ rows, metric, selectedCode, onSelect, loading }) {
  const { t } = useTranslation('simulation');
  const { prefs } = usePreferences();

  const view = useMemo(() => {
    const meta = metricMeta(metric);
    return rows
      .map((r) => {
        const p = r.predicted?.[metric];
        const b = r.baseline?.[metric];
        const d = p != null && b != null ? p - b : null;
        return {
          regionCode: r.regionCode,
          name: r.regionName || r.regionCode,
          baseline: formatMetric(meta, b, prefs),
          predicted: formatMetric(meta, p, prefs),
          delta: d == null ? null : formatMetricDelta(meta, d, prefs),
          tone: d > 0 ? 'tone-text-danger' : d < 0 ? 'tone-text-info' : 'faint',
        };
      })
      .sort((a, b) => String(a.name).localeCompare(String(b.name), 'vi'));
  }, [rows, metric, prefs]);
  const selection = view.find((r) => r.regionCode === selectedCode) || null;

  return (
    <DataTable
      cellMemo={false}
      value={view}
      dataKey="regionCode"
      className="data-table sim-region-table"
      selectionMode="single"
      selection={selection}
      onSelectionChange={(e) => e.value && onSelect(e.value.regionCode)}
      metaKeySelection={false}
      scrollable
      scrollHeight="flex"
      loading={loading && !rows.length}
      emptyMessage={t('result.noRows')}
      rowHover
    >
      <Column header={t('result.province')} body={(r) => <b>{r.name}</b>} />
      <Column header={t('result.baseline')} body={(r) => <span className="tabular faint">{r.baseline}</span>} />
      <Column header={t('result.predicted')} body={(r) => <b className="tabular">{r.predicted}</b>} />
      <Column header={t('result.delta')} body={(r) => (r.delta == null ? <span className="faint">-</span> : <span className={`tabular ${r.tone}`}>{r.delta}</span>)} />
    </DataTable>
  );
}
