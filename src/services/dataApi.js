import { axiosClient } from '@/services/axiosClient';
import { DATA_PAGE, EXPORT_FILE } from '@/constants/data';

/**
 * API Dữ liệu & AI (Module 5) của simulation-service, qua gateway `/api/v1/data/**`.
 * Đọc: Nhà nghiên cứu + Quản trị viên; ghi (nguồn, model): chỉ Quản trị viên; xuất dữ liệu: cả hai.
 * Danh sách phân trang trả `{ items, page, size, total }` (page từ 0). Thời gian là chuỗi ISO-8601 UTC.
 * Lỗi được ném ra cho nơi gọi (getErrorMessage).
 */
const DATA = '/data';

const unwrap = (res) => res.data?.data;
const sourcePath = (code) => `${DATA}/sources/${encodeURIComponent(code)}`;
const modelPath = (id) => `${DATA}/models/${encodeURIComponent(id)}`;
const exportPath = (id) => `${DATA}/exports/${encodeURIComponent(id)}`;

/** Tên file trong header Content-Disposition (filename*=UTF-8''... hoặc filename="..."), không có thì null. */
function fileNameFrom(disposition) {
  if (!disposition) return null;
  const star = /filename\*\s*=\s*(?:UTF-8'')?([^;]+)/i.exec(disposition);
  if (star) {
    try {
      return decodeURIComponent(star[1].trim().replace(/^"|"$/g, ''));
    } catch {
      // Tên mã hóa hỏng: thử dạng filename="...".
    }
  }
  const plain = /filename\s*=\s*"?([^";]+)"?/i.exec(disposition);
  return plain ? plain[1].trim() : null;
}

/** Tên file dự phòng giống backend: weathertwin-<dataset>-<yyyyMMdd-HHmm>.xlsx (giờ máy người dùng). */
function fallbackFileName(dataset) {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  const stamp = `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}`;
  return `${EXPORT_FILE.PREFIX}-${String(dataset || 'data').toLowerCase()}-${stamp}.${EXPORT_FILE.EXTENSION}`;
}

/** Lưu Blob thành file tải về của trình duyệt. */
function saveBlob(blob, fileName) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

/**
 * Lỗi của request responseType 'blob' có body là Blob: đọc lại thành JSON ({ code, message }) để getErrorMessage hiện
 * đúng message của backend (vd. 409 data.export.not_ready).
 */
async function withJsonErrorBody(error) {
  const body = error?.response?.data;
  if (body instanceof Blob) {
    try {
      error.response.data = JSON.parse(await body.text());
    } catch {
      error.response.data = null;
    }
  }
  return error;
}

