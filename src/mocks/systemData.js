/**
 * Dữ liệu GIẢ LẬP cho các màn Dữ liệu & AI, Quản trị, Thông báo.
 * Cấu trúc bám theo bảng trong database/sqlserver/02_create_weather_db.sql
 * (raw_weather_ingestions, ai_model_versions, weather_data_sources, audit_logs, notification_events)
 * để sau này thay bằng API không phải sửa giao diện.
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
  { id: 1, code: 'OPEN_METEO', name: 'Open-Meteo API', type: 'EXTERNAL_API', method: 'REST', coverage: 'Toàn quốc', status: 'ACTIVE', lastSync: -5 },
  { id: 2, code: 'OPENWEATHER', name: 'OpenWeather API', type: 'EXTERNAL_API', method: 'REST', coverage: 'Toàn quốc', status: 'ACTIVE', lastSync: -12 },
  { id: 3, code: 'RADAR_PHULIEN', name: 'Radar Phù Liễn', type: 'RADAR', method: 'FTP', coverage: 'Bắc Bộ', status: 'ACTIVE', lastSync: -9 },
  { id: 4, code: 'RADAR_VINH', name: 'Radar Vinh', type: 'RADAR', method: 'FTP', coverage: 'Bắc Trung Bộ', status: 'ERROR', lastSync: -190 },
  { id: 5, code: 'HIMAWARI', name: 'Vệ tinh Himawari-9', type: 'SATELLITE', method: 'STREAM', coverage: 'Biển Đông', status: 'ACTIVE', lastSync: -10 },
  { id: 6, code: 'RAIN_TW', name: 'Trạm đo lượng mưa TW', type: 'SENSOR', method: 'REST', coverage: 'Toàn quốc', status: 'ACTIVE', lastSync: -30 },
  { id: 7, code: 'IOT_T2', name: 'Cảm biến IoT (T2)', type: 'SENSOR', method: 'STREAM', coverage: 'Hà Nội', status: 'INACTIVE', lastSync: -1440 },
];

export const SOURCE_TYPE_LABELS = {
  EXTERNAL_API: 'API bên ngoài',
  RADAR: 'Radar',
  SATELLITE: 'Vệ tinh',
  SENSOR: 'Trạm / cảm biến',
  MANUAL: 'Nhập tay',
};

const DATA_KINDS = {
  OPEN_METEO: ['Nhiệt độ, Độ ẩm, Gió', 'Dự báo 10 ngày'],
  OPENWEATHER: ['Nhiệt độ, Độ ẩm, Gió', 'Nhiệt độ, Cảnh báo bão'],
  RADAR_PHULIEN: ['Phản hồi vô tuyến (dBZ)'],
  RADAR_VINH: ['Phản hồi vô tuyến (dBZ)'],
  HIMAWARI: ['Ảnh mây hồng ngoại', 'Ảnh mây thị phổ'],
  RAIN_TW: ['Lượng mưa (mm)'],
  IOT_T2: ['Chất lượng không khí (AQI)'],
};

const DATA_TYPES = { RADAR_PHULIEN: 'IMAGE', RADAR_VINH: 'IMAGE', HIMAWARI: 'IMAGE', RAIN_TW: 'TABLE' };

export const INGESTION_STATUS = {
  PROCESSED: { label: 'Thành công', tone: 'success' },
  PROCESSING: { label: 'Đang xử lý', tone: 'warning' },
  FAILED: { label: 'Lỗi kết nối', tone: 'danger' },
};

/** 124 bản ghi dữ liệu thu thập, mỗi bản cách nhau 15 phút tính ngược từ hiện tại. */
export function buildIngestions(provinces) {
  const r = rng(20260930);
  const now = new Date();
  now.setMinutes(Math.floor(now.getMinutes() / 15) * 15, 0, 0);
  return Array.from({ length: 124 }, (_, i) => {
    const source = pick(r, DATA_SOURCES);
    const roll = r();
    const status = source.status === 'ERROR' && roll < 0.7 ? 'FAILED' : i < 2 && roll < 0.5 ? 'PROCESSING' : roll < 0.06 ? 'FAILED' : 'PROCESSED';
    const province = source.code === 'HIMAWARI' ? { code: 'SEA', name: 'Biển Đông' } : pick(r, provinces);
    return {
      id: 124 - i,
      sourceId: source.id,
      sourceName: source.name,
      dataKind: pick(r, DATA_KINDS[source.code]),
      dataType: DATA_TYPES[source.code] || 'JSON',
      regionCode: province.code,
      regionName: province.name,
      collectedAt: new Date(now.getTime() - i * 15 * 60000),
      status,
    };
  });
}

