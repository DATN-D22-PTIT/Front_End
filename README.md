# Weather Forecast Frontend

React 18 + Vite 5 + PrimeReact 10.

## Chạy

```bash
npm install
npm run dev        # http://localhost:5173
```

Backend cần chạy theo thứ tự (mỗi service chờ service trước sẵn sàng, xem mục "Chạy" trong README của backend):
`service-registry` (8761) → `config-service` (8888) → `hazelcast-service` (8083) → `authen-service` (8084) →
`service1` (8081, bản đồ / địa lý / thời tiết: `/api/v1/map/**`, `/api/v1/geo/**`) → `api-gateway` (8080).
Khi dev, mọi request `/api/*` đi qua proxy của Vite tới gateway (cấu hình trong `.env`).

## Cấu trúc

Nguyên tắc: **cái gì dùng từ 2 trang trở lên thì nằm ở thư mục dùng chung** (`components/`, `hooks/`, `utils/`...);
**cái gì chỉ một trang dùng thì nằm trong thư mục của trang đó** (`pages/<tên-trang>/`). Trong một trang, import
file nội bộ bằng đường dẫn tương đối (`./components/...`), import đồ dùng chung bằng alias `@/`.

```
src/
├── components/            Component DÙNG CHUNG (không chứa logic riêng của trang nào)
│   ├── ui/                AppLogo, BrandMark, FormField, LineChart, PageHeader, PageLoader, Pill, UnderlineTabs, UserAvatar, WeatherIcon
│   ├── layout/            Topbar, SidebarNav, ThemeSwitcher, LanguageSwitcher, NotificationBell (+ NotificationBell.css)
│   ├── notifications/     NotificationIcon (ô icon theo loại / màu theo mức, dùng ở chuông + trang Thông báo); phần trong
│   │                      bảng của chuông: NotificationBellList, NotificationBellItem, NotificationMuteSwitch (công tắc
│   │                      "Nhận thông báo" có Hoàn tác), NotificationGuestHint (khách: mời đăng nhập, không gọi API)
│   └── map/               VietnamMap, SovereigntyLabels; VietnamMap.css chỉ chứa phần dùng chung cho trang Bản đồ + Mô phỏng
│                          (khung .vn-map, bảng nổi .map-float, nhãn chủ quyền, tooltip, chú thích nguồn)
├── pages/                 Mỗi trang một thư mục: <Tên>Page.jsx + components/ hooks/ utils/ constants/ + CSS riêng
│   ├── map/               MapPage + MapPage.css (cột trái, trạng thái, tìm kiếm, chú giải, popup... của riêng trang Bản đồ)
│   │   ├── components/    BasemapLayer, HeatmapLayer (bản đồ nhiệt UC1.5), ChoroplethLayer, RadarLayer, WindArrows,
│   │   │                  LocationMarker, PlaceMarker, ViewTracker, MapAttributions, MapLegend + OverlayLegend (chú giải
│   │   │                  lớp đang xem + lớp phủ đang bật), MapControls, MapSearch, MapStatus, ProvincePopup, PlacePopup,
│   │   │                  PopupHead, WeatherSummary, ObservedLine, DirectionArrow;
│   │   │                  chọn lớp: MapLayerPanel (màn rộng: bảng "Lớp dữ liệu" đầu cột trái, 6 lớp chính 3 × 2 chọn một
│   │   │                  lần bấm + dòng "Mở rộng" thu gọn mặc định, nhớ theo trình duyệt), MapLayerStrip (màn hẹp: dải chip
│   │   │                  lớp chính dưới ô tìm kiếm + chip "⋯ Mở rộng"), MapLayerSheet (màn hẹp: bảng trượt Mở rộng),
│   │   │                  MapLayerExtras (phần Mở rộng dùng chung: Nâng cao / Lớp phủ / Hiển thị), MapLayerButtons (nút lớp);
│   │   │                  cảnh báo 48 giờ tới + Địa điểm của tôi: MapSidePanel (bảng 2 thẻ dưới Lớp dữ liệu, màn rộng),
│   │   │                  MapDockSheet (màn hẹp: bảng trượt), MapSideTabs (hàng thẻ dùng chung), AdvisoryList (lọc
│   │   │                  AdvisoryFilter "Hôm nay | 48 giờ" + "Chỉ nguy hiểm" + nút "Ẩn"; bão đang hoạt động ở đầu:
│   │   │                  StormItem; một dòng mỗi tỉnh: AdvisoryRow, "+N" mở các cảnh báo còn lại), FavoritesList,
│   │   │                  AdvisoryItem, AdvisoryIcon, AdvisoryBadges (một huy hiệu mỗi tỉnh, chỉ mức cảnh báo / nguy hiểm),
│   │   │                  AdvisoryForecast (mục "48 giờ tới" của popup tỉnh), AlertsHiddenNote (thông báo đã ẩn cảnh báo +
│   │   │                  "Hoàn tác", toast hiện TOAST_LIFE.UNDO), LoginHint; công tắc "Cảnh báo thời tiết" (Mở rộng ›
│   │   │                  Hiển thị, nhớ theo trình duyệt) tắt cả huy hiệu, thẻ Cảnh báo lẫn icon cảnh báo trong Địa điểm
│   │   │                  của tôi, không còn thẻ nào thì cột trái chỉ còn Lớp dữ liệu;
│   │   │                  thanh thời gian (số giờ theo backend, hiện 24): MapTimeline; lớp phủ: StormLayer, StormTrack, StormPopup (bão / ATNĐ
│   │   │                  đang hoạt động - GDACS), MarineLayer, MarinePopup (sóng biển), FloodLayer, FloodPopup (lưu lượng
│   │   │                  sông - GloFAS)
│   │   ├── hooks/         useMapConfig (GET /map/config), usePolling (tải lại định kỳ), useMapWeather, useGridWeather
│   │   │                  (GET /map/weather/grid), useCommuneBoundaries, useCommuneProvinces, useChoroplethStyles,
│   │   │                  useMapSelection (chọn tỉnh/xã, tìm kiếm, định vị, focusProvince), useSelectionPopup, useRainRadar,
│   │   │                  useAdvisories (GET /map/advisories), useRegionAdvisory (GET /map/advisories/{code}, cache theo
│   │   │                  tỉnh), useSidePanel (thẻ đang chọn / thu gọn của bảng 2 thẻ, Mở rộng của Lớp dữ liệu; nhớ theo trình duyệt),
│   │   │                  useStoredToggle (công tắc nhớ theo trình duyệt, vd. cảnh báo thời tiết),
│   │   │                  useMediaQuery, useWeatherTimes + useMapTimeline (GET /map/weather/times, giờ đang xem),
│   │   │                  useStorms (chỉ bão đang hoạt động), useMarinePoints, useMarineSeries, useFloodStations,
│   │   │                  useFloodSeries, useCachedResource, useElementSize
│   │   ├── constants/     mapPanes (MAP_PANES: pane Leaflet + zIndex), mapConfig (DEFAULT_MAP_CONFIG, MAX_COMMUNE_PROVINCES,
│   │   │                  chu kỳ tải lại, HEATMAP: tham số raster bản đồ nhiệt, FOCUS_PROVINCE, MAP_SIDE_TABS),
│   │   │                  advisory (mức / loại cảnh báo, icon, bộ lọc thẻ Cảnh báo, buổi của khung giờ đi làm, kích
│   │   │                  thước huy hiệu),
│   │   │                  overlays (công tắc lớp phủ), storm (cấp bão theo thang Việt Nam), marine (thang sóng Douglas),
│   │   │                  flood (mức lũ); nhóm lớp chính / nâng cao: LAYER_GROUPS của constants/mapLayers
│   │   └── utils/         mapView, heatmap (nội suy IDW + cắt theo ranh giới tỉnh), popupPlacement, placeInfo,
│   │                      timeline, storm, marine, flood, overlayLegend, requestCache,
│   │                      advisory (tên / giá trị đỉnh / khoảng thời gian cảnh báo, giờ đi làm, chống đè nhãn chủ quyền),
│   │                      basemapStyle (tách style nền: lớp nền ở tilePane, lớp nhãn ở pane MAP_PANES.LABELS trên lớp tô màu)
│   ├── forecast/          ForecastPage + components/ nhóm theo thư mục: hero/ (LocationBar, CurrentHero, StormBanner),
│   │                      hourly/ (HourlyTab, HourlyMetricSwitch, HourDetail), daily/ (DailyTab, DailyDetail),
│   │                      compare/ (CompareTab), air-quality/ (AirQualityCard, AqiGauge), marine/ (MarineCard),
│   │                      sun-moon/ (SunMoonCard, SunArc, MoonPhaseIcon), agriculture/ (AgricultureCard),
│   │                      effects/ (MetricFx, WindFx, RainFx, PressureFx, VisibilityFx, HumidityFx, UvFx),
│   │                      common/ (FactList, LevelScale, MetricGroups, WindArrow);
│   │                      hooks/ (useForecast, useAirQuality, useMarine, useStorms, useNow),
│   │                      constants/ (hourlyMetrics, levels, metricFx, airQuality, marine, storm, sunMoon, agriculture),
│   │                      utils/ (hourlyChart, levels, metricFx, airQuality, astronomy, marine, storm, agriculture, display)
│   ├── simulation/        SimulationPage (thẻ "Đợt thời tiết có thật" / "Tự đặt thông số" / "Phiên đã lưu", trạng thái trên URL ?tab= ?scenario=
│   │                      ?session=) + components/ (EventRunner, SevereColdPanel, ScenarioEditor, AreaField, ScenarioMap + DrawLayer, ParamSlider, ParamChips,
│   │                      BaselinePreview, AvailabilityBanner, RunProgress; SavedTab, ScenariosTable, SessionsTable,
│   │                      StatusPill; SessionDetail, SessionResults, ResultMap, SimTimeline, MetricSwitch, RegionTable,
│   │                      RegionChart, EvaluationPanel, NotePanel), hooks/ (useSimulationMeta, useAvailability,
│   │                      useSessionPoll, useResultsAt, usePlayback, useExportJob), utils/ (areaIntersect, event, scenario, run,
│   │                      metrics, errors)
│   ├── data/              DataPage (5 thẻ, thẻ đang mở trên URL ?tab=) + components/ ingestion/ (IngestionTab,
│   │                      IngestionSummary), observations/ (ObservationsTab, ObservationChart), exports/ (ExportsTab,
│   │                      ExportForm, ExportJobs), models/ (ModelsTab, EngineStatusCard, ModelFormDialog,
│   │                      ModelDetailDialog), sources/ (SourcesTab, SourceFormDialog), common/ (DataErrorState,
│   │                      FilterActions, KeyValueEditor, StatusPill); hooks/ (usePolling), utils/ (dates, exports, forms,
│   │                      keyValue, metrics)
│   ├── account/           AccountPage + components/ (ProfileTab, PasswordTab, PreferencesTab, ActivityTab +
│   │                      ActivityDetailDialog: lịch sử hoạt động của chính mình GET /auth/me/audit-logs, CommuteWindowsPanel,
│   │                      NotificationSettingsPanel + QuietHoursField: cài đặt thông báo theo tài khoản GET/PUT
│   │                      /notifications/settings, nút lưu riêng), constants/ (activity), utils/ (notificationSettings: so
│   │                      sánh, kiểm tra, body PUT; userAgent: "Chrome · Windows")
│   ├── admin/             AdminPage (thẻ thống kê + 4 thẻ, thẻ đang mở trên URL ?tab=) + components/ (AdminStats,
│   │                      UsersTab + UserDetailDialog, UserRolesDialog, UserStatusDialog, UserCreateDialog, UserRoles,
│   │                      UserStatusPill; RolesTab (ma trận quyền, cột Khách); AuditTab + AuditDetail; BroadcastTab +
│   │                      BroadcastForm, BroadcastList; AdminErrorState: lỗi 401 / 403 / khác), hooks/ (useAdminQuery,
│   │                      useDebouncedValue, useLastValue), constants/ (admin), utils/ (adminError, adminForms, audit,
│   │                      permissions: nhãn quyền dịch theo mã 'map.view' → admin:permissions.items.mapView)
│   ├── auth/              LoginPage, RegisterPage, OAuth2CallbackPage + components/ (form đăng nhập/đăng ký, SSO)
│   ├── notifications/     NotificationsPage (lọc Tất cả / Chưa đọc + theo loại, "Tải thêm", đọc / xóa từng mục, đọc tất cả)
│   │                      + components/ (NotificationsToolbar, NotificationCard, NotificationCardSkeleton,
│   │                      NotificationsEmpty, NotificationsMutedBanner), hooks/ (useNotificationList)
│   └── not-found/         NotFoundPage
├── layouts/               AppLayout (topbar + sidebar), AuthLayout
├── router/                AppRouter, RequireAccess (chặn theo đăng nhập / vai trò), GuestRoute
├── services/              axiosClient (Bearer token; quy ước backend: 403 chỉ khi token hết hạn, lỗi xác thực khác 401 phân biệt bằng code; tự refresh khi 403 hết hạn hoặc 401, trừ 401 `error.forbidden` / `auth.account.locked` (`constants/authErrors`); refresh thất bại thì đăng xuất và gọi lại như khách), authApi, mapApi, geoApi, tokenStorage,
│                          notificationApi (/notifications/**: danh sách, đếm chưa đọc, đọc / xóa, cài đặt),
│                          adminApi (/auth/admin/**: người dùng, thống kê, vai trò, nhật ký; /notifications/broadcast(s)),
│                          forecastApi (/forecast/**, /locations/**), preferencesApi (/preferences: tùy chọn theo tài khoản),
│                          simulationApi (/simulation/**), dataApi (/data/**: dữ liệu đầu vào, tra cứu, xuất Excel, model AI,
│                          nguồn dữ liệu; tải file xuất bằng blob để gửi kèm token)
├── context/               Auth, Theme, Toast, Preferences, Notification (mỗi file chỉ gồm context + Provider; Notification:
│                          đếm chưa đọc 60 giây / lần khi tab đang hiện, danh sách của chuông, cài đặt tải ngay khi đăng
│                          nhập; defaultRegionCode của cài đặt = vị trí mặc định của trình duyệt: gửi kèm khi lưu ở Tùy
│                          chọn, gửi một lần nếu server còn null, cập nhật khi đổi vị trí mặc định; khách không gọi API),
│                          PreferencesSync (không render: đăng nhập thì tải tùy chọn từ server, giá trị server thắng; đổi
│                          tùy chọn thì PUT /preferences sau 800 ms; khách / đăng xuất dùng localStorage)
├── hooks/                 Hook dùng chung: useAuth, useTheme, useToast, usePreferences, useProvinceBoundaries, useLanguage,
│                          useFavorites (Địa điểm của tôi + giờ đi làm: GET/PUT /geo/favorites)...
├── constants/             routes (route + QUERY_PARAMS + withRegion/withQuery), storageKeys, navigation (menu + quyền),
│                          mapLayers (thang màu, đơn vị hiển thị của lớp), mapSources (nguồn, khung Việt Nam, radar,
│                          nhãn chủ quyền mặc định), theme (THEME_MODES), notifications (loại / mức / phạm vi, chu kỳ đếm,
│                          kích thước trang, SEVERITY_TONE),
│                          preferences (DEFAULT_PREFS), commute (DEFAULT_COMMUTE_WINDOWS, COMMUTE_WINDOW_LIMITS),
│                          weatherConditions (WEATHER_CONDITIONS, FORECAST_CONFIDENCE), toast (TOAST_LIFE)
├── config/                env
├── styles/                theme.css (token màu, gồm --map-*, --wi-* của icon thời tiết), app.css (khung),
│                          components.css (thành phần dùng chung + thành phần nhỏ không có file CSS riêng)
├── locales/               Đa ngôn ngữ: index.js (danh sách ngôn ngữ), i18n.js (khởi tạo i18next), vi/translation.json, en/translation.json (file dịch)
└── utils/                 format (ngày giờ, số, đổi đơn vị nhiệt/gió), geo, sun (vị trí mặt trời), weatherCode,
                           validators (trả khóa lỗi, dịch lúc render), apiError, province, dom (cssVar),
                           notifications (chuẩn hóa thông báo / cài đặt, thời gian tương đối, đích của link, chữ huy hiệu)
```

