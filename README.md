# Weather Forecast Frontend

React 18 + Vite 5 + PrimeReact 10.

## Chạy

```bash
npm install
npm run dev        # http://localhost:5173
```

Backend cần chạy theo thứ tự: `service-registry` (8761) → `config-service` (8888) → `authen-service` (8084) → `api-gateway` (8080).
Khi dev, mọi request `/api/*` đi qua proxy của Vite tới gateway (cấu hình trong `.env`).

## Cấu trúc

```
src/
├── api/            axiosClient (gắn Bearer token, tự refresh khi 401), authApi, geoApi
├── components/
│   ├── account/    ProfileTab, PasswordTab, PreferencesTab
│   ├── admin/      UsersTab, RolesTab, AuditTab
│   ├── auth/       PasswordLoginForm, PhoneOtpForm, RegisterForm, SocialLoginButtons
│   ├── common/     WeatherIcon (SVG), LineChart (SVG), Pill, PageHeader, UnderlineTabs...
│   ├── data/       IngestionTab, ModelsTab, SourcesTab
│   ├── forecast/   LocationBar, CurrentHero, HourlyTab, DailyTab, CompareTab
│   ├── layout/     Topbar, SidebarNav, ThemeSwitcher, NotificationBell
│   ├── map/        VietnamMap, MapLayerPanel, MapLegend, MapControls, ProvincePopup, ProvinceSearch
│   └── simulation/ ParamSlider, DrawLayer (vẽ vùng), SimulationResult
├── constants/      routes, navigation (menu + quyền), mapLayers (thang màu)
├── context/        Auth, Toast, Preferences, Notification
├── hooks/          useAuth, useTheme, usePreferences, useProvinceBoundaries...
├── layouts/        AppLayout (topbar + sidebar), AuthLayout
├── mocks/          weatherData, systemData (dữ liệu giả lập)
├── pages/          Map, Forecast, Simulation, Data, Notifications, Account, Admin, Login, Register...
├── routes/         AppRouter, RequireAccess (chặn theo đăng nhập / vai trò), GuestRoute
├── styles/         theme.css (token màu), app.css (khung), pages.css (theo màn)
├── theme/          sun.js (vị trí mặt trời), ThemeContext
└── utils/          format, geo, exportCsv, validators, apiError, jwt
```

## Giao diện sáng / tối theo mặt trời

Nút ở topbar có 3 chế độ: **Tự động theo mặt trời** (mặc định), **Sáng**, **Tối**.
Chế độ tự động tính độ cao mặt trời tại vị trí mặc định của người dùng (mặc định Hà Nội) và đổi 5 pha:

| Pha | Độ cao mặt trời | Giao diện |
|---|---|---|
| Bình minh | -6° đến 6° (buổi sáng) | Sáng, ửng vàng cam |
| Ban ngày | trên 6° | Sáng, xanh ngọc |
| Hoàng hôn | 6° đến -2° (buổi chiều) | Sáng, hồng cam |
| Chạng vạng | -2° đến -6° (buổi chiều) | Tối, tím hồng |
| Ban đêm | dưới -6° | Tối, xanh đêm |

Xem trước một pha bất kỳ: thêm `?sky=dawn|day|sunset|dusk|night` vào URL.

Theme PrimeReact được chép vào `public/themes` bởi `scripts/copy-themes.mjs` (tự chạy trước `npm run dev` / `npm run build`).

## Phân quyền

Khách xem được Bản đồ và Dự báo. Thông báo, Tài khoản cần đăng nhập. Mô phỏng, Dữ liệu & AI cần vai trò Nhà nghiên cứu
hoặc Quản trị viên. Quản trị cần Quản trị viên. Khi chạy `npm run dev`, trang bị chặn có nút **Xem giao diện demo**
để xem trước (tài khoản mới đăng ký chỉ có vai trò Người dùng).

Dữ liệu thật: đăng nhập, đăng ký, hồ sơ, đổi mật khẩu, ranh giới 34 tỉnh. Dữ liệu giả lập: thời tiết, mô phỏng,
dữ liệu khí tượng, model AI, người dùng và nhật ký ở màn Quản trị, thông báo.

## Các cách đăng nhập

| Cách | Ghi chú |
|---|---|
| Email hoặc SĐT + mật khẩu | Đăng ký tại `/register` |
| SĐT + OTP | Mặc định `SMS_PROVIDER=console`: OTP in ra log authen-service và hiện trên form. Đặt `SMS_PROVIDER=twilio` + `TWILIO_*` để gửi SMS thật |
| Google (Gmail) | Đặt `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` cho authen-service |
| Microsoft (Outlook/Hotmail/Office 365) | Đặt `MICROSOFT_CLIENT_ID`, `MICROSOFT_CLIENT_SECRET` cho authen-service |

Nút SSO sẽ bị vô hiệu hóa nếu backend chưa cấu hình client-id.

### Redirect URI cần khai báo

- Google Cloud Console → Credentials → OAuth client (Web):
  `http://localhost:8080/api/v1/auth/login/oauth2/code/google`
- Microsoft Entra → App registrations (chọn "Any Entra ID tenant + personal Microsoft accounts"), platform Web:
  `http://localhost:8080/api/v1/auth/login/oauth2/code/microsoft`