export const MODEL_STATUS = {
  DEPLOYED: { label: 'Đang triển khai', tone: 'success' },
  TESTING: { label: 'Đang kiểm thử', tone: 'info' },
  TRAINING: { label: 'Đang huấn luyện', tone: 'warning' },
  RETIRED: { label: 'Ngừng sử dụng', tone: 'neutral' },
};

export const AI_MODELS = [
  { id: 4, name: 'ForecastNet', version: '2.3.0', purpose: 'Dự báo theo giờ', status: 'DEPLOYED', mae: 0.92, deployedAt: '2026-09-12', changelog: 'Bổ sung dữ liệu radar vào đầu vào' },
  { id: 5, name: 'ForecastNet', version: '2.4.0-rc1', purpose: 'Dự báo theo giờ', status: 'TESTING', mae: 0.85, deployedAt: null, changelog: 'Huấn luyện lại theo ranh giới 34 tỉnh' },
  { id: 3, name: 'DailyCast', version: '1.6.2', purpose: 'Dự báo 10 ngày', status: 'DEPLOYED', mae: 1.41, deployedAt: '2026-08-20', changelog: 'Hiệu chỉnh mùa mưa miền Trung' },
  { id: 6, name: 'TwinSim', version: '0.9.0', purpose: 'Mô phỏng what-if', status: 'TRAINING', mae: null, deployedAt: null, changelog: 'Mô hình khuếch tán nhiệt đô thị' },
  { id: 1, name: 'ForecastNet', version: '1.8.5', purpose: 'Dự báo theo giờ', status: 'RETIRED', mae: 1.37, deployedAt: '2025-11-02', changelog: 'Phiên bản dùng 63 tỉnh cũ' },
];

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

/** Quyền theo vai trò (UC6.3), ma trận hiển thị trong tab Vai trò & Quyền. */
export const PERMISSIONS = [
  { key: 'map.view', group: 'Bản đồ & Dự báo', label: 'Xem bản đồ, dự báo', roles: ['GUEST', 'USER', 'RESEARCHER', 'ADMIN'] },
  { key: 'forecast.location', group: 'Bản đồ & Dự báo', label: 'Dự báo theo vị trí GPS, lưu vị trí', roles: ['USER', 'RESEARCHER', 'ADMIN'] },
  { key: 'sim.run', group: 'Mô phỏng', label: 'Tạo và chạy kịch bản what-if', roles: ['RESEARCHER', 'ADMIN'] },
  { key: 'sim.compare', group: 'Mô phỏng', label: 'So sánh mô phỏng với thực tế', roles: ['RESEARCHER', 'ADMIN'] },
  { key: 'data.view', group: 'Dữ liệu & AI', label: 'Tra cứu dữ liệu khí tượng', roles: ['RESEARCHER', 'ADMIN'] },
  { key: 'data.export', group: 'Dữ liệu & AI', label: 'Xuất dữ liệu ra Excel', roles: ['RESEARCHER', 'ADMIN'] },
  { key: 'model.view', group: 'Dữ liệu & AI', label: 'Xem phiên bản model AI', roles: ['RESEARCHER', 'ADMIN'] },
  { key: 'model.manage', group: 'Dữ liệu & AI', label: 'Quản lý model AI, nguồn dữ liệu', roles: ['ADMIN'] },
  { key: 'user.manage', group: 'Quản trị', label: 'Quản lý người dùng, phân quyền', roles: ['ADMIN'] },
  { key: 'audit.all', group: 'Quản trị', label: 'Xem nhật ký toàn hệ thống', roles: ['ADMIN'] },
];

export const AUDIT_RESULT = {
  SUCCESS: { label: 'Thành công', tone: 'success' },
  FAILURE: { label: 'Thất bại', tone: 'danger' },
};

export const AUDIT_ACTIONS = {
  LOGIN: 'Đăng nhập',
  MODEL_DEPLOY: 'Kích hoạt model',
  ROLE_CHANGE: 'Đổi vai trò người dùng',
  DATA_EXPORT: 'Xuất dữ liệu',
  SCENARIO_RUN: 'Chạy mô phỏng',
  USER_LOCK: 'Khóa tài khoản',
  USER_UNLOCK: 'Mở khóa tài khoản',
  USER_CREATE: 'Thêm người dùng',
  SOURCE_SYNC: 'Đồng bộ nguồn dữ liệu',
};

