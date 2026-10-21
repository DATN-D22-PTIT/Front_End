import { useCallback, useEffect, useRef, useState } from 'react';
import { dataApi } from '@/services/dataApi';
import { EXPORT_POLL_MS } from '@/constants/data';
import { SIM_EXPORT, SIM_POLL } from '@/constants/simulation';
import { isActiveExport } from '@/pages/data/utils/exports';

const sleep = (ms) => new Promise((resolve) => window.setTimeout(resolve, ms));

/** Kết quả của start(): đã tải tệp, quá thời gian chờ, rời trang giữa chừng. */
export const EXPORT_OUTCOME = { DOWNLOADED: 'downloaded', TIMEOUT: 'timeout', CANCELLED: 'cancelled' };

/**
 * Xuất Excel qua yêu cầu xuất (UC5.3, dùng chung dataApi của trang Dữ liệu & AI): POST /data/exports -> hỏi
 * GET /data/exports/{id} mỗi EXPORT_POLL_MS tới khi COMPLETED -> tải tệp (axios blob, có token) và lưu. Rời trang thì thôi
 * chờ; quá SIM_POLL.EXPORT_MAX_MS thì dừng (tệp vẫn tải được ở Dữ liệu & AI -> Xuất dữ liệu).
 *
 * @returns { exporting, start(payload) } - start trả EXPORT_OUTCOME; ném lỗi axios, hoặc Error có `job` khi tạo tệp lỗi
 */
export function useExportJob() {
  const [exporting, setExporting] = useState(false);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const start = useCallback(async (payload) => {
    setExporting(true);
    try {
      let job = await dataApi.createExport(payload);
      const deadline = Date.now() + SIM_POLL.EXPORT_MAX_MS;
      while (job?.status !== SIM_EXPORT.DONE) {
        if (!isActiveExport(job)) throw Object.assign(new Error(job?.errorMessage || job?.status), { job });
        if (!alive.current) return EXPORT_OUTCOME.CANCELLED;
        if (Date.now() > deadline) return EXPORT_OUTCOME.TIMEOUT;
        await sleep(EXPORT_POLL_MS);
        job = await dataApi.getExport(job.id);
      }
      if (!alive.current) return EXPORT_OUTCOME.CANCELLED;
      await dataApi.downloadExport(job.id, payload.dataset);
      return EXPORT_OUTCOME.DOWNLOADED;
    } finally {
      if (alive.current) setExporting(false);
    }
  }, []);

  return { exporting, start };
}
