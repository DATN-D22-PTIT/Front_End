import i18n from '@/locales/i18n';
import { simulationApi } from '@/services/simulationApi';
import { AVAILABILITY_REASONS } from '@/constants/simulation';
import { isRunUnavailableError } from './errors';

/** Tên + phiên bản model ('TwinSim 1.0.0'); không có thì ''. */
export const modelLabel = (m) => (m ? [m.name ?? m.modelName, m.version ?? m.modelVersion].filter(Boolean).join(' ') : '');

/** Thông báo lý do chưa chạy được mô phỏng (/simulation/availability). */
export function availabilityMessage(availability) {
  switch (availability?.reason) {
    case AVAILABILITY_REASONS.NO_MODEL:
      return i18n.t('simulation:availability.noModel');
    case AVAILABILITY_REASONS.ENGINE_DOWN:
      return i18n.t('simulation:availability.engineDown');
    case AVAILABILITY_REASONS.MODEL_NOT_LOADED:
      return i18n.t('simulation:availability.modelNotLoaded', { model: modelLabel(availability.model) || '-' });
    default:
      return availability?.message || i18n.t('simulation:availability.unknown');
  }
}

/**
 * Chạy một kịch bản đã lưu: kiểm tra /simulation/availability trước, chạy được thì POST /scenarios/{id}/runs.
 * @returns { session } khi đã tạo phiên (QUEUED); { availability } khi chưa chạy được (không tạo phiên).
 *          Lỗi khác được ném ra.
 */
export async function startRun(scenarioId, { modelVersionId, note } = {}) {
  const availability = await simulationApi.availability({ modelVersionId });
  if (!availability?.available) return { availability };
  try {
    const session = await simulationApi.runScenario(scenarioId, { modelVersionId: modelVersionId || undefined, note: note || undefined });
    return { session };
  } catch (error) {
    // Model / máy chủ AI vừa ngừng giữa hai lần gọi: lấy lại lý do để hiển thị.
    if (!isRunUnavailableError(error)) throw error;
    const fresh = await simulationApi.availability({ modelVersionId }).catch(() => null);
    return { availability: fresh?.available === false ? fresh : { available: false, reason: null, message: error.response?.data?.message } };
  }
}