### Quy ước đặt tên

| Loại | Quy ước | Ví dụ |
|---|---|---|
| Component / trang | PascalCase `.jsx`, **một component một file**, `export default` | `PlaceMarker.jsx`, `ForecastPage.jsx` |
| Hook | `useXxx.js` (`.jsx` nếu trả về JSX), export có tên | `useMapSelection.js`, `useSelectionPopup.jsx` |
| Context | `XxxContext.jsx` (chỉ context + `XxxProvider`; danh sách hằng số để ở `constants/`) | `ThemeContext.jsx` |
| Utils / services / constants / config | camelCase `.js`, export có tên (kể cả `axiosClient`) | `format.js`, `authApi.js`, `storageKeys.js` |
| Hằng số | `UPPER_SNAKE_CASE`, nằm trong `constants/` (dùng chung) hoặc `pages/<trang>/constants/` (riêng một trang), không đặt trong file hook/context | `ROUTES`, `QUERY_PARAMS`, `STORAGE_KEYS`, `MAP_PANES` |
| CSS | đặt **trùng tên file component/trang sở hữu**, nằm cạnh file đó; class dùng ở nhiều nơi hoặc của thành phần nhỏ không có file CSS riêng → `styles/components.css` | `ForecastPage.css` cạnh `ForecastPage.jsx` |

