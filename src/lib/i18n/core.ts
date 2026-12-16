/**
 * Pure (React-free) internationalization core for Slate.
 * Supports 7 locales with strict compile-time key parity and RTL metadata.
 */

import { AR } from './ar';
import { DE } from './de';
import { EN, type TranslationDict, type TranslationKey } from './en';
import { FA } from './fa';
import { JA } from './ja';
import { KO } from './ko';
import { ZH } from './zh';

export type Locale = 'en' | 'fa' | 'de' | 'ko' | 'zh' | 'ja' | 'ar';

export interface LocaleMeta {
  code: Locale;
  short: string;
  nativeName: string;
  englishName: string;
  dir: 'ltr' | 'rtl';
}

export const LOCALES: readonly LocaleMeta[] = [
  { code: 'en', short: 'EN', nativeName: 'English', englishName: 'English', dir: 'ltr' },
  { code: 'fa', short: 'FA', nativeName: 'فارسی', englishName: 'Persian', dir: 'rtl' },
  { code: 'de', short: 'DE', nativeName: 'Deutsch', englishName: 'German', dir: 'ltr' },
  { code: 'ko', short: 'KO', nativeName: '한국어', englishName: 'Korean', dir: 'ltr' },
  { code: 'zh', short: 'ZH', nativeName: '简体中文', englishName: 'Chinese', dir: 'ltr' },
  { code: 'ja', short: 'JA', nativeName: '日本語', englishName: 'Japanese', dir: 'ltr' },
  { code: 'ar', short: 'AR', nativeName: 'العربية', englishName: 'Arabic', dir: 'rtl' },
] as const;

export const DICTS: Record<Locale, TranslationDict> = {
  en: EN,
  fa: FA,
  de: DE,
  ko: KO,
  zh: ZH,
  ja: JA,
  ar: AR,
};

export type TranslationVars = Record<string, string | number>;

export function isLocale(value: unknown): value is Locale {
  return typeof value === 'string' && value in DICTS;
}

export function isRtlLocale(locale: Locale): boolean {
  return locale === 'fa' || locale === 'ar';
}

export function getLocaleMeta(locale: Locale): LocaleMeta {
  return LOCALES.find((item) => item.code === locale) ?? LOCALES[0];
}

export function translate(locale: Locale, key: TranslationKey, vars?: TranslationVars): string {
  const dict = DICTS[locale] ?? EN;
  const template = dict[key] ?? EN[key] ?? key;
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    Object.prototype.hasOwnProperty.call(vars, name) ? String(vars[name]) : match,
  );
}

/**
 * Lookup a dynamic catalog key (`${prefix}.${id}`) with safe fallback.
 */
export function translateOpt(
  locale: Locale,
  prefix: string,
  id: string,
  fallback?: string,
): string {
  const key = `${prefix}.${id}` as TranslationKey;
  const dict = DICTS[locale] ?? EN;
  if (Object.prototype.hasOwnProperty.call(dict, key)) {
    return dict[key];
  }
  return fallback ?? id;
}

// Reverse lookup table mapping English option labels -> TranslationKey for translating conflict messages
const EN_OPT_LABEL_TO_KEY = new Map<string, TranslationKey>();
for (const [k, v] of Object.entries(EN)) {
  if (k.startsWith('opt.') && !k.startsWith('opt.harmonyDesc.') && !EN_OPT_LABEL_TO_KEY.has(v)) {
    EN_OPT_LABEL_TO_KEY.set(v, k as TranslationKey);
  }
}

function translateOptionLabel(locale: Locale, label: string): string {
  const key = EN_OPT_LABEL_TO_KEY.get(label);
  return key ? translate(locale, key) : label;
}

const EXACT_MESSAGES: ReadonlyArray<[string, TranslationKey]> = [
  ['Enter a theme name before saving.', 'err.themeNameEmpty'],
  ['Theme name must be 48 characters or fewer.', 'err.themeNameLong'],
  ['Paste a recipe code starting with SLT-.', 'err.codeEmpty'],
  ['Invalid code format. Expected something like SLT-4K9A2.', 'err.codeFormat'],
  ['Recipe seed could not be read.', 'err.codeSeed'],
  ['That recipe code is incomplete or corrupted.', 'err.codeCorrupt'],
  ['Both dark and light depths are selected — each roll picks one.', 'conflict.bothDepths'],
  ['Selected vibes pull strongly toward both dark and light — blending polarity.', 'conflict.vibesPolarity'],
  [
    'Cool and warm temperatures are both picked — balancing or alternating between rolls.',
    'conflict.temps',
  ],
  [
    'All color families are marked Avoid — ignoring the avoid filter so a hue can still be chosen.',
    'conflict.allAvoid',
  ],
  ['Some color families are both included and avoided — included wins.', 'conflict.incAndAvoid'],
  ['Monochrome/E-Ink and Vibrant/Neon conflict — averaging saturation.', 'conflict.monoVibrant'],
];

const EXACT_MESSAGE_MAP = new Map<string, TranslationKey>(EXACT_MESSAGES);

/**
 * Translate known pure-engine validation & conflict strings without mutating engine return contracts.
 */
export function translateKnownMessage(locale: Locale, message: string): string {
  const exact = EXACT_MESSAGE_MAP.get(message);
  if (exact) return translate(locale, exact);

  const existsMatch = /^A theme named "(.+)" already exists\.$/.exec(message);
  if (existsMatch) {
    return translate(locale, 'err.themeNameExists', { name: existsMatch[1] });
  }

  const darkMatch =
    /^Dark base depth and (.+) pull brightness opposite ways — keeping base dark and softening accents\.$/.exec(
      message,
    );
  if (darkMatch) {
    return translate(locale, 'conflict.darkWithLight', {
      label: translateOptionLabel(locale, darkMatch[1]),
    });
  }

  const lightMatch =
    /^Light base depth and (.+) pull brightness opposite ways — keeping base light with rich accents\.$/.exec(
      message,
    );
  if (lightMatch) {
    return translate(locale, 'conflict.lightWithDark', {
      label: translateOptionLabel(locale, lightMatch[1]),
    });
  }

  return message;
}

export { EN, type TranslationDict, type TranslationKey };
