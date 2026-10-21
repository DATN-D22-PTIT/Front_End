import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { InputSwitch } from 'primereact/inputswitch';
import ScenariosTable from './ScenariosTable';
import SessionsTable from './SessionsTable';

/**
 * Thẻ "Phiên đã lưu" (UC3.4): danh sách phiên mô phỏng và kịch bản đã lưu. Quản trị viên bật "Của mọi người" để xem cả của
 * người khác (all=true).
 */
export default function SavedTab({ isAdmin, meta, provinces, onOpenSession, onEditScenario }) {
  const { t } = useTranslation('simulation');
  const [all, setAll] = useState(false);
  const [scenario, setScenario] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  return (
    <div className="stack">
      {isAdmin && (
        <label className="sim-all-switch" htmlFor="sim-all">
          <InputSwitch inputId="sim-all" checked={all} onChange={(e) => setAll(e.value)} />
          <span>{t('saved.showAll')}</span>
        </label>
      )}
      <SessionsTable all={all} scenario={scenario} onClearScenario={() => setScenario(null)} onOpen={onOpenSession} refreshKey={refreshKey} />
      <ScenariosTable
        all={all}
        params={meta.params.data}
        provinces={provinces}
        zones={meta.zones.data}
        onEdit={onEditScenario}
        onOpenSession={onOpenSession}
        onShowSessions={setScenario}
        onChanged={(s) => {
          if (scenario?.id === s.id) setScenario(null);
          setRefreshKey((k) => k + 1);
        }}
      />
    </div>
  );
}