- **Không viết cứng**: khóa localStorage/sessionStorage → `constants/storageKeys.js` (`STORAGE_KEYS`, không đổi giá trị để
  người dùng giữ cài đặt; script inline trong `index.html` lặp lại 2 khóa theme vì không import được); tên query param →
  `QUERY_PARAMS` + `withRegion()`/`withQuery()` trong `constants/routes.js`; tên sự kiện tùy biến → hằng số
  (`AUTH_LOGOUT_EVENT`); đường dẫn API chỉ nằm trong `services/` (vd. `oauth2AuthorizationPath()` của `authApi`).
- **Không inline style tĩnh** (`style={{ fontSize: 12 }}`): dùng tiện ích PrimeFlex khi trùng khớp (`flex-wrap`,
  `justify-content-between`, `m-0`, `min-w-0`...), cỡ chữ lặp lại dùng `text-11 / text-11-5 / text-12 / text-12-5 / text-13`
  (`styles/components.css`), còn lại đặt class có tên trong file CSS của component sở hữu (hoặc `styles/components.css`
  nếu component không có file CSS riêng). Chỉ giữ `style` khi giá trị **động** (tính từ dữ liệu/props: màu theo thang,
  vị trí %, kích thước truyền qua props, zIndex pane lấy từ `MAP_PANES`).
