import { useMemo } from 'react';
import { mapApi } from '@/services/mapApi';
import { STORM_DAYS, STORM_REFRESH_MS } from '../constants/mapConfig';
import { normalizeStorms } from '../utils/storm';
import { usePolling } from './usePolling';

/**
 * Bão / ATNĐ ĐANG HOẠT ĐỘNG (GET /map/storms, active = true), tải lại mỗi STORM_REFRESH_MS. Cơn đã tan (backend vẫn trả
 * trong STORM_DAYS ngày) bị bỏ, không vẽ trên bản đồ và không vào danh sách cảnh báo.
 * Luôn tải (kể cả khi tắt lớp bão) để thẻ Cảnh báo vẫn liệt kê bão; lỗi (backend chưa có endpoint) thì danh sách rỗng.
 * storms: đã chuẩn hóa (utils/storm.normalizeStorms); byId: { id: storm }.
 */
export function useStorms() {
  const state = usePolling((signal) => mapApi.getStorms(STORM_DAYS, { signal }), [], { intervalMs: STORM_REFRESH_MS });
  const storms = useMemo(() => normalizeStorms(state.data?.storms).filter((s) => s.active === true), [state.data]);
  const byId = useMemo(() => Object.fromEntries(storms.map((s) => [s.id, s])), [storms]);
  return { ...state, storms, byId, source: state.data?.source || null, generatedAt: state.data?.generatedAt || null };
}
