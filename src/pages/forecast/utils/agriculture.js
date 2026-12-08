import { AGRI_HOURS } from '../constants/agriculture';

/**
 * Tóm tắt nông nghiệp của hôm nay (hàm thuần) từ `weather` (forecastAdapter):
 * { et0, rain, balance, soilMoisture, soilMoistureDeep, soilTemp, vpd, vpdMax, vpdMin }; null nếu không có số liệu nông
 * nghiệp. Chỉ số liệu, không gợi ý (chưa có tiêu chuẩn).
 */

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

  return summary;
}
