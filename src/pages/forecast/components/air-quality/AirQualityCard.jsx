import { useTranslation } from 'react-i18next';
import { Button } from 'primereact/button';
import Pill from '@/components/ui/Pill';
import { formatNumber, formatTime } from '@/utils/format';
import { CONCENTRATION_UNIT, POLLUTANTS } from '../../constants/airQuality';
import { AQI_LEVELS } from '../../constants/levels';
import AqiGauge from './AqiGauge';
import LevelScale from '../common/LevelScale';

/**
 * Thẻ "Chất lượng không khí" của tỉnh chứa vị trí đang xem: đồng hồ AQI, mức + lời khuyên sức khỏe,
 * nồng độ PM2.5, PM10, O₃, NO₂, SO₂, CO và nguồn Open-Meteo / CAMS.
 * API lỗi / chưa có -> chỉ thẻ này báo chưa tải được (kèm nút thử lại), các phần khác của trang không đổi.
 */
export default function AirQualityCard({ airQuality }) {
  const { t } = useTranslation('forecast');
  const { status, data, retry } = airQuality;
  const current = data?.current;
  const level = current?.level ?? null;

  const header = (
    <div className="panel__header flex-wrap">
      <h3 className="panel__title">
        <i className="pi pi-heart mr-2 faint" />
        {t('airQuality.title')}
      </h3>
      {data && (
        <span className="row gap-10 flex-wrap faint text-12-5">
          {data.stale && (
            <span title={t('airQuality.staleHint')}>
              <Pill tone="warning" icon="pi pi-history">
                {t('airQuality.stale')}
              </Pill>
            </span>
          )}
          {[data.regionName && t('airQuality.region', { name: data.regionName }), current?.time && t('airQuality.updated', { time: formatTime(current.time) })]
            .filter(Boolean)
            .join(' · ')}
        </span>
      )}
    </div>
  );

  if (!current) {
    let body;
    if (status === 'loading') {
      body = (
        <>
          <i className="pi pi-spin pi-spinner faint" />
          <span>{t('airQuality.loading')}</span>
        </>
      );
    } else if (status === 'none') {
      body = (
        <>
          <i className="pi pi-info-circle faint" />
          <span>{t('airQuality.noRegion')}</span>
        </>
      );
    } else {
      body = (
        <>
          <i className="pi pi-info-circle faint" />
          <span className="flex-1">{status === 'ready' ? t('airQuality.noData') : t('airQuality.unavailable')}</span>
          <Button label={t('common:actions.retry')} icon="pi pi-refresh" size="small" text onClick={retry} />
        </>
      );
    }
    return (
      <section className="panel">
        {header}
        <div className="panel__body row gap-10 align-items-center flex-wrap">{body}</div>
      </section>
    );
  }

  return (
    <section className="panel">
      {header}
      <div className="panel__body">
        {/* --level-color: màu của mức hiện tại cho chấm, khung lời khuyên, ô chất ô nhiễm chính */}
        <div className="aq-card" style={level ? { '--level-color': level.color } : undefined}>
          <div className="aq-card__gauge">
            <AqiGauge aqi={current.aqi} level={level} />
            <div className="aq-card__level">
              <span className="level-dot" />
              {level ? t(level.labelKey) : current.levelLabel || '-'}
            </div>
            {current.dominant && (
              <div className="faint text-12 text-center">
                {t('airQuality.dominant', { name: t(`weather:pollutants.${current.dominant}`) })}
              </div>
            )}
          </div>

          <div className="stack gap-16 min-w-0">
            {level && (
              <p className="aq-advice m-0">
                <i className="pi pi-info-circle" />
                <span>{t(level.adviceKey)}</span>
              </p>
            )}

            <div>
              <div className="faint text-12 mb-2">{t('airQuality.pollutantsTitle', { unit: CONCENTRATION_UNIT })}</div>
              <div className="aq-pollutants">
                {POLLUTANTS.map((p) => (
                  <div
                    key={p.key}
                    className={`aq-pollutant ${current.dominant === p.key ? 'aq-pollutant--dominant' : ''}`}
                    title={t(`weather:pollutants.${p.key}`)}
                  >
                    <span className="aq-pollutant__symbol">{p.symbol}</span>
                    <b className="tabular">{current[p.key] == null ? '-' : formatNumber(current[p.key], p.digits)}</b>
                    <span className="faint text-11">{CONCENTRATION_UNIT}</span>
                  </div>
                ))}
              </div>
            </div>

            <LevelScale levels={AQI_LEVELS} />
          </div>
        </div>
      </div>
      <div className="aq-card__footer faint text-12">
        <i className="pi pi-database mr-2" />
        {t('airQuality.source')}
      </div>
    </section>
  );
}
