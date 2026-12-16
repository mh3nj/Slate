# Changelog

All notable changes to Slate are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project uses [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [2.0.0] - 2026-12-15

Version 2 is a full rewrite and expansion of Slate on React 19, TypeScript, Vite 8, and Tailwind CSS 4.

### Added
- **Procedural OKLCH palette generator** with zero AI or external APIs:
  - 10 direction categories (17 moods, 15 worlds, 10 times of day, 8 seasons, 14 aesthetics, 10 finishes, 6 temperatures, 8 base depths, 12 color families with include/avoid toggles, and 4 Telegram-specific style controls).
  - 12 harmony geometries plus an `Any Rule` mode, with an interactive SVG color wheel and strict or loose tolerance.
  - 8 toggleable color-theory rules, 4 contrast levels (`Soft`, `AA`, `AAA`, `Comfort`), a `Break all color rules` option for unconstrained random rolls, and a chaos slider.
  - Conflict notices for opposing selections, 9 quick nudges, locking on 7 palette roles, per-category locks, `Batch 6x` comparison view, `More like this` branching, shortlist, and 16-roll persisted history.
  - Deterministic `SLT-...` shareable recipe codes, photo palette extraction, paired wallpaper generation, and targeting for Telegram, Studio UI, or Both.
- **Wallpaper studio** supporting Image, Gradient (linear, radial, conic, and theme-synced), Mesh (4 glow points), Solid, and Off modes. Includes 4 photo wallpapers, 6 gradient presets, 4 mesh presets, 7 filter presets, 6 tiled SVG pattern overlays, 5 blend modes, full non-destructive tone/color/blur/vignette/grain/dim/tint sliders, rotate/straighten/flip/zoom/pan/tile transforms, before/after compare, and standalone wallpaper downloads.
- **Studio themes and visibility studio** with 36 built-in themes (`Slate Dark`, `Slate Light`, and 34 themes imported from `mh3nj/mh3nj-themes`), full CRUD for custom studio themes, 15 editable UI tokens with live WCAG readouts, VS Code theme JSON import, font scale, contrast boost, saturation, warmth, UI density, border radius scale, and send-to-Telegram support.
- **Reactive SVG logo and favicon** supporting lockup and mark-only modes, theme-reactive or custom colors, and sanitized custom SVG uploads.
- **7-language localization with full RTL support**: English (`en`), Persian (`fa`), German (`de`), Korean (`ko`), Simplified Chinese (`zh`), Japanese (`ja`), and Arabic (`ar`), covering 908 keys per locale with strict TypeScript and `node:test` parity checks.
- **Expanded live preview**: 4 chat scenarios (`Direct Chat`, `Group & Poll`, `Links & Code`, `Empty Chat`), live message typing, click-to-inspect semantic token highlighting, 4 color-vision simulations, zoom controls, and a responsive mobile layout.
- **41 built-in Telegram presets** (7 Slate classic presets plus 34 from `mh3nj/mh3nj-themes`) and a saved user library.
- **Additional export and import formats**: `.tgios-theme` (Telegram iOS), CSS variable preview and copy, 4 standalone edited wallpaper sizes (`1920x1080` JPG, `2560x1440` PNG, `1080x2340` PNG, `1290x2796` JPG), 2x PNG preview showcase capture (Both, Mobile, Desktop), and VS Code theme JSON import.
- **Antigravity dot canvas** behind the preview and generator stages with cursor repulsion, click ripples, `prefers-reduced-motion` support, and automatic idle sleep.
- **Expanded local persistence** across 11 `slate:v2:*` `localStorage` keys with graceful quota fallbacks for large inline images and debounced flush on unload.
- **About modal** with version info, credits, and a direct link to the repository.
- **Unit test suite** (`npm test`) with 22 tests across `color`, `engine`, `generator`, and `i18n` using `tsx` and `node:test`.
- **Repository automation and documentation**: issue and pull request templates, CI and release GitHub Actions workflows, `CODEOWNERS`, `CODE_OF_CONDUCT.md`, `docs/ARCHITECTURE.md`, and `docs/TRANSLATIONS.md`.

### Changed
- Migrated the build stack from Create React App to Vite 8, React 19, TypeScript, and Tailwind CSS 4.
- Expanded the color pipeline to 23 master controls in 6 groups deriving 149 semantic Telegram keys, backed by a 24-pair WCAG 2.1 contrast checker, global HSL/contrast baking, and instant dark/light inversion.
- Updated `scripts/release.mjs` to package Vite's `dist/` output into `releases/slate-<version>.zip` without external archiving dependencies.
- Updated `README.md`, `CONTRIBUTING.md`, and `SECURITY.md` for version 2, along with adaptive dark/light SVG banners and fresh screenshots.

## [1.0.0] - 2026-08-15

Initial public release of Slate.

### Added
- Client-side React web studio (Create React App) for editing Telegram themes.
- Master color controls with live Telegram chat preview and wallpaper support.
- Export to Telegram Desktop (`.tdesktop-theme`), Telegram Android (`.attheme`), and editable `.slate.json` project files.
- Release packaging script (`scripts/release.mjs`) and repository documentation (`README.md`, `CONTRIBUTING.md`, `SECURITY.md`, `CHANGELOG.md`, `LICENSE`).

[Unreleased]: https://github.com/mh3nj/slate/compare/v2.0.0...HEAD
[2.0.0]: https://github.com/mh3nj/slate/compare/v1.0.0...v2.0.0
[1.0.0]: https://github.com/mh3nj/slate/releases/tag/v1.0.0
