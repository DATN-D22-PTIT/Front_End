/**
 * Cấp gió Beaufort theo bảng của Met Office (Anh, https://weather.metoffice.gov.uk/guides/coast-and-sea/beaufort-scale):
 * cận dưới (hải lý/giờ) của cấp 0..12. Quy đổi km/h sang hải lý/giờ (1 hải lý = 1,852 km), làm tròn rồi tra bảng; cùng
 * cách tính với backend (service1 BeaufortUtils).
 */
export const BEAUFORT_LOWER_KNOTS = [0, 1, 4, 7, 11, 17, 22, 28, 34, 41, 48, 56, 64];

export const KM_PER_NAUTICAL_MILE = 1.852;
