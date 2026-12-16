# Contributing to Slate

Thanks for taking the time to contribute. Bug reports, small fixes, translation updates, and larger feature pull requests are all welcome.

Please note that this project follows the [Code of Conduct](CODE_OF_CONDUCT.md). By participating, you agree to uphold it.

## Ways to Help

- **Report bugs** using the [bug report template](.github/ISSUE_TEMPLATE/bug_report.yml). Include the browser, OS, steps to reproduce, and any exported `.slate.json` or theme file that triggers the issue.
- **Suggest improvements** with the [feature request template](.github/ISSUE_TEMPLATE/feature_request.yml).
- **Fix or add translations** using the [translation template](.github/ISSUE_TEMPLATE/translation.yml) or by opening a pull request. Read [docs/TRANSLATIONS.md](docs/TRANSLATIONS.md) first.
- **Submit code changes** for color derivations, exporters, importers, wallpaper tools, generator rules, accessibility, or documentation.

For anything large, open an issue before writing a lot of code so we can agree on scope and keep the app small and predictable.

## Local Setup

Requires **Node.js 18 or newer** and npm.

```bash
git clone https://github.com/mh3nj/slate.git
cd slate
npm install
npm run dev
```

The dev server starts at `http://localhost:3000`.

## Useful Commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start Vite dev server on port 3000 |
| `npm run lint` | Run TypeScript checks (`tsc --noEmit`) |
| `npm test` | Run all unit tests in `src/lib/*.test.ts` via `tsx` and `node:test` |
| `npm run build` | Build production assets into `dist/` |
| `npm run preview` | Preview the built `dist/` folder |
| `npm run release` | Package `dist/` into `releases/slate-<version>.zip` |

Run `npm run lint`, `npm test`, and `npm run build` before opening a pull request. CI runs the same three checks.

## Project Layout

```text
src/
  App.tsx                     Main workspace shell, tabs, shortcuts, modals
  index.css                   Tailwind CSS v4 entry and theme variables
  components/                 React UI components
  data/
    logoPaths.ts              Official SVG mark and logotype paths
    mh3njThemes.ts            Slate Dark/Light + 34 themes from mh3nj/mh3nj-themes
    wallpapers.ts             Curated photo, gradient, and mesh presets
  hooks/
    useHistoryState.ts        Undo/redo state helper
  lib/
    antigravity.ts            Pure dot-field physics and auto-sleep checks
    capture.ts                2x PNG preview showcase rasterizer
    color.ts                  sRGB/HSL/WCAG math and helpers
    export.ts                 .tdesktop-theme, .attheme, .slate.json, importers
    exportExtra.ts            .tgios-theme, CSS variables, VS Code JSON importer
    generatorData.ts          Catalog of moods, worlds, harmonies, and rules
    generatorEngine.ts        Procedural OKLCH palette engine and recipe codes
    i18n/                     Core lookup, React provider, and 7 locale files
    masters.ts                23 master control definitions and 6 groups
    oklch.ts                  OKLCH conversion and gamut clamping
    paletteGen.ts             Helper palette builders and inversion
    project.ts                Project normalization and default presets
    semantic.ts               deriveFullPalette() mapping 23 masters -> 149 keys
    storage.ts                localStorage persistence and quota fallbacks
    studioThemes.ts           Studio theme CRUD, validation, visibility prefs
    types.ts                  Shared TypeScript types
    wallpaper.ts              Wallpaper math, SVG patterns, and Canvas bake
    zip.ts                    Minimal STORE-method ZIP writer and CRC32
    *.test.ts                 Unit tests (color, engine, generator, i18n)
docs/                         Architecture, translations, banners, screenshots
scripts/release.mjs           Versioned ZIP packager for dist/
```

For deeper notes on how these pieces connect, see [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Coding Guidelines

- **Keep logic React-free where possible.** Put color math, parsers, exporters, generator logic, and storage helpers under `src/lib/` so they stay easy to test with `node:test`.
- **Keep Slate 100% client-side and AI-free.** Do not add backend calls, analytics, or external LLM dependencies. The palette generator must stay deterministic and rule-based in OKLCH.
- **Avoid unnecessary packages.** Slate writes its own color math, ZIP archive builder, exporters, and canvas rasterizer. Discuss any new dependency in an issue first.
- **Use TypeScript and Tailwind CSS v4.** Follow existing CSS variable tokens (`--st-*`) so new UI elements automatically adapt to all 36 studio themes and custom themes.
- **Respect RTL and localization.** Never hardcode user-facing strings in components. Add keys to `src/lib/i18n/en.ts` and all other locale files, use logical spacing utilities (`ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`), add `rtl:rotate-180` to directional arrows, keep media play icons unmirrored, and wrap hex codes, contrast ratios, filenames, and code snippets in `<span dir="ltr">`.
- **Preserve generator contracts.** When adding a generator option or rule, keep `Break all color rules` genuinely unconstrained and keep `SLT-...` recipe codes deterministic for the same seed and config.
- **Write or update tests.** Any change under `src/lib/` should add or update a test in the matching `src/lib/*.test.ts` file.

## Translations

Slate ships with 7 locales (`en`, `fa`, `de`, `ko`, `zh`, `ja`, `ar`), each containing all 908 keys. See [docs/TRANSLATIONS.md](docs/TRANSLATIONS.md) for the exact step-by-step workflow and RTL verification checklist.

## Pull Request Process

1. Fork the repository and create a branch from `main` (for example, `fix/attheme-alpha` or `feat/new-pattern`).
2. Keep pull requests focused on one change. Avoid unrelated formatting edits.
3. Use clear, conventional commit messages when convenient:
   - `feat: add radial vignette clamp`
   - `fix: preserve alpha in .tdesktop-theme import`
   - `docs: document wallpaper export sizes`
   - `i18n: refine German contrast labels`
   - `test: cover VS Code JSON fallback`
4. Run `npm run lint`, `npm test`, and `npm run build`.
5. For visual changes, attach a before/after screenshot (both dark and light if relevant, and RTL if layout changed).
6. Fill out the pull request template with what changed and how you verified it.

## Releases (Maintainers)

1. Update the version in `package.json` and move entries from `[Unreleased]` to the new version in `CHANGELOG.md` (including the compare link at the bottom).
2. Run `npm run lint && npm test && npm run build && npm run release` locally to confirm `releases/slate-<version>.zip` builds cleanly.
3. Commit the version bump, push a matching tag (for example, `git tag v2.1.0 && git push origin v2.1.0`), and let [`.github/workflows/release.yml`](.github/workflows/release.yml) publish the GitHub release with the ZIP archive attached.
