import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { InputTextarea } from 'primereact/inputtextarea';
import { Button } from 'primereact/button';
import { useToast } from '@/hooks/useToast';
import { simulationApi } from '@/services/simulationApi';
import { SIM_FORM } from '@/constants/simulation';
import { getErrorMessage } from '@/utils/apiError';

/** Ghi chú của phiên mô phỏng (UC3.4, PUT /sessions/{id}/note). */
export default function NotePanel({ session, onSaved }) {
  const { t } = useTranslation('simulation');
  const toast = useToast();
  const [note, setNote] = useState(session.note || '');
  const [saving, setSaving] = useState(false);

  useEffect(() => setNote(session.note || ''), [session.id, session.note]);

  const save = async () => {
    setSaving(true);
    try {
      const updated = await simulationApi.updateSessionNote(session.id, note.trim());
      onSaved(updated?.note ?? note.trim());
      toast.success(t('note.saved'));
    } catch (err) {
      toast.error(getErrorMessage(err, t('note.failed')));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="panel">
      <div className="panel__header">
        <h3 className="panel__title">{t('note.title')}</h3>
      </div>
      <div className="panel__body stack gap-10">
        <InputTextarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={3}
          autoResize
          maxLength={SIM_FORM.NOTE_MAX}
          placeholder={t('note.placeholder')}
          aria-label={t('note.title')}
        />
        <div className="row justify-content-between gap-10">
          <small className="faint tabular">
            {note.length}/{SIM_FORM.NOTE_MAX}
          </small>
          <Button label={t('common:actions.save')} icon="pi pi-save" size="small" onClick={save} loading={saving} disabled={note.trim() === (session.note || '')} />
        </div>
      </div>
    </div>
  );
}
