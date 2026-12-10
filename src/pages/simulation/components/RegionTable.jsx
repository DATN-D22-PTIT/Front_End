import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { usePreferences } from '@/hooks/usePreferences';
import { windArrowAngle } from '@/utils/meteo';
import { windDirectionLabel } from '@/utils/weatherCode';
import { formatMetric, formatMetricDelta, isVisibleDelta, metricMeta } from '../utils/metrics';

function WindCell({ text, deg, bold }) {
  const Tag = bold ? 'b' : 'span';
  if (deg == null) return <Tag className={`tabular${bold ? '' : ' faint'}`}>{text}</Tag>;
  const angle = windArrowAngle(deg);
  return (
    <span className="sim-wind-cell">
      <Tag className={`tabular${bold ? '' : ' faint'}`}>{text}</Tag>
      <span className="sim-wind-dir" title={`${windDirectionLabel(deg)} (${Math.round(deg)}°)`}>
        <svg viewBox="-7 -7 14 14" width="12" height="12" aria-hidden="true">
          <path d="M0,-6 L4.5,4.5 L0,2 L-4.5,4.5 Z" transform={`rotate(${angle})`} fill="currentColor" />
        </svg>
        {windDirectionLabel(deg)}
      </span>
    </span>
  );
}

/**
 * Bảng theo tỉnh của giờ đang xem (UC3.3): giá trị nền, mô phỏng và chênh lệch của chỉ số đang chọn (đơn vị theo tùy chọn
 * người dùng). Tỉnh của kịch bản lên đầu, rồi tới tỉnh chênh lệch nhiều; tỉnh không đổi ghi "Không đổi". Bấm một dòng để chọn tỉnh (biểu đồ, tô viền trên bản đồ). Khi chọn gió hiển thị kèm mũi tên và hướng gió.
 *
 * @param context  ngữ cảnh i18n của phiên (resultContext)
 */
export default function RegionTable({ rows, metric, scenarioCodes, selectedCode, onSelect, loading, context }) {
  const { t } = useTranslation('simulation');
  const { prefs } = usePreferences();
  const isWind = metric === 'windSpeed';

  const view = useMemo(() => {
    const meta = metricMeta(metric);
    return rows
      .map((r) => {
        const p = r.predicted?.[metric];
        const b = r.baseline?.[metric];
        const d = p != null && b != null ? p - b : null;
        const changed = d != null && isVisibleDelta(meta, d, prefs);
        return {
          regionCode: r.regionCode,
          name: r.regionName || r.regionCode,
          baseline: formatMetric(meta, b, prefs),
          predicted: formatMetric(meta, p, prefs),
          bDir: isWind ? r.baseline?.windDirection : null,
          pDir: isWind ? r.predicted?.windDirection : null,
          inScenario: Boolean(scenarioCodes?.includes(r.regionCode)),
          size: changed ? Math.abs(d) : 0,
          delta: d == null ? null : changed ? formatMetricDelta(meta, d, prefs) : t('result.unchanged'),
          tone: !changed ? 'faint' : d > 0 ? 'tone-text-danger' : 'tone-text-info',
        };
      })
      .sort((a, b) => b.inScenario - a.inScenario || b.size - a.size || String(a.name).localeCompare(String(b.name), 'vi'));
  }, [rows, metric, isWind, prefs, scenarioCodes, t]);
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
      <Column header={t('result.province')} body={(r) => (
          <>
            <b>{r.name}</b>
            {r.inScenario && <div className="sim-scenario-tag">{t('result.inScenario')}</div>}
          </>
        )}
      />
      <Column header={t('result.baseline', { context })} body={(r) => <WindCell text={r.baseline} deg={r.bDir} />} />
      <Column header={t('result.predicted', { context })} body={(r) => <WindCell text={r.predicted} deg={r.pDir} bold />} />
      <Column header={t('result.delta')} body={(r) => (r.delta == null ? <span className="faint">-</span> : <span className={`tabular ${r.tone}`}>{r.delta}</span>)} />
    </DataTable>
  );
}
