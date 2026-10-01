import { useTranslation } from 'react-i18next';
import { Button } from 'primereact/button';
import { Dropdown } from 'primereact/dropdown';
import Pill from '@/components/ui/Pill';
import { regionLabel } from '@/utils/province';

/** Tiêu đề vị trí dự báo: tên tỉnh, nguồn vị trí (GPS / thủ công), đổi tỉnh, đặt mặc định (UC2.1). */
export default function LocationBar({ province, provinces, source, isDefault, onChange, onLocate, locating, onSetDefault }) {
  const { t } = useTranslation('forecast');
  return (
    <div className="page-header align-items-center">
      <div className="row gap-10 flex-wrap">
        <h1 className="m-0">{province.name}</h1>
        {source === 'gps' ? (
          <Pill tone="brand" icon="pi pi-map-marker">GPS</Pill>
        ) : (
          <Pill tone="neutral" plain>{regionLabel(province.region)}</Pill>
        )}
        {isDefault && <Pill tone="success" icon="pi pi-star-fill">{t('location.default')}</Pill>}
      </div>

      <div className="row gap-10 flex-wrap">
        <Dropdown
          value={province.code}
          options={provinces}
          optionLabel="name"
          optionValue="code"
          filter
          filterPlaceholder={t('location.filterPlaceholder')}
          onChange={(e) => onChange(e.value)}
          className="w-14rem"
          aria-label={t('location.chooseProvince')}
        />
        <Button icon={locating ? 'pi pi-spin pi-spinner' : 'pi pi-map-marker'} outlined onClick={onLocate} disabled={locating} tooltip={t('location.useCurrent')} tooltipOptions={{ position: 'bottom' }} aria-label={t('location.useCurrent')} />
        <Button
          label={isDefault ? t('location.isDefault') : t('location.setDefault')}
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
