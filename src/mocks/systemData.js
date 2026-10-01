import i18n from '@/locales/i18n';

/**
 * Dữ liệu GIẢ LẬP cho các màn Dữ liệu & AI, Quản trị, Thông báo.
 * Cấu trúc bám theo bảng trong database/sqlserver/02_create_weather_db.sql
 * (raw_weather_ingestions, ai_model_versions, weather_data_sources, audit_logs, notification_events)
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

/** Trạng thái tài khoản. */
export const USER_STATUS = {
  ACTIVE: { labelKey: 'admin:userStatus.ACTIVE', tone: 'success' },
  LOCKED: { labelKey: 'admin:userStatus.LOCKED', tone: 'danger' },
};

export const ADMIN_USERS = [
  { id: 1, fullName: 'Trần Văn Nam', email: 'nam.tv@kttv.gov.vn', organization: 'TT Khí tượng Quốc gia', role: 'ADMIN', status: 'ACTIVE', lastLogin: '2026-09-30 08:12' },
  { id: 2, fullName: 'Nguyễn Thị Mai', email: 'mai.nt@imh.ac.vn', organization: 'Viện Thủy văn', role: 'RESEARCHER', status: 'ACTIVE', lastLogin: '2026-09-29 21:40' },
  { id: 3, fullName: 'Lê Hoàng', email: 'hoang.le@kttv.gov.vn', organization: 'TT Khí tượng Quốc gia', role: 'USER', status: 'LOCKED', lastLogin: '2026-09-02 10:05' },
  { id: 4, fullName: 'Phạm Đức Anh', email: 'anh.pd@data.gov.vn', organization: 'Trung tâm Dữ liệu', role: 'RESEARCHER', status: 'ACTIVE', lastLogin: '2026-09-30 07:55' },
  { id: 5, fullName: 'Hoàng Thu Trang', email: 'trang.ht@ubnd.gov.vn', organization: 'UBND Tỉnh', role: 'USER', status: 'ACTIVE', lastLogin: '2026-09-28 16:20' },
  { id: 6, fullName: 'Vũ Minh Giang', email: 'giang.vm@kttv.gov.vn', organization: 'Đài KTTV Nam Bộ', role: 'RESEARCHER', status: 'ACTIVE', lastLogin: '2026-09-30 06:45' },
  { id: 7, fullName: 'Đỗ Thị Hạnh', email: 'hanh.dt@gmail.com', organization: null, role: 'USER', status: 'ACTIVE', lastLogin: '2026-09-27 19:02' },
  { id: 8, fullName: 'Bùi Quang Huy', email: 'huy.bq@outlook.com', organization: 'Đại học Thủy lợi', role: 'USER', status: 'LOCKED', lastLogin: '2026-08-11 09:30' },
];

export const ORGANIZATIONS = ['TT Khí tượng Quốc gia', 'Viện Thủy văn', 'Trung tâm Dữ liệu', 'Đài KTTV Nam Bộ', 'UBND Tỉnh', 'Đại học Thủy lợi'];

/**
 * Quyền theo vai trò (UC6.3), ma trận hiển thị trong tab Vai trò & Quyền.
 * group: khóa con của admin:permissions.groups; id: khóa con của admin:permissions.items.
 */
export const PERMISSIONS = [
  { key: 'map.view', id: 'mapView', group: 'mapForecast', roles: ['GUEST', 'USER', 'RESEARCHER', 'ADMIN'] },
  { key: 'forecast.location', id: 'forecastLocation', group: 'mapForecast', roles: ['USER', 'RESEARCHER', 'ADMIN'] },
  { key: 'sim.run', id: 'simRun', group: 'simulation', roles: ['RESEARCHER', 'ADMIN'] },
  { key: 'sim.compare', id: 'simCompare', group: 'simulation', roles: ['RESEARCHER', 'ADMIN'] },
  { key: 'data.view', id: 'dataView', group: 'dataAi', roles: ['RESEARCHER', 'ADMIN'] },
  { key: 'data.export', id: 'dataExport', group: 'dataAi', roles: ['RESEARCHER', 'ADMIN'] },
  { key: 'model.view', id: 'modelView', group: 'dataAi', roles: ['RESEARCHER', 'ADMIN'] },
  { key: 'model.manage', id: 'modelManage', group: 'dataAi', roles: ['ADMIN'] },
  { key: 'user.manage', id: 'userManage', group: 'admin', roles: ['ADMIN'] },
  { key: 'audit.all', id: 'auditAll', group: 'admin', roles: ['ADMIN'] },
];

export const AUDIT_RESULT = {
  SUCCESS: { labelKey: 'admin:auditResult.SUCCESS', tone: 'success' },
  FAILURE: { labelKey: 'admin:auditResult.FAILURE', tone: 'danger' },
};

/** Mã hành động nhật ký; nhãn = t(`admin:auditActions.${code}`). */
export const AUDIT_ACTIONS = ['LOGIN', 'MODEL_DEPLOY', 'ROLE_CHANGE', 'DATA_EXPORT', 'SCENARIO_RUN', 'USER_LOCK', 'USER_UNLOCK', 'USER_CREATE', 'SOURCE_SYNC'];

