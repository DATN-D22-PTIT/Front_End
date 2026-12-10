# WeatherTwin AI – Frontend – Bàn giao cho AI agent

> Cập nhật: **2026-10-27**. File bàn giao **chính** của cả dự án (bối cảnh, quy tắc bắt buộc, trạng thái, việc tiếp theo) nằm ở
> repo Backend: `AGENTS.md` (máy chủ dự án: `D:\Ky_Cuoi\Đồ án\Weather_Forecast_Backend\AGENTS.md`, GitHub
> https://github.com/DATN-D22-PTIT/Back_End/blob/main/AGENTS.md). **Đọc file đó trước**, file này chỉ ghi phần riêng của FE.

## 1. Quy tắc riêng của FE

1. **Không tự thiết kế lại giao diện**, nhất là trang **Dự báo** (thiết kế của đồng đội `datlt` / GitHub `luongdat2k4`): giữ đúng
   bố cục, chỉ sửa dữ liệu / lỗi; thêm phần mới phải hỏi người dùng. Trang Mô phỏng (3 thẻ) và Dữ liệu & AI (5 thẻ) giữ giao diện
   hiện tại.
2. **Không dùng dữ liệu giả**: mọi trang gọi API thật qua `src/services/*Api.js` + `axiosClient`. Thiếu số liệu thì hiện `-`.
   (`src/mocks/weatherData.js` còn sót, không chỗ nào dùng – người dùng chưa quyết xóa.)
3. **i18n**: mọi chữ hiển thị qua `t(...)`; thêm khóa vào **cả** `src/locales/vi/translation.json` và `en/translation.json`
   (cùng bộ khóa; tiếng Anh dùng `_one` / `_other` cho số nhiều). Không viết cứng tiếng Việt trong JSX.
4. Hằng số trong `src/constants/*`; khóa localStorage trong `src/constants/storageKeys.js` (tiền tố `wf_`); tái dùng component
   chung `src/components/**` (PageHeader, UnderlineTabs, PageLoader, LineChart, WeatherIcon, Pill...).
5. **Mã lỗi xác thực** (quy ước của nhóm, `src/constants/authErrors.js`): 403 chỉ khi token hết hạn → `axiosClient` làm mới token
   rồi gọi lại; 401 thiếu / sai token → làm mới token; 401 `error.forbidden` (không đủ quyền) và 401 `auth.account.locked` →
   **không** làm mới. "Không có quyền" nhận biết bằng `code` (`isForbiddenError` trong `src/utils/apiError.js`), không bằng 403.
6. Kiểm tra trước khi bàn giao: `npx vite build` phải qua (repo chưa cấu hình ESLint, chưa có unit test). Không chạy dev server
   đè lên cổng 5174 của người dùng nếu đang chạy.

## 2. Chạy

`npm install` rồi `npm run dev -- --port 5174` → http://localhost:5174 (dùng `localhost`). Vite proxy `/api` → gateway
`http://localhost:8080` (đổi bằng `VITE_GATEWAY_URL`). Backend phải chạy trước (README / AGENTS.md của Backend).
Đăng nhập Google cần backend đặt `FRONTEND_URL=http://localhost:5174`.
Trang cần quyền (Mô phỏng, Dữ liệu & AI: RESEARCHER / ADMIN; Quản trị: ADMIN): khi chạy dev có nút "Xem giao diện demo" để xem
giao diện (API vẫn bị backend từ chối nếu thiếu quyền).

## 3. Trang và nguồn dữ liệu

| Route | Trang | API |
|---|---|---|
| `/` | Bản đồ (M1) | service1 `/map/**`, `/geo/**` |
| `/forecast` | Dự báo (M2) – giao diện datlt, **không dùng AI** (đã bỏ thẻ "Đánh giá từ AI Twin"); bấm thẻ giờ → `HourDetail`, dòng ngày → `DailyDetail`, nút AQI → `AirQualityCard` | service2 `/forecast/**`, `/locations/**`; service1 `/map/air-quality` |
| `/simulation` | Mô phỏng (M3) – Đợt thời tiết có thật / Tự đặt thông số / Phiên đã lưu | simulation-service `/simulation/**` (Chạy cần model SIMULATION đã triển khai, chưa có → banner lý do) |
| `/data` | Dữ liệu & AI (M5) – 5 thẻ | simulation-service `/data/**` |
| `/notifications` | Thông báo | service1 `/notifications/**` |
| `/account` | Hồ sơ, mật khẩu, tùy chọn (đồng bộ server qua `PreferencesSync`), lịch sử hoạt động | authen `/auth/me/**`, service1 `/preferences` |
| `/admin` | Quản trị (ADMIN) | authen `/auth/admin/**`, service1 `/notifications/broadcast(s)` |

Cấu trúc thư mục chi tiết: `README.md` của repo này.

## 4. Việc FE có thể làm tiếp (chỉ khi được yêu cầu)

- Chatbot (M4) – đang hoãn.
- Chunk JS > 500 kB (cảnh báo của Vite) – có thể tách bằng dynamic import nếu người dùng muốn.
