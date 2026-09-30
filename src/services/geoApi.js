import axiosClient from '@/services/axiosClient';
import { mapApi } from '@/services/mapApi';
import { fromLegacyFeature } from '@/utils/province';

/**
 * Tìm kiếm địa điểm, tra ngược tọa độ và vị trí của tôi (service1 /api/v1/geo/**),
 * cùng ranh giới 34 tỉnh/thành sau sáp nhập (hiệu lực 01/07/2025).
 *
 * Ranh giới lấy từ GET /map/boundaries/provinces; nếu backend chưa chạy thì dùng file tĩnh
 * public/geo/vn-34-provinces.geojson (đã chuẩn hóa về cùng thuộc tính) để các trang khác vẫn hoạt động.
 */
const STATIC_BOUNDARY_URL = '/geo/vn-34-provinces.geojson';
const SESSION_KEY = 'wf_session_id';

const unwrap = (res) => res.data?.data;

let boundaryCache = null;
let fallbackSessionId = null;

function loadStaticBoundaries() {
  return fetch(STATIC_BOUNDARY_URL)
    .then((res) => {
      if (!res.ok) throw new Error(`Không tải được dữ liệu bản đồ (HTTP ${res.status})`);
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
    let id = sessionStorage.getItem(SESSION_KEY);
    if (!id) {
      id = randomId();
      sessionStorage.setItem(SESSION_KEY, id);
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
          if (!isFeatureCollection(fc)) throw new Error('Dữ liệu ranh giới không hợp lệ');
          return { geojson: fc, source: 'api' };
        })
        .catch(() => loadStaticBoundaries().then((geojson) => ({ geojson, source: 'static' })))
        .catch((err) => {
          boundaryCache = null; // cho phép thử lại
          throw err;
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
};
