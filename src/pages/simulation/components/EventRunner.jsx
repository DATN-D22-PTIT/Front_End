import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from 'primereact/button';
import { SelectButton } from 'primereact/selectbutton';
import { useToast } from '@/hooks/useToast';
import { simulationApi } from '@/services/simulationApi';
import { ACTIVE_SESSION_STATUSES, EVENT_STRENGTHS, SESSION_DONE, SIM_AS_REAL } from '@/constants/simulation';
import { getErrorMessage } from '@/utils/apiError';
import { formatDateTime } from '@/utils/format';
import { toDate } from '@/utils/weatherCode';
import { useAdminQuery } from '@/pages/admin/hooks/useAdminQuery';
import { useAvailability } from '../hooks/useAvailability';
import { useSessionPoll } from '../hooks/useSessionPoll';
import { eventName, strengthLabel } from '../utils/event';
import AvailabilityBanner from './AvailabilityBanner';
import RunProgress from './RunProgress';

/**
 * Thẻ "Đợt thời tiết có thật": chọn một đợt không khí lạnh đã xảy ra (GET /simulation/events), chọn độ mạnh của khối không
 * khí lạnh so với thực tế rồi chạy; xong thì mở phiên để so với diễn biến thực tế.
 */
export default function EventRunner({ onOpenSession }) {
  const { t } = useTranslation('simulation');
  const toast = useToast();
  const events = useAdminQuery(simulationApi.events);
  const availability = useAvailability(null);
  const [eventId, setEventId] = useState(null);
  const [strength, setStrength] = useState(SIM_AS_REAL);
  const [busy, setBusy] = useState(false);
  const [sessionId, setSessionId] = useState(null);
  const run = useSessionPoll(sessionId, {
    onFinish: (s) => {
      if (s.status === SESSION_DONE) {
        toast.success(t('toast.runDone'));
        onOpenSession(s.id);
      } else {
        toast.error(s.errorMessage || t('run.failed'));
      }
    },
  });

  const items = events.data?.items ?? [];
  const range = events.data?.strength;
  const event = items.find((e) => e.id === eventId) || items[0];
  const options = EVENT_STRENGTHS.filter((v) => !range || (v >= range.min && v <= range.max)).map((value) => ({
    value,
    label: strengthLabel(value, t),
  }));
  const running = Boolean(sessionId) && (!run.session || ACTIVE_SESSION_STATUSES.includes(run.session.status)) && !run.error;

  const start = async () => {
    setBusy(true);
    try {
      const session = await simulationApi.runEvent(event.id, {
        strength,
        name: `${eventName(event, t)} · ${strengthLabel(strength, t)}`,
      });
      setSessionId(session.id);
      toast.info(t('toast.runStarted'));
    } catch (err) {
      toast.error(getErrorMessage(err, t('toast.runFailed')));
      availability.check();
    } finally {
      setBusy(false);
    }
  };

  if (events.error || (events.data && !items.length)) {
    return (
      <div className="panel empty mt-4" role="alert">
        <i className="pi pi-exclamation-circle" />
        <div>{events.error ? getErrorMessage(events.error, t('event.loadFailed')) : t('event.empty')}</div>
        <Button label={t('common:actions.retry')} icon="pi pi-refresh" size="small" text onClick={events.reload} />
      </div>
    );
  }
  if (!events.data) {
    return (
      <div className="panel empty mt-4">
        <i className="pi pi-spin pi-spinner" />
        {t('common:state.loading')}
      </div>
    );
  }

  return (
    <div className="panel mt-4">
      <div className="panel__body stack gap-16">
        <div>
          <h2 className="sim-form__title sim-event__title">{t('event.title')}</h2>
          <p className="muted m-0 text-13">{t('event.subtitle')}</p>
        </div>

        <div className="stack gap-6px">
          <span className="field-label">{t('event.choose')}</span>
          <div className="sim-event-list" role="radiogroup" aria-label={t('event.choose')}>
            {items.map((e) => (
              <button
                key={e.id}
                type="button"
                role="radio"
                aria-checked={e.id === event.id}
                className={`sim-event-card ${e.id === event.id ? 'sim-event-card--on' : ''}`}
                disabled={running}
                onClick={() => setEventId(e.id)}
              >
                <b>{eventName(e, t)}</b>
                <span className="faint text-12-5 tabular">
                  {formatDateTime(toDate(e.start))} → {formatDateTime(toDate(e.end))}
                </span>
              </button>
            ))}
          </div>
        </div>

        <div className="stack gap-6px">
          <span className="field-label">{t('event.strengthLabel')}</span>
          <SelectButton
            value={strength}
            options={options}
            onChange={(e) => e.value != null && setStrength(e.value)}
            disabled={running}
            className="sim-metric-switch"
            aria-label={t('event.strengthLabel')}
          />
          <small className="faint">
            {t(strength === SIM_AS_REAL ? 'event.hints.asReal' : 'event.hints.changed')}
          </small>
        </div>

        <AvailabilityBanner state={availability} onRecheck={availability.check} />
        <div>
          <Button
            label={t('form.run')}
            icon="pi pi-play"
            onClick={start}
            loading={busy}
            disabled={running || !availability.data?.available}
          />
        </div>
        {sessionId && <RunProgress session={run.session} error={run.error} onOpen={onOpenSession} onRetry={run.reload} />}
        <small className="faint">
          <i className="pi pi-info-circle mr-1" />
          {t('event.limits')}
        </small>
      </div>
    </div>
  );
}
