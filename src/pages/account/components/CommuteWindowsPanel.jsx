import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from 'primereact/button';
import { Message } from 'primereact/message';
import { ProgressSpinner } from 'primereact/progressspinner';
import { useFavorites } from '@/hooks/useFavorites';
import { COMMUTE_WINDOW_LIMITS, DEFAULT_COMMUTE_WINDOWS } from '@/constants/commute';
import { getErrorMessage } from '@/utils/apiError';
import { fieldErrorText, validateCommuteWindows } from '@/utils/validators';

const clean = (windows) => windows.map(({ start, end }) => ({ start, end }));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/**
 * Giờ đi làm / tan làm (1–3 khung HH:mm) để trang Bản đồ báo khả năng mưa hôm nay / ngày mai (popup tỉnh, mục 48 giờ tới).
 * Lưu theo tài khoản qua PUT /geo/favorites/commute (nút lưu riêng, không thuộc bản nháp tùy chọn lưu ở trình duyệt).
 * Chưa tải được giờ đã lưu thì hiện giờ mặc định và vẫn cho lưu.
 */
export default function CommuteWindowsPanel({ toast }) {
  const { t } = useTranslation('account');
  const favorites = useFavorites();
  const saved = useMemo(
    () => clean(favorites.commuteWindows.length ? favorites.commuteWindows : DEFAULT_COMMUTE_WINDOWS),
    [favorites.commuteWindows],
  );
  const [draft, setDraft] = useState(null); // null: chưa sửa, hiện giờ đã lưu
  const windows = draft ?? saved;
  const check = useMemo(() => validateCommuteWindows(windows), [windows]);
  const dirty = !same(windows, saved);
  const { MIN, MAX } = COMMUTE_WINDOW_LIMITS;

  const setWindow = (index, patch) => setDraft(windows.map((w, i) => (i === index ? { ...w, ...patch } : w)));
  const removeWindow = (index) => setDraft(windows.filter((_, i) => i !== index));
  const addWindow = () => {
    const last = windows[windows.length - 1];
    // Gợi ý khung tiếp theo: khung mặc định chưa dùng, hết thì lặp lại khung cuối để người dùng sửa.
    const next = DEFAULT_COMMUTE_WINDOWS.find((d) => !windows.some((w) => same(w, d))) || last || DEFAULT_COMMUTE_WINDOWS[0];
    setDraft([...windows, { ...next }]);
  };

  const save = async () => {
    if (!check.valid) return;
    try {
      await favorites.saveCommute(windows);
      setDraft(null);
      toast.success(t('preferences.commute.saved'));
    } catch (err) {
      toast.error(getErrorMessage(err, t('preferences.commute.saveError')));
    }
  };

  return (
    <div className="panel mt-4">
      <div className="panel__header">
        <h3 className="panel__title">
          <i className="pi pi-clock mr-2 faint" />
          {t('preferences.commute.title')}
        </h3>
      </div>
      <div className="panel__body stack gap-16">
        <span className="faint text-12-5">{t('preferences.commute.desc')}</span>

        {favorites.loading ? (
          <div className="row gap-10 faint" role="status">
            <ProgressSpinner className="commute-spinner" strokeWidth="5" />
            {t('preferences.commute.loading')}
          </div>
        ) : (
          <>
            {favorites.error && !favorites.data && (
              <div className="row gap-10 flex-wrap">
                <Message severity="warn" text={t('preferences.commute.loadError')} className="flex-1" />
                <Button label={t('common:actions.retry')} icon="pi pi-refresh" size="small" text onClick={favorites.reload} />
              </div>
            )}

            <div className="commute-list">
              {windows.map((w, i) => {
                const index = i + 1;
                const error = draft ? check.rows[i] : null;
                return (
                  <div key={i} className="commute-row">
                    <span className="commute-row__label">{t('preferences.commute.window', { index })}</span>
                    <div className="commute-row__inputs">
                      <input
                        type="time"
                        className={`p-inputtext p-component commute-time ${error ? 'p-invalid' : ''}`}
                        value={w.start}
                        required
                        aria-label={t('preferences.commute.start', { index })}
                        aria-invalid={Boolean(error)}
                        onChange={(e) => setWindow(i, { start: e.target.value })}
                      />
                      <span className="faint">{t('preferences.commute.to')}</span>
                      <input
                        type="time"
                        className={`p-inputtext p-component commute-time ${error ? 'p-invalid' : ''}`}
                        value={w.end}
                        required
                        aria-label={t('preferences.commute.end', { index })}
                        aria-invalid={Boolean(error)}
                        onChange={(e) => setWindow(i, { end: e.target.value })}
                      />
                      <Button
                        icon="pi pi-trash"
                        text
                        rounded
                        severity="secondary"
                        aria-label={t('preferences.commute.remove', { index })}
                        tooltip={t('preferences.commute.remove', { index })}
                        tooltipOptions={{ position: 'top' }}
                        disabled={windows.length <= MIN}
                        onClick={() => removeWindow(i)}
                      />
                    </div>
                    {error && <small className="p-error commute-row__error">{fieldErrorText(error, t)}</small>}
                  </div>
                );
              })}
            </div>

            {draft && check.form && <small className="p-error">{fieldErrorText(check.form, t)}</small>}

            <div className="row gap-10 flex-wrap justify-content-between">
              <div className="row gap-10 flex-wrap">
                <Button
                  label={t('preferences.commute.add')}
                  icon="pi pi-plus"
                  size="small"
                  outlined
                  disabled={windows.length >= MAX}
                  onClick={addWindow}
                />
                <span className="faint text-12">{t('preferences.commute.limit', { min: MIN, max: MAX })}</span>
              </div>
              <div className="row gap-10 flex-wrap">
                <Button
                  label={t('preferences.commute.defaults')}
                  size="small"
                  text
                  disabled={same(windows, clean(DEFAULT_COMMUTE_WINDOWS))}
                  onClick={() => setDraft(clean(DEFAULT_COMMUTE_WINDOWS))}
                />
                <Button label={t('common:actions.reset')} size="small" text disabled={!dirty} onClick={() => setDraft(null)} />
                <Button
                  label={t('preferences.commute.save')}
                  icon="pi pi-check"
                  size="small"
                  loading={favorites.savingCommute}
                  disabled={!dirty || !check.valid || favorites.savingCommute}
                  onClick={save}
                />
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
