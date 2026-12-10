import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Calendar } from 'primereact/calendar';
import { Dropdown } from 'primereact/dropdown';
import { Button } from 'primereact/button';
import { dataApi } from '@/services/dataApi';
import { useToast } from '@/hooks/useToast';
import { usePreferences } from '@/hooks/usePreferences';
import { DATA_PAGE, OBSERVATION_CHART_MAX_POINTS, OBSERVATION_GRANULARITY, OBSERVATION_RANGE, WEATHER_METRICS } from '@/constants/data';
import { formatDate, formatDateTime } from '@/utils/format';
import { getErrorMessage } from '@/utils/apiError';
import { toDate } from '@/utils/weatherCode';
import { useAdminQuery } from '@/pages/admin/hooks/useAdminQuery';
import { dateRangeParams } from '@/pages/admin/utils/audit';
import { metricText } from '../../utils/metrics';
import { defaultRange, rangeDays } from '../../utils/dates';
import DataErrorState from '../common/DataErrorState';
import FilterActions from '../common/FilterActions';
import ObservationChart from './ObservationChart';

/** Lỗi khoảng ngày ({ key, options } namespace data) hoặc null. */
function rangeError(range) {
  if (!range?.[0]) return { key: 'observations.rangeRequired' };
  if (rangeDays(range) > OBSERVATION_RANGE.MAX_DAYS) return { key: 'observations.rangeTooLong', options: { count: OBSERVATION_RANGE.MAX_DAYS } };
  return null;
}

const fetchSeries = (params, options) => dataApi.observationSeries(params, { ...options, maxPoints: OBSERVATION_CHART_MAX_POINTS });

/**
 * Tra cứu dữ liệu thực đo (UC5.2, GET /data/observations): chọn tỉnh / thành, khoảng ngày (tối đa
 * OBSERVATION_RANGE.MAX_DAYS ngày mỗi lần), độ phân giải giờ / ngày → biểu đồ một chỉ số + bảng phân trang phía server.
 * "Xuất Excel" tạo yêu cầu xuất bộ OBSERVATIONS cùng điều kiện rồi mở thẻ Xuất dữ liệu.
 */
