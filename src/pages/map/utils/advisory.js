import i18n from '@/locales/i18n';
import { formatMeasure, formatNumber, formatTemp, formatTime, formatWeekday, formatWind } from '@/utils/format';
import { toDate } from '@/utils/weatherCode';
import {
  ADVISORY_BADGE,
  ADVISORY_LEVEL_RANK,
  ADVISORY_RANGES,
  ADVISORY_TYPES,
  BADGE_MIN_LEVEL,
  COMMUTE_PERIODS,
  SOVEREIGNTY_LABEL_BOX,
  UNKNOWN_ADVISORY_TYPE,
} from '../constants/advisory';

/**
 * Hiển thị cảnh báo 48 giờ tới: tên / giá trị đỉnh / khoảng thời gian theo ngôn ngữ và đơn vị người dùng chọn (UC6.4),
 * dựa trên mã cố định (type, level, verdict) của service1; `title` / `message` backend đã dịch chỉ dùng dự phòng.
 */

export const levelRank = (level) => ADVISORY_LEVEL_RANK[level] || 0;

/** Hậu tố lớp màu theo mức: info | warning | danger (mức lạ coi như info). */
export const levelTone = (level) => (ADVISORY_LEVEL_RANK[level] ? String(level).toLowerCase() : 'info');

export const advisoryType = (type) => ADVISORY_TYPES[type] || UNKNOWN_ADVISORY_TYPE;

/** Mức đủ để hiện huy hiệu trên bản đồ (WARNING, DANGER). */
export const isBadgeLevel = (level) => levelRank(level) >= levelRank(BADGE_MIN_LEVEL);

/** Mức cao nhất trong danh sách, null nếu rỗng. */
export const maxLevel = (items) =>
  (items || []).reduce((best, it) => (levelRank(it?.level) > levelRank(best) ? it.level : best), null);

const startTime = (v) => toDate(v)?.getTime() ?? Number.POSITIVE_INFINITY;

/** Mức giảm dần, cùng mức thì bắt đầu sớm trước (giống thứ tự của GET /map/advisories). */
export const sortAdvisories = (items) =>
  [...(items || [])].sort((a, b) => levelRank(b.level) - levelRank(a.level) || startTime(a.from) - startTime(b.from));

/**
 * Gom cảnh báo theo tỉnh: tỉnh có mức cao nhất trước, cùng mức thì tỉnh có cảnh báo sớm hơn trước.
 * @returns [{ regionCode, regionName, level, items }]
 */
export function groupByRegion(items) {
  const groups = new Map();
  sortAdvisories(items).forEach((it) => {
    if (!it?.regionCode) return;
    if (!groups.has(it.regionCode)) {
      groups.set(it.regionCode, { regionCode: it.regionCode, regionName: it.regionName, level: it.level, items: [] });
    }
    groups.get(it.regionCode).items.push(it);
  });
  return [...groups.values()];
}

/** Khung hiệu lực [from, to) của cảnh báo giao với ngày hiện tại (giờ địa phương); thiếu `to` thì chỉ xét `from`. */
export function overlapsToday(item, now = new Date()) {
  const from = toDate(item?.from);
  if (!from) return false;
  const dayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const dayEnd = new Date(dayStart);
  dayEnd.setDate(dayStart.getDate() + 1);
  const to = toDate(item?.to);
  return from < dayEnd && (!to || to > dayStart);
}

/**
 * Lọc cảnh báo theo bộ lọc của thẻ "Cảnh báo" (constants/advisory ADVISORY_FILTER_DEFAULT): range TODAY - chỉ cảnh báo
 * giao với hôm nay, NEXT - cả khung dự báo; dangerOnly - chỉ mức DANGER.
 */
export function filterAdvisories(items, { range, dangerOnly }, now = new Date()) {
  return (Array.isArray(items) ? items : []).filter(
    (it) => (!dangerOnly || it?.level === 'DANGER') && (range !== ADVISORY_RANGES.TODAY || overlapsToday(it, now)),
  );
}

/** Mức cảnh báo của một cơn bão đang hoạt động trong thẻ "Cảnh báo": có thể ảnh hưởng Việt Nam là DANGER, còn lại WARNING. */
export const stormLevel = (storm) => (storm?.affectsVietnam ? 'DANGER' : 'WARNING');