- **Màu qua token CSS** (`styles/theme.css`, có giá trị sáng + tối): JSX/SVG dùng chuỗi `var(--token, #dự-phòng)`; riêng
  Leaflet vẽ canvas không hiểu `var()` nên đọc giá trị thật bằng `cssVar('--token', '#dự-phòng')` của `utils/dom`.
- **Đơn vị theo tùy chọn người dùng** (UC6.4): nhiệt độ / gió luôn hiển thị qua `formatTemp`, `formatWind` hoặc đổi số bằng
  `toTempUnit`, `toWindUnit` của `utils/format`, không viết cứng `°C`, `km/h`. Giá trị lớp bản đồ (tooltip, chú giải,
  popup) dùng `formatLayerValue` / `toLayerUnit` / `layerUnit` của `constants/mapLayers`; vị trí mốc chú giải vẫn theo
  thang màu gốc.
- **Lỗi validate**: `utils/validators` trả khóa `{ key, options }`; form lưu khóa và dịch lúc render (`FormField` tự dịch,
  chỗ khác dùng `fieldErrorText(error, t)`), để đổi ngôn ngữ thì thông báo đổi theo. Lỗi tải dữ liệu từ service cũng mang
  khóa i18n (vd. `err.i18nKey` của ranh giới tỉnh), không hiện `error.message` thô.

