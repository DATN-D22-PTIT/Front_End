import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Slider } from 'primereact/slider';
import { Button } from 'primereact/button';
import Pill from '@/components/ui/Pill';
import { usePreferences } from '@/hooks/usePreferences';
import { formatDateTime, formatMeasure, signed, toTempUnit, toWindUnit, windDigits, windUnitLabel } from '@/utils/format';

/**
 * Kết quả mô phỏng GIẢ LẬP (UC3.3): tác động giảm dần theo khoảng cách thời gian tới giữa kỳ áp dụng.
 * Sau này thay bằng simulation_results do model AI trả về.
 * Nhiệt độ, gió hiển thị theo đơn vị người dùng chọn (UC6.4).
 */
export default function SimulationResult({ result, onSave }) {
  const { t } = useTranslation('simulation');
  const { prefs } = usePreferences();
  const [hour, setHour] = useState(Math.floor(result.hours / 2));
  const weight = 0.35 + 0.65 * Math.sin((Math.PI * hour) / result.hours); // tác động mạnh nhất ở giữa kỳ
  const at = new Date(result.start.getTime() + hour * 3600000);

  const rows = result.baselines.map((b) => ({
    ...b,
    simTemp: +(b.temp + result.params.temp * weight).toFixed(1),
    simHumidity: Math.round(Math.min(100, Math.max(0, b.humidity + result.params.humidity * weight))),
    simRain: +Math.max(0, b.precipitation * (1 + (result.params.rain / 100) * weight)).toFixed(1),
    simWind: Math.round(b.windSpeed * (1 + (result.params.wind / 100) * weight)),
  }));

  // base, sim: đã đổi sang đơn vị hiển thị.
  const delta = (base, sim, digits, unit) => (
    <span className="stack">
      <b className="tabular">{formatMeasure(sim, digits, unit)}</b>
      <span className={`tabular ${sim > base ? 'tone-text-danger' : sim < base ? 'tone-text-info' : 'faint'} text-12`}>
        {t('result.vsBase', { value: signed(sim - base, digits, unit) })}
      </span>
    </span>
  );

  return (
    <div className="panel mt-4">
      <div className="panel__header">
        <div className="row gap-10">
          <h3 className="panel__title">{t('result.title')}</h3>
          <Pill tone="success">{t('result.done')}</Pill>
          <span className="faint text-12-5">
            {result.name} · {result.modelName}
          </span>
        </div>
        <div className="row gap-6px">
          <Button label={t('result.compareActual')} icon="pi pi-chart-line" size="small" outlined disabled tooltip={t('result.compareTooltip')} tooltipOptions={{ showOnDisabled: true, position: 'top' }} />
          <Button label={t('result.save')} icon="pi pi-save" size="small" onClick={onSave} />
        </div>
      </div>
      <div className="panel__body">
        <div className="timeline">
          <div className="row justify-content-between">
            <span className="field-label">{t('result.timeline')}</span>
            <b className="tabular">
              {formatDateTime(at)} <span className="faint">{t('result.hourN', { hour })}</span>
            </b>
          </div>
          <Slider value={hour} min={0} max={result.hours} step={1} onChange={(e) => setHour(e.value)} className="mt-3" />
        </div>
      </div>
      <DataTable value={rows} className="data-table" dataKey="code">
        <Column header={t('result.province')} body={(r) => <b>{r.name}</b>} />
        <Column
          header={t('weather:metrics.temperature')}
          body={(r) => delta(toTempUnit(r.temp, prefs.tempUnit), toTempUnit(r.simTemp, prefs.tempUnit), 1, `°${prefs.tempUnit}`)}
        />
        <Column header={t('weather:metrics.humidity')} body={(r) => delta(r.humidity, r.simHumidity, 0, '%')} />
        <Column header={t('weather:metrics.precipitation')} body={(r) => delta(r.precipitation, r.simRain, 1, ' mm')} />
        <Column
          header={t('weather:metrics.wind')}
          body={(r) =>
            delta(toWindUnit(r.windSpeed, prefs.windUnit), toWindUnit(r.simWind, prefs.windUnit), windDigits(prefs.windUnit), ` ${windUnitLabel(prefs.windUnit)}`)
          }
        />
      </DataTable>
    </div>
  );
}
