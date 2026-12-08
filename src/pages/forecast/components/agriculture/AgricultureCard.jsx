import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { formatTemp, signed } from '@/utils/format';
import { buildAgriculture } from '../../utils/agriculture';
import { kpa, mm, pct } from '../../utils/display';
import './AgricultureCard.css';

/**
 * Mục "Nông nghiệp" của hôm nay: bốc thoát hơi ET0, cân bằng nước (mưa − ET0), độ ẩm / nhiệt độ đất lớp mặt, VPD. Chỉ số
 * liệu, không xếp mức / gợi ý canh tác (chưa có tiêu chuẩn chính thức). Số liệu từ /forecast/hourly + /forecast/daily (service2);
 * backend chưa có các trường này thì thẻ báo chưa có số liệu.
 */
export default function AgricultureCard({ weather, prefs }) {
  const { t } = useTranslation('forecast');
  const agri = useMemo(() => buildAgriculture(weather), [weather]);
  const temp = (v) => formatTemp(v, prefs.tempUnit);

  const header = (
    <div className="panel__header flex-wrap">
      <h3 className="panel__title">
        <i className="pi pi-sitemap mr-2 faint" />
        {t('agri.title')}
      </h3>
      <span className="faint text-12-5">{t('agri.subtitle')}</span>
    </div>
  );

  if (!agri) {
    return (
      <section className="panel agri-card">
        {header}
        <div className="panel__body row gap-10 align-items-center">
          <i className="pi pi-info-circle faint" />
          <span>{t('agri.noData')}</span>
        </div>
      </section>
    );
  }

  const tiles = [
    { key: 'et0', label: t('agri.et0'), value: mm(agri.et0), sub: t('agri.et0Sub'), title: t('detail.hints.et0') },
    {
      key: 'balance',
      label: t('agri.balance'),
      value: agri.balance == null ? '-' : signed(agri.balance, 1, ' mm'),
      sub: t('agri.balanceSub', { rain: mm(agri.rain) }),
      tone: agri.balance == null ? null : agri.balance >= 0 ? 'info' : 'warning',
    },
    {
      key: 'soilMoisture',
      label: t('agri.soilMoisture'),
      value: pct(agri.soilMoisture),
      sub: t('agri.soilMoistureSub', { value: pct(agri.soilMoistureDeep) }),
    },
    { key: 'soilTemp', label: t('agri.soilTemp'), value: temp(agri.soilTemp), sub: t('agri.soilTempSub') },
    {
      key: 'vpd',
      label: t('agri.vpd'),
      value: kpa(agri.vpd),
      sub: agri.vpdMax == null ? null : t('agri.vpdSub', { value: kpa(agri.vpdMax) }),
      title: t('detail.hints.vpd'),
    },
  ];

  return (
    <section className="panel agri-card">
      {header}
      <div className="panel__body stack gap-16">
        <div className="agri-tiles">
          {tiles.map((tile) => (
            <div key={tile.key} className="agri-tile" title={tile.title}>
              <span className="agri-tile__label">{tile.label}</span>
              <b className={`agri-tile__value tabular row gap-6px ${tile.tone ? `tone-text-${tile.tone}` : ''}`}>
                {tile.value}
              </b>
              {tile.sub && <span className="agri-tile__sub">{tile.sub}</span>}
            </div>
          ))}
        </div>
      </div>
      <div className="forecast-card__footer faint text-12">
        <i className="pi pi-info-circle mr-2" />
        {t('agri.note')}
      </div>
    </section>
  );
}