## Đa ngôn ngữ (i18n)

Giao diện không viết chữ trực tiếp trong code; mọi chữ nằm trong một file mỗi ngôn ngữ: `src/locales/<ngôn ngữ>/translation.json`,
chia thành các mục cấp 1 (namespace) theo màn hình
(react-i18next). Hiện có `vi` (mặc định) và `en`; người dùng đổi ở nút 🌐 trên topbar hoặc Tài khoản → Tùy chọn.

| Mục (namespace) | Dùng cho |
|---|---|
| `common` | nút, trạng thái, thời gian tương đối, lỗi chung, toast |
| `nav`, `layout`, `theme` | menu, vai trò, topbar/sidebar, chế độ sáng tối và pha mặt trời |
| `auth`, `account`, `validation`, `errors` | đăng nhập/đăng ký, tài khoản, kiểm tra form, lỗi API |
| `map`, `weather`, `forecast`, `simulation` | bản đồ, mã thời tiết, dự báo, mô phỏng |
| `admin`, `data`, `notifications` | quản trị, dữ liệu & AI, thông báo |
| `primereact` | chữ của component PrimeReact (lịch, bảng...); tên khóa phải trùng locale của PrimeReact (`prevMonth`, `aria.prevPageLabel`, `aria.passwordShow`...), khóa thiếu tự lấy mặc định tiếng Anh của PrimeReact |

