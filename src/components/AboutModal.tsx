import { ArrowUpRight, Github, X } from 'lucide-react';
import { useEffect } from 'react';
import { useI18n } from '../lib/i18n';
import { SlateLogo } from './SlateLogo';

interface AboutModalProps {
  open: boolean;
  onClose: () => void;
}

export function AboutModal({ open, onClose }: AboutModalProps) {
  const { t } = useI18n();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const credits = [
    {
      label: t('about.designedBy'),
      name: t('about.mohsenName'),
      role: t('about.mohsenRole'),
      href: 'https://mh3n.com',
      displayUrl: 'mh3n.com',
    },
    {
      label: t('about.from'),
      name: t('about.dahganName'),
      role: t('about.dahganRole'),
      href: 'https://dahgan.com',
      displayUrl: 'dahgan.com',
    },
    {
      label: t('about.withHelp'),
      name: t('about.parseganName'),
      role: t('about.parseganRole'),
      href: 'https://parsegan.com',
      displayUrl: 'parsegan.com',
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t('about.dialogAria')}
        data-testid="about-modal"
        className="studio-surface w-full max-w-md border shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
        style={{ borderRadius: 'var(--st-r-lg)' }}
      >
        <div className="flex items-start justify-between gap-4 px-5 pt-5 pb-4 border-b border-[var(--st-border)]">
          <div className="flex flex-col gap-1.5 min-w-0">
            <SlateLogo variant="lockup" height={24} />
            <p className="text-xs font-mono-num text-[var(--st-muted)]">{t('brand.version')}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('about.closeAria')}
            className="studio-btn studio-btn-ghost p-1.5 -mt-1 -me-1"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="px-5 py-4 space-y-4 overflow-y-auto thin-scroll">
          <p className="text-[13px] leading-relaxed text-[var(--st-text)]">{t('about.summary')}</p>

          <div className="border-t border-[var(--st-border)] pt-3">
            <h3 className="text-xs font-semibold text-[var(--st-muted)] mb-2">
              {t('about.creditsHeading')}
            </h3>
            <ul className="divide-y divide-[var(--st-border)]">
              {credits.map((item) => (
                <li key={item.href} className="py-2.5 first:pt-1 last:pb-1">
                  <div className="flex items-baseline justify-between gap-3">
                    <div className="min-w-0">
                      <span className="text-[11px] text-[var(--st-muted)] me-1.5">
                        {item.label}
                      </span>
                      <a
                        href={item.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[13.5px] font-semibold text-[var(--st-text)] hover:text-[var(--st-accent)] transition-colors"
                      >
                        {item.name}
                      </a>
                    </div>
                    <a
                      href={item.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      dir="ltr"
                      className="inline-flex items-center gap-0.5 text-xs font-mono-num text-[var(--st-accent)] hover:underline shrink-0"
                    >
                      {item.displayUrl}
                      <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
                    </a>
                  </div>
                  <p className="text-xs text-[var(--st-muted)] mt-0.5 leading-snug">{item.role}</p>
                </li>
              ))}
            </ul>
          </div>

          <div className="border-t border-[var(--st-border)] pt-3.5 space-y-3">
            <p className="text-xs text-[var(--st-muted)] leading-relaxed">
              {t('about.openSource')}
            </p>
            <a
              href="https://github.com/mh3nj/slate"
              target="_blank"
              rel="noopener noreferrer"
              data-testid="about-github-link"
              className="studio-btn studio-btn-primary w-full justify-between px-3.5 py-2.5"
            >
              <span className="inline-flex items-center gap-2 min-w-0">
                <Github className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{t('about.githubCta')}</span>
              </span>
              <span
                dir="ltr"
                className="inline-flex items-center gap-1 text-[11px] font-mono-num opacity-85 shrink-0"
              >
                mh3nj/slate
                <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
              </span>
            </a>
            <p className="text-[11px] text-[var(--st-muted)] text-center">
              {t('about.githubSub')}
            </p>
          </div>

          <p className="text-[11px] text-[var(--st-muted)] leading-relaxed border-t border-[var(--st-border)] pt-3">
            {t('about.storageNote')}
          </p>
        </div>
      </div>
    </div>
  );
}