export const dataApi = {
  // ---------- Dữ liệu đầu vào (UC5.1) ----------

  /**
   * params: { from, to (ISO), regionCode, sourceCode, status, dataType, page, size } →
   * { items: [{ id, sourceCode, sourceName, dataType, regionCode, regionName, collectedAt, status, processedAt,
   * errorMessage, dataPath }], page, size, total } (mới thu thập trước)
   */
  ingestions: (params, { signal } = {}) => axiosClient.get(`${DATA}/ingestions`, { params, signal }).then(unwrap),

  /** params: { from, to } → { total, byStatus: { PROCESSED, FAILED, ... }, bySource: [{ sourceCode, sourceName, total, failed, lastCollectedAt }] } */
  ingestionSummary: (params, { signal } = {}) => axiosClient.get(`${DATA}/ingestions/summary`, { params, signal }).then(unwrap),

  // ---------- Dữ liệu thực đo (UC5.2) ----------

  /**
   * params: { regionCode, from, to, granularity: HOURLY | DAILY, page, size } →
   * { items: [{ observedAt, regionCode, regionName, granularity, sourceCode, temp, humidity, precipitation, windSpeed (m/s),
   * pressure, cloudCover }], page, size, total }
   */
  observations: (params, { signal } = {}) => axiosClient.get(`${DATA}/observations`, { params, signal }).then(unwrap),

  /**
   * Toàn bộ chuỗi thực đo của một vùng trong khoảng (cho biểu đồ): gọi lần lượt các trang cỡ tối đa của API tới khi đủ
   * `total` hoặc chạm `maxPoints`. → { items, total, truncated }
   */
  observationSeries: async (params, { signal, maxPoints } = {}) => {
    const items = [];
    let total = 0;
    for (let page = 0; ; page += 1) {
      const res = await dataApi.observations({ ...params, page, size: DATA_PAGE.MAX }, { signal });
      const batch = res?.items ?? [];
      items.push(...batch);
      total = res?.total ?? items.length;
      if (!batch.length || items.length >= total || (maxPoints && items.length >= maxPoints)) break;
    }
    const limit = maxPoints ?? items.length;
    return { items: items.slice(0, limit), total, truncated: total > limit };
  },

  // ---------- Xuất dữ liệu (UC5.3) ----------

  /**
   * payload: { dataset: OBSERVATIONS | INGESTIONS | SIMULATION_RESULTS, regionCodes?, from?, to?, metrics?, sessionId? }
   * → yêu cầu xuất (PENDING, file .xlsx được tạo nền). Tiêu đề cột theo Accept-Language lúc gửi.
   */
  createExport: (payload) => axiosClient.post(`${DATA}/exports`, payload).then(unwrap),

  /** params: { page, size, all? (chỉ ADMIN: của mọi người) } → { items: [yêu cầu xuất], page, size, total } (mới trước) */
  exports: (params, { signal } = {}) => axiosClient.get(`${DATA}/exports`, { params, signal }).then(unwrap),

  getExport: (id, { signal } = {}) => axiosClient.get(exportPath(id), { signal }).then(unwrap),

  /**
   * Tải file của yêu cầu xuất đã hoàn tất qua axios (gửi kèm token) rồi lưu về máy.
   * Chưa xong → 409 data.export.not_ready. Trả về tên file đã lưu.
   * @param dataset  dùng đặt tên file dự phòng khi không đọc được Content-Disposition
   */
  downloadExport: async (id, dataset) => {
    try {
      const res = await axiosClient.get(`${exportPath(id)}/download`, { responseType: 'blob', timeout: 0 });
      const fileName = fileNameFrom(res.headers?.['content-disposition']) || fallbackFileName(dataset);
      saveBlob(res.data, fileName);
      return fileName;
    } catch (error) {
      throw await withJsonErrorBody(error);
    }
  },

  // ---------- Nguồn dữ liệu (UC5.5) ----------

  /**
   * → [{ code, name, type, connectionMethod, endpointUrl, coverageArea, status, lastSyncAt, syncSupported,
   * lastIngestion: { collectedAt, status } | null }]
   */
  sources: (_params, { signal } = {}) => axiosClient.get(`${DATA}/sources`, { signal }).then(unwrap),

  /** Chi tiết một nguồn (kèm config). */
  getSource: (code, { signal } = {}) => axiosClient.get(sourcePath(code), { signal }).then(unwrap),

  /** payload: { code (^[A-Z0-9_]+$, không trùng), name, type, connectionMethod, endpointUrl?, coverageArea?, config? } */
  createSource: (payload) => axiosClient.post(`${DATA}/sources`, payload).then(unwrap),

  /** payload: { name, type, connectionMethod, endpointUrl, coverageArea, config } */
  updateSource: (code, payload) => axiosClient.put(sourcePath(code), payload).then(unwrap),

  /** status: ACTIVE | INACTIVE (job thu thập bỏ qua nguồn INACTIVE). */
  updateSourceStatus: (code, status) => axiosClient.put(`${sourcePath(code)}/status`, { status }).then(unwrap),

  /**
   * Chạy ngay job thu thập của nguồn (service sở hữu chạy nền) → { sourceCode, started }; started = false: vừa có lần chạy
   * tay khác. Nguồn không hỗ trợ → 409 data.source.sync_unsupported; service sở hữu không phản hồi → 503 data.source.sync_failed.
   */
  syncSource: (code) => axiosClient.post(`${sourcePath(code)}/sync`).then(unwrap),

  /** Chỉ nguồn không có job (syncSupported = false) và chưa có bản ghi thu thập, ngược lại 409. */
  deleteSource: (code) => axiosClient.delete(sourcePath(code)).then(unwrap),

  // ---------- Model AI (UC5.4) ----------

  /**
   * params: { purpose, status } → [{ id, name, version, purpose, status, framework, artifactPath, metrics, changelog,
   * trainingInfo, deployedAt, createdBy, createdAt, updatedAt, loaded }]
   */
  models: (params, { signal } = {}) => axiosClient.get(`${DATA}/models`, { params, signal }).then(unwrap),

  getModel: (id, { signal } = {}) => axiosClient.get(modelPath(id), { signal }).then(unwrap),

  /**
   * payload: { name, version, purpose: FORECAST | SIMULATION | NOWCAST, framework?, artifactPath, metrics?, changelog?,
   * trainingInfo? } → model (DRAFT). Trùng name + version → 409 data.model.duplicate.
   */
  createModel: (payload) => axiosClient.post(`${DATA}/models`, payload).then(unwrap),

  /** Cùng payload như createModel; model đang DEPLOYED không đổi được artifactPath. */
  updateModel: (id, payload) => axiosClient.put(modelPath(id), payload).then(unwrap),

  /**
   * status: TESTING | DEPLOYED | RETIRED. DEPLOYED: model đang triển khai cùng mục đích chuyển RETIRED, ai-engine nạp lại
   * model.
   */
  updateModelStatus: (id, status) => axiosClient.put(`${modelPath(id)}/status`, { status }).then(unwrap),

  /** Chỉ DRAFT / RETIRED và chưa được phiên mô phỏng nào dùng. */
  deleteModel: (id) => axiosClient.delete(modelPath(id)).then(unwrap),

  /** Trạng thái ai-engine → { reachable, version, loadedModels: [{ id, name, version, purpose }], checkedAt } */
  engine: (_params, { signal } = {}) => axiosClient.get(`${DATA}/models/engine`, { signal }).then(unwrap),
};