/** Tên cảnh báo: map:advisory.types.<TYPE>_<LEVEL> (vd. mưa rất lớn) -> <TYPE> -> title backend -> mã. */
export const advisoryTitle = (item) =>
  i18n.t([`map:advisory.types.${item?.type}_${item?.level}`, `map:advisory.types.${item?.type}`], {
    defaultValue: item?.title || item?.type || '',
  });

/**
 * Giá trị theo đơn vị backend trả (°C, km/h, mm, %, m, km, J/kg, m³/s), nhiệt / gió đổi theo tùy chọn người dùng.
 * digits: số lẻ thay cho mặc định của đơn vị (vd. sóng 2,5 m).
 */
export function formatPeakValue(value, unit, prefs, digits) {
  if (value == null || !Number.isFinite(Number(value))) return null;
  const u = String(unit || '').trim();
  const d = (fallback) => digits ?? fallback;
  if (/^°?c$/i.test(u) || /celsius/i.test(u)) return formatTemp(Number(value), prefs?.tempUnit);
  if (/^km\s*\/\s*h$|^kmh$/i.test(u)) return formatWind(Number(value), prefs?.windUnit);
  if (/^mm$/i.test(u)) return formatMeasure(value, d(1), ' mm');
  if (u === '%') return formatMeasure(value, d(0), '%');
  if (/^m$/i.test(u)) return formatMeasure(value, d(0), ' m');
  if (/^km$/i.test(u)) return formatMeasure(value, d(0), ' km');
  if (/^j\s*\/\s*kg$/i.test(u)) return formatMeasure(value, d(0), ' J/kg');
  if (/^m(3|³)\s*\/\s*s$/i.test(u)) return formatMeasure(value, d(0), ' m³/s');
  return `${formatNumber(value, d(1))}${u ? ` ${u}` : ''}`;
}

/** Loại giá trị đỉnh của cảnh báo theo đơn vị (peakByUnit, vd. bão theo khoảng cách km) hoặc mặc định của loại. */
const peakKind = (type, unit) => {
  const cfg = advisoryType(type);
  const u = String(unit || '').trim().toLowerCase();
  return cfg.peakByUnit?.[u] || cfg.peak;
};

/** "Cao nhất 37 °C", "Tầm nhìn 400 m", "Sóng cao 3,2 m"...; null khi không có giá trị đỉnh. */
export function peakText(item, prefs) {
  const value = formatPeakValue(item?.peakValue, item?.unit, prefs, advisoryType(item?.type).digits);
  if (!value) return null;
  const peak = peakKind(item.type, item.unit);
  return peak ? i18n.t(`map:advisory.peak.${peak}`, { value }) : value;
}

const dayKey = (d) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;

/** Hôm nay / Ngày mai / thứ trong tuần. */
export function dayLabel(d, now = new Date()) {
  const tomorrow = new Date(now);
  tomorrow.setDate(now.getDate() + 1);
  if (dayKey(d) === dayKey(now)) return i18n.t('common:time.today');
  if (dayKey(d) === dayKey(tomorrow)) return i18n.t('common:time.tomorrow');
  return formatWeekday(d);
}

/** Khoảng hiệu lực: "Hôm nay 13:00–17:00" hoặc "Hôm nay 13:00 – Ngày mai 05:00". */
export function advisoryRange(from, to, now = new Date()) {
  const a = toDate(from);
  const b = toDate(to);
  if (!a) return null;
  if (!b) return i18n.t('map:advisory.range.from', { day: dayLabel(a, now), time: formatTime(a) });
  if (dayKey(a) === dayKey(b)) {
    return i18n.t('map:advisory.range.sameDay', { day: dayLabel(a, now), from: formatTime(a), to: formatTime(b) });
  }
  return i18n.t('map:advisory.range.span', {
    fromDay: dayLabel(a, now),
    from: formatTime(a),
    toDay: dayLabel(b, now),
    to: formatTime(b),
  });
}

/** Buổi (sáng / trưa / chiều / tối / đêm) theo giờ bắt đầu 'HH:mm'. */
export function commutePeriodKey(start) {
  const hour = Number(String(start || '').slice(0, 2));
  return (COMMUTE_PERIODS.find((p) => hour < p.untilHour) || COMMUTE_PERIODS[COMMUTE_PERIODS.length - 1]).key;
}

