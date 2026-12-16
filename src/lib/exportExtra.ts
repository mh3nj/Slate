/**
 * Slate — extended importers & exporters (Telegram iOS .tgios-theme, .tdesktop-theme parser,
 * VS Code JSON importer, CSS variables, and palette JSON).
 */

import { isDarkColor, isValidHex, mix, normalizeHex, pickReadableText, stripAlphaHex, ensureContrast } from './color';
import { DEFAULT_MASTERS } from './masters';
import type { HexColor, Masters, Palette, StudioTheme } from './types';

const hexNoHash = (hex: string): string => stripAlphaHex(hex).replace('#', '').toLowerCase();

/** Export a Telegram iOS `.tgios-theme` YAML-like descriptor. */
export function exportTgiosThemeText(palette: Palette, name: string): string {
  const dark = isDarkColor(palette.bgPrimary || '#0E1621');
  const safeName = (name || 'Slate Theme').replace(/["\n\r]/g, '');
  return [
    `name: "${safeName}"`,
    `basedOn: ${dark ? 'night' : 'day'}`,
    `dark: ${dark}`,
    'intro:',
    `  statusBar: ${dark ? 'white' : 'black'}`,
    `  primaryText: ${hexNoHash(palette.textPrimary)}`,
    `  accentText: ${hexNoHash(palette.accentPrimary)}`,
    `  disabledText: ${hexNoHash(palette.textTertiary)}`,
    `  startButton: ${hexNoHash(palette.accentPrimary)}`,
    `  dot: ${hexNoHash(palette.textTertiary)}`,
    'root:',
    `  statusBar: ${dark ? 'white' : 'black'}`,
    `  tabBar:`,
    `    background: ${hexNoHash(palette.headerBg)}`,
    `    separator: ${hexNoHash(palette.divider)}`,
    `    icon: ${hexNoHash(palette.textSecondary)}`,
    `    selectedIcon: ${hexNoHash(palette.accentPrimary)}`,
    `    text: ${hexNoHash(palette.textSecondary)}`,
    `    selectedText: ${hexNoHash(palette.accentPrimary)}`,
    `    badgeBackground: ${hexNoHash(palette.listUnreadBg)}`,
    `    badgeText: ${hexNoHash(palette.listUnreadText)}`,
    `  navigationBar:`,
    `    button: ${hexNoHash(palette.accentPrimary)}`,
    `    primaryText: ${hexNoHash(palette.headerText)}`,
    `    secondaryText: ${hexNoHash(palette.headerSubtext)}`,
    `    background: ${hexNoHash(palette.headerBg)}`,
    `    separator: ${hexNoHash(palette.divider)}`,
    'list:',
    `  blocksBackground: ${hexNoHash(palette.bgPrimary)}`,
    `  plainBackground: ${hexNoHash(palette.listBg)}`,
    `  itemPrimaryText: ${hexNoHash(palette.listName)}`,
    `  itemSecondaryText: ${hexNoHash(palette.listMessage)}`,
    `  itemAccent: ${hexNoHash(palette.accentPrimary)}`,
    `  itemDestructive: ${hexNoHash(palette.textDestructive)}`,
    `  itemBlocksSeparator: ${hexNoHash(palette.divider)}`,
    'chatList:',
    `  background: ${hexNoHash(palette.listBg)}`,
    `  title: ${hexNoHash(palette.listName)}`,
    `  message: ${hexNoHash(palette.listMessage)}`,
    `  dateText: ${hexNoHash(palette.listDate)}`,
    `  unreadBadgeActiveBackground: ${hexNoHash(palette.listUnreadBg)}`,
    `  unreadBadgeActiveText: ${hexNoHash(palette.listUnreadText)}`,
    `  unreadBadgeInactiveBackground: ${hexNoHash(palette.listUnreadMutedBg)}`,
    `  draft: ${hexNoHash(palette.draftLabel || palette.textDestructive)}`,
    'chat:',
    `  defaultWallpaper: ${hexNoHash(palette.bgPrimary)}`,
    `  incomingBubble:`,
    `    withWallpaper:`,
    `      fill: ${hexNoHash(palette.bubbleInBg)}`,
    `    primaryText: ${hexNoHash(palette.bubbleInText)}`,
    `    secondaryText: ${hexNoHash(palette.bubbleInTime)}`,
    `    linkText: ${hexNoHash(palette.bubbleInLink)}`,
    `  outgoingBubble:`,
    `    withWallpaper:`,
    `      fill: ${hexNoHash(palette.bubbleOutBg)}`,
    `    primaryText: ${hexNoHash(palette.bubbleOutText)}`,
    `    secondaryText: ${hexNoHash(palette.bubbleOutTime)}`,
    `    linkText: ${hexNoHash(palette.bubbleOutLink)}`,
    `  inputPanel:`,
    `    panelBackground: ${hexNoHash(palette.inputBg)}`,
    `    panelSeparator: ${hexNoHash(palette.divider)}`,
    `    inputBackground: ${hexNoHash(palette.bgElevated)}`,
    `    inputText: ${hexNoHash(palette.inputText)}`,
    `    inputPlaceholder: ${hexNoHash(palette.inputPlaceholder)}`,
    `    actionControlFill: ${hexNoHash(palette.accentPrimary)}`,
    '',
  ].join('\n');
}

/** Export CSS custom properties snippet for reuse on the web. */
export function exportCssVariablesText(palette: Palette, name: string): string {
  const lines = [`/* ${name || 'Slate Theme'} — exported by Slate */`, ':root {'];
  for (const [k, v] of Object.entries(palette)) {
    const cssKey = k.replace(/([A-Z])/g, '-$1').toLowerCase();
    lines.push(`  --tg-${cssKey}: ${v};`);
  }
  lines.push('}', '');
  return lines.join('\n');
}

const TDESKTOP_TO_MASTER: Record<string, keyof Masters & string> = {
  windowBg: 'masterBg',
  dialogsBg: 'masterChatList',
  boxBg: 'masterSurface',
  topBarBg: 'masterHeader',
  titleBg: 'masterHeader',
  historyComposeAreaBg: 'masterInput',
  shadowFg: 'masterDivider',
  windowShadowFg: 'masterDivider',
  windowFg: 'masterText',
  windowSubTextFg: 'masterTextMuted',
  activeButtonBg: 'masterAccent',
  windowActiveTextFg: 'masterAccent',
  msgInBg: 'masterBubbleIn',
  msgOutBg: 'masterBubbleOut',
  contactsStatusFgOnline: 'masterOnline',
  attentionButtonFg: 'masterDestructive',
  boxTextFgGood: 'masterPositive',
  msgServiceBg: 'masterServiceBg',
  historyPeer1UserpicBg: 'masterPeer1',
  historyPeer2UserpicBg: 'masterPeer2',
  historyPeer3UserpicBg: 'masterPeer3',
  historyPeer4UserpicBg: 'masterPeer4',
  historyPeer5UserpicBg: 'masterPeer5',
  historyPeer6UserpicBg: 'masterPeer6',
  historyPeer7UserpicBg: 'masterPeer7',
  historyPeer8UserpicBg: 'masterPeer8',
};

/** Parse a `colors.tdesktop-theme` text file into master overrides (resolves variable aliases too). */
export function parseTdesktopThemeText(text: string): {
  masters: Partial<Masters>;
  rawCount: number;
} {
  const vars: Record<string, string> = {};
  const cleaned = text.replace(/\/\*[\s\S]*?\*\//g, '');
  for (const rawLine of cleaned.split(/\r?\n/)) {
    const line = rawLine.replace(/\/\/.*$/, '').trim();
    if (!line || !line.includes(':')) continue;
    const idx = line.indexOf(':');
    const key = line.slice(0, idx).trim();
    const val = line.slice(idx + 1).replace(/;\s*$/, '').trim();
    if (key && val) vars[key] = val;
  }

  const resolveColor = (val: string, depth = 0): HexColor | null => {
    if (depth > 8) return null;
    if (isValidHex(val)) return normalizeHex(val);
    if (vars[val]) return resolveColor(vars[val], depth + 1);
    return null;
  };

  const masters: Partial<Masters> = {};
  for (const [tdKey, masterKey] of Object.entries(TDESKTOP_TO_MASTER)) {
    if (!vars[tdKey]) continue;
    const resolved = resolveColor(vars[tdKey]);
    if (resolved) masters[masterKey] = stripAlphaHex(resolved);
  }
  return { masters, rawCount: Object.keys(vars).length };
}

/** Parse a VS Code theme JSON file (like mh3nj-themes) into a StudioTheme + Telegram Masters. */
export function parseVscodeThemeJson(
  jsonText: string,
  fallbackName = 'Imported Theme',
): { studioTheme: StudioTheme; masters: Masters } {
  const raw = JSON.parse(jsonText) as {
    name?: string;
    type?: string;
    colors?: Record<string, string>;
  };
  const c = raw.colors || {};
  const pick = (...keys: string[]): HexColor | '' => {
    for (const k of keys) {
      const v = c[k];
      if (v && isValidHex(v)) return stripAlphaHex(v);
    }
    return '';
  };

  const mode: 'dark' | 'light' =
    raw.type === 'light'
      ? 'light'
      : raw.type === 'dark'
        ? 'dark'
        : isDarkColor(pick('editor.background') || '#14181F')
          ? 'dark'
          : 'light';
  const dark = mode === 'dark';

  const bg = pick('editor.background') || (dark ? '#14181F' : '#F4F5F7');
  const sidebar = pick('sideBar.background', 'activityBar.background') || mix(bg, dark ? '#000000' : '#FFFFFF', 0.12);
  const surface = pick('activityBar.background', 'editorWidget.background') || mix(bg, dark ? '#FFFFFF' : '#000000', 0.04);
  const elevated = pick('dropdown.background', 'breadcrumbPicker.background') || mix(bg, dark ? '#FFFFFF' : '#000000', 0.08);
  const input = pick('input.background') || mix(bg, dark ? '#000000' : '#FFFFFF', 0.14);
  const border = pick('panel.border', 'sideBar.border', 'activityBar.border') || mix(bg, dark ? '#FFFFFF' : '#000000', 0.15);
  const text = ensureContrast(pick('editor.foreground', 'foreground') || (dark ? '#ECEFF4' : '#161A20'), bg, 5.5);
  const textMuted = ensureContrast(
    pick('activityBar.inactiveForeground', 'descriptionForeground') || mix(text, bg, 0.36),
    bg,
    4.5,
  );
  const accent = ensureContrast(
    pick('activityBar.activeBorder', 'badge.background', 'button.background', 'focusBorder') || (dark ? '#71D5BD' : '#174C42'),
    bg,
    3.2,
  );
  const accentText = pickReadableText(accent);
  const positive = ensureContrast(pick('charts.green', 'gitDecoration.addedResourceForeground') || (dark ? '#5FD094' : '#16803C'), bg, 3.4);
  const warning = ensureContrast(pick('charts.yellow', 'editorWarning.foreground') || (dark ? '#E8B858' : '#B45309'), bg, 3.4);
  const destructive = ensureContrast(pick('charts.red', 'editorError.foreground') || (dark ? '#EA6B70' : '#C81E2B'), bg, 3.4);

  const blue = pick('charts.blue', 'terminal.ansiBlue') || DEFAULT_MASTERS.masterPeer4;
  const purple = pick('charts.purple', 'terminal.ansiMagenta') || DEFAULT_MASTERS.masterPeer5;
  const orange = pick('charts.orange') || DEFAULT_MASTERS.masterPeer8;

  const masters: Masters = {
    masterBg: mix(bg, dark ? '#000000' : '#FFFFFF', dark ? 0.14 : 0.08),
    masterSurface: surface,
    masterChatList: sidebar,
    masterHeader: sidebar,
    masterInput: input,
    masterDivider: border,
    masterText: text,
    masterTextMuted: textMuted,
    masterAccent: accent,
    masterBubbleIn: dark ? mix(surface, '#FFFFFF', 0.05) : '#FFFFFF',
    masterBubbleOut: dark ? mix(accent, bg, 0.56) : mix(accent, '#FFFFFF', 0.72),
    masterOnline: positive,
    masterDestructive: destructive,
    masterPositive: positive,
    masterServiceBg: dark ? mix(bg, '#000000', 0.25) : mix(accent, bg, 0.78),
    masterPeer1: destructive,
    masterPeer2: positive,
    masterPeer3: warning,
    masterPeer4: blue,
    masterPeer5: purple,
    masterPeer6: mix(destructive, purple, 0.5),
    masterPeer7: mix(blue, positive, 0.5),
    masterPeer8: orange,
  };

  const name = (raw.name && raw.name.trim()) || fallbackName;
  const studioTheme: StudioTheme = {
    id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name,
    family: 'Custom',
    mode,
    source: 'custom',
    builtIn: false,
    description: 'Imported from VS Code color theme JSON.',
    tokens: {
      bg,
      sidebar,
      surface,
      elevated,
      input,
      border,
      text,
      textMuted,
      accent,
      accentText,
      positive,
      warning,
      destructive,
      logoMark: accent,
      logoType: text,
    },
    telegramMasters: masters,
    updatedAt: Date.now(),
  };

  return { studioTheme, masters };
}
