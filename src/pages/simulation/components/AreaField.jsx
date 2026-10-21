import { useTranslation } from 'react-i18next';
import { SelectButton } from 'primereact/selectbutton';
import { Dropdown } from 'primereact/dropdown';
import { InputText } from 'primereact/inputtext';
import { Button } from 'primereact/button';
import { fieldErrorText } from '@/utils/validators';
import { AREA_TYPES, AREA_TYPE_OPTIONS, SIM_FORM } from '@/constants/simulation';
import { regionsInPolygon } from '../utils/areaIntersect';

/**
 * Vùng áp dụng của kịch bản (UC3.1, UC3.2, UC3.6): một tỉnh/thành, một vùng khí hậu (các tỉnh thành viên được tô trên bản
 * đồ) hoặc các vùng vẽ tay trên bản đồ (danh sách vùng: đặt tên, xóa; nút vẽ thêm).
 *
 * @param form       form kịch bản (areaType, regionCode, zoneCode, customAreas)
 * @param onChange   (patch) => void
 * @param zones      /simulation/zones
 * @param drawing    đang vẽ vùng mới
 * @param onDraw     bắt đầu vẽ vùng mới
 */
export default function AreaField({ form, onChange, zones, zonesError, provinces, geojson, error, drawing, onDraw }) {
  const { t } = useTranslation('simulation');
  const typeOptions = AREA_TYPE_OPTIONS.map((o) => ({ ...o, label: t(`area.types.${o.value}`) }));
  const zone = zones?.find((z) => z.code === form.zoneCode);

  const renameArea = (key, name) => onChange({ customAreas: form.customAreas.map((a) => (a.key === key ? { ...a, name } : a)) });
  const removeArea = (key) => onChange({ customAreas: form.customAreas.filter((a) => a.key !== key) });

  return (
    <div className="field">
      <span className="field-label">
        {t('area.label')} <span className="tone-text-danger">*</span>
      </span>
      <SelectButton
        value={form.areaType}
        options={typeOptions}
        onChange={(e) => e.value && onChange({ areaType: e.value })}
        itemTemplate={(o) => (
          <span className="row gap-6px">
            <i className={o.icon} />
            <span>{o.label}</span>
          </span>
        )}
        className="sim-area-type"
        aria-label={t('area.label')}
        disabled={drawing}
      />

      {form.areaType === AREA_TYPES.PROVINCE && (
        <Dropdown
          value={form.regionCode}
          options={provinces}
          optionLabel="name"
          optionValue="code"
          filter
          placeholder={t('area.chooseProvince')}
          onChange={(e) => onChange({ regionCode: e.value })}
          className={error ? 'p-invalid' : ''}
          aria-label={t('area.types.PROVINCE')}
        />
      )}

      {form.areaType === AREA_TYPES.ZONE && (
        <>
          <Dropdown
            value={form.zoneCode}
            options={zones || []}
            optionLabel="name"
            optionValue="code"
            placeholder={zonesError ? t('area.zonesFailed') : t('area.chooseZone')}
            onChange={(e) => onChange({ zoneCode: e.value })}
            className={error ? 'p-invalid' : ''}
            aria-label={t('area.types.ZONE')}
            itemTemplate={(z) => (
              <span className="row gap-10 justify-content-between w-full">
                <span>
                  <b className="tabular">{z.code}</b> · {z.name}
                </span>
                <span className="faint text-12">{t('area.provinceCount', { count: z.regionCodes?.length ?? 0 })}</span>
              </span>
            )}
            valueTemplate={(z) => (z ? `${z.code} · ${z.name}` : t('area.chooseZone'))}
          />
          {zone?.description && <small className="faint">{zone.description}</small>}
        </>
      )}

      {form.areaType === AREA_TYPES.CUSTOM && (
        <div className="stack gap-6px">
          {form.customAreas.map((a, i) => {
            const count = regionsInPolygon(geojson, a.points).length;
            return (
              <div key={a.key} className="sim-custom-area">
                <i className="pi pi-pencil sim-custom-area__icon" />
                <div className="stack min-w-0 flex-1">
                  <InputText
                    value={a.name}
                    onChange={(e) => renameArea(a.key, e.target.value)}
                    placeholder={t('area.customName', { index: i + 1 })}
                    maxLength={SIM_FORM.AREA_NAME_MAX}
                    className="p-inputtext-sm"
                    aria-label={t('area.customNameLabel', { index: i + 1 })}
                  />
                  <small className="faint">
                    {t('area.provinceCount', { count })}
                    {a.adjustedParams && ` · ${t('area.ownParams')}`}
                  </small>
                </div>
                <Button icon="pi pi-trash" text rounded severity="danger" size="small" onClick={() => removeArea(a.key)} aria-label={t('area.removeArea')} />
              </div>
            );
          })}
          {!form.customAreas.length && !drawing && <small className="faint">{t('area.customHint')}</small>}
          {drawing ? (
            <small className="sim-drawing-hint">
              <i className="pi pi-info-circle" /> {t('tools.drawingHint')}
            </small>
          ) : (
            <Button label={t('area.addArea')} icon="pi pi-plus" size="small" outlined onClick={onDraw} className="align-self-start" />
          )}
        </div>
      )}

      {error && <small className="p-error">{fieldErrorText(error, t)}</small>}
    </div>
  );
}
