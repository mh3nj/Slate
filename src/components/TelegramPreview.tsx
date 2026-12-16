/**
 * Crisp, interactive Mobile and Desktop Telegram live preview frames.
 * Supports 4 chat scenarios, click-to-inspect semantic highlighting,
 * color-blindness simulation filters, and live message typing.
 */

import {
  Check,
  CheckCheck,
  ChevronLeft,
  FileText,
  Menu,
  Mic,
  MoreVertical,
  Paperclip,
  PhoneIncoming,
  Pin,
  Play,
  Search,
  SendHorizontal,
  Smile,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { isDarkColor } from '../lib/color';
import { type TranslationKey, useI18n } from '../lib/i18n';
import type {
  ColorBlindMode,
  Palette,
  PreviewScenario,
  PreviewViewMode,
  Wallpaper,
} from '../lib/types';
import { WallpaperBackdrop } from './WallpaperBackdrop';

interface TelegramPreviewProps {
  palette: Palette;
  wallpaper: Wallpaper;
  themeName: string;
  viewMode: PreviewViewMode;
  scenario: PreviewScenario;
  zoom: number;
  inspectMode: boolean;
  colorBlind: ColorBlindMode;
  showOriginalWallpaper?: boolean;
  onInspectKey?: (semanticKey: string) => void;
}

const WAVE_BARS = [5, 11, 8, 16, 10, 18, 12, 6, 15, 11, 14, 9, 12, 6, 10, 8, 5, 9, 13, 7, 11, 6];

interface CustomMsg {
  id: string;
  text: string;
  time: string;
}

function ColorBlindDefs() {
  return (
    <svg width="0" height="0" className="absolute pointer-events-none" aria-hidden="true">
      <defs>
        <filter id="cb-protanopia">
          <feColorMatrix
            type="matrix"
            values="0.567 0.433 0 0 0  0.558 0.442 0 0 0  0 0.242 0.758 0 0  0 0 0 1 0"
          />
        </filter>
        <filter id="cb-deuteranopia">
          <feColorMatrix
            type="matrix"
            values="0.625 0.375 0 0 0  0.7 0.3 0 0 0  0 0.3 0.7 0 0  0 0 0 1 0"
          />
        </filter>
        <filter id="cb-tritanopia">
          <feColorMatrix
            type="matrix"
            values="0.95 0.05 0 0 0  0 0.433 0.567 0 0  0 0.475 0.525 0 0  0 0 0 1 0"
          />
        </filter>
        <filter id="cb-achromatopsia">
          <feColorMatrix
            type="matrix"
            values="0.299 0.587 0.114 0 0  0.299 0.587 0.114 0 0  0.299 0.587 0.114 0 0  0 0 0 1 0"
          />
        </filter>
      </defs>
    </svg>
  );
}

function ChatFeed({
  palette: p,
  scenario,
  compact,
  customMessages,
}: {
  palette: Palette;
  scenario: PreviewScenario;
  compact: boolean;
  customMessages: CustomMsg[];
}) {
  const { t } = useI18n();
  const [pollChoice, setPollChoice] = useState<number | null>(0);
  const feedRef = useRef<HTMLDivElement>(null);
  const bubbleMax = compact ? 'max-w-[84%]' : 'max-w-[74%]';
  const textSz = compact ? 'text-[12px] leading-[1.38]' : 'text-[13px] leading-[1.42]';

  useEffect(() => {
    if (customMessages.length > 0 && feedRef.current) {
      feedRef.current.scrollTop = feedRef.current.scrollHeight;
    }
  }, [customMessages.length]);

  if (scenario === 'empty') {
    return (
      <div className="relative z-10 flex-1 flex flex-col items-center justify-center p-6 text-center">
        <div
          data-inspect-key="serviceBg"
          className="px-4 py-3 rounded-2xl max-w-[220px]"
          style={{ backgroundColor: p.serviceBg, color: p.serviceText }}
        >
          <div className="font-display font-semibold text-xs mb-1">{t('tg.emptyTitle')}</div>
          <div className="text-[11px] opacity-85">{t('tg.emptyDesc')}</div>
        </div>
      </div>
    );
  }

  return (
    <div ref={feedRef} className="relative z-10 flex-1 overflow-y-auto thin-scroll px-3 py-2.5 space-y-2">
      {/* Date badge */}
      <div className="flex justify-center">
        <span
          data-inspect-key="serviceBg"
          className="px-2.5 py-0.5 rounded-full text-[10.5px] font-medium"
          style={{ backgroundColor: p.serviceBg, color: p.serviceText }}
        >
          {t('tg.today')}
        </span>
      </div>

      {scenario === 'chat' && (
        <>
          {/* Incoming */}
          <div className="flex justify-start">
            <div
              data-inspect-key="bubbleInBg"
              className={`${bubbleMax} rounded-2xl rounded-es-sm px-3 py-2 shadow-sm`}
              style={{ backgroundColor: p.bubbleInBg, color: p.bubbleInText }}
            >
              <p data-inspect-key="bubbleInText" className={textSz}>
                {t('tg.msgIn1')}
              </p>
              <div className="mt-1 flex justify-end">
                <span
                  data-inspect-key="bubbleInTime"
                  className="font-mono-num text-[9.5px]"
                  style={{ color: p.bubbleInTime }}
                >
                  11:40
                </span>
              </div>
            </div>
          </div>

          {/* Outgoing with reply */}
          <div className="flex justify-end">
            <div
              data-inspect-key="bubbleOutBg"
              className={`${bubbleMax} rounded-2xl rounded-ee-sm px-3 py-2 shadow-sm`}
              style={{ backgroundColor: p.bubbleOutBg, color: p.bubbleOutText }}
            >
              <div
                data-inspect-key="bubbleOutReplyBar"
                className="mb-1.5 ps-2 rounded-e py-0.5"
                style={{
                  borderInlineStart: `2.5px solid ${p.bubbleOutReplyBar || p.accentPrimary}`,
                  backgroundColor: p.forwardBgOut || 'rgba(255,255,255,0.06)',
                }}
              >
                <div
                  className="text-[10.5px] font-semibold leading-tight"
                  style={{ color: p.bubbleOutLink || p.accentPrimary }}
                >
                  {t('tg.nameNora')}
                </div>
                <div
                  className="text-[10.5px] truncate opacity-85"
                  style={{ color: p.bubbleOutText }}
                >
                  {t('tg.replySnippet')}
                </div>
              </div>
              <p data-inspect-key="bubbleOutText" className={textSz}>
                {t('tg.msgOut1')}
              </p>
              <div className="mt-1 flex items-center justify-end gap-1">
                <span
                  data-inspect-key="bubbleOutTime"
                  className="font-mono-num text-[9.5px]"
                  style={{ color: p.bubbleOutTime }}
                >
                  11:41
                </span>
                <CheckCheck
                  data-inspect-key="bubbleOutCheckRead"
                  className="w-3.5 h-3.5"
                  style={{ color: p.bubbleOutCheckRead || p.accentPrimary }}
                />
              </div>
            </div>
          </div>

          {/* Voice message */}
          <div className="flex justify-start">
            <div
              data-inspect-key="bubbleInBg"
              className={`${bubbleMax} rounded-2xl rounded-es-sm px-2.5 py-2 shadow-sm flex items-center gap-2.5`}
              style={{ backgroundColor: p.bubbleInBg }}
            >
              <span
                data-inspect-key="mediaPlayBgIn"
                className="w-8 h-8 rounded-full flex items-center justify-center shrink-0"
                style={{ backgroundColor: p.mediaPlayBgIn || p.accentPrimary, color: p.mediaPlayIconIn || p.textOnAccent }}
              >
                <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
              </span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-[2px] h-5">
                  {WAVE_BARS.map((h, i) => (
                    <span
                      key={i}
                      className="w-[2.5px] rounded-full"
                      style={{
                        height: `${h}px`,
                        backgroundColor:
                          i < 9
                            ? p.mediaWaveActiveIn || p.accentPrimary
                            : p.mediaWaveIn || p.textTertiary,
                      }}
                    />
                  ))}
                </div>
                <div className="mt-0.5 flex items-center justify-between text-[9.5px] font-mono-num" style={{ color: p.bubbleInTime }}>
                  <span>0:14</span>
                  <span>11:42</span>
                </div>
              </div>
            </div>
          </div>

          {/* Outgoing link */}
          <div className="flex justify-end">
            <div
              data-inspect-key="bubbleOutBg"
              className={`${bubbleMax} rounded-2xl rounded-ee-sm px-3 py-2 shadow-sm`}
              style={{ backgroundColor: p.bubbleOutBg, color: p.bubbleOutText }}
            >
              <p className={textSz}>
                {t('tg.msgOut2Prefix')}{' '}
                <span
                  dir="ltr"
                  data-inspect-key="bubbleOutLink"
                  className="inline-block underline decoration-1 underline-offset-2"
                  style={{ color: p.bubbleOutLink || p.accentPrimary }}
                >
                  slate-v3.tdesktop-theme
                </span>
              </p>
              <div className="mt-1 flex items-center justify-end gap-1">
                <span className="font-mono-num text-[9.5px]" style={{ color: p.bubbleOutTime }}>
                  11:42
                </span>
                <CheckCheck className="w-3.5 h-3.5" style={{ color: p.bubbleOutCheckRead || p.accentPrimary }} />
              </div>
            </div>
          </div>

          {/* Incoming document */}
          <div className="flex justify-start">
            <div
              data-inspect-key="bubbleInBg"
              className={`${bubbleMax} rounded-2xl rounded-es-sm px-2.5 py-2 shadow-sm flex items-center gap-2.5`}
              style={{ backgroundColor: p.bubbleInBg }}
            >
              <span
                data-inspect-key="fileIconBgIn"
                className="w-9 h-9 rounded-full flex items-center justify-center shrink-0"
                style={{ backgroundColor: p.fileIconBgIn || p.accentPrimary, color: p.textOnAccent }}
              >
                <FileText className="w-4 h-4" />
              </span>
              <div className="min-w-0 text-start">
                <div
                  data-inspect-key="fileNameIn"
                  className="text-[11.5px] font-medium truncate"
                  style={{ color: p.fileNameIn || p.bubbleInText }}
                >
                  <span dir="ltr" className="inline-block">theme-v3-final.attheme</span>
                </div>
                <div className="text-[10px] font-mono-num" style={{ color: p.bubbleInTime }}>
                  <span dir="ltr" className="inline-block">14.2 KB · 11:43</span>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {scenario === 'group' && (
        <>
          <div className="flex items-end gap-1.5">
            <span
              data-inspect-key="peerColor2"
              className="w-6 h-6 rounded-full flex items-center justify-center text-[9.5px] font-bold text-white shrink-0"
              style={{ backgroundColor: p.peerColor2 }}
            >
              MK
            </span>
            <div
              data-inspect-key="bubbleInBg"
              className={`${bubbleMax} rounded-2xl rounded-es-sm px-3 py-2 shadow-sm`}
              style={{ backgroundColor: p.bubbleInBg }}
            >
              <div className="flex items-center justify-between gap-3 mb-0.5">
                <span className="text-[11px] font-semibold" style={{ color: p.peerName2 || p.peerColor2 }}>
                  {t('tg.nameMarcus')}
                </span>
                <span className="text-[9.5px]" style={{ color: p.adminBadgeText || p.accentPrimary }}>
                  {t('tg.owner')}
                </span>
              </div>
              <p className={textSz} style={{ color: p.bubbleInText }}>
                {t('tg.pollQuestion')}
              </p>
              <div className="mt-2 space-y-1.5">
                {([t('tg.pollOpt1'), t('tg.pollOpt2'), t('tg.pollOpt3')]).map((opt, idx) => {
                  const pct = idx === 0 ? 54 : idx === 1 ? 32 : 14;
                  const active = pollChoice === idx;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setPollChoice(idx)}
                      className="w-full text-start"
                    >
                      <div className="flex items-center justify-between text-[11px]" style={{ color: p.bubbleInText }}>
                        <span className="flex items-center gap-1.5">
                          <span
                            className="w-3 h-3 rounded-full border flex items-center justify-center"
                            style={{
                              borderColor: active ? p.accentPrimary : p.bubbleInTime,
                              backgroundColor: active ? p.accentPrimary : 'transparent',
                            }}
                          >
                            {active && <Check className="w-2 h-2" style={{ color: p.textOnAccent }} />}
                          </span>
                          {opt}
                        </span>
                        <span className="font-mono-num text-[10px]" style={{ color: p.bubbleInTime }}>
                          {pct}%
                        </span>
                      </div>
                      <div className="mt-1 h-1 rounded-full overflow-hidden" style={{ backgroundColor: p.divider }}>
                        <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: p.accentPrimary }} />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Unread divider */}
          <div
            data-inspect-key="unreadDividerBg"
            className="text-center py-1 rounded text-[10.5px] font-medium"
            style={{ backgroundColor: p.unreadDividerBg, color: p.unreadDividerText }}
          >
            {t('tg.unread')}
          </div>

          <div className="flex items-end gap-1.5">
            <span
              data-inspect-key="peerColor5"
              className="w-6 h-6 rounded-full flex items-center justify-center text-[9.5px] font-bold text-white shrink-0"
              style={{ backgroundColor: p.peerColor5 }}
            >
              SR
            </span>
            <div
              data-inspect-key="bubbleInBg"
              className={`${bubbleMax} rounded-2xl rounded-es-sm px-3 py-2 shadow-sm`}
              style={{ backgroundColor: p.bubbleInBg }}
            >
              <div className="text-[10px] mb-0.5" style={{ color: p.forwardedNameIn || p.accentPrimary }}>
                {t('tg.forwardedFrom')} <span className="font-semibold">{t('tg.designNotes')}</span>
              </div>
              <p className={textSz} style={{ color: p.bubbleInText }}>
                {t('tg.groupMsg2')}
              </p>
              <div className="mt-1 flex justify-end text-[9.5px] font-mono-num" style={{ color: p.bubbleInTime }}>
                12:04
              </div>
            </div>
          </div>
        </>
      )}

      {scenario === 'media' && (
        <>
          {/* Link preview */}
          <div className="flex justify-start">
            <div
              data-inspect-key="bubbleInBg"
              className={`${bubbleMax} rounded-2xl rounded-es-sm px-3 py-2 shadow-sm`}
              style={{ backgroundColor: p.bubbleInBg }}
            >
              <p className={textSz} style={{ color: p.bubbleInText }}>
                {t('tg.mediaPrefix')}{' '}
                <span dir="ltr" className="inline-block underline" style={{ color: p.bubbleInLink || p.accentPrimary }}>
                  core.telegram.org/themes
                </span>
              </p>
              <div
                data-inspect-key="linkPreviewBarIn"
                className="mt-1.5 ps-2 py-0.5 rounded-e"
                style={{
                  borderInlineStart: `2.5px solid ${p.linkPreviewBarIn || p.accentPrimary}`,
                  backgroundColor: p.linkPreviewBgIn || 'rgba(128,128,128,0.08)',
                }}
              >
                <div className="text-[10.5px] font-semibold" style={{ color: p.bubbleInLink || p.accentPrimary }}>
                  {t('tg.linkTitle')}
                </div>
                <div className="text-[10.5px] opacity-85" style={{ color: p.bubbleInText }}>
                  {t('tg.linkDesc')}
                </div>
              </div>
              <div className="mt-1 text-end text-[9.5px] font-mono-num" style={{ color: p.bubbleInTime }}>
                14:12
              </div>
            </div>
          </div>

          {/* Code block */}
          <div className="flex justify-end">
            <div
              data-inspect-key="bubbleOutBg"
              className={`${bubbleMax} rounded-2xl rounded-ee-sm px-3 py-2 shadow-sm`}
              style={{ backgroundColor: p.bubbleOutBg, color: p.bubbleOutText }}
            >
              <pre
                dir="ltr"
                className="font-mono-num text-[10.5px] leading-relaxed p-2 rounded-lg overflow-x-auto text-left"
                style={{ backgroundColor: 'rgba(0,0,0,0.2)', color: p.bubbleOutText }}
              >
                {`windowBg: ${p.bgPrimary};\nactiveButtonBg: ${p.accentPrimary};`}
              </pre>
              <div className="mt-1 flex items-center justify-end gap-1 text-[9.5px] font-mono-num" style={{ color: p.bubbleOutTime }}>
                <span>14:14</span>
                <CheckCheck className="w-3.5 h-3.5" style={{ color: p.bubbleOutCheckRead || p.accentPrimary }} />
              </div>
            </div>
          </div>

          {/* Call bubble */}
          <div className="flex justify-start">
            <div
              data-inspect-key="bubbleInBg"
              className="rounded-2xl rounded-es-sm px-3 py-2 shadow-sm flex items-center gap-2.5"
              style={{ backgroundColor: p.bubbleInBg }}
            >
              <PhoneIncoming
                data-inspect-key="callIconIn"
                className="w-4 h-4 shrink-0"
                style={{ color: p.callIconIn || p.textPositive }}
              />
              <div>
                <div className="text-[11.5px] font-semibold" style={{ color: p.bubbleInText }}>
                  {t('tg.incomingCall')}
                </div>
                <div className="text-[10px] font-mono-num" style={{ color: p.bubbleInTime }}>
                  {t('tg.callMeta')}
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* User-typed live test messages */}
      {customMessages.map((msg) => (
        <div key={msg.id} className="flex justify-end">
          <div
            data-inspect-key="bubbleOutBg"
            className={`${bubbleMax} rounded-2xl rounded-ee-sm px-3 py-2 shadow-sm`}
            style={{ backgroundColor: p.bubbleOutBg, color: p.bubbleOutText }}
          >
            <p className={textSz}>{msg.text}</p>
            <div className="mt-1 flex items-center justify-end gap-1 text-[9.5px] font-mono-num" style={{ color: p.bubbleOutTime }}>
              <span>{msg.time}</span>
              <Check className="w-3 h-3" style={{ color: p.bubbleOutCheckSent || p.bubbleOutTime }} />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

interface ChatItemDef {
  id: string;
  initials: string;
  nameKey: TranslationKey;
  msgKey?: TranslationKey;
  msgLiteral?: string;
  timeKey?: TranslationKey;
  timeLiteral?: string;
  unread: number;
  peer: string;
  statusKey: TranslationKey;
  isOnline?: boolean;
  typing?: boolean;
  muted?: boolean;
  draft?: boolean;
}

const CHAT_LIST: ChatItemDef[] = [
  { id: 'nora', initials: 'NC', nameKey: 'tg.nameNora', msgLiteral: 'theme-v3-final.attheme', timeLiteral: '11:43', unread: 3, peer: 'peerColor4', statusKey: 'tg.online', isOnline: true },
  { id: 'crew', initials: 'DC', nameKey: 'tg.groupName', msgKey: 'tg.chatCrewMsg', timeLiteral: '10:15', unread: 0, peer: 'peerColor2', statusKey: 'tg.groupStatus' },
  { id: 'yusuf', initials: 'YK', nameKey: 'tg.nameYusuf', msgKey: 'tg.typing', timeLiteral: '09:58', unread: 0, peer: 'peerColor3', statusKey: 'tg.typing', typing: true },
  { id: 'ari', initials: 'AO', nameKey: 'tg.nameAri', msgKey: 'tg.chatAriMsg', timeKey: 'tg.dayTue', unread: 12, muted: true, peer: 'peerColor5', statusKey: 'tg.chatAriStatus', draft: true },
  { id: 'saved', initials: 'SM', nameKey: 'tg.chatSavedName', msgLiteral: 'palette-notes.json', timeKey: 'tg.dayMon', unread: 0, peer: 'peerColor8', statusKey: 'tg.chatSavedStatus' },
  { id: 'sara', initials: 'SR', nameKey: 'tg.nameSara', msgKey: 'tg.chatSaraMsg', timeKey: 'tg.daySun', unread: 0, peer: 'peerColor6', statusKey: 'tg.chatSaraStatus' },
];

export function TelegramPreview({
  palette: p,
  wallpaper,
  themeName,
  viewMode,
  scenario,
  zoom,
  inspectMode,
  colorBlind,
  showOriginalWallpaper = false,
  onInspectKey,
}: TelegramPreviewProps) {
  const { t } = useI18n();
  const [activeChatId, setActiveChatId] = useState('nora');
  const [pinVisible, setPinVisible] = useState(true);
  const [draftMsg, setDraftMsg] = useState('');
  const [customMessages, setCustomMessages] = useState<CustomMsg[]>([]);
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);

  const activeChat = CHAT_LIST.find((c) => c.id === activeChatId) || CHAT_LIST[0];
  const headerDark = isDarkColor(p.headerBg || '#17212B');

  const handleStageClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!inspectMode || !onInspectKey) return;
    const target = (e.target as HTMLElement).closest<HTMLElement>('[data-inspect-key]');
    if (!target) return;
    const key = target.getAttribute('data-inspect-key');
    if (key) {
      e.preventDefault();
      e.stopPropagation();
      onInspectKey(key);
    }
  };

  const handleStageMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!inspectMode) {
      if (hoveredKey) setHoveredKey(null);
      return;
    }
    const target = (e.target as HTMLElement).closest<HTMLElement>('[data-inspect-key]');
    setHoveredKey(target?.getAttribute('data-inspect-key') || null);
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draftMsg.trim();
    if (!trimmed) return;
    const now = new Date();
    const time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    setCustomMessages((prev) => [...prev.slice(-10), { id: `${Date.now()}`, text: trimmed, time }]);
    setDraftMsg('');
  };

  const filterStyle = colorBlind !== 'none' ? { filter: `url(#cb-${colorBlind})` } : undefined;
  const scaleFactor = zoom / 100;

  return (
    <div
      className={`relative z-10 w-full h-full flex justify-center p-3 sm:p-5 overflow-auto thin-scroll ${
        inspectMode ? 'inspect-mode' : ''
      }`}
      onClick={handleStageClick}
      onMouseMove={handleStageMove}
      onMouseLeave={() => setHoveredKey(null)}
    >
      <ColorBlindDefs />

      {inspectMode && hoveredKey && (
        <div className="pointer-events-none fixed bottom-16 end-4 z-40 px-3 py-1.5 rounded-[var(--st-r-sm)] border border-[var(--st-border)] bg-[var(--st-surface)] text-xs shadow-lg font-mono-num">
          {t('tg.inspectPrompt')}{' '}
          <span dir="ltr" className="inline-block" style={{ color: 'var(--st-accent)' }}>
            {hoveredKey}
          </span>
        </div>
      )}

      <div
        data-testid="telegram-preview-frames"
        className="flex items-center justify-center gap-6 my-auto origin-top transition-transform duration-150"
        style={{
          ...filterStyle,
          zoom: scaleFactor !== 1 ? scaleFactor : undefined,
        }}
      >
        {/* Mobile Frame */}
        {(viewMode === 'both' || viewMode === 'mobile') && (
          <div
            aria-label={t('tg.mobileAria')}
            className="w-[300px] h-[610px] rounded-[42px] p-[9px] bg-[#111318] border border-white/10 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.65)] shrink-0 select-none"
          >
            <div
              className="w-full h-full rounded-[34px] overflow-hidden flex flex-col"
              style={{ backgroundColor: p.bgPrimary, color: p.textPrimary }}
            >
              {/* Status bar + Dynamic Island safe area */}
              <div
                dir="ltr"
                data-inspect-key="headerBg"
                className="relative px-5 pt-2.5 pb-1.5 flex items-center justify-between text-[10.5px] font-semibold font-mono-num"
                style={{
                  backgroundColor: p.headerBg,
                  color: headerDark ? '#F1F4F8' : '#15181E',
                }}
              >
                <span>9:41</span>
                <span className="w-[78px] h-[20px] rounded-full bg-[#050608] block" aria-hidden="true" />
                <span className="flex items-center gap-1 text-[9.5px]">5G · 100</span>
              </div>

              {/* Chat header */}
              <div
                data-inspect-key="headerBg"
                className="px-2.5 py-2 flex items-center gap-2 border-b"
                style={{ backgroundColor: p.headerBg, borderColor: p.divider }}
              >
                <ChevronLeft className="w-5 h-5 shrink-0 rtl:rotate-180" style={{ color: p.headerIcon || p.headerText }} />
                <span
                  data-inspect-key={activeChat.peer}
                  className="w-8 h-8 rounded-full flex items-center justify-center text-[11px] font-bold text-white shrink-0"
                  style={{ backgroundColor: p[activeChat.peer] || p.accentPrimary }}
                >
                  {activeChat.initials}
                </span>
                <div className="min-w-0 flex-1">
                  <div
                    data-inspect-key="headerText"
                    className="font-display text-[12.5px] font-semibold leading-tight truncate"
                    style={{ color: p.headerText }}
                  >
                    {scenario === 'group' ? t('tg.groupName') : t(activeChat.nameKey)}
                  </div>
                  <div
                    data-inspect-key="onlineDot"
                    className="text-[10.5px] leading-tight truncate"
                    style={{ color: scenario !== 'group' && activeChat.isOnline ? p.onlineDot : p.headerSubtext }}
                  >
                    {scenario === 'group' ? t('tg.groupStatus') : t(activeChat.statusKey)}
                  </div>
                </div>
                <Search className="w-4 h-4 shrink-0" style={{ color: p.headerIcon || p.headerSubtext }} />
                <MoreVertical className="w-4 h-4 shrink-0" style={{ color: p.headerIcon || p.headerSubtext }} />
              </div>

              {/* Pinned bar */}
              {pinVisible && scenario !== 'empty' && (
                <div
                  data-inspect-key="pinnedBarBg"
                  className="px-3 py-1.5 flex items-center gap-2 border-b text-[10.5px]"
                  style={{ backgroundColor: p.pinnedBarBg || p.headerBg, borderColor: p.divider }}
                >
                  <Pin className="w-3 h-3 shrink-0" style={{ color: p.accentPrimary }} />
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold leading-tight truncate" style={{ color: p.pinnedBarTitle || p.accentPrimary }}>
                      {t('tg.pinnedMessage')}
                    </div>
                    <div className="truncate opacity-80 leading-tight" style={{ color: p.pinnedBarMessage || p.textSecondary }}>
                      {t('tg.pinnedBody')}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPinVisible(false)}
                    aria-label={t('tg.dismissPinAria')}
                    className="p-0.5 opacity-60 hover:opacity-100"
                    style={{ color: p.headerIcon || p.textSecondary }}
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              )}

              {/* Chat body with wallpaper */}
              <div
                data-inspect-key="bgPrimary"
                className="relative flex-1 flex flex-col min-h-0 overflow-hidden"
                style={{ backgroundColor: p.bgPrimary }}
              >
                <WallpaperBackdrop
                  wallpaper={wallpaper}
                  palette={p}
                  showOriginal={showOriginalWallpaper}
                />
                <ChatFeed
                  palette={p}
                  scenario={scenario}
                  compact
                  customMessages={customMessages}
                />
              </div>

              {/* Compose bar */}
              <form
                onSubmit={handleSend}
                data-inspect-key="inputBg"
                className="px-2.5 pt-2 pb-3.5 flex items-center gap-2 border-t"
                style={{ backgroundColor: p.inputBg, borderColor: p.divider }}
              >
                <div
                  className="flex-1 flex items-center gap-1.5 px-2.5 py-1.5 rounded-full min-w-0"
                  style={{ backgroundColor: p.bgElevated }}
                >
                  <Smile className="w-4 h-4 shrink-0" style={{ color: p.inputPlaceholder || p.textSecondary }} />
                  <input
                    type="text"
                    value={draftMsg}
                    onChange={(e) => setDraftMsg(e.target.value)}
                    placeholder={t('tg.messagePlaceholder')}
                    aria-label={t('tg.testMobileAria')}
                    className="bg-transparent border-0 outline-none text-[12px] w-full min-w-0"
                    style={{ color: p.inputText }}
                  />
                  <Paperclip className="w-3.5 h-3.5 shrink-0" style={{ color: p.inputPlaceholder || p.textSecondary }} />
                </div>
                <button
                  type="submit"
                  data-inspect-key="accentPrimary"
                  aria-label={t('tg.sendAria')}
                  className="w-8 h-8 rounded-full flex items-center justify-center shrink-0"
                  style={{ backgroundColor: p.accentPrimary, color: p.textOnAccent }}
                >
                  {draftMsg.trim() ? <SendHorizontal className="w-3.5 h-3.5 rtl:rotate-180" /> : <Mic className="w-3.5 h-3.5" />}
                </button>
              </form>
            </div>
          </div>
        )}

        {/* Desktop Frame */}
        {(viewMode === 'both' || viewMode === 'desktop') && (
          <div
            aria-label={t('tg.desktopAria')}
            className="w-[620px] xl:w-[680px] h-[540px] rounded-[14px] overflow-hidden flex flex-col border shadow-[0_24px_60px_-20px_rgba(0,0,0,0.55)] shrink-0 select-none"
            style={{ backgroundColor: p.bgPrimary, borderColor: p.divider, color: p.textPrimary }}
          >
            {/* Window title bar */}
            <div
              data-inspect-key="headerBg"
              className="h-8 px-3 flex items-center gap-2 border-b shrink-0"
              style={{ backgroundColor: p.headerBg, borderColor: p.divider }}
            >
              <span className="w-2.5 h-2.5 rounded-full bg-[#FF5F57]" aria-hidden="true" />
              <span className="w-2.5 h-2.5 rounded-full bg-[#FEBC2E]" aria-hidden="true" />
              <span className="w-2.5 h-2.5 rounded-full bg-[#28C840]" aria-hidden="true" />
              <span className="ms-2 text-[11px] font-medium truncate" style={{ color: p.headerSubtext }}>
                Telegram · {themeName}
              </span>
            </div>

            <div className="flex-1 flex min-h-0">
              {/* Dialogs sidebar */}
              <div
                data-inspect-key="listBg"
                className="w-[232px] border-e flex flex-col min-h-0 shrink-0"
                style={{ backgroundColor: p.listBg, borderColor: p.divider }}
              >
                <div className="p-2.5 flex items-center gap-2">
                  <Menu className="w-4 h-4 shrink-0" style={{ color: p.headerIcon || p.textSecondary }} />
                  <div
                    className="flex-1 flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11.5px]"
                    style={{ backgroundColor: p.bgElevated, color: p.inputPlaceholder }}
                  >
                    <Search className="w-3.5 h-3.5 shrink-0" />
                    <span>{t('tg.search')}</span>
                  </div>
                </div>
                <div className="flex-1 overflow-y-auto thin-scroll px-1.5 pb-2 space-y-0.5">
                  {CHAT_LIST.map((chat) => {
                    const active = chat.id === activeChatId;
                    return (
                      <button
                        key={chat.id}
                        type="button"
                        data-inspect-key={active ? 'listBgActive' : 'listBg'}
                        onClick={() => setActiveChatId(chat.id)}
                        className="w-full px-2 py-2 rounded-[10px] flex items-center gap-2.5 text-start transition-colors"
                        style={{ backgroundColor: active ? p.listBgActive : 'transparent' }}
                      >
                        <span
                          data-inspect-key={chat.peer}
                          className="w-9 h-9 rounded-full flex items-center justify-center text-[11px] font-bold text-white shrink-0"
                          style={{ backgroundColor: p[chat.peer] || p.accentPrimary }}
                        >
                          {chat.initials}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1">
                            <span
                              data-inspect-key={active ? 'listNameActive' : 'listName'}
                              className="text-[12px] font-semibold truncate"
                              style={{ color: active ? p.listNameActive : p.listName }}
                            >
                              {t(chat.nameKey)}
                            </span>
                            <span
                              className="font-mono-num text-[9.5px] shrink-0"
                              style={{ color: active ? p.listDateActive : p.listDate }}
                            >
                              {chat.timeKey ? t(chat.timeKey) : chat.timeLiteral}
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-1.5 mt-0.5">
                            <span
                              className="text-[11px] truncate"
                              style={{
                                color: active
                                  ? p.listMessageActive
                                  : chat.typing
                                    ? p.accentPrimary
                                    : p.listMessage,
                              }}
                            >
                              {chat.draft && (
                                <span style={{ color: active ? p.listMessageActive : p.draftLabel || p.textDestructive }}>
                                  {t('tg.draft')}{' '}
                                </span>
                              )}
                              {chat.msgKey ? (
                                t(chat.msgKey)
                              ) : (
                                <span dir="ltr" className="inline-block">
                                  {chat.msgLiteral}
                                </span>
                              )}
                            </span>
                            {chat.unread > 0 && (
                              <span
                                data-inspect-key={chat.muted ? 'listUnreadMutedBg' : 'listUnreadBg'}
                                className="px-1.5 py-[1px] rounded-full text-[9.5px] font-semibold font-mono-num shrink-0"
                                style={{
                                  backgroundColor: chat.muted ? p.listUnreadMutedBg : p.listUnreadBg,
                                  color: p.listUnreadText,
                                }}
                              >
                                {chat.unread}
                              </span>
                            )}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Active desktop chat pane */}
              <div className="flex-1 flex flex-col min-w-0 min-h-0">
                <div
                  data-inspect-key="headerBg"
                  className="px-4 py-2.5 flex items-center justify-between border-b shrink-0"
                  style={{ backgroundColor: p.headerBg, borderColor: p.divider }}
                >
                  <div className="min-w-0">
                    <div
                      data-inspect-key="headerText"
                      className="font-display text-[13px] font-semibold leading-tight truncate"
                      style={{ color: p.headerText }}
                    >
                      {scenario === 'group' ? t('tg.groupName') : t(activeChat.nameKey)}
                    </div>
                    <div
                      className="text-[11px] leading-tight truncate"
                      style={{ color: scenario !== 'group' && activeChat.isOnline ? p.onlineDot : p.headerSubtext }}
                    >
                      {scenario === 'group' ? t('tg.groupStatus') : t(activeChat.statusKey)}
                    </div>
                  </div>
                  <div className="flex items-center gap-3" style={{ color: p.headerIcon || p.headerSubtext }}>
                    <Search className="w-4 h-4" />
                    <MoreVertical className="w-4 h-4" />
                  </div>
                </div>

                {pinVisible && scenario !== 'empty' && (
                  <div
                    data-inspect-key="pinnedBarBg"
                    className="px-4 py-1.5 flex items-center gap-2 border-b text-[11px] shrink-0"
                    style={{ backgroundColor: p.pinnedBarBg || p.headerBg, borderColor: p.divider }}
                  >
                    <Pin className="w-3 h-3 shrink-0" style={{ color: p.accentPrimary }} />
                    <span className="font-semibold" style={{ color: p.pinnedBarTitle || p.accentPrimary }}>
                      {t('tg.pinnedShort')}
                    </span>
                    <span className="truncate opacity-85" style={{ color: p.pinnedBarMessage || p.textSecondary }}>
                      {t('tg.pinnedBody')}
                    </span>
                  </div>
                )}

                <div
                  data-inspect-key="bgPrimary"
                  className="relative flex-1 flex flex-col min-h-0 overflow-hidden"
                  style={{ backgroundColor: p.bgPrimary }}
                >
                  <WallpaperBackdrop
                    wallpaper={wallpaper}
                    palette={p}
                    showOriginal={showOriginalWallpaper}
                  />
                  <ChatFeed
                    palette={p}
                    scenario={scenario}
                    compact={false}
                    customMessages={customMessages}
                  />
                </div>

                <form
                  onSubmit={handleSend}
                  data-inspect-key="inputBg"
                  className="px-3 py-2 flex items-center gap-2.5 border-t shrink-0"
                  style={{ backgroundColor: p.inputBg, borderColor: p.divider }}
                >
                  <Paperclip className="w-4 h-4 shrink-0" style={{ color: p.inputPlaceholder || p.textSecondary }} />
                  <input
                    type="text"
                    value={draftMsg}
                    onChange={(e) => setDraftMsg(e.target.value)}
                    placeholder={t('tg.writePlaceholder')}
                    aria-label={t('tg.testDesktopAria')}
                    className="bg-transparent border-0 outline-none text-[12.5px] flex-1 min-w-0 py-1"
                    style={{ color: p.inputText }}
                  />
                  <Smile className="w-4 h-4 shrink-0" style={{ color: p.inputPlaceholder || p.textSecondary }} />
                  <button
                    type="submit"
                    data-inspect-key="accentPrimary"
                    aria-label={t('tg.sendDesktopAria')}
                    className="w-8 h-8 rounded-full flex items-center justify-center shrink-0"
                    style={{ backgroundColor: p.accentPrimary, color: p.textOnAccent }}
                  >
                    <SendHorizontal className="w-3.5 h-3.5 rtl:rotate-180" />
                  </button>
                </form>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
