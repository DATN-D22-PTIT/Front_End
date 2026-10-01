import i18n from '@/locales/i18n';
import { formatNumber as formatLocaleNumber } from '@/utils/format';

// Khóa là tên vùng như dữ liệu backend trả (giữ nguyên để so khớp); nhãn hiển thị dịch qua regionLabel().
const REGION_BY_CODE = {
  'Miền Bắc': ['01', '04', '08', '11', '12', '14', '15', '19', '20', '22', '24', '25', '31', '33', '37'],
  'Miền Trung': ['38', '40', '42', '44', '46', '48', '51', '56'],
  'Tây Nguyên': ['52', '66', '68'],
  'Miền Nam': ['75', '79', '80', '82', '86', '91', '92', '96'],
};

export const regionOf = (code) =>
  Object.keys(REGION_BY_CODE).find((region) => REGION_BY_CODE[region].includes(code)) || '';

// Giá trị dữ liệu (tiếng Việt) -> khóa i18n.
const REGION_KEYS = { 'Miền Bắc': 'north', 'Miền Trung': 'central', 'Tây Nguyên': 'highlands', 'Miền Nam': 'south' };
const UNIT_TYPE_KEYS = { 'Tỉnh': 'province', 'Thành phố': 'city' };

/** Tên vùng theo ngôn ngữ giao diện; giá trị lạ thì giữ nguyên. */
export const regionLabel = (region) => (REGION_KEYS[region] ? i18n.t(`map:regions.${REGION_KEYS[region]}`) : region || '');

/** Loại đơn vị hành chính (Tỉnh / Thành phố) theo ngôn ngữ giao diện; giá trị lạ thì giữ nguyên. */
export const unitTypeLabel = (type) => (UNIT_TYPE_KEYS[type] ? i18n.t(`map:unitTypes.${UNIT_TYPE_KEYS[type]}`) : type || '');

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

export const formatNumber = (value, digits = 0) => formatLocaleNumber(value, digits);
