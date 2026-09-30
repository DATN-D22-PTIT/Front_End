import { useCallback, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { InputText } from 'primereact/inputtext';
import { Dropdown } from 'primereact/dropdown';
import { Calendar } from 'primereact/calendar';
import { Button } from 'primereact/button';
import { ProgressBar } from 'primereact/progressbar';
import { useProvinceBoundaries } from '@/hooks/useProvinceBoundaries';
import { useTheme } from '@/hooks/useTheme';
import { useToast } from '@/hooks/useToast';
import { getLayer } from '@/constants/mapLayers';
import { AI_MODELS } from '@/mocks/systemData';
import { getProvinceWeather } from '@/mocks/weatherData';
import { polygonAreaKm2, provincesInPolygon } from '@/utils/geo';
import { formatNumber } from '@/utils/format';
import PageLoader from '@/components/ui/PageLoader';
import Pill from '@/components/ui/Pill';
import VietnamMap from '@/components/map/VietnamMap';
import DrawLayer from '@/pages/simulation/components/DrawLayer';
import ParamSlider from '@/pages/simulation/components/ParamSlider';
import SimulationResult from '@/pages/simulation/components/SimulationResult';
import './simulation.css';

const PARAMS = [
  { key: 'temp', icon: 'pi pi-sun', label: 'Nhiệt độ', unit: '°C', min: -5, max: 5, step: 0.5, digits: 1 },
  { key: 'humidity', icon: 'pi pi-percentage', label: 'Độ ẩm', unit: '%', min: -20, max: 20, step: 1 },
  { key: 'rain', icon: 'pi pi-cloud', label: 'Lượng mưa', unit: '%', min: -50, max: 50, step: 5 },
  { key: 'wind', icon: 'pi pi-directions', label: 'Tốc độ gió', unit: '%', min: -50, max: 50, step: 5 },
];

const MODELS = AI_MODELS.filter((m) => m.status === 'DEPLOYED' || m.status === 'TESTING' || m.status === 'TRAINING');
const tempLayer = getLayer('temp');

function defaultPeriod() {
  const start = new Date();
  start.setMinutes(0, 0, 0);
  start.setHours(start.getHours() + 1);
  return [start, new Date(start.getTime() + 72 * 3600000)];
}

/** Mô phỏng giả định "what-if" (Module 3, dành cho Nhà nghiên cứu / Quản trị viên). */
export default function SimulationPage() {
  const { geojson, provinces, loading } = useProvinceBoundaries();
  const { resolved } = useTheme();
  const toast = useToast();
  const [params] = useSearchParams();

  const [name, setName] = useState('');
  const [regionCode, setRegionCode] = useState(params.get('region') || '01');
  const [period, setPeriod] = useState(defaultPeriod);
  const [modelId, setModelId] = useState(MODELS[0].id);
  const [values, setValues] = useState({ temp: 2, humidity: -5, rain: 0, wind: 0 });
  const [drawing, setDrawing] = useState(false);
  const [points, setPoints] = useState([]);
  const [closed, setClosed] = useState(false);
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState(null);
  const [errors, setErrors] = useState({});

  const customArea = closed && points.length >= 3;
  const affected = useMemo(() => {
    if (customArea) return provincesInPolygon(geojson, provinces, points);
    const p = provinces.find((x) => x.code === regionCode);
    return p ? [p] : [];
  }, [customArea, geojson, provinces, points, regionCode]);
  const affectedCodes = useMemo(() => new Set(affected.map((p) => p.code)), [affected]);
  const area = customArea ? polygonAreaKm2(points) : affected[0]?.area;

  const fillFor = useCallback(
    (code) => (affectedCodes.has(code) ? tempLayer.stops[4][1] : resolved === 'dark' ? '#27364a' : '#d7dee6'),
    [affectedCodes, resolved],
  );

  if (loading) return <PageLoader message="Đang tải bản đồ..." />;

  const startDraw = () => {
    setPoints([]);
    setClosed(false);
    setDrawing(true);
  };
  const finishDraw = () => {
    if (points.length < 3) {
      toast.warn('Cần ít nhất 3 điểm để tạo vùng');
      return;
    }
    setClosed(true);
    setDrawing(false);
  };
  const clearDraw = () => {
    setPoints([]);
    setClosed(false);
    setDrawing(false);
  };

  const validate = () => {
    const e = {};
    if (!name.trim()) e.name = 'Vui lòng nhập tên kịch bản';
    if (!period?.[0] || !period?.[1]) e.period = 'Chọn thời điểm bắt đầu và kết thúc';
    if (affected.length === 0) e.area = 'Vùng vẽ chưa phủ tỉnh/thành nào';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const run = () => {
    if (!validate()) return;
    setRunning(true);
    setResult(null);
    setProgress(0);
    const steps = [15, 40, 65, 85, 100];
    steps.forEach((p, i) =>
      setTimeout(() => {
        setProgress(p);
        if (p === 100) {
          const hours = Math.max(1, Math.round((period[1] - period[0]) / 3600000));
          setResult({
            name: name.trim(),
            modelName: `${MODELS.find((m) => m.id === modelId).name} ${MODELS.find((m) => m.id === modelId).version}`,
            start: period[0],
            hours,
            params: values,
            baselines: affected.map((p) => ({ code: p.code, name: p.name, ...getProvinceWeather(p).current })),
          });
          setRunning(false);
          toast.success('Mô phỏng hoàn tất');
        }
      }, (i + 1) * 450),
    );
  };

  return (
    <div className="page">
      <div className="sim-layout">
        <aside className="panel sim-form">
          <div className="panel__body stack gap-16">
            <div>
              <Pill tone="warning" icon="pi pi-cog">Chế độ thiết lập kịch bản</Pill>
              <h2 className="sim-form__title">Mô phỏng giả định What-if</h2>
              <p className="muted" style={{ margin: 0, fontSize: 13 }}>
                Thiết lập tham số môi trường để đánh giá tác động cục bộ.
              </p>
            </div>

            <div className="field">
              <label htmlFor="sim-name">
                Tên kịch bản <span className="tone-text-danger">*</span>
              </label>
              <InputText id="sim-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Kịch bản sóng nhiệt T10/2026" className={errors.name ? 'p-invalid' : ''} />
              {errors.name && <small className="p-error">{errors.name}</small>}
            </div>

            <div className="field">
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <span className="field-label">Vùng áp dụng</span>
                {customArea ? (
                  <Button label="Dùng tỉnh/thành" link size="small" className="p-0" onClick={clearDraw} />
                ) : (
                  <Button label="Vẽ vùng" link size="small" className="p-0" icon="pi pi-pencil" onClick={startDraw} />
                )}
              </div>
              {customArea ? (
                <div className="area-box">
                  <i className="pi pi-map-marker" />
                  <span>Vùng vẽ tay · {affected.length} tỉnh/thành</span>
                </div>
              ) : (
                <Dropdown value={regionCode} options={provinces} optionLabel="name" optionValue="code" filter onChange={(e) => setRegionCode(e.value)} />
              )}
              {errors.area && <small className="p-error">{errors.area}</small>}
            </div>

            <div className="field">
              <label htmlFor="sim-period">Thời gian áp dụng</label>
              <Calendar
                inputId="sim-period"
                value={period}
                onChange={(e) => setPeriod(e.value)}
                selectionMode="range"
                showTime
                hourFormat="24"
                dateFormat="dd/mm/yy"
                showIcon
                readOnlyInput
                hideOnRangeSelection={false}
                className={errors.period ? 'p-invalid' : ''}
              />
              {errors.period && <small className="p-error">{errors.period}</small>}
            </div>

            <div className="field">
              <label htmlFor="sim-model">Model AI</label>
              <Dropdown
                inputId="sim-model"
                value={modelId}
                options={MODELS}
                optionValue="id"
                optionLabel="name"
                onChange={(e) => setModelId(e.value)}
                itemTemplate={(m) => (
                  <span className="row gap-10" style={{ justifyContent: 'space-between', width: '100%' }}>
                    <span>
                      {m.name} {m.version}
                    </span>
                    <span className="faint" style={{ fontSize: 12 }}>{m.purpose}</span>
                  </span>
                )}
                valueTemplate={(m) => (m ? `${m.name} ${m.version}` : 'Chọn model')}
              />
            </div>

            <div>
              <div className="section-title row gap-6px">
                <i className="pi pi-sliders-h" /> Điều chỉnh thông số
              </div>
              <div className="stack gap-10">
                {PARAMS.map(({ key, ...p }) => (
                  <ParamSlider key={key} {...p} value={values[key]} onChange={(v) => setValues((s) => ({ ...s, [key]: v }))} />
                ))}
              </div>
            </div>

            {running && (
              <div>
                <ProgressBar value={progress} style={{ height: 8 }} showValue={false} />
                <small className="faint">Đang chạy mô phỏng... {progress}%</small>
              </div>
            )}
            <Button label="Chạy mô phỏng" icon="pi pi-play" onClick={run} loading={running} className="w-full" />
          </div>
        </aside>

        <section className="panel sim-map">
          <VietnamMap
            geojson={geojson}
            layer={tempLayer}
            fillFor={fillFor}
            selectedCode={customArea ? null : regionCode}
            onSelect={(code) => !customArea && setRegionCode(code)}
            interactive={!drawing}
            theme={resolved}
            className={drawing ? 'vn-map--drawing' : ''}
          >
            <DrawLayer drawing={drawing} points={points} closed={closed} onAddPoint={(p) => setPoints((xs) => [...xs, p])} onFinish={finishDraw} />
          </VietnamMap>

          <div className="map-float sim-tools">
            {drawing ? (
              <>
                <span className="faint" style={{ fontSize: 12.5 }}>Bấm để thêm điểm ({points.length})</span>
                <Button label="Hoàn tất" icon="pi pi-check" size="small" onClick={finishDraw} disabled={points.length < 3} />
                <Button label="Hủy" size="small" text onClick={clearDraw} />
              </>
            ) : (
              <>
                <Button label={customArea ? 'Vẽ lại' : 'Vẽ vùng'} icon="pi pi-pencil" size="small" outlined onClick={startDraw} />
                {customArea && <Button icon="pi pi-trash" size="small" text severity="danger" onClick={clearDraw} aria-label="Xóa vùng" />}
              </>
            )}
          </div>

          <div className="map-float sim-area">
            <span className="sim-area__swatch" />
            <div className="stack">
              <b>Vùng chọn: {customArea ? 'Vùng vẽ tay' : affected[0]?.name}</b>
              <span className="faint" style={{ fontSize: 12 }}>
                Diện tích: {area ? `${formatNumber(area, 2)} km²` : '-'}
                {customArea && ` · ${affected.map((p) => p.name).join(', ') || 'chưa phủ tỉnh nào'}`}
              </span>
            </div>
          </div>
        </section>
      </div>

      {result && <SimulationResult key={result.start.getTime() + result.name} result={result} onSave={() => toast.success('Đã lưu phiên mô phỏng (demo)')} />}
    </div>
  );
}
