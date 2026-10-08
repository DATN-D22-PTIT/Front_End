import { toDate } from '@/utils/weatherCode';
import { TIMELINE } from '../constants/mapConfig';

const HOUR_MS = 3600 * 1000;

/**
 * Các bước của thanh thời gian từ GET /map/weather/times ({ issuedAt, current, times }):
 * bước 0 = "Hiện tại" (time = null: lớp 4 chỉ số cũ dùng số liệu 15 phút), các bước sau là đúng các giờ dự báo backend trả
 * sau giờ hiện tại (backend giới hạn số giờ và từ chối giờ ngoài danh sách - không tự đặt số giờ ở đây).
 * Mỗi bước { time: ISO gửi lại backend nguyên văn | null, at: Date }. Không có dữ liệu / chỉ có giờ hiện tại -> [] (trang ẩn
 * thanh thời gian).
 */
export function timelineSteps(data) {
  const current = toDate(data?.current);
  const times = (Array.isArray(data?.times) ? data.times : [])
    .map((iso) => ({ time: iso, at: toDate(iso) }))
    .filter((s) => s.at)
    .sort((a, b) => a.at - b.at);
  if (!times.length) return [];
  const now = current || times[0].at;
  const future = times.filter((s) => s.at.getTime() > now.getTime());
  if (!future.length) return [];
  return [{ time: null, at: now }, ...future];
}

/** Số giờ từ bước hiện tại tới bước i (làm tròn). */
export const hoursAhead = (steps, i) =>
  steps[i] && steps[0] ? Math.round((steps[i].at.getTime() - steps[0].at.getTime()) / HOUR_MS) : 0;

const dayKey = (d) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;

/**
 * Mốc ngày dưới thanh thời gian: vị trí (0..1) của bước đầu tiên mỗi ngày mới (giờ địa phương), kèm Date của bước đó.
 * Mốc quá gần mốc trước (TIMELINE.DAY_LABEL_MIN_GAP) thì bỏ.
 */
export function dayMarks(steps) {
  if (steps.length < 2) return [];
  const last = steps.length - 1;
  const marks = [];
  steps.forEach((s, i) => {
    if (i === 0 || dayKey(s.at) === dayKey(steps[i - 1].at)) return;
    const pos = i / last;
    if (pos - (marks.length ? marks[marks.length - 1].pos : 0) < TIMELINE.DAY_LABEL_MIN_GAP) return;
    marks.push({ index: i, pos, at: s.at });
  });
  return marks;
}