/*
 * target: dữ liệu giữ nguyên (tên riêng, tên kịch bản). targetKey + params: đối tượng có chữ cần dịch,
 * params.role (mã vai trò) được dịch lúc render. system: true = tác vụ tự động của hệ thống.
 */
export const AUDIT_LOGS = [
  { id: 1, at: '2026-09-30 08:30', user: 'Nguyễn Văn A', role: 'ADMIN', action: 'MODEL_DEPLOY', target: 'ForecastNet v2.3', result: 'SUCCESS', ip: '10.0.1.24' },
  { id: 2, at: '2026-09-30 08:15', user: 'Trần Thị B', role: 'ADMIN', action: 'ROLE_CHANGE', targetKey: 'admin:auditTargets.roleChange', params: { user: 'USR-082 (Lê Văn C)', role: 'RESEARCHER' }, result: 'SUCCESS', ip: '10.0.1.31' },
  { id: 3, at: '2026-09-30 07:45', user: 'Lê Văn C', role: 'RESEARCHER', action: 'DATA_EXPORT', targetKey: 'admin:auditTargets.rainfallExport', params: { month: '9/2026', place: 'Hà Nội' }, result: 'FAILURE', ip: '10.0.3.12' },
  { id: 4, at: '2026-09-29 16:20', user: 'Nguyễn Văn A', role: 'ADMIN', action: 'SCENARIO_RUN', target: 'Ngập lụt Sông Hồng', result: 'SUCCESS', ip: '10.0.1.24' },
  { id: 5, at: '2026-09-29 09:05', user: null, system: true, role: null, action: 'SOURCE_SYNC', targetKey: 'admin:auditTargets.sourceTimeout', params: { source: 'Radar Vinh' }, result: 'FAILURE', ip: null },
  { id: 6, at: '2026-09-28 21:12', user: 'Trần Thị B', role: 'ADMIN', action: 'USER_LOCK', target: 'USR-091 (Bùi Quang Huy)', result: 'SUCCESS', ip: '10.0.1.31' },
  { id: 7, at: '2026-09-28 08:02', user: 'Phạm Đức Anh', role: 'RESEARCHER', action: 'LOGIN', target: 'Google SSO', result: 'SUCCESS', ip: '113.22.4.9' },
  { id: 8, at: '2026-09-27 14:48', user: 'Vũ Minh Giang', role: 'RESEARCHER', action: 'SCENARIO_RUN', target: 'Sóng nhiệt T8/2026', result: 'SUCCESS', ip: '10.0.4.7' },
];

/** Loại thông báo; nhãn = t(`notifications:types.${code}`). */
export const NOTIFICATION_TYPES = {
  SEVERE_WEATHER: { icon: 'pi pi-exclamation-triangle' },
  RAIN_ALERT: { icon: 'pi pi-cloud' },
  TEMPERATURE_ALERT: { icon: 'pi pi-sun' },
  SIMULATION: { icon: 'pi pi-sliders-h' },
  SYSTEM: { icon: 'pi pi-server' },
};

/** titleKey / bodyKey + params: dịch lúc render. region: tên tỉnh/thành, giữ nguyên. */
export const INITIAL_NOTIFICATIONS = [
  { id: 1, type: 'SEVERE_WEATHER', severity: 'DANGER', titleKey: 'notifications:samples.heavyRain.title', bodyKey: 'notifications:samples.heavyRain.body', params: { areas: 'Quảng Ngãi, Gia Lai' }, region: 'Quảng Ngãi', minutesAgo: 12, read: false },
  { id: 2, type: 'TEMPERATURE_ALERT', severity: 'WARNING', titleKey: 'notifications:samples.heatwave.title', bodyKey: 'notifications:samples.heatwave.body', params: { place: 'Hà Nội' }, region: 'Hà Nội', minutesAgo: 95, read: false },
  { id: 3, type: 'SIMULATION', severity: 'INFO', titleKey: 'notifications:samples.simulationDone.title', bodyKey: 'notifications:samples.simulationDone.body', params: { name: 'Sóng nhiệt T8/2026', model: 'TwinSim 0.9.0', minutes: 3, seconds: 12 }, region: null, minutesAgo: 240, read: false },
  { id: 4, type: 'RAIN_ALERT', severity: 'WARNING', titleKey: 'notifications:samples.thunderstorm.title', bodyKey: 'notifications:samples.thunderstorm.body', params: { place: 'TP. Hồ Chí Minh' }, region: 'TP. Hồ Chí Minh', minutesAgo: 1440, read: true },
  { id: 5, type: 'SYSTEM', severity: 'INFO', titleKey: 'notifications:samples.boundaries.title', bodyKey: 'notifications:samples.boundaries.body', params: { resolution: '202/2025/QH15' }, region: null, minutesAgo: 4320, read: true },
];

/** Tiêu đề / nội dung thông báo theo ngôn ngữ hiện tại; thông báo từ API có thể chỉ có title/content. */
export const notificationTitle = (n) => (n.titleKey ? i18n.t(n.titleKey, n.params) : n.title);
export const notificationBody = (n) => (n.bodyKey ? i18n.t(n.bodyKey, n.params) : n.content);
