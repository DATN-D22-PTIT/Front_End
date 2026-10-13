import i18n from '@/locales/i18n';

/**
 * Dữ liệu GIẢ LẬP cho màn Dữ liệu & AI (màn Quản trị và Thông báo đã dùng API thật, xem services/adminApi,
 * services/notificationApi).
 * Cấu trúc bám theo bảng trong database/sqlserver/02_create_weather_db.sql
 * (raw_weather_ingestions, ai_model_versions, weather_data_sources)
 * để sau này thay bằng API không phải sửa giao diện.
 *
 * Chữ hiển thị được lưu dưới dạng khóa dịch (labelKey, titleKey...) và dịch khi render.
 * Tên riêng (người, đơn vị, trạm radar, tỉnh/thành, model, kịch bản) giữ nguyên là dữ liệu.
 */

function rng(seed) {
  let s = seed;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}
const pick = (r, arr) => arr[Math.floor(r() * arr.length)];

export const DATA_SOURCES = [
  { id: 1, code: 'OPEN_METEO', name: 'Open-Meteo API', type: 'EXTERNAL_API', method: 'REST', coverageKey: 'data:coverage.nationwide', status: 'ACTIVE', lastSync: -5 },
  { id: 2, code: 'OPENWEATHER', name: 'OpenWeather API', type: 'EXTERNAL_API', method: 'REST', coverageKey: 'data:coverage.nationwide', status: 'ACTIVE', lastSync: -12 },
  { id: 3, code: 'RADAR_PHULIEN', name: 'Radar Phù Liễn', type: 'RADAR', method: 'FTP', coverageKey: 'data:coverage.north', status: 'ACTIVE', lastSync: -9 },
  { id: 4, code: 'RADAR_VINH', name: 'Radar Vinh', type: 'RADAR', method: 'FTP', coverageKey: 'data:coverage.northCentral', status: 'ERROR', lastSync: -190 },
  { id: 5, code: 'HIMAWARI', nameKey: 'data:sourceNames.himawari', type: 'SATELLITE', method: 'STREAM', coverageKey: 'data:coverage.eastSea', status: 'ACTIVE', lastSync: -10 },
  { id: 6, code: 'RAIN_TW', nameKey: 'data:sourceNames.rainCentral', type: 'SENSOR', method: 'REST', coverageKey: 'data:coverage.nationwide', status: 'ACTIVE', lastSync: -30 },
  { id: 7, code: 'IOT_T2', nameKey: 'data:sourceNames.iotT2', type: 'SENSOR', method: 'STREAM', coverage: 'Hà Nội', status: 'INACTIVE', lastSync: -1440 },
];

/** Tên nguồn theo ngôn ngữ hiện tại (gọi lúc render). */
export const sourceName = (s) => (s ? (s.nameKey ? i18n.t(s.nameKey) : s.name) : '-');
/** Phạm vi nguồn theo ngôn ngữ hiện tại (gọi lúc render). */
export const sourceCoverage = (s) => (s.coverageKey ? i18n.t(s.coverageKey) : s.coverage);

/** Khóa dịch loại nguồn: t(SOURCE_TYPE_KEYS[type]). */
export const SOURCE_TYPE_KEYS = {
  EXTERNAL_API: 'data:sourceTypes.EXTERNAL_API',
  RADAR: 'data:sourceTypes.RADAR',
  SATELLITE: 'data:sourceTypes.SATELLITE',
  SENSOR: 'data:sourceTypes.SENSOR',
  MANUAL: 'data:sourceTypes.MANUAL',
};

/** Trạng thái nguồn dữ liệu. */
export const SOURCE_STATUS = {
  ACTIVE: { labelKey: 'data:sourceStatus.ACTIVE', tone: 'success' },
  INACTIVE: { labelKey: 'data:sourceStatus.INACTIVE', tone: 'neutral' },
  ERROR: { labelKey: 'data:sourceStatus.ERROR', tone: 'danger' },
};

/** Loại dữ liệu theo nguồn, mỗi phần tử là khóa con của data:dataKinds. */
const DATA_KINDS = {
  OPEN_METEO: ['tempHumidityWind', 'forecast10d'],
  OPENWEATHER: ['tempHumidityWind', 'tempStormWarning'],
  RADAR_PHULIEN: ['radarReflectivity'],
  RADAR_VINH: ['radarReflectivity'],
  HIMAWARI: ['infraredCloud', 'visibleCloud'],
  RAIN_TW: ['rainfall'],
  IOT_T2: ['airQuality'],
};

