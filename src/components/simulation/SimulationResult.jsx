import { useState } from 'react';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Slider } from 'primereact/slider';
import { Button } from 'primereact/button';
import Pill from '@/components/common/Pill';
import { formatDateTime, signed } from '@/utils/format';

/**
 * Kết quả mô phỏng GIẢ LẬP (UC3.3): tác động giảm dần theo khoảng cách thời gian tới giữa kỳ áp dụng.
 * Sau này thay bằng simulation_results do model AI trả về.
 */
export default function SimulationResult({ result, onSave }) {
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

  const delta = (base, sim, digits, unit) => (
    <span className="stack">
      <b className="tabular">
        {sim}
        {unit}
      </b>
      <span className={`tabular ${sim > base ? 'tone-text-danger' : sim < base ? 'tone-text-info' : 'faint'}`} style={{ fontSize: 12 }}>
        {signed(sim - base, digits, unit)} so với gốc
      </span>
    </span>
  );

  return (
    <div className="panel mt-4">
      <div className="panel__header">
        <div className="row gap-10">
          <h3 className="panel__title">Kết quả mô phỏng</h3>
          <Pill tone="success">Hoàn tất</Pill>
          <span className="faint" style={{ fontSize: 12.5 }}>
            {result.name} · {result.modelName}
          </span>
        </div>
        <div className="row gap-6px">
          <Button label="So sánh với thực tế" icon="pi pi-chart-line" size="small" outlined disabled tooltip="Cần dữ liệu thực đo sau khi kết thúc kỳ mô phỏng" tooltipOptions={{ showOnDisabled: true, position: 'top' }} />
          <Button label="Lưu phiên" icon="pi pi-save" size="small" onClick={onSave} />
        </div>
      </div>
      <div className="panel__body">
        <div className="timeline">
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <span className="field-label">Tua theo thời gian</span>
            <b className="tabular">
              {formatDateTime(at)} <span className="faint">(giờ thứ {hour})</span>
            </b>
          </div>
          <Slider value={hour} min={0} max={result.hours} step={1} onChange={(e) => setHour(e.value)} className="mt-3" />
        </div>
      </div>
      <DataTable value={rows} className="data-table" dataKey="code">
        <Column header="Tỉnh / thành" body={(r) => <b>{r.name}</b>} />
        <Column header="Nhiệt độ" body={(r) => delta(r.temp, r.simTemp, 1, '°C')} />
        <Column header="Độ ẩm" body={(r) => delta(r.humidity, r.simHumidity, 0, '%')} />
        <Column header="Lượng mưa" body={(r) => delta(r.precipitation, r.simRain, 1, ' mm')} />
        <Column header="Gió" body={(r) => delta(r.windSpeed, r.simWind, 0, ' km/h')} />
      </DataTable>
    </div>
  );
}
