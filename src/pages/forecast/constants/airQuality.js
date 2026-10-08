/** Chất lượng không khí trên trang Dự báo (GET /map/air-quality/{regionCode} của service1). */

/** Số giờ dự báo chất lượng không khí cần tải (khớp 24 giờ của biểu đồ theo giờ). */
export const AIR_QUALITY_HOURS = 24;

/** id của thẻ Chất lượng không khí (chip AQI ở thẻ thời tiết hiện tại cuộn tới đây). */
export const AIR_QUALITY_ANCHOR = 'air-quality';

/**
 * Các chất ô nhiễm hiện trong thẻ (trường của `current`); symbol là ký hiệu hóa học (không dịch),
 * tên đầy đủ: weather:pollutants.<key>. Đơn vị µg/m³ theo Open-Meteo.
 */
export const POLLUTANTS = [
  { key: 'pm25', symbol: 'PM2.5', digits: 1 },
  { key: 'pm10', symbol: 'PM10', digits: 1 },
  { key: 'o3', symbol: 'O₃', digits: 0 },
  { key: 'no2', symbol: 'NO₂', digits: 1 },
  { key: 'so2', symbol: 'SO₂', digits: 1 },
  { key: 'co', symbol: 'CO', digits: 0 },
];

/** Đơn vị nồng độ (ký hiệu SI, không dịch). */
export const CONCENTRATION_UNIT = 'µg/m³';

/** Tên chất ô nhiễm chính backend có thể trả (biến Open-Meteo hoặc tên rút gọn) -> khóa trong POLLUTANTS / weather:pollutants. */
export const POLLUTANT_ALIASES = {
  pm2_5: 'pm25',
  'pm2.5': 'pm25',
  pm25: 'pm25',
  pm10: 'pm10',
  ozone: 'o3',
  o3: 'o3',
  nitrogen_dioxide: 'no2',
  no2: 'no2',
  sulphur_dioxide: 'so2',
  sulfur_dioxide: 'so2',
  so2: 'so2',
  carbon_monoxide: 'co',
  co: 'co',
  dust: 'dust',
};
