/**
 * Danh mục tình trạng thời tiết và độ tin cậy dự báo (dữ liệu thật, không phải dữ liệu giả lập).
 * utils/forecastAdapter quy đổi mã nhóm thời tiết / độ tin cậy của service2 sang các mã dưới đây; mã tình trạng cũng là
 * khóa icon của WeatherIcon. Nhãn lưu dưới dạng khóa dịch (labelKey), dịch lúc render.
 */

/** Tình trạng thời tiết: sunny | partly | cloudy | rain | storm | clear_night | cloudy_night. */
export const WEATHER_CONDITIONS = {
  sunny: { labelKey: 'weather:conditions.sunny' },
  partly: { labelKey: 'weather:conditions.partly' },
  cloudy: { labelKey: 'weather:conditions.cloudy' },
  rain: { labelKey: 'weather:conditions.rain' },
  storm: { labelKey: 'weather:conditions.storm' },
  clear_night: { labelKey: 'weather:conditions.clear_night' },
  cloudy_night: { labelKey: 'weather:conditions.cloudy_night' },
};

/** Độ tin cậy của dự báo theo ngày (HIGH | MEDIUM | LOW); tone: tông màu của Pill. */
export const FORECAST_CONFIDENCE = {
  HIGH: { labelKey: 'forecast:confidence.HIGH', tone: 'success' },
  MEDIUM: { labelKey: 'forecast:confidence.MEDIUM', tone: 'warning' },
  LOW: { labelKey: 'forecast:confidence.LOW', tone: 'danger' },
};
