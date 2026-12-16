/**
 * Export modal for Telegram Desktop (.tdesktop-theme ZIP with baked wallpaper),
 * Telegram Android (.attheme), Telegram iOS (.tgios-theme), Slate project JSON,
 * standalone wallpapers, preview screenshots, and copyable code snippets.
 */

import {
  Camera,
  Check,
  Copy,
  Download,
  FileCode2,
  Image as ImageIcon,
  Monitor,
  Smartphone,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { captureShowcasePng } from '../lib/capture';
import { exportAtthemeText, exportTdesktopThemeText, slugify } from '../lib/export';
import { exportCssVariablesText, exportTgiosThemeText } from '../lib/exportExtra';
import { useI18n } from '../lib/i18n';
import type { Palette, PreviewViewMode, Project, Wallpaper } from '../lib/types';
import { downloadWallpaper, rasterizeWallpaper } from '../lib/wallpaper';
import { base64ToUint8Array, buildZip, downloadBlob } from '../lib/zip';

interface ExportModalProps {
  open: boolean;
  onClose: () => void;
  project: Project;
  palette: Palette;
  stageBg: string;
  onNotify: (msg: string) => void;
}

type CodeTab = 'desktop' | 'android' | 'ios' | 'css';

export function ExportModal({
  open,
  onClose,
  project,
  palette,
  stageBg,
  onNotify,
}: ExportModalProps) {
  const { t } = useI18n();
  const [codeTab, setCodeTab] = useState<CodeTab>('desktop');
  const [busy, setBusy] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const slug = useMemo(() => slugify(project.name), [project.name]);
  const desktopText = useMemo(() => (open ? exportTdesktopThemeText(palette) : ''), [open, palette]);
  const androidText = useMemo(() => (open ? exportAtthemeText(palette) : ''), [open, palette]);
  const iosText = useMemo(() => (open ? exportTgiosThemeText(palette, project.name) : ''), [open, palette, project.name]);
  const cssText = useMemo(() => (open ? exportCssVariablesText(palette, project.name) : ''), [open, palette, project.name]);

  if (!open) return null;

  const activeSnippet =
    codeTab === 'desktop'
      ? desktopText
      : codeTab === 'android'
        ? androidText
        : codeTab === 'ios'
          ? iosText
          : cssText;

  const handleDesktopExport = async () => {
    setBusy('desktop');
    try {
      const entries: { name: string; data: Uint8Array }[] = [
        { name: 'colors.tdesktop-theme', data: new TextEncoder().encode(desktopText) },
      ];
      const wp: Wallpaper = project.wallpaper;
      if (wp) {
        const isTiled = wp.kind === 'image' && wp.mode === 'tile';
        const dataUrl = await rasterizeWallpaper(
          wp,
          palette,
          isTiled ? 512 : 1920,
          isTiled ? 512 : 1080,
          'image/jpeg',
        );
        if (dataUrl) {
          entries.push({
            name: isTiled ? 'tiled.jpg' : 'background.jpg',
            data: base64ToUint8Array(dataUrl),
          });
        }
      }
      const zipBytes = buildZip(entries);
      downloadBlob(zipBytes, `${slug}.tdesktop-theme`, 'application/zip');
      onNotify(t('toast.exportedFile', { file: `${slug}.tdesktop-theme` }));
    } finally {
      setBusy(null);
    }
  };

  const handleAndroidExport = () => {
    downloadBlob(androidText, `${slug}.attheme`, 'text/plain;charset=utf-8');
    onNotify(t('toast.exportedFile', { file: `${slug}.attheme` }));
  };

  const handleIosExport = () => {
    downloadBlob(iosText, `${slug}.tgios-theme`, 'text/plain;charset=utf-8');
    onNotify(t('toast.exportedFile', { file: `${slug}.tgios-theme` }));
  };

  const handleJsonExport = () => {
    downloadBlob(JSON.stringify(project, null, 2), `${slug}.slate.json`, 'application/json');
    onNotify(t('toast.exportedFile', { file: `${slug}.slate.json` }));
  };

  const handleWallpaperExport = async (w: number, h: number, format: 'png' | 'jpeg') => {
    const key = `wp-${w}`;
    setBusy(key);
    try {
      await downloadWallpaper(project.wallpaper, palette, slug, w, h, format);
      onNotify(t('toast.downloadedWallpaper', { w, h }));
    } finally {
      setBusy(null);
    }
  };

  const handleScreenshot = async (target: PreviewViewMode) => {
    setBusy(`shot-${target}`);
    try {
      await captureShowcasePng(palette, project.wallpaper, project.name, target, stageBg, slug);
      const targetLabel =
        target === 'both'
          ? t('common.both')
          : target === 'mobile'
            ? t('common.mobile')
            : t('common.desktop');
      onNotify(t('toast.savedScreenshot', { target: targetLabel }));
    } finally {
      setBusy(null);
    }
  };

  const handleCopy = () => {
    navigator.clipboard?.writeText(activeSnippet).catch(() => undefined);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1200);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t('export.dialogAria')}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-3xl max-h-[88vh] rounded-[var(--st-r-lg)] border border-[var(--st-border)] bg-[var(--st-surface)] shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-[var(--st-border)] flex items-center justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <h2 className="font-display text-base font-bold truncate">
              {t('export.title', { name: project.name })}
            </h2>
            <p className="text-xs text-[var(--st-muted)] mt-0.5">{t('export.subtitle')}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('export.closeAria')}
            className="studio-btn studio-btn-ghost !p-1.5"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto thin-scroll p-5 space-y-5">
          {/* Primary Telegram Formats */}
          <section className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3.5 rounded-[var(--st-r-md)] border border-[var(--st-border)] bg-[var(--st-sidebar)] flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 font-display text-sm font-semibold">
                  <Monitor className="w-4 h-4" style={{ color: 'var(--st-accent)' }} />
                  {t('export.desktopTitle')}
                </div>
                <p className="text-xs text-[var(--st-muted)] mt-1 leading-relaxed">
                  {t('export.desktopDesc')}
                </p>
              </div>
              <button
                type="button"
                disabled={busy === 'desktop'}
                onClick={handleDesktopExport}
                className="studio-btn studio-btn-primary text-xs w-full"
              >
                <Download className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">
                  {busy === 'desktop'
                    ? t('export.packaging')
                    : t('export.downloadFile', { file: `${slug}.tdesktop-theme` })}
                </span>
              </button>
            </div>

            <div className="p-3.5 rounded-[var(--st-r-md)] border border-[var(--st-border)] bg-[var(--st-sidebar)] flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 font-display text-sm font-semibold">
                  <Smartphone className="w-4 h-4" style={{ color: 'var(--st-accent)' }} />
                  {t('export.androidTitle')}
                </div>
                <p className="text-xs text-[var(--st-muted)] mt-1 leading-relaxed">
                  {t('export.androidDesc')}
                </p>
              </div>
              <button type="button" onClick={handleAndroidExport} className="studio-btn text-xs w-full">
                <Download className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">
                  {t('export.downloadFile', { file: `${slug}.attheme` })}
                </span>
              </button>
            </div>

            <div className="p-3.5 rounded-[var(--st-r-md)] border border-[var(--st-border)] bg-[var(--st-sidebar)] flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 font-display text-sm font-semibold">
                  <Smartphone className="w-4 h-4" style={{ color: 'var(--st-accent)' }} />
                  {t('export.iosTitle')}
                </div>
                <p className="text-xs text-[var(--st-muted)] mt-1 leading-relaxed">
                  {t('export.iosDesc')}
                </p>
              </div>
              <button type="button" onClick={handleIosExport} className="studio-btn text-xs w-full">
                <Download className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">
                  {t('export.downloadFile', { file: `${slug}.tgios-theme` })}
                </span>
              </button>
            </div>

            <div className="p-3.5 rounded-[var(--st-r-md)] border border-[var(--st-border)] bg-[var(--st-sidebar)] flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 font-display text-sm font-semibold">
                  <FileCode2 className="w-4 h-4" style={{ color: 'var(--st-accent)' }} />
                  {t('export.jsonTitle')}
                </div>
                <p className="text-xs text-[var(--st-muted)] mt-1 leading-relaxed">
                  {t('export.jsonDesc')}
                </p>
              </div>
              <button type="button" onClick={handleJsonExport} className="studio-btn text-xs w-full">
                <Download className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">
                  {t('export.downloadFile', { file: `${slug}.slate.json` })}
                </span>
              </button>
            </div>
          </section>

          {/* Wallpaper & Showcase Exports */}
          <section className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div className="p-3.5 rounded-[var(--st-r-md)] border border-[var(--st-border)] bg-[var(--st-sidebar)] space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-semibold font-display">
                <ImageIcon className="w-3.5 h-3.5" style={{ color: 'var(--st-accent)' }} />
                {t('export.standaloneTitle')}
              </div>
              <div className="grid grid-cols-2 gap-1.5" dir="ltr">
                <button
                  type="button"
                  disabled={busy === 'wp-1920'}
                  onClick={() => handleWallpaperExport(1920, 1080, 'jpeg')}
                  className="studio-btn text-[11.5px] !py-1.5"
                >
                  1920×1080 JPG
                </button>
                <button
                  type="button"
                  disabled={busy === 'wp-2560'}
                  onClick={() => handleWallpaperExport(2560, 1440, 'png')}
                  className="studio-btn text-[11.5px] !py-1.5"
                >
                  2560×1440 PNG
                </button>
                <button
                  type="button"
                  disabled={busy === 'wp-1080'}
                  onClick={() => handleWallpaperExport(1080, 2340, 'png')}
                  className="studio-btn text-[11.5px] !py-1.5"
                >
                  1080×2340 PNG
                </button>
                <button
                  type="button"
                  disabled={busy === 'wp-1290'}
                  onClick={() => handleWallpaperExport(1290, 2796, 'jpeg')}
                  className="studio-btn text-[11.5px] !py-1.5"
                >
                  1290×2796 JPG
                </button>
              </div>
            </div>

            <div className="p-3.5 rounded-[var(--st-r-md)] border border-[var(--st-border)] bg-[var(--st-sidebar)] space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-semibold font-display">
                <Camera className="w-3.5 h-3.5" style={{ color: 'var(--st-accent)' }} />
                {t('export.showcaseTitle')}
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    ['both', t('common.both')],
                    ['mobile', t('common.mobile')],
                    ['desktop', t('common.desktop')],
                  ] as const
                ).map(([target, label]) => (
                  <button
                    key={target}
                    type="button"
                    disabled={busy === `shot-${target}`}
                    onClick={() => handleScreenshot(target)}
                    className="studio-btn text-[11.5px] !py-1.5"
                  >
                    {label}
                  </button>
                ))}
              </div>
              <p className="text-[11px] text-[var(--st-muted)]">{t('export.showcaseDesc')}</p>
            </div>
          </section>

          {/* Code Preview */}
          <section className="space-y-2 pt-2 border-t border-[var(--st-border)]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex p-0.5 rounded-[var(--st-r-sm)] bg-[var(--st-input)] border border-[var(--st-border)]">
                {(
                  [
                    ['desktop', t('export.tabDesktop')],
                    ['android', t('export.tabAndroid')],
                    ['ios', t('export.tabIos')],
                    ['css', t('export.tabCss')],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setCodeTab(id)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-[var(--st-r-xs)] ${
                      codeTab === id ? 'bg-[var(--st-elevated)] text-[var(--st-text)]' : 'text-[var(--st-muted)]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <button type="button" onClick={handleCopy} className="studio-btn text-xs !py-1.5">
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? t('common.copied') : t('export.copyCode')}
              </button>
            </div>
            <pre
              dir="ltr"
              className="p-3 rounded-[var(--st-r-sm)] border border-[var(--st-border)] bg-[var(--st-input)] font-mono-num text-[11px] leading-relaxed max-h-48 overflow-auto thin-scroll text-[var(--st-text)] text-left"
            >
              {activeSnippet}
            </pre>
          </section>
        </div>
      </div>
    </div>
  );
}
