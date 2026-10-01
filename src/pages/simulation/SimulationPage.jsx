import { useCallback, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { InputText } from 'primereact/inputtext';
import { Dropdown } from 'primereact/dropdown';
import { Calendar } from 'primereact/calendar';
import { Button } from 'primereact/button';
import { ProgressBar } from 'primereact/progressbar';
import { useProvinceBoundaries } from '@/hooks/useProvinceBoundaries';
import { useTheme } from '@/hooks/useTheme';
import { useToast } from '@/hooks/useToast';
import { usePreferences } from '@/hooks/usePreferences';
import { getLayer } from '@/constants/mapLayers';
import { QUERY_PARAMS } from '@/constants/routes';
import { AI_MODELS } from '@/mocks/systemData';
import { getProvinceWeather } from '@/mocks/weatherData';
import { polygonAreaKm2, provincesInPolygon } from '@/utils/geo';
import { formatNumber, tempUnitLabel, toTempDelta } from '@/utils/format';
import { DEFAULT_LOCATION } from '@/constants/location';
import { cssVar } from '@/utils/dom';
import PageLoader from '@/components/ui/PageLoader';
import Pill from '@/components/ui/Pill';
import VietnamMap from '@/components/map/VietnamMap';
import DrawLayer from './components/DrawLayer';
import ParamSlider from './components/ParamSlider';
import SimulationResult from './components/SimulationResult';
import './SimulationPage.css';

const PARAMS = [
  // temp: giá trị nội bộ là chênh lệch °C (gửi cho mô phỏng); hiển thị theo đơn vị nhiệt người dùng chọn.
  { key: 'temp', icon: 'pi pi-sun', labelKey: 'weather:metrics.temperature', tempDelta: true, min: -5, max: 5, step: 0.5, digits: 1 },
  { key: 'humidity', icon: 'pi pi-percentage', labelKey: 'weather:metrics.humidity', unit: '%', min: -20, max: 20, step: 1 },
  { key: 'rain', icon: 'pi pi-cloud', labelKey: 'weather:metrics.precipitation', unit: '%', min: -50, max: 50, step: 5 },
  { key: 'wind', icon: 'pi pi-directions', labelKey: 'weather:metrics.windSpeed', unit: '%', min: -50, max: 50, step: 5 },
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
  const { t } = useTranslation('simulation');
  const { prefs } = usePreferences();
  const [params] = useSearchParams();

  const [name, setName] = useState('');
  const [regionCode, setRegionCode] = useState(params.get(QUERY_PARAMS.REGION) || DEFAULT_LOCATION.code);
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
    (code) => (affectedCodes.has(code) ? tempLayer.stops[4][1] : cssVar('--map-muted-fill')),
    // resolved: đọc lại biến CSS khi đổi sáng/tối
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [affectedCodes, resolved],
  );

  if (loading) return <PageLoader message={t('map:loading')} />;

  const startDraw = () => {
    setPoints([]);
    setClosed(false);
    setDrawing(true);
  };
  const finishDraw = () => {
    if (points.length < 3) {
      toast.warn(t('toast.minPoints'));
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
    // Lưu khóa i18n, dịch lúc render để đổi ngôn ngữ vẫn đúng.
    if (!name.trim()) e.name = 'errors.nameRequired';
    if (!period?.[0] || !period?.[1]) e.period = 'errors.periodRequired';
    if (affected.length === 0) e.area = 'errors.areaEmpty';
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
          toast.success(t('toast.done'));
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
              <Pill tone="warning" icon="pi pi-cog">{t('form.modeBadge')}</Pill>
              <h2 className="sim-form__title">{t('form.title')}</h2>
              <p className="muted m-0 text-13">
                {t('form.subtitle')}
              </p>
            </div>

            <div className="field">
              <label htmlFor="sim-name">
                {t('form.name')} <span className="tone-text-danger">*</span>
              </label>
              <InputText id="sim-name" value={name} onChange={(e) => setName(e.target.value)} placeholder={t('form.namePlaceholder')} className={errors.name ? 'p-invalid' : ''} />
              {errors.name && <small className="p-error">{t(errors.name)}</small>}
            </div>

            <div className="field">
              <div className="row justify-content-between">
                <span className="field-label">{t('form.area')}</span>
                {customArea ? (
                  <Button label={t('form.useProvince')} link size="small" className="p-0" onClick={clearDraw} />
                ) : (
                  <Button label={t('form.drawArea')} link size="small" className="p-0" icon="pi pi-pencil" onClick={startDraw} />
                )}
              </div>
              {customArea ? (
                <div className="area-box">
                  <i className="pi pi-map-marker" />
                  <span>{t('form.customAreaSummary', { count: affected.length })}</span>
                </div>
              ) : (
                <Dropdown value={regionCode} options={provinces} optionLabel="name" optionValue="code" filter onChange={(e) => setRegionCode(e.value)} />
              )}
              {errors.area && <small className="p-error">{t(errors.area)}</small>}
            </div>

            <div className="field">
              <label htmlFor="sim-period">{t('form.period')}</label>
              <Calendar
                inputId="sim-period"
                value={period}
                onChange={(e) => setPeriod(e.value)}
                selectionMode="range"
                showTime
                hourFormat="24"
                showIcon
                readOnlyInput
                hideOnRangeSelection={false}
                className={errors.period ? 'p-invalid' : ''}
              />
              {errors.period && <small className="p-error">{t(errors.period)}</small>}
            </div>

            <div className="field">
              <label htmlFor="sim-model">{t('form.model')}</label>
              <Dropdown
                inputId="sim-model"
                value={modelId}
                options={MODELS}
                optionValue="id"
                optionLabel="name"
                onChange={(e) => setModelId(e.value)}
                itemTemplate={(m) => (
                  <span className="row gap-10 justify-content-between w-full">
                    <span>
                      {m.name} {m.version}
                    </span>
                    <span className="faint text-12">{m.purposeKey ? t(m.purposeKey) : m.purpose}</span>
                  </span>
                )}
                valueTemplate={(m) => (m ? `${m.name} ${m.version}` : t('form.chooseModel'))}
              />
            </div>

            <div>
              <div className="section-title row gap-6px">
                <i className="pi pi-sliders-h" /> {t('form.adjust')}
              </div>
              <div className="stack gap-10">
                {PARAMS.map(({ key, labelKey, tempDelta, ...p }) => (
                  <ParamSlider
                    key={key}
                    {...p}
                    {...(tempDelta ? { unit: tempUnitLabel(prefs.tempUnit), toDisplay: (v) => toTempDelta(v, prefs.tempUnit) } : {})}
                    label={t(labelKey)} value={values[key]} onChange={(v) => setValues((s) => ({ ...s, [key]: v }))} />
                ))}
              </div>
            </div>

            {running && (
              <div>
                <ProgressBar value={progress} className="sim-progress" showValue={false} />
                <small className="faint">{t('form.running', { progress })}</small>
              </div>
            )}
            <Button label={t('form.run')} icon="pi pi-play" onClick={run} loading={running} className="w-full" />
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
                <span className="faint text-12-5">{t('tools.clickToAdd', { count: points.length })}</span>
                <Button label={t('tools.finish')} icon="pi pi-check" size="small" onClick={finishDraw} disabled={points.length < 3} />
                <Button label={t('tools.cancel')} size="small" text onClick={clearDraw} />
              </>
            ) : (
              <>
                <Button label={customArea ? t('tools.redraw') : t('form.drawArea')} icon="pi pi-pencil" size="small" outlined onClick={startDraw} />
                {customArea && <Button icon="pi pi-trash" size="small" text severity="danger" onClick={clearDraw} aria-label={t('tools.clearArea')} />}
              </>
            )}
          </div>

          <div className="map-float sim-area">
            <span className="sim-area__swatch" />
            <div className="stack">
              <b>{t('areaInfo.selected', { name: customArea ? t('areaInfo.customArea') : affected[0]?.name || '' })}</b>
              <span className="faint text-12">
                {t('areaInfo.size', { value: area ? `${formatNumber(area, 2)} km²` : '-' })}
                {customArea && ` · ${affected.map((p) => p.name).join(', ') || t('areaInfo.noProvince')}`}
              </span>
            </div>
          </div>
        </section>
      </div>

      {result && <SimulationResult key={result.start.getTime() + result.name} result={result} onSave={() => toast.success(t('toast.saved'))} />}
    </div>
  );
}
