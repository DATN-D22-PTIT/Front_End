const REGION_BY_CODE = {
  'Miền Bắc': ['01', '04', '08', '11', '12', '14', '15', '19', '20', '22', '24', '25', '31', '33', '37'],
  'Miền Trung': ['38', '40', '42', '44', '46', '48', '51', '56'],
  'Tây Nguyên': ['52', '66', '68'],
  'Miền Nam': ['75', '79', '80', '82', '86', '91', '92', '96'],
};

export const regionOf = (code) =>
  Object.keys(REGION_BY_CODE).find((region) => REGION_BY_CODE[region].includes(code)) || '';

const NOT_MERGED = 'không sáp nhập';

/**
 * Chuẩn hóa feature của file tĩnh NamLee1810 (ma_tinh, ten_tinh, sap_nhap...) về cùng thuộc tính
 * với API /map/boundaries/provinces (code, name, unitType, mergedFrom...).
 */
export function fromLegacyFeature(feature) {
  const p = feature.properties;
  const merged = p.sap_nhap && p.sap_nhap.toLowerCase() !== NOT_MERGED;
  return {
    ...feature,
    properties: {
      code: p.ma_tinh,
      name: p.ten_tinh,
      unitType: p.loai,
      areaKm2: p.dien_tich_km2,
      population: p.dan_so,
      headquarters: p.tru_so && p.tru_so !== 'Đang cập nhật' ? p.tru_so : null,
      mergedFrom: merged ? p.sap_nhap.split(',').map((s) => s.trim()) : [],
      region: regionOf(p.ma_tinh),
      centroid: p.lon != null && p.lat != null ? [p.lon, p.lat] : null,
    },
  };
}

/** Chuyển feature GeoJSON (thuộc tính theo API) thành đối tượng tỉnh dùng trong UI. */
export function toProvince(feature) {
  const p = feature.properties;
  const [lon, lat] = p.centroid || [];
  return {
    code: p.code,
    name: p.name,
    type: p.unitType,
    region: p.region || regionOf(p.code),
    mergedFrom: Array.isArray(p.mergedFrom) ? p.mergedFrom : [],
    headquarters: p.headquarters || null,
    area: p.areaKm2,
    population: p.population,
    density: p.population && p.areaKm2 ? Math.round((p.population / p.areaKm2) * 100) / 100 : null,
    lat,
    lon,
    bbox: p.bbox || null,
  };
}

export const formatNumber = (value, digits = 0) =>
  value == null ? '-' : Number(value).toLocaleString('vi-VN', { maximumFractionDigits: digits });
