# Architecture

Slate is a single-page React 19 application written in TypeScript, bundled with Vite 8, and styled with Tailwind CSS 4. It runs entirely in the browser with no backend API calls, no database, and no external AI models.

The core design rule is a clean split between React components (`src/components/`, `src/App.tsx`) and pure, testable TypeScript modules (`src/lib/`). Everything that computes colors, parses or exports theme files, generates palettes, or manages storage lives under `src/lib/` so it can be run directly under Node with `tsx` and `node:test`.

## Color and Semantic Pipeline

A Slate project stores a compact source representation rather than 149 disconnected hex values:

1. **Master controls (`src/lib/masters.ts`)**: 23 named controls grouped into 6 sections (Surfaces, Typography, Accent, Bubbles, Status, Peer Colors).
2. **Semantic derivation (`src/lib/semantic.ts`)**: `deriveFullPalette()` turns those 23 masters into 149 semantic Telegram color keys, computing hover states, subtle borders, service badges, scrollbars, and secondary text in sRGB/HSL via `src/lib/color.ts`.
3. **Per-key overrides**: Users can override any individual derived key without touching the underlying master.
4. **Global adjustments**: Non-destructive HSL and contrast shifts can be layered on top of the active palette and baked back into the masters on demand.
5. **Inversion and readability (`src/lib/paletteGen.ts`, `src/lib/color.ts`)**: Instant dark/light inversion flips the project polarity while preserving contrast. A WCAG 2.1 contrast checker tracks 24 foreground/background pairs across the derived theme.

Project creation, preset loading, and backward-safe field normalization live in `src/lib/project.ts`. Undo and redo snapshots are managed by `src/hooks/useHistoryState.ts`.

## Procedural OKLCH Generator

The generator (`src/lib/oklch.ts`, `src/lib/generatorData.ts`, `src/lib/generatorEngine.ts`) is deterministic and rule-based. It does not call any external API or language model.

- **OKLCH math (`src/lib/oklch.ts`)**: Converts between sRGB/hex and OKLCH with gamut clamping so lightness and chroma steps stay perceptually consistent across hues.
- **Catalog (`src/lib/generatorData.ts`)**: Defines 10 direction categories (17 moods, 15 worlds, 10 times of day, 8 seasons, 14 aesthetics, 10 finishes, 6 temperatures, 8 base depths, 12 color families with include/avoid tri-state, and 4 Telegram-specific style controls), 12 harmony geometries plus `Any Rule`, and 8 color-theory rules.
- **Engine (`src/lib/generatorEngine.ts`)**:
  - Combines active direction tags into target hue windows, lightness, chroma, and temperature weights.
  - Emits conflict notices when opposing selections are active at the same time (translated in the UI via `translateKnownMessage()` so engine return values stay stable and pure).
  - Applies each of the 8 toggleable rules (harmony geometry, hue-shifted shading, 60-30-10 proportion, contrast guard, anti-mud, semantic safety, temperature unity, color-blind safety) unless turned off individually or bypassed via the `Break all color rules` flag.
  - Supports 4 contrast targets (`Soft`, `AA`, `AAA`, `Comfort`), a chaos slider, 9 quick nudges, locking on 7 palette roles, per-category locks, `Batch 6x` comparisons, `More like this` branching, photo palette extraction, paired wallpaper generation, and targeting for Telegram, Studio UI, or Both.
  - Encodes and decodes shareable `SLT-...` recipe codes (`encodeRecipeCode()`) so any roll can be reproduced from its seed and config.

## Wallpaper Studio and Rasterization

`src/lib/wallpaper.ts` handles both live CSS/DOM preview helpers (rendered by `src/components/WallpaperBackdrop.tsx`) and final offscreen Canvas baking used during export.

- **Modes**: Image, Gradient (linear, radial, conic multi-stop, plus theme-synced gradients), Mesh (4 glow points over a base color), Solid, and Off.
- **Presets (`src/data/wallpapers.ts`)**: 4 photo wallpapers, 6 gradient presets, and 4 mesh presets.
- **Adjustments**: 7 filter presets (plus `Original`), 6 tiled SVG pattern overlays (color, opacity, scale, rotation), 5 blend modes, brightness, contrast, saturation, exposure, temperature, hue, blur, vignette, film grain, readability dim, and tint.
- **Transforms**: 90-degree rotation, straighten (`-45` to `+45` degrees), flip X/Y, zoom (`1x` to `3x`), pan X/Y, and tile scale.

All edits remain non-destructive inside the project object and are baked only when exporting a `.tdesktop-theme` bundle or downloading a standalone wallpaper (`1920x1080` JPG, `2560x1440` PNG, `1080x2340` PNG, `1290x2796` JPG).

## Exporters, Importers, and Preview Capture

