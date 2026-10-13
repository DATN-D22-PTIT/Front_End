export const forecastMockStations = [
  { id: '01', name: 'Trạm Hà Nội', province: 'Hà Nội', region: 'Đồng bằng Bắc Bộ', temp: 32, humidity: 75, forecastSummary: 'Có mưa rải rác' },
  { id: '79', name: 'Trạm Tân Sơn Hòa', province: 'TP. Hồ Chí Minh', region: 'Đông Nam Bộ', temp: 31, humidity: 78, forecastSummary: 'Nhiều mây, mưa chiều' },
  { id: '48', name: 'Trạm Đà Nẵng', province: 'Đà Nẵng', region: 'Duyên hải Nam Trung Bộ', temp: 30, humidity: 72, forecastSummary: 'Mây rải rác' },
  { id: '31', name: 'Trạm Hải Phòng', province: 'Hải Phòng', region: 'Đồng bằng Bắc Bộ', temp: 29, humidity: 80, forecastSummary: 'Mưa nhỏ' },
  { id: '92', name: 'Trạm Cần Thơ', province: 'Cần Thơ', region: 'Tây Nam Bộ', temp: 32, humidity: 74, forecastSummary: 'Nắng gián đoạn' },
  { id: '56', name: 'Trạm Khánh Hòa', province: 'Khánh Hòa', region: 'Duyên hải Nam Trung Bộ', temp: 30, humidity: 70, forecastSummary: 'Nắng nhẹ' },
];

export const forecastMockCurrent = {
  temp: 32,
  condition: 'Có mưa rải rác',
  windSpeed: 18,
  windDirection: 'Đông Nam',
  uvIndex: 6,
  humidity: 75,
  pressure: 1012,
};

export const forecastMockHourly = [
  { time: 'Bây giờ', icon: 'partly', temp: 32, rain: 20, active: true },
  { time: '14:00', icon: 'cloudy', temp: 31, rain: 40 },
  { time: '15:00', icon: 'rain', temp: 29, rain: 80, rainBold: true },
  { time: '16:00', icon: 'rain', temp: 28, rain: 75, rainBold: true },
  { time: '17:00', icon: 'cloudy', temp: 28, rain: 30 },
  { time: '18:00', icon: 'partly', temp: 27, rain: 15 },
  { time: '19:00', icon: 'sunny', temp: 27, rain: 10 },
  { time: '20:00', icon: 'cloudy', temp: 26, rain: 10 },
  { time: '21:00', icon: 'cloudy', temp: 26, rain: 5 },
  { time: '22:00', icon: 'partly', temp: 25, rain: 5 },
  { time: '23:00', icon: 'cloudy', temp: 25, rain: 5 },
];

export const forecastMockWeekly = [
  { day: 'Hôm nay', condition: 'Mưa rải rác', icon: 'rain', maxTemp: 32, minTemp: 25, rain: 20, humidity: 75, wind: 18, confidence: 'Cao', confidenceTone: 'success' },
  { day: 'Thứ Ba', condition: 'Nhiều mây', icon: 'cloudy', maxTemp: 31, minTemp: 24, rain: 10, humidity: 68, wind: 12, confidence: 'Cao', confidenceTone: 'success' },
  { day: 'Thứ Tư', condition: 'Nắng ráo', icon: 'sunny', maxTemp: 34, minTemp: 26, rain: 0, humidity: 55, wind: 10, confidence: 'Cao', confidenceTone: 'success' },
  { day: 'Thứ Năm', condition: 'Mưa dông', icon: 'storm', maxTemp: 28, minTemp: 23, rain: 85, humidity: 82, wind: 22, confidence: 'Trung bình', confidenceTone: 'warning' },
  { day: 'Thứ Sáu', condition: 'Mây rải rác', icon: 'partly', maxTemp: 30, minTemp: 24, rain: 15, humidity: 70, wind: 14, confidence: 'Cao', confidenceTone: 'success' },
  { day: 'Thứ Bảy', condition: 'Nắng nóng', icon: 'sunny', maxTemp: 35, minTemp: 27, rain: 5, humidity: 50, wind: 8, confidence: 'Trung bình', confidenceTone: 'warning' },
  { day: 'Chủ Nhật', condition: 'Nhiều mây', icon: 'cloudy', maxTemp: 32, minTemp: 25, rain: 20, humidity: 65, wind: 12, confidence: 'Trung bình', confidenceTone: 'warning' },
];

export const forecastMockCompare = [
  { metric: 'Nhiệt độ', yesterday: '31°C', today: '32°C', trend: 'up', trendText: 'Tăng 1°C', danger: true },
  { metric: 'Độ ẩm', yesterday: '78%', today: '75%', trend: 'down', trendText: 'Giảm 3%', danger: false },
  { metric: 'Lượng mưa', yesterday: '12 mm', today: '4 mm', trend: 'down', trendText: 'Giảm 8 mm', danger: false },
  { metric: 'Gió', yesterday: '14 km/h', today: '18 km/h', trend: 'up', trendText: 'Tăng 4 km/h', danger: true },
];