export default function ObservationsTab({ provinces, onExportCreated }) {
  const { t, i18n } = useTranslation('data');
  const toast = useToast();
  const { prefs } = usePreferences();
  // Điều kiện mặc định (lúc mở thẻ / nút Xóa bộ lọc): vị trí mặc định của người dùng nếu là tỉnh / thành, defaultRange().
  const defaultCode = prefs.defaultRegion?.code;
  const initial = useMemo(() => {
    const preferred = provinces.find((p) => p.code === defaultCode);
    return { region: (preferred ?? provinces[0])?.code ?? null, range: defaultRange(), granularity: OBSERVATION_GRANULARITY[0] };
  }, [provinces, defaultCode]);
  const [draft, setDraft] = useState(initial);
  const [applied, setApplied] = useState(initial);
  const [page, setPage] = useState({ first: 0, rows: DATA_PAGE.SIZE });
  const [error, setError] = useState(null);
  const [exporting, setExporting] = useState(false);

  const query = useMemo(
    () => ({ regionCode: applied.region ?? undefined, ...dateRangeParams(applied.range), granularity: applied.granularity }),
    [applied],
  );
  const enabled = Boolean(applied.region);
  const series = useAdminQuery(fetchSeries, query, { enabled });
  const rows = useAdminQuery(dataApi.observations, { ...query, page: Math.floor(page.first / page.rows), size: page.rows }, { enabled });
  const total = rows.data?.total ?? 0;

  const set = (field) => (v) => {
    setDraft((d) => ({ ...d, [field]: v }));
    if (field === 'range') setError(null);
  };
  const apply = (filters) => {
    const err = rangeError(filters.range);
    setError(err);
    if (err) return;
    setApplied(filters);
    setPage((p) => ({ ...p, first: 0 }));
    series.reload();
    rows.reload();
  };

  const granularityOptions = useMemo(() => OBSERVATION_GRANULARITY.map((v) => ({ value: v, label: t(`granularity.${v}`) })), [t]);
  const regionName = provinces.find((p) => p.code === applied.region)?.name;

  const exportExcel = async () => {
    setExporting(true);
    try {
      await dataApi.createExport({ dataset: 'OBSERVATIONS', regionCodes: [applied.region], ...dateRangeParams(applied.range) });
      toast.success(t('exports.created'));
      onExportCreated?.();
    } catch (err) {
      toast.error(getErrorMessage(err, t('exports.createFailed')));
    } finally {
      setExporting(false);
    }
  };

  const timeCell = (o) => {
    const d = toDate(o.observedAt);
    return <span className="tabular nowrap">{applied.granularity === 'DAILY' ? formatDate(d) : formatDateTime(d)}</span>;
  };

  return (
    <div className="stack gap-16">
      <div className="panel">
        <div className="panel__body">
          <div className="filter-bar data-filter-bar data-filter-bar--2">
            <div className="field">
              <label htmlFor="obs-range">{t('filters.range')}</label>
              <Calendar
                inputId="obs-range"
                locale={i18n.language}
                value={draft.range}
                onChange={(e) => set('range')(e.value)}
                selectionMode="range"
                placeholder={t('filters.rangePlaceholder')}
                maxDate={new Date()}
                showIcon
                readOnlyInput
                className={`w-full ${error ? 'p-invalid' : ''}`}
              />
            </div>
            <div className="field">
              <label htmlFor="obs-region">{t('filters.province')}</label>
              <Dropdown
                inputId="obs-region"
                value={draft.region}
                options={provinces}
                optionLabel="name"
                optionValue="code"
                filter
                placeholder={t('filters.provincePlaceholder')}
                onChange={(e) => set('region')(e.value)}
                className="w-full"
              />
            </div>
            <div className="field">
              <label htmlFor="obs-granularity">{t('filters.granularity')}</label>
              <Dropdown inputId="obs-granularity" value={draft.granularity} options={granularityOptions} onChange={(e) => set('granularity')(e.value)} className="w-full" />
            </div>
            <FilterActions
              applyLabel={t('observations.search')}
              applyDisabled={!draft.region}
              onApply={() => apply(draft)}
              onReset={() => {
                setDraft(initial);
                apply(initial);
              }}
            />
          </div>
          {error && <small className="p-error data-filter-bar__error">{t(error.key, error.options)}</small>}
          {!error && <small className="faint data-filter-bar__error">{t('observations.rangeHint', { count: OBSERVATION_RANGE.MAX_DAYS })}</small>}
        </div>
      </div>

      {!enabled ? (
        <div className="panel empty">
          <i className="pi pi-map-marker" />
          {t('observations.chooseProvince')}
        </div>
      ) : (
        <>
          <ObservationChart series={series} granularity={applied.granularity} />

          <div className="panel">
            <div className="panel__header">
              <h3 className="panel__title">
                {t('observations.records', { count: total })}
                {regionName && <span className="faint data-panel-sub"> · {regionName}</span>}
              </h3>
              <Button
                label={t('common:actions.exportExcel')}
                icon="pi pi-file-excel"
                size="small"
                outlined
                onClick={exportExcel}
                loading={exporting}
                disabled={total === 0}
              />
            </div>
            {rows.error ? (
              <DataErrorState error={rows.error} onRetry={rows.reload} />
            ) : (
              <DataTable
                value={rows.data?.items ?? []}
                lazy
                dataKey="observedAt"
                className="data-table"
                loading={rows.loading}
                paginator
                first={page.first}
                rows={page.rows}
                rowsPerPageOptions={DATA_PAGE.SIZES}
                totalRecords={total}
                onPage={(e) => setPage({ first: e.first, rows: e.rows })}
                rowHover
                emptyMessage={t('observations.empty')}
                paginatorTemplate="CurrentPageReport PrevPageLink PageLinks NextPageLink RowsPerPageDropdown"
                currentPageReportTemplate={t('pageReport')}
              >
                <Column header={t('observations.columns.time')} body={timeCell} />
                {WEATHER_METRICS.map((m) => (
                  <Column
                    key={m.key}
                    header={t(m.labelKey)}
                    body={(o) => <span className="tabular nowrap">{metricText(m, o[m.key], prefs)}</span>}
                  />
                ))}
                <Column header={t('observations.columns.source')} body={(o) => <span className="faint text-12">{o.sourceCode || '-'}</span>} />
              </DataTable>
            )}
          </div>
        </>
      )}
    </div>
  );
}
