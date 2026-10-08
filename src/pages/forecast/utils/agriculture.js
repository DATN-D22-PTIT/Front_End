import { AGRI_HOURS, AGRI_THRESHOLDS } from '../constants/agriculture';
import { SOIL_MOISTURE_LEVELS, VPD_LEVELS } from '../constants/levels';

/**
 * Tóm tắt nông nghiệp của hôm nay (hàm thuần) từ `weather` (forecastAdapter):
 * { et0, rain, balance, soilMoisture, soilMoistureDeep, soilTemp, vpd, vpdMax, vpdMin, advice: [{ key, params }] }.
 * advice: khóa gợi ý (forecast:agri.advice.<key>) kèm số liệu để chèn vào câu; null nếu không có số liệu nông nghiệp.
 */

const levelMin = (levels, key) => levels.find((l) => l.key === key).min;
const sum = (values) => (values.length ? values.reduce((a, b) => a + b, 0) : null);

export function buildAgriculture(weather) {
  const today = weather.daily.find((d) => d.dayOffset === 0) ?? null;
  const now = weather.current ?? {};
  const next = weather.hourly.slice(0, AGRI_HOURS);
  const vpds = next.map((h) => h.vpd).filter((v) => v != null);
  const et0Hours = next.map((h) => h.et0).filter((v) => v != null);

  // ET0 / mưa cả ngày lấy từ dự báo ngày; thiếu ET0 ngày thì cộng ET0 theo giờ của 24 giờ tới.
  const et0 = today?.et0Sum ?? sum(et0Hours);
  const rain = today?.precipitationSum ?? null;
  const summary = {
    et0,
    rain,
    balance: et0 != null && rain != null ? rain - et0 : null,
    soilMoisture: now.soilMoisture ?? null,
    soilMoistureDeep: now.soilMoistureDeep ?? null,
    soilTemp: now.soilTemp ?? null,
    vpd: now.vpd ?? null,
    vpdMax: vpds.length ? Math.max(...vpds) : null,
    vpdMin: vpds.length ? Math.min(...vpds) : null,
  };
  const hasAny = Object.values(summary).some((v) => v != null);
  if (!hasAny) return null;

  const dryBelow = levelMin(SOIL_MOISTURE_LEVELS, 'ADEQUATE');
  const wetFrom = levelMin(SOIL_MOISTURE_LEVELS, 'WET');
  const vpdOptimal = levelMin(VPD_LEVELS, 'OPTIMAL');
  const vpdHigh = levelMin(VPD_LEVELS, 'HIGH');
  const advice = [];

  // Cân bằng nước: mưa bù đủ bốc thoát hơi -> giảm tưới; không đủ mà đất khô -> nên tưới; ET0 cao -> theo dõi.
  if (summary.balance != null && summary.balance >= 0 && rain > 0) {
    advice.push({ key: 'rainCovers', params: { rain, et0 } });
  } else if (summary.soilMoisture != null && summary.soilMoisture < dryBelow) {
    advice.push({ key: 'irrigate', params: { deficit: summary.balance != null ? -summary.balance : null } });
  } else if (et0 != null && et0 >= AGRI_THRESHOLDS.et0HighMm) {
    advice.push({ key: 'highDemand', params: { et0 } });
  }
  if (summary.soilMoisture != null && summary.soilMoisture >= wetFrom) advice.push({ key: 'waterlogging', params: {} });
  if (summary.vpdMax != null && summary.vpdMax >= vpdHigh) advice.push({ key: 'vpdHigh', params: { value: summary.vpdMax } });
  else if (summary.vpdMax != null && summary.vpdMax < vpdOptimal) advice.push({ key: 'vpdLow', params: { value: summary.vpdMax } });
  if (summary.soilTemp != null && summary.soilTemp < AGRI_THRESHOLDS.soilColdC) advice.push({ key: 'soilCold', params: { value: summary.soilTemp } });
  if (summary.soilTemp != null && summary.soilTemp > AGRI_THRESHOLDS.soilHotC) advice.push({ key: 'soilHot', params: { value: summary.soilTemp } });
  if (!advice.length) advice.push({ key: 'favorable', params: {} });

  return { ...summary, advice };
}
