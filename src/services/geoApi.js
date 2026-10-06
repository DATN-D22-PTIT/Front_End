import i18n from '@/locales/i18n';
import { axiosClient } from '@/services/axiosClient';
import { mapApi } from '@/services/mapApi';
import { fromLegacyFeature } from '@/utils/province';
import { STORAGE_KEYS } from '@/constants/storageKeys';

/**
 * Tìm kiếm địa điểm, tra ngược tọa độ và vị trí của tôi (service1 /api/v1/geo/**),
 * cùng ranh giới 34 tỉnh/thành sau sáp nhập (hiệu lực 01/07/2025).
 *
 * Ranh giới lấy từ GET /map/boundaries/provinces; nếu backend chưa chạy thì dùng file tĩnh
 * public/geo/vn-34-provinces.geojson (đã chuẩn hóa về cùng thuộc tính) để các trang khác vẫn hoạt động.
 */
const STATIC_BOUNDARY_URL = '/geo/vn-34-provinces.geojson';

const unwrap = (res) => res.data?.data;

let boundaryCache = null;
let fallbackSessionId = null;

/**
 * Lỗi tải ranh giới kèm khóa i18n (i18nKey, i18nParams) để màn hình dịch lúc render (đổi ngôn ngữ vẫn đúng);
 * message chỉ để gỡ lỗi. cause: lỗi gốc (mạng, JSON...).
 */
function boundaryError(i18nKey, i18nParams, cause) {
  const err = new Error(i18n.t(i18nKey, i18nParams), cause ? { cause } : undefined);
  err.i18nKey = i18nKey;
  err.i18nParams = i18nParams;
  return err;
}

function loadStaticBoundaries() {
  return fetch(STATIC_BOUNDARY_URL)
    .then((res) => {
      if (!res.ok) throw boundaryError('map:errors.boundaryLoad', { status: res.status });
      return res.json();
    })
    .then((fc) => ({ ...fc, features: fc.features.map(fromLegacyFeature) }));
}

const isFeatureCollection = (d) => d?.type === 'FeatureCollection' && Array.isArray(d.features) && d.features.length > 0;

const randomId = () =>
  typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

/** Mã phiên ngẫu nhiên giữ trong sessionStorage, gửi kèm header X-Session-Id. */
export function getSessionId() {
  try {
    let id = sessionStorage.getItem(STORAGE_KEYS.SESSION_ID);
    if (!id) {
      id = randomId();
      sessionStorage.setItem(STORAGE_KEYS.SESSION_ID, id);
    }
    return id;
  } catch {
    if (!fallbackSessionId) fallbackSessionId = randomId();
    return fallbackSessionId;
  }
}

export const geoApi = {
  /** @returns Promise<{ geojson, source: 'api' | 'static' }> */
  getProvinceBoundaries() {
    if (!boundaryCache) {
      boundaryCache = mapApi
        .getProvinceBoundaries()
        .then((fc) => {
          if (!isFeatureCollection(fc)) throw boundaryError('map:errors.boundaryInvalid');
          return { geojson: fc, source: 'api' };
        })
        .catch(() => loadStaticBoundaries().then((geojson) => ({ geojson, source: 'static' })))
        .catch((err) => {
          boundaryCache = null; // cho phép thử lại
          // Lỗi mạng / JSON / dữ liệu sai cấu trúc của file tĩnh: quy về một khóa lỗi chung.
          throw err?.i18nKey ? err : boundaryError('map:errors.boundaryUnavailable', undefined, err);
        });
    }
    return boundaryCache;
  },

  /**
   * Gợi ý khi gõ: đơn vị hành chính/địa danh trong CSDL trước, sau đó POI (Photon).
   * source='local': chỉ kết quả nội bộ (trả trong vài ms, hiện ngay trong lúc chờ Photon).
   */
  suggest(q, { limit = 8, lat, lon, signal, source } = {}) {
    const params = { q, limit };
    if (source) params.source = source;
    if (lat != null && lon != null) {
      params.lat = Number(lat.toFixed(3));
      params.lon = Number(lon.toFixed(3));
    }
    return axiosClient.get('/geo/search/suggest', { params, signal }).then(unwrap);
  },

  /** Tìm đầy đủ (thêm Nominatim) - chỉ gọi khi nhấn Enter, không gọi theo từng phím. */
  search(q, { limit = 10, signal } = {}) {
    return axiosClient.get('/geo/search', { params: { q, limit }, signal, timeout: 20000 }).then(unwrap);
  },

  reverse(lat, lon, { signal } = {}) {
    return axiosClient.get('/geo/reverse', { params: { lat, lon }, signal }).then(unwrap);
  },

  /** Gửi vị trí GPS; backend lưu ngữ cảnh vị trí và trả về dữ liệu giống reverse. */
  myLocation({ lat, lon, accuracy, source = 'GPS' }) {
    return axiosClient
      .post('/geo/my-location', { lat, lon, accuracy, source }, { headers: { 'X-Session-Id': getSessionId() } })
      .then(unwrap);
  },

  /**
   * Địa điểm của tôi (cần đăng nhập):
   * { regions: [{ regionCode, regionName, weather: { temp, weatherCode, isDay, precipitationProbability },
   * advisories: [{ type, level, title }] }], commuteWindows: [{ start, end }] }.
   */
  getFavorites({ signal } = {}) {
    return axiosClient.get('/geo/favorites', { signal }).then(unwrap);
  },

  /** Ghi đè danh sách tỉnh yêu thích; trả về cùng dữ liệu như getFavorites. */
  saveFavorites(regionCodes) {
    return axiosClient.put('/geo/favorites', { regionCodes }).then(unwrap);
  },

  /** Lưu khung giờ đi làm / tan làm (1–3 khung { start, end } dạng HH:mm); trả về cùng dữ liệu như getFavorites. */
  saveCommuteWindows(windows) {
    return axiosClient.put('/geo/favorites/commute', { windows }).then(unwrap);
  },
};
