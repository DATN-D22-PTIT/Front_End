/**
 * Cảnh báo / gợi ý 48 giờ tới (service1 /map/advisories). Ngưỡng theo Quyết định 18/2021/QĐ-TTg (nắng nóng, rét đậm /
 * rét hại, mưa lớn, gió mạnh) và nồm ẩm / sương mù do service1 áp dụng; trang chỉ hiển thị theo mã cố định type / level.
 */

/** Thứ hạng mức cảnh báo (sắp xếp giảm dần, chọn mức cao nhất của tỉnh). Màu: lớp CSS adv--<LEVEL> (token --advisory-*). */
export const ADVISORY_LEVEL_RANK = { INFO: 1, WARNING: 2, DANGER: 3 };

/** Mức thấp nhất được hiện huy hiệu tại tâm tỉnh trên bản đồ (INFO chỉ hiện trong bảng và popup). */
export const BADGE_MIN_LEVEL = 'WARNING';

/**
 * Loại cảnh báo -> icon + loại giá trị đỉnh (nhãn map:advisory.peak.<peak>).
 * Tên hiển thị: map:advisory.types.<TYPE>_<LEVEL> nếu có (vd. HEAVY_RAIN_DANGER), không thì map:advisory.types.<TYPE>.
 * peakByUnit: loại có giá trị đỉnh khác nhau theo đơn vị backend trả (vd. bão: gió km/h hoặc khoảng cách km);
 * digits: số lẻ của giá trị đỉnh (mặc định theo đơn vị, xem utils/advisory.formatPeakValue).
 * Loại mới của service1: THUNDERSTORM dông sét (nguy cơ dông của dự báo giờ), FROST băng giá / sương muối, ROUGH_SEA biển
 * động (điểm biển ven bờ của tỉnh), STORM bão / ATNĐ (tỉnh ven biển gần đường đi), FLOOD lũ sông (trạm của tỉnh).
 */
export const ADVISORY_TYPES = {
  HEAT: { icon: 'pi pi-sun', peak: 'maxTemp' },
  HEAT_SEVERE: { icon: 'pi pi-sun', peak: 'maxTemp' },
  HEAT_EXTREME: { icon: 'pi pi-sun', peak: 'maxTemp' },
  COLD: { icon: 'pi pi-asterisk', peak: 'meanTemp' },
  COLD_SEVERE: { icon: 'pi pi-asterisk', peak: 'meanTemp' },
  HEAVY_RAIN: { icon: 'pi pi-cloud', peak: 'rain24h' },
  STRONG_WIND: { icon: 'pi pi-directions', peak: 'wind' },
  HUMID: { icon: 'pi pi-percentage', peak: 'humidity' },
  FOG: { icon: 'pi pi-eye-slash', peak: 'visibility' },
  THUNDERSTORM: { icon: 'pi pi-bolt', peak: 'cape' },
  FROST: { icon: 'pi pi-sparkles', peak: 'minTemp' },
  ROUGH_SEA: { icon: 'pi pi-wave-pulse', peak: 'wave', digits: 1 },
  STORM: { icon: 'pi pi-sync', peak: 'wind', peakByUnit: { km: 'distance' } },
  FLOOD: { icon: 'pi pi-chart-line', peak: 'discharge' },
};

/** Loại backend mới thêm mà trang chưa biết: icon chung, tên lấy từ `title` backend đã dịch. */
export const UNKNOWN_ADVISORY_TYPE = { icon: 'pi pi-exclamation-triangle', peak: null };

/** Khung dự báo mặc định (giờ) khi response chưa có horizonHours. */
export const DEFAULT_ADVISORY_HORIZON_HOURS = 48;

/** Thứ tự ngày của mục giờ đi làm (mã cố định của service1), nhãn map:advisory.commute.days.<DAY>. */
export const COMMUTE_DAYS = ['TODAY', 'TOMORROW'];

/** Buổi trong ngày theo giờ bắt đầu của khung giờ: giờ < untilHour -> map:advisory.commute.periods.<key>. */
export const COMMUTE_PERIODS = [
  { key: 'night', untilHour: 5 },
  { key: 'morning', untilHour: 11 },
  { key: 'noon', untilHour: 13 },
  { key: 'afternoon', untilHour: 18 },
  { key: 'evening', untilHour: 24 },
];

/** Màu chữ kết luận mưa giờ đi làm (lớp tone-text-<tone> của styles/components.css). */
export const COMMUTE_VERDICT_TONE = { DRY: 'success', MAYBE: 'warning', RAIN: 'info' };

/**
 * Huy hiệu cảnh báo tại tâm tỉnh (px): một huy hiệu mỗi tỉnh, chỉ icon của cảnh báo nặng nhất (không số đếm), rộng WIDTH,
 * cao HEIGHT, lệch lên trên - sang phải so với tâm OFFSET_X / OFFSET_Y (không che mũi tên gió / điểm bấm của tỉnh). Dùng
 * cho iconSize / iconAnchor của Leaflet và để kiểm tra chồng lấn với nhãn chủ quyền.
 */
export const ADVISORY_BADGE = { WIDTH: 22, HEIGHT: 22, OFFSET_X: 6, OFFSET_Y: 6 };

/**
 * Bộ lọc thẻ "Cảnh báo" (áp dụng cho cả danh sách và huy hiệu trên bản đồ): khoảng thời gian TODAY - cảnh báo có khung
 * hiệu lực giao với ngày hiện tại (giờ địa phương), NEXT - cả khung dự báo (48 giờ); dangerOnly - chỉ mức DANGER (bão: chỉ
 * cơn có thể ảnh hưởng Việt Nam). Mặc định: hôm nay, mọi mức.
 */
export const ADVISORY_RANGES = { TODAY: 'today', NEXT: 'next' };
export const ADVISORY_FILTER_DEFAULT = { range: ADVISORY_RANGES.TODAY, dangerOnly: false };

/**
 * Thứ tự thử vị trí huy hiệu so với tâm tỉnh: 'ne' (lên trên - sang phải), rồi 'nw' (lên trên - sang trái). Vị trí nào
 * cũng chạm nhãn chủ quyền thì không vẽ huy hiệu (tỉnh vẫn có trong bảng Cảnh báo).
 */
export const BADGE_PLACEMENTS = ['ne', 'nw'];

/**
 * Ước lượng khung chữ nhãn chủ quyền (px, nhãn căn giữa tại tọa độ): rộng = số ký tự dòng dài nhất × CHAR_PX (nhãn biển
 * chữ to, giãn cách: SEA_CHAR_PX), cao = số dòng × LINE_PX, cộng MARGIN_PX mỗi phía. Huy hiệu chạm khung này thì ẩn,
 * để nhãn Hoàng Sa / Trường Sa / Biển Đông không bao giờ bị che.
 */
export const SOVEREIGNTY_LABEL_BOX = { CHAR_PX: 7.5, SEA_CHAR_PX: 14, LINE_PX: 16, MARGIN_PX: 8 };

/** Số icon cảnh báo tối đa trên một dòng của bảng Địa điểm của tôi (nặng nhất trước), phần còn lại hiện "+N". */
export const FAVORITE_ADVISORY_ICONS = 3;
