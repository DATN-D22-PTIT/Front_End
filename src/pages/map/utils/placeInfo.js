import { findFeatureAt } from '@/utils/geo';

const provinceWeather = (allWeather, code) => {
  const m = allWeather.byCode[code];
  return m ? { ...m, observedAt: allWeather.data?.observedAt, stale: allWeather.data?.stale } : null;
};

/** Dữ liệu gần đúng khi service1 không phản hồi: tìm tỉnh trên ranh giới đã tải. */
export function localPlaceInfo({ geojson, provinceByCode, allWeather }, lat, lon) {
  const f = findFeatureAt(geojson, lat, lon);
  const p = f && provinceByCode[f.properties.code];
  if (!p) return { lat, lon, insideVietnam: undefined, province: null, commune: null, displayName: null, weather: null };
  return {
    lat,
    lon,
    insideVietnam: true,
    province: { code: p.code, name: p.name },
    commune: null,
    displayName: p.name,
    weather: provinceWeather(allWeather, p.code),
  };
}

/**
 * Mục tìm kiếm đã có mã tỉnh/xã (kết quả nội bộ, hoặc kết quả ngoài đã được backend xác định theo ranh giới):
 * không bao giờ báo "ngoài lãnh thổ" (vd. Vịnh Hạ Long nằm trên biển, ngoài ranh giới xã đã đơn giản hóa).
 */
export function withItemCodes({ provinceByCode, allWeather }, info, item) {
  const p = item.provinceCode && provinceByCode[item.provinceCode];
  if (!p || (info?.insideVietnam !== false && info?.province)) return info;
  return {
    ...(info || {}),
    lat: Number(item.lat),
    lon: Number(item.lon),
    insideVietnam: true,
    province: { code: p.code, name: p.name },
    weather: info?.weather || provinceWeather(allWeather, p.code),
  };
}

export const geoErrorMessage = (err) => {
  if (err.code === 1) return 'Bạn đã từ chối quyền truy cập vị trí. Bấm biểu tượng ổ khóa cạnh thanh địa chỉ, chọn "Vị trí" → "Cho phép" rồi thử lại.';
  if (err.code === 3) return 'Hết thời gian chờ định vị. Hãy thử lại (bật GPS hoặc đứng nơi thoáng hơn).';
  return 'Không xác định được vị trí của thiết bị. Hãy kiểm tra dịch vụ định vị của hệ điều hành.';
};
