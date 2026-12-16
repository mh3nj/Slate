# Translations Guide

Slate ships with **7 locales** and **908 keys per locale** (6,356 strings total). English (`src/lib/i18n/en.ts`) is the source of truth for the `TranslationKey` and `TranslationDict` types, so missing or misspelled keys fail TypeScript compilation immediately and are also verified by `src/lib/i18n.test.ts`.

## Supported Locales

| Code | File | Language | Native name | Direction |
| --- | --- | --- | --- | --- |
| `en` | `src/lib/i18n/en.ts` | English | English | LTR |
| `fa` | `src/lib/i18n/fa.ts` | Persian | فارسی | RTL |
| `de` | `src/lib/i18n/de.ts` | German | Deutsch | LTR |
| `ko` | `src/lib/i18n/ko.ts` | Korean | 한국어 | LTR |
| `zh` | `src/lib/i18n/zh.ts` | Chinese (Simplified) | 简体中文 | LTR |
| `ja` | `src/lib/i18n/ja.ts` | Japanese | 日本語 | LTR |
| `ar` | `src/lib/i18n/ar.ts` | Arabic | العربية | RTL |

## How the i18n Layer Works

- **`src/lib/i18n/core.ts`**: React-free helpers (`translate`, `translateOpt`, `translateKnownMessage`, `isLocale`, `isRtlLocale`, `getLocaleMeta`), plus the `Locale` union, `LOCALES` metadata array, and `DICTS` map.
- **`src/lib/i18n/index.tsx`**: `I18nProvider` and `useI18n()`. Persists the chosen locale through `storage.loadLocale()` / `storage.saveLocale()`, sets `document.documentElement.lang` and `dir`, and updates `document.title` from `meta.title`.
- **Placeholders**: Dynamic values use `{name}` interpolation (for example, `{count}` or `{name}`). Keep placeholder names identical to the English string and do not translate the token inside the braces.
- **Engine messages (`translateKnownMessage`)**: Pure modules under `src/lib/` (such as `studioThemes.ts` and `generatorEngine.ts`) return canonical English validation and conflict strings. `core.ts` maps those exact strings and patterns to translation keys (`err.*` and `conflict.*`) via `EXACT_MESSAGES` and `translateKnownMessage()` so engine return contracts stay decoupled from React and locale state.

## Key Prefixes

Keys are flat dot-separated identifiers grouped by area:

- `nav.*`, `toolbar.*`, `workspace.*`, `banner.*`, `common.*`: navigation, top bar, menus, and shared actions
- `colors.*`, `m.*`, `mg.*`, `picker.*`, `sc.*`: Colors tab, 23 master controls, 6 master groups, color picker, and contrast pairs
- `gen.*`, `dir.*`, `rules.*`, `opt.*`, `mini.*`, `wheel.*`, `conflict.*`: Generator view, direction categories, rules, option labels, mini cards, color wheel, and conflict notices
- `wp.*`, `flt.*`, `pat.*`, `bld.*`: Wallpaper studio, filter presets, SVG patterns, and blend modes
- `studio.*`, `st.*`, `sg.*`, `lib.*`: Studio themes, 15 studio UI tokens, token groups, and Library view
- `tg.*`: Telegram Mobile and Desktop preview chat content and UI labels
- `export.*`, `about.*`, `lang.*`, `brand.*`, `meta.*`, `toast.*`, `err.*`: modals, language switcher, metadata, toasts, and error messages

## Fixing an Existing Translation

1. Open the target dictionary file under `src/lib/i18n/`.
2. Update the value while keeping the key name and any `{placeholder}` tokens unchanged.
3. Keep button labels and tab titles close in length to English where possible so toolbars stay clean on mobile (`390px` wide) and desktop.
4. Run `npm run lint` and `npm test`.

## Adding a New Key (When Changing UI)

1. Add the key and English text to `src/lib/i18n/en.ts`.
2. Add the matching key to all other 6 dictionary files (`fa.ts`, `de.ts`, `ko.ts`, `zh.ts`, `ja.ts`, `ar.ts`).
3. If the string comes from a pure `src/lib/` validator or generator conflict, add the mapping in `src/lib/i18n/core.ts` (`EXACT_MESSAGES` or `translateKnownMessage`).
4. Read the string in components with `t('your.key')`, `tOpt('prefix', id)`, or `tMsg(engineMessage)`.
5. Run `npm run lint` and `npm test`.

## Adding a New Language

1. Copy `src/lib/i18n/en.ts` to `src/lib/i18n/<code>.ts`, export `export const <CODE>: TranslationDict = { ... }`, and translate all entries.
2. Register the locale in `src/lib/i18n/core.ts`:
   - Import the dictionary and add it to `DICTS`.
   - Add the code to the `Locale` union type.
   - Add its entry (`code`, `short`, `nativeName`, `englishName`, `dir`) to `LOCALES`.
   - If it is right-to-left, add it to `isRtlLocale()`.
3. Add the code to `VALID_LOCALES` in `src/lib/storage.ts` so the selection persists across reloads.
4. Add a localized name or check any language menu labels in `en.ts` and the other locale files if needed.
5. Run `npm run lint`, `npm test`, and `npm run build`.
6. Check the running app at both desktop (`1440x900`) and mobile (`390x844`) widths for clipped labels or wrapping issues.

## RTL Checklist

When touching layout code or adding an RTL language:

- Use logical Tailwind utilities (`ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`, `text-start`, `text-end`) instead of hardcoded `left`/`right` or `ml`/`mr`.
- Mirror directional icons (chevrons, back/next arrows) with `rtl:rotate-180`.
- Do **not** mirror media playback icons (play/pause) or brand marks (`SlateLogo` renders inside `dir="ltr"`).
- Wrap technical tokens in `<span dir="ltr">` so bidirectional ordering never flips them: hex colors (`#71D5BD`), filenames (`.tdesktop-theme`, `.attheme`, `.tgios-theme`, `.slate.json`), contrast ratios (`14.8:1`), recipe codes (`SLT-...`), dimensions (`1920x1080`), URLs, and code blocks.
- Keep `dir="ltr"` on code editors, hex inputs, and keyboard shortcuts where appropriate.
