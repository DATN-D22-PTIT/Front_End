import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { dataApi } from '@/services/dataApi';
import { useToast } from '@/hooks/useToast';
import { DATA_PAGE, EXPORT_POLL_MS } from '@/constants/data';
import { useAdminQuery } from '@/pages/admin/hooks/useAdminQuery';
import { usePolling } from '../../hooks/usePolling';
import { exportCriteria, isActiveExport } from '../../utils/exports';
import ExportForm from './ExportForm';
import ExportJobs from './ExportJobs';

/**
 * Xuất dữ liệu (UC5.3): biểu mẫu tạo yêu cầu xuất Excel + danh sách yêu cầu của mình (Quản trị viên: của mọi người).
 * Còn yêu cầu đang chờ / đang chạy thì làm mới danh sách mỗi EXPORT_POLL_MS và báo khi file sẵn sàng.
 * @param provinces  danh sách tỉnh / thành (chọn vùng, hiện tên vùng của yêu cầu)
 * @param isAdmin    hiện công tắc "Của mọi người dùng"
 */
export default function ExportsTab({ provinces, isAdmin }) {
  const { t } = useTranslation('data');
  const toast = useToast();
  const [page, setPage] = useState({ first: 0, rows: DATA_PAGE.SIZE });
  const [all, setAll] = useState(false);
  const jobs = useAdminQuery(dataApi.exports, {
    page: Math.floor(page.first / page.rows),
    size: page.rows,
    all: isAdmin && all ? true : undefined,
  });
  const items = jobs.data?.items;

  usePolling(Boolean(items?.some(isActiveExport)), jobs.reload, EXPORT_POLL_MS);

  // Yêu cầu vừa chuyển từ đang chạy sang hoàn tất -> báo file sẵn sàng (một lần).
  const activeIds = useRef(new Set());
  useEffect(() => {
    if (!items) return;
    items.forEach((job) => {
      if (job.status === 'COMPLETED' && activeIds.current.has(job.id)) {
        const { dataset } = exportCriteria(job);
        toast.success(t('exports.ready', { dataset: dataset ? t(`datasets.${dataset}`, { defaultValue: dataset }) : '' }));
      }
    });
    activeIds.current = new Set(items.filter(isActiveExport).map((job) => job.id));
  }, [items, t, toast]);

  const provinceName = useCallback((code) => provinces.find((p) => p.code === code)?.name ?? code, [provinces]);

  const created = () => {
    setPage((p) => ({ ...p, first: 0 }));
    jobs.reload();
  };

  return (
    <div className="data-exports">
      <ExportForm provinces={provinces} onCreated={created} />
      <ExportJobs
        jobs={jobs}
        page={page}
        onPage={setPage}
        all={isAdmin && all}
        onAllChange={
          isAdmin
            ? (value) => {
                setAll(value);
                setPage((p) => ({ ...p, first: 0 }));
              }
            : null
        }
        provinceName={provinceName}
      />
    </div>
  );
}
