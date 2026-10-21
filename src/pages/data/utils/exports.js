import { EXPORT_STATUS } from '@/constants/data';

/**
 * Điều kiện của một yêu cầu xuất: backend có thể trả ở cấp gốc hoặc trong filterCriteria (export_jobs.filterCriteria).
 * → { dataset, regionCodes, from, to, metrics, sessionId }
 */
export function exportCriteria(job) {
  const c = job?.filterCriteria ?? {};
  return {
    dataset: job?.dataset ?? c.dataset ?? null,
    regionCodes: job?.regionCodes ?? c.regionCodes ?? [],
    from: job?.from ?? c.from ?? null,
    to: job?.to ?? c.to ?? null,
    metrics: job?.metrics ?? c.metrics ?? [],
    sessionId: job?.sessionId ?? c.sessionId ?? null,
  };
}

/** Yêu cầu còn đang chờ / đang tạo file (cần tự làm mới danh sách). */
export const isActiveExport = (job) => Boolean(EXPORT_STATUS[job?.status]?.active);