- Trong component: `const { t } = useTranslation('map'); t('search.placeholder')`, khác namespace: `t('common:actions.save')`.
- Ngoài component (constants, mocks): lưu **khóa** (`labelKey`) và dịch lúc hiển thị, không dịch ở cấp module.
- Ngày giờ / số: dùng `utils/format` (theo ngôn ngữ hiện tại), không viết cứng `'vi-VN'`.
- Mọi request gửi header `Accept-Language`; backend trả `message` đã dịch kèm `code` cố định.
- **Thêm ngôn ngữ mới**: sao chép `src/locales/vi/translation.json` thành `src/locales/<mã>/translation.json`, dịch nội dung, rồi thêm một dòng vào
  `LANGUAGES` trong `src/locales/index.js`. Khóa chưa dịch tự lấy tiếng Việt. Phía backend thêm `messages_<mã>.properties`
  và khai báo `app.i18n.supported-locales`.
- Không dịch dữ liệu: tên tỉnh/xã/địa danh, tên người, tên đơn vị. Tiếng Anh dùng "East Sea" cho Biển Đông và giữ tên
  Hoàng Sa, Trường Sa.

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

Dữ liệu thật: đăng nhập, đăng ký, hồ sơ, đổi mật khẩu; trang Bản đồ (service1): cấu hình bản đồ và basemap, ranh giới
34 tỉnh / xã, lớp thời tiết và thời tiết hiện tại theo tỉnh, tìm kiếm địa điểm, reverse geocode, vị trí của tôi; radar mưa
lấy trực tiếp từ RainViewer theo cấu hình service1 trả về; cảnh báo 48 giờ tới theo ngưỡng KTTV (nắng nóng, rét đậm / rét hại,
mưa lớn, gió mạnh, nồm ẩm, sương mù: bảng Cảnh báo, huy hiệu tại tâm tỉnh, mục "48 giờ tới" của popup tỉnh kèm khả năng mưa
giờ đi làm hôm nay / ngày mai); Địa điểm của tôi (ngôi sao trong popup tỉnh, cần đăng nhập) và giờ đi làm / tan làm
(Tài khoản → Tùy chọn). Backend chưa có các API này thì bảng / popup hiện "chưa tải được", phần còn lại của bản đồ không đổi.
Thông báo (service1 `/api/v1/notifications/**`, cần đăng nhập): chuông ở topbar (số chưa đọc, các thông báo mới nhất, công tắc
nhanh "Nhận thông báo"), trang Thông báo, cài đặt ở Tài khoản → Tùy chọn (bật / tắt tổng và từng loại, phạm vi địa điểm, mức tối
thiểu, giờ yên lặng). Khách thấy lời mời đăng nhập ở chuông.
Quản trị (chỉ Quản trị viên; authen-service `/api/v1/auth/admin/**`, service1 `/api/v1/notifications/broadcast(s)`): thống kê
tài khoản, người dùng (tìm kiếm, lọc, phân trang phía server, đổi vai trò, khóa / mở khóa kèm lý do, tạo người dùng), vai trò &
quyền, nhật ký thao tác, gửi thông báo hệ thống.
Dự báo (service2 `/api/v1/forecast/**`): theo giờ, 7-10 ngày, đối chiếu hôm qua; biển, bão, chất lượng không khí từ service1.
Mô phỏng (simulation-service `/api/v1/simulation/**`, Nhà nghiên cứu / Quản trị viên): đợt không khí lạnh có thật
(chọn đợt + độ mạnh khối khí, so với diễn biến thực tế, số tỉnh rét hại theo ngày); kịch bản tự đặt theo tỉnh, vùng khí hậu hoặc
vùng tự vẽ; thông số điều chỉnh và giới hạn lấy từ server; nền so sánh là dự báo Open-Meteo; nút Chạy chỉ bật khi đã có model AI
mô phỏng được triển khai và ai-engine đang chạy (không có model thì hiện lý do); phiên đã lưu, bản đồ kết quả tua theo giờ, biểu
đồ theo tỉnh, so sánh với thực đo (MAE / RMSE / bias), xuất Excel.
Dữ liệu & AI (simulation-service `/api/v1/data/**`; Nhà nghiên cứu chỉ xem, Quản trị viên quản lý): dữ liệu đầu vào (lọc, phân
trang phía server), tra cứu dữ liệu thực đo, xuất Excel (.xlsx, job chạy nền), model AI (đăng ký, đổi trạng thái, triển khai,
trạng thái ai-engine), nguồn dữ liệu (thêm / sửa, bật / tắt, đồng bộ ngay).
Tài khoản: tùy chọn (đơn vị, ngôn ngữ, giao diện, vị trí mặc định) lưu theo tài khoản; lịch sử hoạt động của chính mình.

