import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { InputText } from 'primereact/inputtext';
import { InputTextarea } from 'primereact/inputtextarea';
import { InputNumber } from 'primereact/inputnumber';
import { Dropdown } from 'primereact/dropdown';
import { Calendar } from 'primereact/calendar';
import { Button } from 'primereact/button';
import { SelectButton } from 'primereact/selectbutton';
import FormField from '@/components/ui/FormField';
import PageLoader from '@/components/ui/PageLoader';
import Pill from '@/components/ui/Pill';
import { useToast } from '@/hooks/useToast';
import { simulationApi } from '@/services/simulationApi';
import { ACTIVE_SESSION_STATUSES, AUTO_MODEL, DAY_MS, HOUR_MS, MODEL_STATUS_TONES, SESSION_DONE, SIM_FORM, SIM_MODE_OPTIONS } from '@/constants/simulation';
import { getErrorMessage } from '@/utils/apiError';
import { formatDateTime } from '@/utils/format';
import { useAdminQuery } from '@/pages/admin/hooks/useAdminQuery';
import { useAvailability } from '../hooks/useAvailability';
import { useSessionPoll } from '../hooks/useSessionPoll';
import { affectedRegionCodes, emptyForm, formToPayload, newAreaKey, scenarioToForm, validateForm } from '../utils/scenario';
import { isRunUnavailableError } from '../utils/errors';
import { availabilityMessage, modelLabel } from '../utils/run';
import AreaField from './AreaField';
import AvailabilityBanner from './AvailabilityBanner';
import BaselinePreview from './BaselinePreview';
import ParamSlider from './ParamSlider';
import RunProgress from './RunProgress';
import ScenarioMap from './ScenarioMap';

const NEW = 'new';

/** Giờ tròn (bỏ phút, giây) - kịch bản chạy theo bước 1 giờ. */
const toHour = (d) => {
  if (!d) return null;
  const x = new Date(d);
  x.setMinutes(0, 0, 0);
  return x;
};

/**
 * Thẻ "Kịch bản mới" (UC3.1, UC3.2, UC3.6): tạo / sửa kịch bản (tên, vùng áp dụng, thời gian, model, các tham số điều chỉnh
 * theo /simulation/params), lưu kịch bản, chạy mô phỏng (kiểm tra /simulation/availability trước; chưa có model / máy chủ AI
 * ngoại tuyến thì hiện banner và khóa nút Chạy) rồi theo dõi tiến độ phiên tới khi xong và mở kết quả. Bên dưới: xem trước
 * số liệu nền của vùng.
 *
 * @param meta           useSimulationMeta()
 * @param editId         id kịch bản đang sửa (?scenario=), null = kịch bản mới
 * @param initialRegion  tỉnh mặc định của kịch bản mới
 * @param onSaved        (id) => void, sau khi lưu kịch bản mới (trang ghi id lên URL)
 * @param onNew          bỏ sửa, tạo kịch bản mới
 * @param onOpenSession  (id) => void, mở chi tiết phiên
 */
