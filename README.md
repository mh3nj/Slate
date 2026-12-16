<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/banner-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="docs/banner-light.svg" />
    <img alt="Slate - Telegram Theme Studio" src="docs/banner-dark.svg" width="100%" />
  </picture>
</p>

<p align="center">
  <a href="https://github.com/mh3nj/slate/releases"><img alt="Version 2.0.0" src="https://img.shields.io/badge/version-2.0.0-71D5BD?style=flat-square&labelColor=0F131A" /></a>
  <a href="https://github.com/mh3nj/slate/actions/workflows/ci.yml"><img alt="CI" src="https://img.shields.io/github/actions/workflow/status/mh3nj/slate/ci.yml?branch=main&style=flat-square&label=CI&labelColor=0F131A" /></a>
  <a href="LICENSE"><img alt="MIT License" src="https://img.shields.io/badge/license-MIT-95A0B6?style=flat-square&labelColor=0F131A" /></a>
  <a href="#languages"><img alt="7 Languages" src="https://img.shields.io/badge/languages-7_(incl._RTL)-95A0B6?style=flat-square&labelColor=0F131A" /></a>
</p>

<p align="center">
  A client-side studio for designing, previewing, and exporting Telegram themes.<br />
  Edit a small set of master colors, build palettes with a rule-based OKLCH generator, style wallpapers, and ship clean builds for Desktop, Android, and iOS.
</p>

<p align="center">
  <a href="#features">Features</a> &middot;
  <a href="#screenshots">Screenshots</a> &middot;
  <a href="#export-and-import">Export &amp; Import</a> &middot;
  <a href="#quick-start">Quick Start</a> &middot;
  <a href="#languages">Languages</a> &middot;
  <a href="docs/ARCHITECTURE.md">Architecture</a> &middot;
  <a href="CONTRIBUTING.md">Contributing</a>
</p>

<br />

<p align="center">
  <img src="docs/screenshots/hero-dark.png" alt="Slate main workspace in dark mode showing master color controls beside live Mobile and Desktop Telegram previews" width="100%" />
</p>

## Why Slate

Telegram themes span well over a hundred color keys across surfaces, chat bubbles, peer labels, headers, and status states. Editing those files by hand makes it easy to break readability or miss secondary accents.

Slate sits between a raw theme file and a finished release. You adjust **23 master controls** and watch **149 derived semantic keys** update live across both Mobile and Desktop previews, then override any individual key when you want tighter control. Everything runs locally in the browser. No account, no backend, no AI prompts, and no tracking.

## Features

### Color system and live preview
- **23 master controls in 6 groups** (Surfaces, Typography, Accent, Bubbles, Status, Peer Colors) that derive **149** semantic Telegram color keys automatically.
- **Per-key overrides** on any derived token, plus global non-destructive HSL and contrast adjustments with a bake action.
- **Instant dark/light inversion** and a live **WCAG 2.1 contrast checker** tracking **24** foreground and background pairs.
- **Side-by-side or solo previews** for Mobile and Desktop, with **4** chat scenarios (`Direct Chat`, `Group & Poll`, `Links & Code`, `Empty Chat`), live message typing, and click-to-inspect token highlighting.
- **Color-vision simulation** (`protanopia`, `deuteranopia`, `tritanopia`, `achromatopsia`) and adjustable preview zoom (`80%`, `90%`, `100%`, `112%`).
- **Full undo/redo history** and responsive mobile layout with a Controls/Preview toggle.

