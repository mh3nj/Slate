# Security Policy

## Supported Versions

| Version | Supported |
| --- | --- |
| 2.x | Yes |
| 1.x | No |

## Reporting a Vulnerability

Please do not open a public GitHub issue for security vulnerabilities.

Instead, use GitHub's private vulnerability reporting feature on this repository if available (under the **Security** tab), or reach out directly to `@mh3nj` via [github.com/mh3nj](https://github.com/mh3nj) or [mh3n.com](https://mh3n.com).

Include as much of the following as you can:
- A clear description of the issue and potential impact.
- Step-by-step reproduction instructions.
- Any sample file that triggers the issue (for example, a malformed `.slate.json`, `.tdesktop-theme`, `.attheme`, `.tgios-theme`, VS Code JSON, or `.svg`).
- The browser and operating system used.

You can expect an initial response within **72 hours**. Once a fix is verified, we will publish a patch release and credit you if you would like.

## Scope

Slate is a static, client-side web application. It has no user accounts, no backend database, no server-side API calls, and no telemetry. All data stays inside the browser's memory and `localStorage`.

Because Slate parses user-supplied files locally, the main areas in scope are:
- **Theme and project parsers**: `.slate.json`, `.tdesktop-theme`, `.tdesktop-palette`, `.attheme`, `.tgios-theme`, and VS Code theme JSON imports.
- **Custom SVG logo upload**: sanitization of `viewBox`, `<path>` data, and attribute stripping to prevent script execution or unexpected markup injection.
- **Wallpaper and image imports**: handling of malformed raster files, oversized inputs, and `localStorage` quota/serialization behavior.
- **CSS variable injection and XSS**: ensuring imported strings, theme names, or color values cannot break out of inline styles or DOM attributes.
- **Recipe codes and local storage**: safe parsing of pasted `SLT-...` codes and tampered `localStorage` entries without crashes or prototype pollution.
