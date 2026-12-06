# Alkern PDF

[Stirling-PDF](https://github.com/Stirling-Tools/Stirling-PDF) **v3.5.0** (pinned), set up to run privately on your own machine under your own name and logos: merge, split, compress, OCR, convert, sign, redact, watermark and the rest of the Stirling toolset in the browser. Files are processed locally; analytics and telemetry are off.

![Alkern PDF home screen](docs/screenshots/home.png)

| Merge | Tools |
|---|---|
| [![Merge tool with three documents loaded](docs/screenshots/merge.png)](docs/screenshots/merge.png) | Every Stirling tool runs in the browser against the local engine: merge, split, compress, OCR, convert, sign, redact and more. |

<sub>Screenshots use fictional sample documents (Acme Corp).</sub>

- URL: http://localhost:3700 (bound to 127.0.0.1 only)
- Login: **off**, safe only because it is bound to localhost. Put a sign-in in front (for example a reverse proxy with forward authentication) before you expose it to anyone else.

## Engine

Install one engine yourself:

| Engine | What to install | Notes |
|---|---|---|
| **Docker** (recommended) | Docker Engine or Docker Desktop | Image `docker.stirlingpdf.com/stirlingtools/stirling-pdf:3.5.0`, includes LibreOffice + Tesseract (OCR, Office conversion). About 4 GB RAM. Check Docker Desktop's licence terms for company use. |
| **JAR** | Java 25 (e.g. Eclipse Temurin) + `Stirling-PDF-with-login.jar` from the official [v3.5.0 release](https://github.com/Stirling-Tools/Stirling-PDF/releases) into `bin/` | OCR and Office conversion need Tesseract / LibreOffice installed separately. |

`start.bat` (Windows) uses Docker if it is on PATH, otherwise the JAR. On Linux / macOS: `docker compose up`.

## First start

1. Run `start.bat` (or `docker compose up`). With Docker the first start pulls the image (a few GB).
2. Open http://localhost:3700.

## Your name and logos

- **Name:** `UI_APPNAMENAVBAR` in `docker-compose.yml` and `start.bat` (default `Alkern PDF`).
- **Logos:** put `mark.png`, `wordmark.png` and `wordmark-white.png` in `branding/` (sizes in `branding/README.md`), then `node scripts/branding.js`. It builds every logo Stirling uses (navbar wordmark light/dark, login header, icon, tooltip, favicon) into `customFiles/static/{modern-logo,classic-logo}/` and the root favicons. Restart and hard-reload the browser (Ctrl+Shift+R).
- **White label:** `node scripts/debrand.js [path-to-jar]` copies index.html, the manifests and the UI bundles out of the JAR, replaces the visible product name with `APP_NAME` / `APP_BRAND` (defaults `Alkern PDF` / `Alkern`; file names, paths and URLs untouched) and writes them to `customFiles/static/` (git-ignored, generated). `start.bat` runs it when `customFiles/static/index.html` is missing. **After every upgrade: delete `customFiles/static/assets` and `index.html`, then start again** (bundle names change per release). Docker mode: run the script once with the JAR in `bin/`.
- Analytics, PostHog, Scarf, the feedback button, update notices and the desktop-app slide are off; unavailable tools (OCR, Office conversion without the engine) are hidden.
- Hidden by `scripts/ui-rules.js` (applied by `debrand.js`): anything unusable without login (Processor, shared signing sessions), unavailable tools, the Developer Tools group, documentation links. Phone upload / phone signature are off (localhost only). `debrand.js` warns when a rule no longer matches after an upgrade.
- Vendor links (footer Terms / Privacy fallback, Discord, GitHub issues) are hidden by CSS. Known leftover: vendor plan / install text in Settings for admins.

## Layout

| Path | Git | What |
|---|---|---|
| `docker-compose.yml`, `start.bat` | yes | Engine pin and settings |
| `scripts/` | yes | Logo builder, white-label patcher, UI rules |
| `branding/*.png`, `customFiles/static/` | no | Your logos and the generated UI files |
| `configs/`, `logs/`, `storage/`, `pipeline/` | no | Runtime data: settings.yml, user DB, uploaded files |
| `bin/*.jar` | no | JAR engine |

Upgrade: change the tag in `docker-compose.yml` (and the JAR), read the release notes for breaking changes first (e.g. 3.5.0 removed PDF→.doc), run `npm test`.

## License

MIT for the files in this repository, see `LICENSE`. Stirling-PDF itself is licensed by its authors (see their repository); this project only configures and patches the UI of an unmodified official release on your machine. Not affiliated with Stirling-Tools.

## Support
This tool is free and open source. If it saves you some time, you can support the work here:

[![Support me on Ko-fi](https://img.shields.io/badge/Ko--fi-Support%20Alkern-F2A33A?logo=ko-fi&logoColor=white)](https://ko-fi.com/alkern)

Contact: [LinkedIn](https://www.linkedin.com/in/kevinalkern) · [Ko-fi](https://ko-fi.com/alkern)