### Procedural OKLCH generator (no AI)
- **Deterministic color engine** built on OKLCH math with zero external APIs or models.
- **10 direction categories**: 17 moods, 15 worlds, 10 times of day, 8 seasons, 14 aesthetics, 10 finishes, 6 temperatures, 8 base depths, 12 color families (with include/avoid tri-state toggles), and 4 Telegram-specific style controls.
- **12 harmony geometries** plus an `Any Rule` option, rendered on an interactive SVG color wheel with strict or loose angle tolerance.
- **8 toggleable color-theory rules** (harmony geometry, hue-shifted shading, 60-30-10 proportion, contrast guard, anti-mud, semantic safety, temperature unity, and color-blind safety), 4 contrast targets (`Soft`, `AA`, `AAA`, `Comfort`), and a **Break all color rules** checkbox for unconstrained random rolls paired with a chaos slider.
- **Conflict notices** when opposing selections are active at the same time (such as a dark base depth mixed with a bright time of day).
- **9 quick nudges** (warmer, cooler, softer, punchier, darker, lighter, more contrast, dreamier, swap accents), locking on any of the **7** palette roles, per-category locking, **Batch 6x** comparison view, branching with **More like this**, shortlist, and a **16-roll** persisted history strip.
- **Shareable recipe codes** (`SLT-...`), photo palette extraction, optional paired wallpaper generation, and output targeting for `Telegram`, `Studio UI`, or `Both`.

### Wallpaper studio
- **5 backdrop modes**: Image, Gradient (linear, radial, conic multi-stop, plus theme-synced gradients), Mesh (4 glow points over a base canvas), Solid, and Off.
- **Built-in starting points**: 4 photo wallpapers, 6 gradient presets, and 4 mesh presets (`Aurora Teal`, `Persian Silk`, `Morning Frost`, `Saffron Night`).
- **7 filter presets** (`matte`, `vivid`, `noir`, `faded`, `warm`, `cool`, `duotone`, plus `Original`) and **6 tiled SVG pattern overlays** (dots, grid, lines, waves, tiles, doodles) with independent color, opacity, scale, and rotation.
- **Non-destructive image controls**: brightness, contrast, saturation, exposure, temperature, hue, blur, vignette, film grain, readability dim, tint color and opacity, and 5 blend modes (`normal`, `multiply`, `screen`, `overlay`, `soft-light`).
- **Transform and compare**: 90-degree rotation, straighten (`-45` to `+45` degrees), flip X/Y, zoom (`1x` to `3x`), pan X/Y, tile scale, before/after compare, and direct Desktop/Mobile wallpaper downloads.

