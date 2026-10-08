import { toDate } from '@/utils/weatherCode';
import { BEAUFORT_KMH, STORM_ALERT_RANK } from '../constants/storm';

/** Cấp gió (thang Beaufort mở rộng của Việt Nam) từ tốc độ gió km/h; dưới cấp 6 hoặc thiếu số liệu -> null. */
export function beaufortLevel(kmh) {
  if (kmh == null || !Number.isFinite(Number(kmh))) return null;
  return BEAUFORT_KMH.reduce((level, [b, min]) => (Number(kmh) >= min ? b : level), null);
}

/**
 * Các cơn bão / áp thấp nhiệt đới đang hoạt động có thể ảnh hưởng tới Việt Nam (affectsVietnam) từ response
 * GET /map/storms, xếp mức cảnh báo cao trước rồi gần Việt Nam trước.
 */
export function affectingStorms(data) {
  return (data?.storms ?? [])
    .filter((s) => s.affectsVietnam && s.active !== false)
    .map((s) => ({
      ...s,
      updatedAt: toDate(s.updatedAt),
      positionTime: toDate(s.position?.time),
    }))
    .sort(
      (a, b) =>
        (STORM_ALERT_RANK[b.alertLevel] ?? 0) - (STORM_ALERT_RANK[a.alertLevel] ?? 0) ||
        (a.nearestDistanceKm ?? Infinity) - (b.nearestDistanceKm ?? Infinity),
    );
}
