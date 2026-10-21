import { useTranslation } from 'react-i18next';
import { usePreferences } from '@/hooks/usePreferences';
import { signed } from '@/utils/format';
import { formatParamValue, metricByParam, metricLabel } from '../utils/metrics';

/**
 * Tóm tắt các thông số đã điều chỉnh (khác 0) của kịch bản, vd. "Nhiệt độ +2°C · Lượng mưa +30%".
 * params: danh mục /simulation/params (để biết kiểu DELTA / PERCENT và đơn vị); chưa có thì hiện số thô.
 */
export default function ParamChips({ values, params }) {
  const { t } = useTranslation('simulation');
  const { prefs } = usePreferences();
  const byKey = new Map((params || []).map((p) => [p.key, p]));
  const entries = Object.entries(values || {}).filter(([, v]) => v != null && Number(v) !== 0);
  if (!entries.length) return <span className="faint">{t('params.none')}</span>;

  return (
    <span className="sim-chips">
      {entries.map(([key, v]) => {
        const p = byKey.get(key);
        const meta = metricByParam(key);
        return (
          <span key={key} className={`sim-chip ${v > 0 ? 'sim-chip--up' : 'sim-chip--down'}`}>
            {meta && <i className={meta.icon} />}
            {metricLabel(meta, key)} <b className="tabular">{p ? formatParamValue(p, v, prefs) : signed(Number(v), 1)}</b>
          </span>
        );
      })}
    </span>
  );
}