- **`.tdesktop-theme`, `.attheme`, `.slate.json` (`src/lib/export.ts`)**: Serializes derived palettes into Telegram Desktop (`colors.tdesktop-theme` plus baked wallpaper packed via `src/lib/zip.ts`), Telegram Android (signed ARGB integer table), and lossless `.slate.json` project files. Also parses imported `.slate.json`, `.attheme`, `.tdesktop-theme`, `.tdesktop-palette`, and `.txt` files.
- **ZIP writer (`src/lib/zip.ts`)**: Minimal dependency-free STORE-method ZIP builder with CRC32, used in the browser for `.tdesktop-theme` downloads.
- **Extra formats (`src/lib/exportExtra.ts`)**: Exports `.tgios-theme` (Telegram iOS) and CSS custom properties (`exportCssVariablesText()`), and imports VS Code theme JSON into either the Telegram Library or Studio Themes.
- **Preview showcase capture (`src/lib/capture.ts`)**: Renders Mobile, Desktop, or side-by-side Both previews directly onto a 2x-scaled Canvas (avoiding external DOM-to-image libraries) and downloads a PNG.

## Studio Themes and Reactive Brand Assets

- **Built-in themes (`src/data/mh3njThemes.ts`)**: 36 themes (`Slate Dark`, `Slate Light`, and 34 themes imported from `mh3nj/mh3nj-themes`).
- **CRUD and visibility (`src/lib/studioThemes.ts`)**: Manages custom studio theme creation, name validation, saving, and deletion, plus `STUDIO_TOKEN_DEFS` (15 tokens) and `DEFAULT_VISIBILITY_PREFS` (font scale, contrast boost, saturation, warmth, UI density, border radius, and logo preferences). Active tokens are mapped onto `--st-*` CSS custom properties consumed across `src/index.css` and every component.
- **Logo and favicon (`src/data/logoPaths.ts`, `src/components/SlateLogo.tsx`)**: Stores the official SVG mark and logotype paths. Renders either lockup or mark-only, tracks `--st-logo-mark` and `--st-logo-type` (or custom overrides), accepts sanitized custom SVG path/viewBox uploads, and updates a live SVG data-URI favicon via `buildFaviconDataUrl()`.

## Antigravity Dot Canvas

`src/components/AntigravityDots.tsx` renders a single DPR-capped `<canvas>` behind the preview and generator stages using the pure physics step in `src/lib/antigravity.ts`.

- Observes `--st-text` and `--st-accent` changes via `MutationObserver` so the dot field tracks studio theme switches without re-mounting.
- Applies cursor repulsion, an accent halo, and click ripple waves.
- Respects `prefers-reduced-motion` by drawing a static grid.
- Automatically stops `requestAnimationFrame` once dots settle at rest or reach stationary-pointer equilibrium, keeping idle CPU usage near zero.

## Internationalization and RTL

Localization lives in `src/lib/i18n/` and is split into a React-free core (`core.ts`), a React context wrapper (`index.tsx`), and 7 locale dictionaries (`en.ts`, `fa.ts`, `de.ts`, `ko.ts`, `zh.ts`, `ja.ts`, `ar.ts`). `I18nProvider` sets `document.documentElement.lang`, `dir`, and `document.title` whenever the locale changes. Full details are in [TRANSLATIONS.md](TRANSLATIONS.md).

## Persistence (`localStorage`)

`src/lib/storage.ts` stores all client-side state under 11 versioned `slate:v2:*` keys:

| Key | Contents |
| --- | --- |
| `slate:v2:current-project` | Active Telegram theme project (masters, overrides, adjustments, wallpaper) |
| `slate:v2:library` | User-saved Telegram themes |
| `slate:v2:studio-theme-id` | Active studio theme ID |
| `slate:v2:studio-themes-custom` | User-created custom studio themes |
| `slate:v2:visibility` | Font scale, contrast boost, saturation, warmth, density, radius, logo prefs |
| `slate:v2:recent-colors` | Recently picked hex swatches |
| `slate:v2:generator-recipes` | Saved generator recipes |
| `slate:v2:generator-shortlist` | Shortlisted generator rolls |
| `slate:v2:generator-state` | Active generator config, locks, target, preview mode, and up to 16-roll history |
| `slate:v2:workspace-prefs` | Active tab, preview view mode, chat scenario, zoom, and color-vision mode |
| `slate:v2:locale` | Active locale code |

Writes are wrapped in safe `try/catch` helpers. If `localStorage` hits its quota (usually due to an embedded uploaded wallpaper image), the storage layer falls back gracefully by stripping oversized inline image data URLs so the rest of the project and settings still save. Generator state writes are debounced and flushed on `pagehide`, `beforeunload`, and unmount.

## Testing

Unit tests run with `npm test` (`tsx --test src/lib/*.test.ts`) using Node's built-in `node:test` runner and cover 22 test cases across four files:

- `src/lib/color.test.ts`: color parsing, conversions, and WCAG contrast math.
- `src/lib/engine.test.ts`: master derivation, project normalization, export/import, studio themes, and ZIP generation.
- `src/lib/generator.test.ts`: OKLCH conversions, rule enforcement, unconstrained random rolls, locks, and recipe codes.
- `src/lib/i18n.test.ts`: key parity across all 7 locales, non-empty strings, and matching `{placeholder}` sets.