## Các cách đăng nhập

| Cách | Ghi chú |
|---|---|
| Email hoặc SĐT + mật khẩu | Đăng ký tại `/register` |
| SĐT + OTP | Mặc định `SMS_PROVIDER=console`: OTP in ra log authen-service và hiện trên form. Đặt `SMS_PROVIDER=twilio` + `TWILIO_*` để gửi SMS thật |
| Google (Gmail) | Đặt `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` và `FRONTEND_URL` (đúng cổng FE, vd. `http://localhost:5174`) cho authen-service; Gmail phải nằm trong *Test users* khi app Google còn ở chế độ Testing. Hướng dẫn đầy đủ: README backend, mục "Đăng nhập Google (SSO)" |
| Microsoft (Outlook/Hotmail/Office 365) | Đặt `MICROSOFT_CLIENT_ID`, `MICROSOFT_CLIENT_SECRET` cho authen-service |

Nút SSO sẽ bị vô hiệu hóa nếu backend chưa cấu hình client-id.

### Redirect URI cần khai báo

- Google Cloud Console → Credentials → OAuth client (Web):
  `http://localhost:8080/api/v1/auth/login/oauth2/code/google`
- Microsoft Entra → App registrations (chọn "Any Entra ID tenant + personal Microsoft accounts"), platform Web:
  `http://localhost:8080/api/v1/auth/login/oauth2/code/microsoft`