/** "Sáng 07:00–09:00". */
export const commuteWindowLabel = (c) =>
  i18n.t('map:advisory.commute.window', {
    period: i18n.t(`map:advisory.commute.periods.${commutePeriodKey(c.start)}`),
    start: c.start,
    end: c.end,
  });

/** Kết luận theo verdict: "Khô ráo" / "Có thể mưa · 40%" / "70% mưa, ~3 mm"; thiếu số liệu thì dùng message backend. */
export function commuteVerdictText(c) {
  const prob = c?.maxPrecipitationProbability;
  const sum = c?.precipitationSum;
  if (prob == null && sum == null) return c?.message || i18n.t('map:advisory.commute.noData');
  return i18n.t(`map:advisory.commute.verdicts.${c.verdict}`, {
    probability: formatNumber(prob ?? 0, 0),
    amount: formatNumber(sum ?? 0, 1),
    defaultValue: c.message || '',
  });
}

/** Khung giờ của hôm nay đã kết thúc (date 'YYYY-MM-DD' + end 'HH:mm', giờ địa phương). */
export function isCommutePast(c, now = new Date()) {
  const end = c?.date && c?.end ? toDate(`${c.date}T${c.end}:00`) : null;
  return Boolean(end) && end < now;
}

/** 'Quần đảo Hoàng Sa (TP. Đà Nẵng)' -> 2 dòng, như SovereigntyLabels. */
const labelLines = (text, sea) => {
  const m = !sea && /^(.*?)\s*(\(.*\))$/.exec(text);
  return m ? [m[1], m[2]] : [text];
};

/**
 * Khung chữ (px, hệ tọa độ project của mức zoom hiện tại) của các nhãn chủ quyền.
 * labels: [{ lat, lon, kind, text }]; project: ([lat, lon]) => { x, y }.
 */
export function sovereigntyBoxes(labels, project) {
  const { CHAR_PX, SEA_CHAR_PX, LINE_PX, MARGIN_PX } = SOVEREIGNTY_LABEL_BOX;
  return (labels || [])
    .filter((l) => l?.text && Number.isFinite(l.lat) && Number.isFinite(l.lon))
    .map((l) => {
      const sea = l.kind === 'SEA';
      const lines = labelLines(l.text, sea);
      const halfW = (Math.max(...lines.map((s) => s.length)) * (sea ? SEA_CHAR_PX : CHAR_PX)) / 2 + MARGIN_PX;
      const halfH = (lines.length * LINE_PX) / 2 + MARGIN_PX;
      const p = project([l.lat, l.lon]);
      return { minX: p.x - halfW, maxX: p.x + halfW, minY: p.y - halfH, maxY: p.y + halfH };
    });
}

/** Kích thước huy hiệu [rộng, cao] (px). */
export const BADGE_SIZE = [ADVISORY_BADGE.WIDTH, ADVISORY_BADGE.HEIGHT];

/**
 * iconAnchor của huy hiệu theo vị trí so với tâm tỉnh (BADGE_PLACEMENTS): 'ne' lên trên - sang phải, 'nw' lên trên -
 * sang trái (dùng khi phía phải chạm nhãn chủ quyền, các nhãn đều nằm ngoài biển phía đông).
 */
export function badgeAnchor(placement = 'ne') {
  const [w, h] = BADGE_SIZE;
  const { OFFSET_X, OFFSET_Y } = ADVISORY_BADGE;
  return placement === 'nw' ? [w + OFFSET_X, h + OFFSET_Y] : [-OFFSET_X, h + OFFSET_Y];
}

/** Khung của huy hiệu đặt tại điểm p (tâm tỉnh), khớp BADGE_SIZE / badgeAnchor. */
export function badgeBox(p, placement = 'ne') {
  const [w, h] = BADGE_SIZE;
  const [ax, ay] = badgeAnchor(placement);
  return { minX: p.x - ax, maxX: p.x - ax + w, minY: p.y - ay, maxY: p.y - ay + h };
}

export const boxesIntersect = (a, b) => a.minX < b.maxX && b.minX < a.maxX && a.minY < b.maxY && b.minY < a.maxY;
