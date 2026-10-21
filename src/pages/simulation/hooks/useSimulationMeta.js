import { useMemo } from 'react';
import { simulationApi } from '@/services/simulationApi';
import { dataApi } from '@/services/dataApi';
import { SELECTABLE_MODEL_STATUSES, SIM_MODEL_PURPOSE } from '@/constants/simulation';
import { useAdminQuery } from '@/pages/admin/hooks/useAdminQuery';

const MODEL_PARAMS = { purpose: SIM_MODEL_PURPOSE };

/**
 * Danh mục của trang Mô phỏng (tải một lần): tham số điều chỉnh (/simulation/params), giới hạn (/simulation/limits), vùng
 * khí hậu (/simulation/zones) và model AI mô phỏng (/data/models?purpose=SIMULATION, chỉ đọc; chỉ giữ model DEPLOYED /
 * TESTING, model đang triển khai lên đầu). Mỗi mục { data, error, loading, reload } như useAdminQuery.
 */
export function useSimulationMeta() {
  const params = useAdminQuery(simulationApi.params);
  const limits = useAdminQuery(simulationApi.limits);
  const zones = useAdminQuery(simulationApi.zones);
  const models = useAdminQuery(dataApi.models, MODEL_PARAMS);

  const selectableModels = useMemo(
    () =>
      (Array.isArray(models.data) ? models.data : [])
        .filter((m) => SELECTABLE_MODEL_STATUSES.includes(m.status))
        .sort((a, b) => SELECTABLE_MODEL_STATUSES.indexOf(a.status) - SELECTABLE_MODEL_STATUSES.indexOf(b.status)),
    [models.data],
  );

  return { params, limits, zones, models, selectableModels };
}