### Studio themes, visibility, and presets
- **36 built-in studio themes** for the Slate interface itself: `Slate Dark`, `Slate Light`, and all **34** themes from [`mh3nj/mh3nj-themes`](https://github.com/mh3nj/mh3nj-themes).
- **Custom studio theme editor**: preview, apply, edit, duplicate, save, apply and save, delete, import VS Code theme JSON, or send a studio theme straight to the Telegram chat. Edit all **15** studio UI tokens with live WCAG readouts for body, muted, and accent text.
- **Visibility and comfort settings**: font scale (`90%` to `125%`), contrast boost (`100%` to `125%`), saturation (`0%` to `130%`), warmth (`0%` to `25%`), UI density, and border radius scale.
- **Reactive brand logo**: switch between lockup and mark-only, follow the active studio theme or pick custom mark/type colors, upload a sanitized custom SVG, and mirror the mark color in a live SVG favicon.
- **41 built-in Telegram presets** (7 Slate classic presets plus 34 from `mh3nj/mh3nj-themes`) alongside your own saved library.
- **Cursor-reactive dot stage**: lightweight DPR-capped canvas behind the preview and generator stages that responds to pointer movement and click ripples, respects `prefers-reduced-motion`, and pauses animation automatically when idle.
- **Local persistence**: work, saved library, studio themes, visibility settings, recent colors, generator state/recipes/shortlist, workspace layout, and language stay saved across reloads in `localStorage` with automatic quota fallbacks for oversized images.

## Screenshots

<table>
  <tr>
    <td width="50%">
      <img src="docs/screenshots/main-light.png" alt="Slate workspace in light mode with Daylight theme and Morning Frost wallpaper" />
      <br /><sub><strong>Light workspace:</strong> Slate Light with the Daylight preset and Morning Frost mesh wallpaper.</sub>
    </td>
    <td width="50%">
      <img src="docs/screenshots/wallpaper-studio.png" alt="Wallpaper studio editing a 4-point mesh gradient with dim and grain sliders" />
      <br /><sub><strong>Wallpaper studio:</strong> 4-point mesh editor with dim, grain, filters, patterns, and transform controls.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="docs/screenshots/generator-directions.png" alt="Procedural OKLCH generator directions tab with active mood, world, and depth filters" />
      <br /><sub><strong>Generator directions:</strong> Stack moods, worlds, times, finishes, and colors, then lock individual swatches.</sub>
    </td>
    <td width="50%">
      <img src="docs/screenshots/generator-rules.png" alt="Generator rules tab showing interactive SVG color wheel, harmony list, and 8 toggleable rules" />
      <br /><sub><strong>Rules and harmony wheel:</strong> Toggle any of the 8 color-theory rules or break all of them for freeform rolls.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="docs/screenshots/generator-batch.png" alt="Generator Batch 6x comparison grid displaying six mini Telegram previews" />
      <br /><sub><strong>Batch 6x comparison:</strong> Roll six candidates at once, compare legibility in context, and shortlist favorites.</sub>
    </td>
    <td width="50%">
      <img src="docs/screenshots/studio-themes.png" alt="Studio themes gallery displaying 36 reactive theme cards and 15 UI token controls" />
      <br /><sub><strong>Studio themes:</strong> 36 built-in workspace themes with live reactive logo cards and 15 editable UI tokens.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="docs/screenshots/export-modal.png" alt="Export modal showing Telegram Desktop, Android, iOS, JSON, wallpaper, and 2x PNG exports" />
      <br /><sub><strong>Export modal:</strong> Download ready-to-import theme files, edited wallpapers, 2x PNG showcases, or copy CSS.</sub>
    </td>
    <td width="50%">
      <img src="docs/screenshots/rtl-farsi.png" alt="Slate interface in Persian right-to-left layout with mirrored previews and aligned filenames" />
      <br /><sub><strong>Full RTL layout:</strong> Persian and Arabic mirror navigation and previews while keeping hex codes and filenames LTR.</sub>
    </td>
  </tr>
</table>

<p align="center">
  <img src="docs/screenshots/mobile-en.png" alt="Slate responsive mobile layout in English" width="270" />
  &nbsp;&nbsp;&nbsp;&nbsp;
  <img src="docs/screenshots/mobile-fa.png" alt="Slate responsive mobile layout in Persian RTL" width="270" />
  <br />
  <sub><strong>Responsive mobile views:</strong> English (LTR) and Persian (RTL) at 390x844.</sub>
</p>

## Export and Import

### Export formats

| Output | Format | Notes |
| --- | --- | --- |
| Telegram Desktop | `.tdesktop-theme` | STORE-method ZIP containing `colors.tdesktop-theme` and the baked wallpaper |
| Telegram Android | `.attheme` | Signed ARGB color table ready to import in Telegram Android |
| Telegram iOS | `.tgios-theme` | Native theme format for Telegram iOS |
| Slate project | `.slate.json` | Non-destructive project with masters, overrides, global adjustments, and wallpaper edits |
| CSS variables | Clipboard / preview | Available in the export code preview alongside Desktop, Android, and iOS output |
| Standalone wallpaper | `.jpg` / `.png` | `1920x1080` JPG, `2560x1440` PNG, `1080x2340` PNG, and `1290x2796` JPG |
| Preview showcase | `.png` (2x) | Canvas-rendered showcase of Both, Mobile, or Desktop previews |

### Import formats

| Input | Where to load |
| --- | --- |
| `.slate.json` / `.json` | Toolbar import (restores full editable project) |
| `.attheme` | Toolbar import |
| `.tdesktop-theme` / `.tdesktop-palette` / `.txt` | Toolbar import |
| VS Code theme JSON | Library (as Telegram preset) or Studio Themes (as workspace theme) |
| Custom SVG | Studio Themes logo settings (sanitized path and `viewBox` import) |
| Raster images | Wallpaper editor (backdrop) and Generator (photo palette extraction) |

## Quick Start

Requires **Node.js 18 or newer** and npm.

```bash
git clone https://github.com/mh3nj/slate.git
cd slate
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.

### Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the Vite dev server on port 3000 |
| `npm run build` | Builds the production bundle into `dist/` |
| `npm run preview` | Serves the built `dist/` bundle locally |
| `npm run lint` | Runs TypeScript type-checking (`tsc --noEmit`) |
| `npm test` | Runs the unit test suite with `tsx` and `node:test` |
| `npm run release` | Packages `dist/` into `releases/slate-<version>.zip` |
| `npm run clean` | Removes build output |

## Keyboard Shortcuts

| Shortcut | Action |
| --- | --- |
| `Ctrl+Z` / `Cmd+Z` | Undo the last project change |
| `Ctrl+Shift+Z` / `Cmd+Shift+Z` or `Ctrl+Y` | Redo |
| `Space` | Roll a new palette while the Generator tab is active |
| `Escape` | Close open modals, color pickers, or menus |

## Languages

Slate ships with **7 complete locales** and **908 translation keys per language** (6,356 strings in total). Key parity, non-empty values, and matching `{placeholder}` tokens are checked at compile time and by `src/lib/i18n.test.ts`.

| Code | Language | Native name | Direction |
| --- | --- | --- | --- |
| `en` | English | English | LTR |
| `fa` | Persian | فارسی | RTL |
| `de` | German | Deutsch | LTR |
| `ko` | Korean | 한국어 | LTR |
| `zh` | Chinese (Simplified) | 简体中文 | LTR |
| `ja` | Japanese | 日本語 | LTR |
| `ar` | Arabic | العربية | RTL |

RTL locales mirror layouts with logical CSS spacing and rotated directional icons while keeping media playback icons unmirrored and isolating hex codes, contrast ratios, filenames, and code blocks as LTR. See [docs/TRANSLATIONS.md](docs/TRANSLATIONS.md) if you want to fix a phrase or add a new language.

## How It Works

```text
23 master colors
  -> deriveFullPalette()      149 semantic Telegram keys (src/lib/semantic.ts)
  -> per-key overrides        optional fine-tuning on any derived token
  -> global HSL / contrast    non-destructive shift, bakeable into masters
  -> wallpaper pipeline       image, gradient, mesh, filters, patterns (src/lib/wallpaper.ts)
  -> exporters / canvas       .tdesktop-theme, .attheme, .tgios-theme, .slate.json, 2x PNG
```

The frontend is built with **React 19**, **TypeScript**, **Vite 8**, **Tailwind CSS 4**, and **Lucide icons**. The color math, OKLCH generator, STORE ZIP writer, theme exporters, wallpaper rasterizer, and 2x PNG preview renderer are all implemented directly in TypeScript without external color, archiving, or AI packages.

```text
src/
  App.tsx                     Top-level workspace shell, shortcuts, modals
  components/                 UI views (Colors, Generator, Wallpaper, Studio, Library, Preview, Export)
  data/                       Official SVG logo paths, 34 mh3nj-themes, wallpaper presets
  hooks/                      Undo/redo history hook
  lib/                        Pure logic: color, oklch, masters, semantic, generatorEngine,
                              wallpaper, export, exportExtra, zip, capture, storage,
                              studioThemes, antigravity, and *.test.ts unit tests
    i18n/                     Core lookup, React provider, and 7 locale dictionaries
docs/                         Architecture guide, translation guide, banners, screenshots
scripts/release.mjs           Builds a versioned ZIP archive from dist/
```

Read [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for a closer look at each module, persistence key, and testing convention.

## Credits

- Designed and built by **Mohsen Jafari** ([mh3n.com](https://mh3n.com)), personal portfolio.
- From **Dahgan** ([dahgan.com](https://dahgan.com)), DevOps, MLOps, and software studio.
- With the help of **Parsegan** ([parsegan.com](https://parsegan.com)), brand identity studio.
- Built-in theme collection imported from [**mh3nj-themes**](https://github.com/mh3nj/mh3nj-themes).

## Contributing, Security, and License

- Found a bug, have a feature idea, or want to improve a translation? Open an issue or read [CONTRIBUTING.md](CONTRIBUTING.md).
- Please follow the [Code of Conduct](CODE_OF_CONDUCT.md) when participating.
- For security reports, see [SECURITY.md](SECURITY.md).
- Release history lives in [CHANGELOG.md](CHANGELOG.md).
- Released under the [MIT License](LICENSE).
