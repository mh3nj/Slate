/**
 * Compact Telegram mini-preview card used in Generator Batch (×6) and Shortlist views.
 */

import { Copy, GitBranch, Star } from 'lucide-react';
import { HARMONY_OPTIONS } from '../lib/generatorData';
import type { GeneratedRoll } from '../lib/generatorEngine';
import { pickReadableText } from '../lib/color';
import { useI18n } from '../lib/i18n';
import { buildGradientCss, buildMeshCss } from '../lib/wallpaper';

interface GeneratorMiniCardProps {
  roll: GeneratedRoll;
  isActive: boolean;
  isStarred: boolean;
  onSelect: () => void;
  onToggleStar: () => void;
  onMoreLikeThis: () => void;
  onCopyCode: () => void;
}

function previewBgCss(roll: GeneratedRoll): string {
  const wp = roll.wallpaper;
  if (!wp) return roll.masters.masterBg;
  if (wp.kind === 'solid') return wp.color;
  if (wp.kind === 'gradient') return buildGradientCss(wp.gradientType, wp.angle, wp.stops);
  if (wp.kind === 'mesh') return buildMeshCss(wp.base, wp.blobs);
  return roll.masters.masterBg;
}

export function GeneratorMiniCard({
  roll,
  isActive,
  isStarred,
  onSelect,
  onToggleStar,
  onMoreLikeThis,
  onCopyCode,
}: GeneratorMiniCardProps) {
  const { t, tOpt } = useI18n();
  const m = roll.masters;
  const fallbackHarmony = HARMONY_OPTIONS.find((h) => h.id === roll.harmonyUsed)?.label || roll.harmonyUsed;
  const harmonyLabel = roll.isWild
    ? t('gen.totallyRandom')
    : roll.harmonyUsed === 'random'
      ? t('gen.freeHues')
      : tOpt('opt.harmony', roll.harmonyUsed, fallbackHarmony);

  const swatches = [
    roll.roles.canvas,
    roll.roles.surface,
    roll.roles.bubbleIn,
    roll.roles.bubbleOut,
    roll.roles.accent,
    roll.roles.secondary,
  ];

  return (
    <article
      className={`flex flex-col rounded-[var(--st-r-md)] border overflow-hidden transition-colors bg-[var(--st-surface)] ${
        isActive ? 'border-[var(--st-accent)]' : 'border-[var(--st-border)] hover:border-[color-mix(in_srgb,var(--st-muted)_45%,var(--st-border))]'
      }`}
    >
      {/* Clickable mini Telegram frame */}
      <button
        type="button"
        onClick={onSelect}
        aria-label={t('mini.inspectAria', { name: roll.name })}
        className="w-full text-start border-0 p-0 bg-transparent block"
      >
        <div
          className="px-3 py-2 flex items-center justify-between"
          style={{ backgroundColor: m.masterHeader, color: m.masterText, borderBottom: `1px solid ${m.masterDivider}` }}
        >
          <div className="flex items-center gap-2 min-w-0">
            <span
              aria-hidden="true"
              className="w-5 h-5 rounded-full shrink-0 flex items-center justify-center text-[9px] font-semibold"
              style={{ backgroundColor: m.masterAccent, color: pickReadableText(m.masterAccent) }}
            >
              S
            </span>
            <span className="text-[11px] font-medium truncate">{t('mini.chatTitle')}</span>
          </div>
          <span className="text-[10px] shrink-0" style={{ color: m.masterOnline }}>
            {t('mini.online')}
          </span>
        </div>

        <div
          className="px-3 py-3 space-y-2 h-[108px] flex flex-col justify-center"
          style={{ background: previewBgCss(roll) }}
        >
          <div
            className="self-start max-w-[78%] rounded-lg rounded-es-sm px-2.5 py-1.5 text-[10.5px] leading-snug"
            style={{ backgroundColor: m.masterBubbleIn, color: m.masterText }}
          >
            <div className="text-[9.5px] font-semibold mb-0.5" style={{ color: m.masterPeer2 }}>
              {t('mini.sender')}
            </div>
            {t('mini.msgIn')}
          </div>
          <div
            className="self-end max-w-[76%] rounded-lg rounded-ee-sm px-2.5 py-1.5 text-[10.5px] leading-snug"
            style={{ backgroundColor: m.masterBubbleOut, color: m.masterText }}
          >
            {t('mini.msgOut')}
          </div>
        </div>
      </button>

      {/* Swatch strip */}
      <div className="flex h-2.5 w-full" aria-hidden="true">
        {swatches.map((hex, i) => (
          <span key={i} className="flex-1" style={{ backgroundColor: hex }} />
        ))}
      </div>

      {/* Info + actions */}
      <div className="p-2.5 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onSelect}
          className="min-w-0 flex-1 text-start bg-transparent border-0 p-0"
        >
          <div className="text-xs font-semibold truncate">{roll.name}</div>
          <div className="text-[10.5px] text-[var(--st-muted)] truncate font-mono-num">
            {harmonyLabel} · <span dir="ltr">{roll.textContrast}:1</span>
          </div>
        </button>

        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            onClick={onMoreLikeThis}
            title={t('gen.moreLikeThis')}
            aria-label={t('mini.moreAria', { name: roll.name })}
            className="p-1.5 rounded-[var(--st-r-xs)] text-[var(--st-muted)] hover:text-[var(--st-text)] hover:bg-[var(--st-elevated)]"
          >
            <GitBranch className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onCopyCode}
            title={t('mini.copyTitle', { code: roll.code })}
            aria-label={t('mini.copyAria', { name: roll.name })}
            className="p-1.5 rounded-[var(--st-r-xs)] text-[var(--st-muted)] hover:text-[var(--st-text)] hover:bg-[var(--st-elevated)]"
          >
            <Copy className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onToggleStar}
            aria-pressed={isStarred}
            title={isStarred ? t('mini.unstarTitle') : t('mini.starTitle')}
            aria-label={isStarred ? t('mini.unstarAria', { name: roll.name }) : t('mini.starAria', { name: roll.name })}
            className={`p-1.5 rounded-[var(--st-r-xs)] hover:bg-[var(--st-elevated)] ${
              isStarred ? 'text-[var(--st-accent)]' : 'text-[var(--st-muted)] hover:text-[var(--st-text)]'
            }`}
          >
            <Star className={`w-3.5 h-3.5 ${isStarred ? 'fill-current' : ''}`} />
          </button>
        </div>
      </div>
    </article>
  );
}
