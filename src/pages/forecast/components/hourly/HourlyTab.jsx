import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import WeatherIcon from '@/components/ui/WeatherIcon';
import LineChart from '@/components/ui/LineChart';
import { WEATHER_CONDITIONS } from '@/constants/weatherConditions';
import { formatTemp, formatWind } from '@/utils/format';
import { windDirectionText } from '@/utils/weatherCode';
import { airAt } from '../../utils/airQuality';
import { buildHourlyCharts } from '../../utils/hourlyChart';
import { notableThunderOf } from '../../utils/levels';
import HourlyMetricSwitch from './HourlyMetricSwitch';
import { HOURLY_CHART_ANCHOR } from '../../constants/hourlyMetrics';
import HourDetail from './HourDetail';
import LevelScale from '../common/LevelScale';
import WindArrow from '../common/WindArrow';

/**
 * Dự báo theo giờ trong ngày (UC2.3): dải thẻ giờ, biểu đồ theo chỉ số chọn (nhiệt độ & mưa, lượng mưa, điểm sương,
 * gió, mây các tầng, độ ẩm, áp suất mực biển, tầm nhìn, dông sét, bức xạ, UV, nông nghiệp, chất lượng không khí) và
 * "Chi tiết giờ" của giờ đang chọn / đang rê chuột. Một chỉ số có thể gồm nhiều biểu đồ xếp dọc (mỗi biểu đồ một đơn
 * vị); con trỏ giờ đồng bộ giữa các biểu đồ.
 *
 * @param airQuality kết quả useAirQuality ({ status, data }) - lỗi thì riêng chỉ số "Không khí" báo chưa có dữ liệu
 */
export default function HourlyTab({ weather, prefs, airQuality, metric, onMetricChange }) {
  const { t } = useTranslation('forecast');
  const hours = weather.hourly;
  const now = t('common:time.now');
  const [selected, setSelected] = useState(0);
  const [hovered, setHovered] = useState(null);
  const stripRef = useRef(null);

  // Đổi vị trí -> quay về giờ hiện tại.
  useEffect(() => {
    setSelected(0);
    setHovered(null);
  }, [hours]);

  const labels = useMemo(() => hours.map((h, i) => (i === 0 ? now : h.label)), [hours, now]);
  const charts = useMemo(
    () => buildHourlyCharts(metric, { hours, airQuality: airQuality.data, prefs, t }),
    [metric, hours, airQuality.data, prefs, t],
  );

  // Chọn giờ trên biểu đồ -> cuộn dải thẻ giờ tới thẻ đó (chỉ cuộn ngang, không kéo cả trang).
  const selectFromChart = (i) => {
    setSelected(i);
    const strip = stripRef.current;
    const card = strip?.children[i];
    if (!card) return;
    const left = card.offsetLeft - strip.offsetLeft;
    if (left < strip.scrollLeft || left + card.offsetWidth > strip.scrollLeft + strip.clientWidth) {
      strip.scrollTo({ left: left - (strip.clientWidth - card.offsetWidth) / 2, behavior: 'smooth' });
    }
  };

  const detailIndex = Math.min(hovered ?? selected, Math.max(0, hours.length - 1));
  const detailHour = hours[detailIndex];
  const metricLabel = t(`hourly.metrics.${metric}`);

  const renderChart = () => {
    if (charts) {
      return (
        <div className="stack gap-16">
          {charts.map((c) => (
            <div key={c.key}>
              {c.title && <div className="hourly-chart__title">{c.title}</div>}
              <LineChart
                labels={labels}
                {...c.props}
                activeIndex={hovered ?? selected}
                onHover={setHovered}
                onSelect={selectFromChart}
                ariaLabel={c.title || metricLabel}
              />
              {c.levels && <LevelScale levels={c.levels} title={c.levelsTitle} showRange={c.showRange ?? true} />}
            </div>
          ))}
        </div>
      );
    }
    if (metric === 'aqi' && airQuality.status === 'loading') {
      return (
        <div className="empty">
          <i className="pi pi-spin pi-spinner" />
          {t('airQuality.loading')}
        </div>
      );
    }
    if (metric === 'aqi' && airQuality.status !== 'ready') {
      return (
        <div className="empty">
          <i className="pi pi-info-circle" />
          {airQuality.status === 'none' ? t('airQuality.noRegion') : t('hourly.aqiUnavailable')}
        </div>
      );
    }
    return (
      <div className="empty">
        <i className="pi pi-info-circle" />
        {t('hourly.noMetricData', { metric: metricLabel })}
      </div>
    );
  };

  return (
    <div className="stack gap-16">
      <div className="panel">
        <div className="panel__header">
          <h3 className="panel__title">{t('hourly.title')}</h3>
          <span className="faint text-12-5">{t('hourly.next24h')}</span>
        </div>
        <div className="panel__body">
          <div className="hour-strip" ref={stripRef}>
            {hours.map((h, i) => {
              const thunder = notableThunderOf(h.thunderRisk);
              return (
              <button
                type="button"
                key={`${i}-${h.label}`}
                className={`hour-cell ${i === 0 ? 'hour-cell--now' : ''} ${i === selected ? 'hour-cell--active' : ''}`}
                title={t(WEATHER_CONDITIONS[h.condition].labelKey)}
                aria-pressed={i === selected}
                onClick={() => setSelected(i)}
              >
                {thunder && (
                  <i
                    className="pi pi-bolt hour-cell__thunder"
                    style={{ '--level-color': thunder.color }}
                    title={t('thunder.riskValue', { level: t(thunder.labelKey) })}
                  />
                )}
                <span className="hour-cell__time">{i === 0 ? now : h.label}</span>
                <WeatherIcon condition={h.condition} size={30} />
                <b className="tabular">{formatTemp(h.temp, prefs.tempUnit, false)}</b>
                <span className="hour-cell__rain">
                  <i className="pi pi-cloud" /> {h.rainChance == null ? '-' : `${h.rainChance}%`}
                </span>
                <span className="hour-cell__wind tabular" title={windDirectionText(h.windDirection)}>
                  <WindArrow degrees={h.windDegrees} />
                  {formatWind(h.windSpeed, prefs.windUnit)}
                </span>
              </button>
              );
            })}
          </div>

          <div className="mt-4 hourly-chart" id={HOURLY_CHART_ANCHOR}>
            <HourlyMetricSwitch value={metric} onChange={onMetricChange} />
            <div className="mt-3">{renderChart()}</div>
          </div>
        </div>
      </div>

      {detailHour && (
        <HourDetail
          hour={detailHour}
          isNow={detailIndex === 0}
          air={airAt(airQuality.data, detailHour.time)}
          airStatus={airQuality.status}
          prefs={prefs}
        />
      )}
    </div>
  );
}