export default function ScenarioEditor({ meta, geojson, provinces, editId, initialRegion, onSaved, onNew, onOpenSession }) {
  const { t, i18n } = useTranslation('simulation');
  const toast = useToast();
  const params = meta.params.data;
  const limits = meta.limits.data;
  const zones = meta.zones.data;
  const ready = Boolean(params && limits);

  const [form, setForm] = useState(null);
  const [errors, setErrors] = useState({});
  const [snapshot, setSnapshot] = useState(null);
  const [modelId, setModelId] = useState(AUTO_MODEL);
  const [drawing, setDrawing] = useState(false);
  const [points, setPoints] = useState([]);
  const [busy, setBusy] = useState(null);
  const [runSessionId, setRunSessionId] = useState(null);
  const loadedRef = useRef(null);

  const scenario = useAdminQuery(simulationApi.getScenario, editId, { enabled: Boolean(editId) });
  const modelVersionId = modelId === AUTO_MODEL ? null : modelId;
  const availability = useAvailability(modelVersionId);

  const run = useSessionPoll(runSessionId, {
    onFinish: (s) => {
      if (s.status === SESSION_DONE) {
        toast.success(t('toast.runDone'));
        onOpenSession(s.id);
      } else {
        toast.error(s.errorMessage || t('run.failed'));
      }
    },
  });

  // Nạp form: kịch bản mới khi đủ danh mục, hoặc kịch bản đang sửa khi tải xong.
  useEffect(() => {
    if (!ready) return;
    if (editId) {
      if (scenario.data?.id === editId && loadedRef.current !== editId) {
        const next = scenarioToForm(scenario.data, params);
        setForm(next);
        setSnapshot(JSON.stringify(formToPayload(next, params)));
        setErrors({});
        loadedRef.current = editId;
      }
    } else if (loadedRef.current !== NEW) {
      setForm(emptyForm({ params, limits, regionCode: initialRegion }));
      setSnapshot(null);
      setErrors({});
      loadedRef.current = NEW;
    }
  }, [ready, editId, scenario.data, params, limits, initialRegion]);

  useEffect(() => {
    if (!scenario.error) return;
    toast.error(getErrorMessage(scenario.error, t('toast.loadScenarioFailed')));
    onNew();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scenario.error]);

  const regionCodes = useMemo(
    () => (form ? affectedRegionCodes(form, { zones, geojson }) : []),
    [form, zones, geojson],
  );
  const affectedSet = useMemo(() => new Set(regionCodes), [regionCodes]);

  // Đang tải kịch bản cần sửa (sau khi lưu kịch bản mới thì loadedRef đã là id mới, không hiện lại vòng tải).
  if (!ready || !form || (editId && loadedRef.current !== editId)) return <PageLoader message={t('page.loading')} />;

  const patch = (p) => {
    setForm((f) => ({ ...f, ...p }));
    setErrors((e) => {
      const next = { ...e };
      if ('name' in p) delete next.name;
      if ('areaType' in p || 'regionCode' in p || 'zoneCode' in p || 'customAreas' in p) delete next.area;
      if ('start' in p) delete next.start;
      if ('start' in p || 'hours' in p) delete next.hours;
      return next;
    });
    if ('areaType' in p) {
      setDrawing(false);
      setPoints([]);
    }
  };
  const setValue = (key, v) => setForm((f) => ({ ...f, values: { ...f.values, [key]: v } }));

  const startDraw = () => {
    setPoints([]);
    setDrawing(true);
  };
  const cancelDraw = () => {
    setPoints([]);
    setDrawing(false);
  };
  const finishDraw = () => {
    if (points.length < SIM_FORM.MIN_POLYGON_POINTS) {
      toast.warn(t('toast.minPoints', { count: SIM_FORM.MIN_POLYGON_POINTS }));
      return;
    }
    patch({ customAreas: [...form.customAreas, { key: newAreaKey(), name: '', points, adjustedParams: null }] });
    setPoints([]);
    setDrawing(false);
  };

  const payload = formToPayload(form, params);
  const dirty = !form.id || JSON.stringify(payload) !== snapshot;

  const validate = () => {
    const e = validateForm(form, { limits, regionCodes });
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  /** Lưu (tạo / cập nhật) kịch bản; trả kịch bản backend trả về. */
  const persist = async () => {
    const saved = form.id ? await simulationApi.updateScenario(form.id, payload) : await simulationApi.createScenario(payload);
    const id = saved?.id ?? form.id;
    setForm((f) => ({ ...f, id }));
    setSnapshot(JSON.stringify(payload));
    if (!form.id && id) {
      loadedRef.current = id; // không nạp lại form khi trang ghi ?scenario=id
      onSaved(id);
    }
    return { ...saved, id };
  };

  const save = async () => {
    if (!validate()) return;
    setBusy('save');
    try {
      const saved = await persist();
      toast.success(t('toast.saved', { count: saved.regionCodes?.length ?? regionCodes.length }));
    } catch (err) {
      toast.error(getErrorMessage(err, t('toast.saveFailed')));
    } finally {
      setBusy(null);
    }
  };

  const runNow = async () => {
    if (!validate()) return;
    setBusy('run');
    try {
      const fresh = await availability.check();
      if (!fresh?.available) {
        toast.warn(fresh ? availabilityMessage(fresh) : t('availability.checkFailed'));
        return;
      }
      const id = dirty ? (await persist()).id : form.id;
      const session = await simulationApi.runScenario(id, { modelVersionId: modelVersionId || undefined });
      setRunSessionId(session.id);
      toast.info(t('toast.runStarted'));
    } catch (err) {
      if (isRunUnavailableError(err)) {
        const again = await availability.check();
        toast.warn(again && !again.available ? availabilityMessage(again) : getErrorMessage(err));
      } else {
        toast.error(getErrorMessage(err, t('toast.runFailed')));
      }
    } finally {
      setBusy(null);
    }
  };

  const now = Date.now();
  const minDate = limits.maxPastDays != null ? new Date(now - limits.maxPastDays * DAY_MS) : undefined;
  const maxDate = limits.maxFutureDays != null ? new Date(now + limits.maxFutureDays * DAY_MS) : undefined;
  const end = form.start && form.hours ? new Date(form.start.getTime() + form.hours * HOUR_MS) : null;
  const runActive = Boolean(runSessionId) && (!run.session || ACTIVE_SESSION_STATUSES.includes(run.session.status));
  const canRun = availability.data?.available && !availability.loading && !busy && !runActive && !drawing;

  const modelOptions = [
    { id: AUTO_MODEL, name: t('form.autoModel') },
    ...meta.selectableModels.map((m) => ({ ...m, name: modelLabel(m) })),
  ];

  return (
    <>
      <div className="sim-layout">
        <aside className="panel sim-form">
          <div className="panel__body stack gap-16">
            <div>
              <div className="row justify-content-between gap-10">
                <Pill tone={form.id ? 'info' : 'warning'} icon={form.id ? 'pi pi-pencil' : 'pi pi-cog'}>
                  {form.id ? t('form.editBadge') : t('form.modeBadge')}
                </Pill>
                {form.id && <Button label={t('form.newScenario')} icon="pi pi-plus" link size="small" className="p-0" onClick={onNew} />}
              </div>
              <h2 className="sim-form__title">{t('form.title')}</h2>
              <p className="muted m-0 text-13">{t('form.subtitle')}</p>
            </div>

            <div>
              <FormField id="sim-name" label={t('form.name')} error={errors.name} required>
                <InputText
                  id="sim-name"
                  value={form.name}
                  onChange={(e) => patch({ name: e.target.value })}
                  placeholder={t('form.namePlaceholder')}
                  maxLength={SIM_FORM.NAME_MAX}
                  className={errors.name ? 'p-invalid' : ''}
                />
              </FormField>
              <FormField id="sim-desc" label={t('form.description')} hint={t('common:state.optional')}>
                <InputTextarea
                  id="sim-desc"
                  value={form.description}
                  onChange={(e) => patch({ description: e.target.value })}
                  rows={2}
                  autoResize
                  maxLength={SIM_FORM.DESCRIPTION_MAX}
                />
              </FormField>
            </div>

            <AreaField
              form={form}
              onChange={patch}
              zones={zones}
              zonesError={meta.zones.error}
              provinces={provinces}
              geojson={geojson}
              error={errors.area}
              drawing={drawing}
              onDraw={startDraw}
            />

            <div className="sim-period">
              <FormField id="sim-start" label={t('form.start')} error={errors.start} required>
                <Calendar
                  inputId="sim-start"
                  locale={i18n.language}
                  value={form.start}
                  onChange={(e) => patch({ start: toHour(e.value) })}
                  showTime
                  hourFormat="24"
                  stepMinute={60}
                  showIcon
                  readOnlyInput
                  minDate={minDate}
                  maxDate={maxDate}
                  className={errors.start ? 'p-invalid' : ''}
                />
              </FormField>
              <FormField id="sim-hours" label={t('form.hours')} error={errors.hours} required>
                <InputNumber
                  inputId="sim-hours"
                  value={form.hours}
                  onValueChange={(e) => patch({ hours: e.value ?? 0 })}
                  min={1}
                  max={limits.maxHours}
                  showButtons
                  suffix={` ${t('form.hoursSuffix')}`}
                  className={errors.hours ? 'p-invalid' : ''}
                />
              </FormField>
            </div>
            <small className="faint sim-period__hint">
              {t('form.periodHint', { end: formatDateTime(end), maxHours: limits.maxHours, past: limits.maxPastDays, future: limits.maxFutureDays })}
            </small>

            <div className="field">
              <label htmlFor="sim-model">{t('form.model')}</label>
              <Dropdown
                inputId="sim-model"
                value={modelId}
                options={modelOptions}
                optionValue="id"
                optionLabel="name"
                onChange={(e) => setModelId(e.value)}
                itemTemplate={(m) => (
                  <span className="row gap-10 justify-content-between w-full">
                    <span>{m.name}</span>
                    {m.status && (
                      <span className="row gap-6px">
                        {m.loaded === false && <span className="faint text-12">{t('form.modelNotLoaded')}</span>}
                        <Pill tone={MODEL_STATUS_TONES[m.status] || 'neutral'}>{t(`modelStatus.${m.status}`, { defaultValue: m.status })}</Pill>
                      </span>
                    )}
                  </span>
                )}
              />
              {meta.models.error && <small className="faint">{t('form.modelsFailed')}</small>}
            </div>

            <div>
              <div className="section-title row gap-6px">
                <i className="pi pi-sliders-h" /> {t('form.adjust')}
              </div>
              <div className="field">
                <span className="field-label">{t('form.mode')}</span>
                <SelectButton
                  value={form.mode}
                  options={SIM_MODE_OPTIONS.map((o) => ({ ...o, label: t(`form.modes.${o.value}`) }))}
                  onChange={(e) => e.value && patch({ mode: e.value })}
                  itemTemplate={(o) => (
                    <span className="row gap-6px">
                      <i className={o.icon} />
                      <span>{o.label}</span>
                    </span>
                  )}
                />
                <small className="faint">{t(`form.modeHints.${form.mode}`)}</small>
              </div>
              <div className="stack gap-10">
                {params.map((p) => (
                  <ParamSlider key={p.key} param={p} value={form.values[p.key] ?? p.defaultValue ?? 0} onChange={(v) => setValue(p.key, v)} />
                ))}
              </div>
            </div>

            <AvailabilityBanner state={availability} onRecheck={availability.check} />
            {runSessionId && <RunProgress session={run.session} error={run.error} onOpen={onOpenSession} onRetry={run.reload} />}

            <div className="sim-actions">
              <Button
                label={t('form.save')}
                icon="pi pi-save"
                outlined
                onClick={save}
                loading={busy === 'save'}
                disabled={Boolean(busy) || drawing || !dirty}
              />
              <Button label={t('form.run')} icon="pi pi-play" onClick={runNow} loading={busy === 'run'} disabled={!canRun} />
            </div>
          </div>
        </aside>

        <ScenarioMap
          geojson={geojson}
          provinces={provinces}
          zones={zones}
          form={form}
          affectedCodes={affectedSet}
          drawing={drawing}
          points={points}
          onAddPoint={(p) => setPoints((xs) => [...xs, p])}
          onFinishDraw={finishDraw}
          onCancelDraw={cancelDraw}
          onStartDraw={startDraw}
          onPatch={patch}
        />
      </div>

      <BaselinePreview regionCodes={regionCodes} start={form.start} hours={form.hours} />
    </>
  );
}
