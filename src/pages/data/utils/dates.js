import { OBSERVATION_RANGE } from '@/constants/data';

const DAY_MS = 24 * 60 * 60 * 1000;

/** Khoảng ngày mặc định của Calendar (selectionMode="range"): OBSERVATION_RANGE.DEFAULT_DAYS ngày gần nhất, tính cả hôm nay. */
export function defaultRange() {
  const to = new Date();
  return [new Date(to.getTime() - (OBSERVATION_RANGE.DEFAULT_DAYS - 1) * DAY_MS), to];
}

/** Số ngày (tính cả hai đầu) của khoảng Calendar; chưa chọn ngày đầu -> 0. */
export function rangeDays(range) {
  const [from, to] = range || [];
  if (!from) return 0;
  const a = new Date(from).setHours(0, 0, 0, 0);
  const b = new Date(to || from).setHours(0, 0, 0, 0);
  return Math.round((b - a) / DAY_MS) + 1;
}