const DATA_TYPES = { RADAR_PHULIEN: 'IMAGE', RADAR_VINH: 'IMAGE', HIMAWARI: 'IMAGE', RAIN_TW: 'TABLE' };

export const INGESTION_STATUS = {
  PROCESSED: { labelKey: 'data:ingestionStatus.PROCESSED', tone: 'success' },
  PROCESSING: { labelKey: 'data:ingestionStatus.PROCESSING', tone: 'warning' },
  FAILED: { labelKey: 'data:ingestionStatus.FAILED', tone: 'danger' },
};

/** Vùng biển (không thuộc tỉnh nào), tên dịch qua nameKey. */
export const SEA_REGION = { code: 'SEA', nameKey: 'data:coverage.eastSea' };

/**
 * 124 bản ghi dữ liệu thu thập, mỗi bản cách nhau 15 phút tính ngược từ hiện tại.
 * dataKindKey / regionKey: khóa dịch; regionName: tên tỉnh giữ nguyên.
 */
export function buildIngestions(provinces) {
  const r = rng(20260930);
  const now = new Date();
  now.setMinutes(Math.floor(now.getMinutes() / 15) * 15, 0, 0);
  return Array.from({ length: 124 }, (_, i) => {
    const source = pick(r, DATA_SOURCES);
    const roll = r();
    const status = source.status === 'ERROR' && roll < 0.7 ? 'FAILED' : i < 2 && roll < 0.5 ? 'PROCESSING' : roll < 0.06 ? 'FAILED' : 'PROCESSED';
    const province = source.code === 'HIMAWARI' ? SEA_REGION : pick(r, provinces);
    return {
      id: 124 - i,
      sourceId: source.id,
      dataKindKey: `data:dataKinds.${pick(r, DATA_KINDS[source.code])}`,
      dataType: DATA_TYPES[source.code] || 'JSON',
      regionCode: province.code,
      regionName: province.name,
      regionKey: province.nameKey,
      collectedAt: new Date(now.getTime() - i * 15 * 60000),
      status,
    };
  });
}

export const MODEL_STATUS = {
  DEPLOYED: { labelKey: 'data:modelStatus.DEPLOYED', tone: 'success' },
  TESTING: { labelKey: 'data:modelStatus.TESTING', tone: 'info' },
  TRAINING: { labelKey: 'data:modelStatus.TRAINING', tone: 'warning' },
  RETIRED: { labelKey: 'data:modelStatus.RETIRED', tone: 'neutral' },
};

/*
 * purposeKey / changelogKey: khóa dịch. Getter `purpose` / `changelog` dịch lúc truy cập
 * để các màn khác đang đọc m.purpose vẫn chạy và đổi theo ngôn ngữ.
 */
const model = (m) => ({
  ...m,
  get purpose() {
    return i18n.t(this.purposeKey);
  },
  get changelog() {
    return i18n.t(this.changelogKey);
  },
});

export const AI_MODELS = [
  model({ id: 4, name: 'ForecastNet', version: '2.3.0', purposeKey: 'data:modelPurposes.hourly', status: 'DEPLOYED', mae: 0.92, deployedAt: '2026-09-12', changelogKey: 'data:modelChangelogs.m4' }),
  model({ id: 5, name: 'ForecastNet', version: '2.4.0-rc1', purposeKey: 'data:modelPurposes.hourly', status: 'TESTING', mae: 0.85, deployedAt: null, changelogKey: 'data:modelChangelogs.m5' }),
  model({ id: 3, name: 'DailyCast', version: '1.6.2', purposeKey: 'data:modelPurposes.daily10', status: 'DEPLOYED', mae: 1.41, deployedAt: '2026-08-20', changelogKey: 'data:modelChangelogs.m3' }),
  model({ id: 6, name: 'TwinSim', version: '0.9.0', purposeKey: 'data:modelPurposes.whatIf', status: 'TRAINING', mae: null, deployedAt: null, changelogKey: 'data:modelChangelogs.m6' }),
  model({ id: 1, name: 'ForecastNet', version: '1.8.5', purposeKey: 'data:modelPurposes.hourly', status: 'RETIRED', mae: 1.37, deployedAt: '2025-11-02', changelogKey: 'data:modelChangelogs.m1' }),
];
