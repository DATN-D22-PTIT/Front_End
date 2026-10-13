import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { formatTemp, signed } from '@/utils/format';
import { AGRI_ADVICE_STYLE } from '../../constants/agriculture';
import { buildAgriculture } from '../../utils/agriculture';
import { kpa, mm, pct } from '../../utils/display';
import { soilMoistureLevelOf, vpdLevelOf } from '../../utils/levels';
import './AgricultureCard.css';

/**
 * Mục "Nông nghiệp" của hôm nay: bốc thoát hơi ET0, cân bằng nước (mưa − ET0), độ ẩm / nhiệt độ đất lớp mặt, VPD và
 * gợi ý ngắn (tưới, chống úng, nấm bệnh, phun thuốc...). Số liệu từ /forecast/hourly + /forecast/daily (service2);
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

  const soil = soilMoistureLevelOf(agri.soilMoisture);
  const vpd = vpdLevelOf(agri.vpd);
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
      level: soil,
    },
    { key: 'soilTemp', label: t('agri.soilTemp'), value: temp(agri.soilTemp), sub: t('agri.soilTempSub') },
    {
      key: 'vpd',
      label: t('agri.vpd'),
      value: kpa(agri.vpd),
      sub: agri.vpdMax == null ? null : t('agri.vpdSub', { value: kpa(agri.vpdMax) }),
      level: vpd,
      title: t('detail.hints.vpd'),
    },
  ];

  // Số liệu chèn vào câu gợi ý: value là nhiệt độ đất (soilCold / soilHot) hoặc VPD (vpdHigh / vpdLow).
  const adviceText = ({ key, params }) => {
    const value = key.startsWith('soil') ? temp(params.value) : kpa(params.value);
    return t(`agri.advice.${key}`, { rain: mm(params.rain), et0: mm(params.et0), deficit: mm(params.deficit), value });
  };

  return (
    <section className="panel agri-card">
      {header}
      <div className="panel__body stack gap-16">
        <div className="agri-tiles">
          {tiles.map((tile) => (
            <div key={tile.key} className="agri-tile" title={tile.title}>
              <span className="agri-tile__label">{tile.label}</span>
              <b className={`agri-tile__value tabular row gap-6px ${tile.tone ? `tone-text-${tile.tone}` : ''}`}>
                {tile.level && <span className="level-dot" style={{ '--level-color': tile.level.color }} />}
                {tile.value}
              </b>
              {tile.level && <span className="agri-tile__level">{t(tile.level.labelKey)}</span>}
              {tile.sub && <span className="agri-tile__sub">{tile.sub}</span>}
            </div>
          ))}
        </div>

        <ul className="agri-advice">
          {agri.advice.map((a) => {
            const style = AGRI_ADVICE_STYLE[a.key];
            return (
              <li key={a.key} className={`agri-advice__item agri-advice__item--${style.tone}`}>
                <i className={style.icon} />
                <span>{adviceText(a)}</span>
              </li>
            );
          })}
        </ul>
      </div>
      <div className="forecast-card__footer faint text-12">
        <i className="pi pi-info-circle mr-2" />
        {t('agri.note')}
      </div>
    </section>
  );
}
