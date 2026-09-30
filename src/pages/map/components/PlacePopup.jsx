import { Button } from 'primereact/button';
import { ProgressSpinner } from 'primereact/progressspinner';
import { ObservedLine, PopupHead, WeatherSummary } from '@/pages/map/components/ProvincePopup';

const ZONE_LABEL = {
  HOANG_SA: 'Đặc khu Hoàng Sa, TP. Đà Nẵng',
  TRUONG_SA: 'Đặc khu Trường Sa, tỉnh Khánh Hòa',
};

/**
 * Popup cho kết quả tìm kiếm và vị trí của tôi.
 * info: dữ liệu /geo/reverse hoặc /geo/my-location (province, commune, displayName, address, weather, specialZone...).
 */
export default function PlacePopup({ title, subtitle, info, loading, accuracy, prefs, onForecast, onClose }) {
  const location = info
    ? [info.commune?.fullName || info.commune?.name, info.province?.name].filter(Boolean).join(', ')
    : null;
  const heading = title || info?.displayName || location || 'Vị trí đã chọn';
  // Không lặp lại cùng địa danh với tên tỉnh viết khác (vd. "TP. Hà Nội" ở tiêu đề và "Hà Nội" ở phụ đề).
  const sub =
    subtitle ||
    (info?.specialZone && ZONE_LABEL[info.specialZone] !== heading ? ZONE_LABEL[info.specialZone] : null) ||
    (info?.displayName && info.displayName !== heading ? info.displayName : null) ||
    (heading === info?.displayName ? null : location);
  const w = info?.weather;

  return (
    <div className="prov-popup">
      <PopupHead title={heading} subtitle={sub} onClose={onClose} />

      {accuracy > 0 && (
        <div className="prov-popup__commune">
          <i className="pi pi-bullseye" /> Sai số khoảng {Math.round(accuracy).toLocaleString('vi-VN')} m
        </div>
      )}

      {loading && (
        <div className="prov-popup__empty">
          <ProgressSpinner style={{ width: 22, height: 22 }} strokeWidth="5" /> Đang lấy thông tin vị trí...
        </div>
      )}

      {!loading && info && info.insideVietnam === false && (
        <div className="prov-popup__empty">
          <i className="pi pi-info-circle" /> Vị trí nằm ngoài lãnh thổ Việt Nam.
        </div>
      )}

      {!loading && w && (
        <>
          <WeatherSummary metrics={w} prefs={prefs} compact />
          <ObservedLine observedAt={w.observedAt} stale={w.stale} />
        </>
      )}

      {!loading && info && info.insideVietnam !== false && !w && (
        <div className="prov-popup__empty">
          <i className="pi pi-cloud" /> Chưa có số liệu thời tiết tại điểm này.
        </div>
      )}

      {info?.province?.code && onForecast && (
        <div className="row gap-6px">
          <Button label="Xem dự báo" icon="pi pi-calendar" size="small" className="flex-1" onClick={() => onForecast(info.province.code)} />
        </div>
      )}
    </div>
  );
}
