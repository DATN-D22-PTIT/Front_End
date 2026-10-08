/**
 * Ngưỡng gợi ý của mục "Nông nghiệp" (trang Dự báo). Ngưỡng VPD / độ ẩm đất dùng chung với thang mức trong
 * constants/levels (VPD_LEVELS, SOIL_MOISTURE_LEVELS) để chữ gợi ý và màu mức luôn khớp nhau.
 */
export const AGRI_THRESHOLDS = {
  /** ET0 cả ngày (mm) từ mức này: nhu cầu nước của cây cao (FAO-56: vùng nhiệt đới nắng nóng thường 5-7 mm/ngày). */
  et0HighMm: 5,
  /** Đất lạnh / nóng (°C, lớp mặt): dưới coldC hạt nảy mầm chậm, trên hotC rễ dễ bị tổn thương. */
  soilColdC: 15,
  soilHotC: 35,
};

/** Kiểu hiển thị của một gợi ý: biểu tượng + màu (tone của Pill / tone-text-*). */
export const AGRI_ADVICE_STYLE = {
  rainCovers: { icon: 'pi pi-cloud-download', tone: 'info' },
  irrigate: { icon: 'pi pi-filter', tone: 'warning' },
  highDemand: { icon: 'pi pi-sun', tone: 'warning' },
  waterlogging: { icon: 'pi pi-cloud', tone: 'info' },
  vpdHigh: { icon: 'pi pi-exclamation-triangle', tone: 'warning' },
  vpdLow: { icon: 'pi pi-exclamation-circle', tone: 'info' },
  soilCold: { icon: 'pi pi-arrow-down', tone: 'info' },
  soilHot: { icon: 'pi pi-arrow-up', tone: 'warning' },
  favorable: { icon: 'pi pi-check-circle', tone: 'success' },
};

/** Số giờ tới dùng để lấy VPD cao nhất / thấp nhất (khớp 24 giờ của biểu đồ theo giờ). */
export const AGRI_HOURS = 24;