export const AUDIT_LOGS = [
  { id: 1, at: '2026-09-30 08:30', user: 'Nguyễn Văn A', role: 'ADMIN', action: 'MODEL_DEPLOY', target: 'ForecastNet v2.3', result: 'SUCCESS', ip: '10.0.1.24' },
  { id: 2, at: '2026-09-30 08:15', user: 'Trần Thị B', role: 'ADMIN', action: 'ROLE_CHANGE', target: 'USR-082 (Lê Văn C) → Nhà nghiên cứu', result: 'SUCCESS', ip: '10.0.1.31' },
  { id: 3, at: '2026-09-30 07:45', user: 'Lê Văn C', role: 'RESEARCHER', action: 'DATA_EXPORT', target: 'Lượng mưa tháng 9/2026 (Hà Nội)', result: 'FAILURE', ip: '10.0.3.12' },
  { id: 4, at: '2026-09-29 16:20', user: 'Nguyễn Văn A', role: 'ADMIN', action: 'SCENARIO_RUN', target: 'Ngập lụt Sông Hồng', result: 'SUCCESS', ip: '10.0.1.24' },
  { id: 5, at: '2026-09-29 09:05', user: 'Hệ thống', role: null, action: 'SOURCE_SYNC', target: 'Radar Vinh - hết thời gian chờ', result: 'FAILURE', ip: null },
  { id: 6, at: '2026-09-28 21:12', user: 'Trần Thị B', role: 'ADMIN', action: 'USER_LOCK', target: 'USR-091 (Bùi Quang Huy)', result: 'SUCCESS', ip: '10.0.1.31' },
  { id: 7, at: '2026-09-28 08:02', user: 'Phạm Đức Anh', role: 'RESEARCHER', action: 'LOGIN', target: 'Google SSO', result: 'SUCCESS', ip: '113.22.4.9' },
  { id: 8, at: '2026-09-27 14:48', user: 'Vũ Minh Giang', role: 'RESEARCHER', action: 'SCENARIO_RUN', target: 'Sóng nhiệt T8/2026', result: 'SUCCESS', ip: '10.0.4.7' },
];

export const NOTIFICATION_TYPES = {
  SEVERE_WEATHER: { label: 'Thời tiết nguy hiểm', icon: 'pi pi-exclamation-triangle' },
  RAIN_ALERT: { label: 'Cảnh báo mưa', icon: 'pi pi-cloud' },
  TEMPERATURE_ALERT: { label: 'Cảnh báo nhiệt', icon: 'pi pi-sun' },
  SIMULATION: { label: 'Mô phỏng', icon: 'pi pi-sliders-h' },
  SYSTEM: { label: 'Hệ thống', icon: 'pi pi-server' },
};

export const INITIAL_NOTIFICATIONS = [
  { id: 1, type: 'SEVERE_WEATHER', severity: 'DANGER', title: 'Cảnh báo mưa lớn diện rộng', content: 'Từ đêm nay đến ngày mai, Quảng Ngãi, Gia Lai có mưa to 100–200 mm, nguy cơ lũ quét và sạt lở đất.', region: 'Quảng Ngãi', minutesAgo: 12, read: false },
  { id: 2, type: 'TEMPERATURE_ALERT', severity: 'WARNING', title: 'Nắng nóng tại Hà Nội', content: 'Nhiệt độ cao nhất 36–37°C từ 11h đến 15h. Hạn chế ra ngoài trời.', region: 'Hà Nội', minutesAgo: 95, read: false },
  { id: 3, type: 'SIMULATION', severity: 'INFO', title: 'Mô phỏng "Sóng nhiệt T8/2026" đã hoàn tất', content: 'Phiên chạy với model TwinSim 0.9.0 xong sau 3 phút 12 giây.', region: null, minutesAgo: 240, read: false },
  { id: 4, type: 'RAIN_ALERT', severity: 'WARNING', title: 'Mưa dông chiều tối', content: 'TP. Hồ Chí Minh có mưa rào và dông vào chiều tối, cục bộ mưa to.', region: 'TP. Hồ Chí Minh', minutesAgo: 1440, read: true },
  { id: 5, type: 'SYSTEM', severity: 'INFO', title: 'Cập nhật ranh giới 34 tỉnh/thành', content: 'Bản đồ đã cập nhật theo Nghị quyết 202/2025/QH15.', region: null, minutesAgo: 4320, read: true },
];
