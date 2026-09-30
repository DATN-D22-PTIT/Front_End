import { Button } from 'primereact/button';
import { Dropdown } from 'primereact/dropdown';
import Pill from '@/components/common/Pill';

/** Tiêu đề vị trí dự báo: tên tỉnh, nguồn vị trí (GPS / thủ công), đổi tỉnh, đặt mặc định (UC2.1). */
export default function LocationBar({ province, provinces, source, isDefault, onChange, onLocate, locating, onSetDefault }) {
  return (
    <div className="page-header" style={{ alignItems: 'center' }}>
      <div className="row gap-10" style={{ flexWrap: 'wrap' }}>
        <h1 style={{ margin: 0 }}>{province.name}</h1>
        {source === 'gps' ? (
          <Pill tone="brand" icon="pi pi-map-marker">GPS</Pill>
        ) : (
          <Pill tone="neutral" plain>{province.region}</Pill>
        )}
        {isDefault && <Pill tone="success" icon="pi pi-star-fill">Mặc định</Pill>}
      </div>

      <div className="row gap-10" style={{ flexWrap: 'wrap' }}>
        <Dropdown
          value={province.code}
          options={provinces}
          optionLabel="name"
          optionValue="code"
          filter
          filterPlaceholder="Tìm tỉnh/thành..."
          onChange={(e) => onChange(e.value)}
          className="w-14rem"
          aria-label="Chọn tỉnh, thành phố"
        />
        <Button icon={locating ? 'pi pi-spin pi-spinner' : 'pi pi-map-marker'} outlined onClick={onLocate} disabled={locating} tooltip="Dùng vị trí hiện tại" tooltipOptions={{ position: 'bottom' }} aria-label="Dùng vị trí hiện tại" />
        <Button
          label={isDefault ? 'Vị trí mặc định' : 'Đặt làm mặc định'}
          icon={isDefault ? 'pi pi-check' : 'pi pi-star'}
          outlined={!isDefault}
          severity={isDefault ? 'success' : undefined}
          disabled={isDefault}
          onClick={onSetDefault}
        />
      </div>
    </div>
  );
}
