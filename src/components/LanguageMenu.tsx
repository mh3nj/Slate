import { Check, Globe } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { LOCALES, useI18n, type Locale } from '../lib/i18n';

export function LanguageMenu() {
  const { locale, setLocale, meta, t } = useI18n();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const handleSelect = (code: Locale) => {
    setLocale(code);
    setOpen(false);
  };

  return (
    <div ref={rootRef} className="relative shrink-0">
      <button
        type="button"
        data-testid="language-menu-btn"
        onClick={() => setOpen((v) => !v)}
        aria-label={t('lang.aria')}
        title={t('lang.aria')}
        aria-haspopup="menu"
        aria-expanded={open}
        className="studio-btn studio-btn-ghost px-2 sm:px-2.5 py-1.5 text-xs"
      >
        <Globe className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span className="hidden sm:inline font-mono-num text-[11px] font-medium tracking-wide">
          {meta.short}
        </span>
      </button>

      {open && (
        <div
          role="menu"
          aria-label={t('lang.menuAria')}
          className="studio-surface absolute end-0 top-full mt-1.5 z-50 w-48 border shadow-xl overflow-hidden py-1"
          style={{ borderRadius: 'var(--st-r-md)' }}
        >
          <div className="px-3 py-1.5 text-[11px] font-medium text-[var(--st-muted)] border-b border-[var(--st-border)]">
            {t('lang.title')}
          </div>
          {LOCALES.map((item) => {
            const active = item.code === locale;
            return (
              <button
                key={item.code}
                type="button"
                role="menuitemradio"
                aria-checked={active}
                data-testid={`lang-option-${item.code}`}
                onClick={() => handleSelect(item.code)}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2 text-start text-[13px] transition-colors ${
                  active
                    ? 'bg-[var(--st-accent-soft)] text-[var(--st-text)] font-medium'
                    : 'text-[var(--st-text)] hover:bg-[var(--st-elevated)]'
                }`}
              >
                <span className="flex flex-col min-w-0 leading-tight">
                  <span className="truncate" dir={item.dir} lang={item.code}>
                    {item.nativeName}
                  </span>
                  {item.nativeName !== item.englishName && (
                    <span className="text-[11px] text-[var(--st-muted)] truncate mt-0.5">
                      {item.englishName}
                    </span>
                  )}
                </span>
                <span className="w-4 h-4 flex items-center justify-center shrink-0">
                  {active && (
                    <Check
                      className="w-3.5 h-3.5 text-[var(--st-accent)]"
                      aria-hidden="true"
                    />
                  )}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
