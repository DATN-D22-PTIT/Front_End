import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { OverlayPanel } from 'primereact/overlaypanel';
import { useLanguage } from '@/hooks/useLanguage';

/** Nút chọn ngôn ngữ giao diện (topbar, trang đăng nhập). */
export default function LanguageSwitcher() {
  const { t } = useTranslation();
  const { language, current, languages, setLanguage } = useLanguage();
  const panelRef = useRef(null);

  return (
    <>
      <button
        type="button"
        className="sky-chip lang-chip"
        onClick={(e) => panelRef.current.toggle(e)}
        aria-label={t('language.choose')}
        title={t('language.choose')}
      >
        <i className="pi pi-globe lang-chip__icon" />
        <span className="lang-chip__code">{current.short}</span>
        <i className="pi pi-angle-down text-11 sky-chip__caret" />
      </button>

      <OverlayPanel ref={panelRef} className="theme-panel">
        <div className="theme-panel__title">{t('language.title')}</div>
        <div className="stack gap-6px">
          {languages.map((l) => (
            <button
              key={l.code}
              type="button"
              lang={l.code}
              className={`theme-option ${language === l.code ? 'active' : ''}`}
              onClick={() => {
                setLanguage(l.code);
                panelRef.current.hide();
              }}
            >
              <span className="lang-option__code">{l.short}</span>
              <span>{l.label}</span>
              {language === l.code && <i className="pi pi-check ml-auto" />}
            </button>
          ))}
        </div>
      </OverlayPanel>
    </>
  );
}
