import { useTranslation } from 'react-i18next';
import { Dialog } from 'primereact/dialog';
import { Button } from 'primereact/button';
import Pill from '@/components/ui/Pill';
import { MODEL_METRIC_DIGITS, MODEL_STATUS } from '@/constants/data';
import { formatDateTime, formatNumber } from '@/utils/format';
import { toDate } from '@/utils/weatherCode';
import { useLastValue } from '@/pages/admin/hooks/useLastValue';
import { valueText } from '../../utils/keyValue';
import StatusPill from '../common/StatusPill';

const metricNumber = (v) => formatNumber(v, MODEL_METRIC_DIGITS);

/** Bảng khóa / giá trị (chỉ số, thông tin huấn luyện); rỗng -> chữ "Chưa có". */
function KeyValueTable({ value, emptyText }) {
  const entries = value && typeof value === 'object' ? Object.entries(value) : [];
  if (!entries.length) return <span className="faint">{emptyText}</span>;
  return (
    <table className="data-kv-table">
      <tbody>
        {entries.map(([k, v]) => (
          <tr key={k}>
            <th scope="row">{k}</th>
            <td className="tabular">{valueText(v, metricNumber)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/**
 * Chi tiết một phiên bản model AI (dữ liệu của dòng trong danh sách GET /data/models): mục đích, trạng thái, artifact,
 * chỉ số đánh giá, thông tin huấn luyện, ghi chú thay đổi, mốc thời gian.
 * @param model  model đang xem, null = đóng
 */
export default function ModelDetailDialog({ model, onHide }) {
  const { t } = useTranslation('data');
  const m = useLastValue(model);
  const date = (v) => <span className="tabular">{formatDateTime(toDate(v))}</span>;

  const rows = m
    ? [
        { key: 'purpose', value: t(`modelPurposes.${m.purpose}`, { defaultValue: m.purpose }) },
        {
          key: 'status',
          value: (
            <span className="row gap-6px flex-wrap">
              <StatusPill map={MODEL_STATUS} status={m.status} />
              {m.loaded && (
                <Pill tone="brand" plain icon="pi pi-bolt">
                  {t('models.loaded')}
                </Pill>
              )}
            </span>
          ),
        },
        { key: 'framework', value: m.framework || '-' },
        { key: 'artifactPath', value: m.artifactPath ? <code className="data-mono data-wrap">{m.artifactPath}</code> : '-' },
        { key: 'metrics', value: <KeyValueTable value={m.metrics} emptyText={t('models.noMetrics')} /> },
        { key: 'trainingInfo', value: <KeyValueTable value={m.trainingInfo} emptyText={t('models.noTrainingInfo')} /> },
        { key: 'changelog', value: m.changelog ? <span className="data-prewrap">{m.changelog}</span> : '-' },
        { key: 'deployedAt', value: m.deployedAt ? date(m.deployedAt) : '-' },
        { key: 'createdBy', value: m.createdBy || '-' },
        { key: 'createdAt', value: date(m.createdAt) },
        { key: 'updatedAt', value: m.updatedAt ? date(m.updatedAt) : '-' },
      ]
    : [];

  return (
    <Dialog
      header={m ? `${m.name} ${m.version}` : ''}
      visible={Boolean(model)}
      onHide={onHide}
      className="data-dialog data-dialog--detail"
      modal
      dismissableMask
      footer={<Button label={t('common:actions.close')} onClick={onHide} />}
    >
      {m && (
        <dl className="data-detail">
          <div className="data-detail__row">
            <dt>{t('models.fields.id')}</dt>
            <dd>
              <code className="data-mono data-wrap faint">{m.id}</code>
            </dd>
          </div>
          {rows.map((r) => (
            <div key={r.key} className="data-detail__row">
              <dt>{t(`models.fields.${r.key}`)}</dt>
              <dd>{r.value}</dd>
            </div>
          ))}
        </dl>
      )}
    </Dialog>
  );
}
