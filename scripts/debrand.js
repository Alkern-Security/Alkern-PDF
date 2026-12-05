// Removes the Stirling name from the UI: copies the text files the browser gets
// (index.html, manifests, UI bundles) out of the JAR, replaces the visible name
// and writes the patched copies to customFiles/static/ (they override the JAR's).
// Paths, file names and URLs stay as they are, so nothing breaks.
// Runs from start.bat when customFiles/static/index.html is missing; re-run after
// every Stirling-PDF upgrade (the bundles have new hashed names).
// Usage: node scripts/debrand.js [path-to-jar]
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const ui = require('./ui-rules');

const NAME = process.env.APP_NAME || 'Alkern PDF';
const BRAND = process.env.APP_BRAND || 'Alkern';
const root = path.join(__dirname, '..');
const jar = path.resolve(process.argv[2] || path.join(root, 'bin', 'Stirling-PDF-with-login.jar'));
const out = path.join(root, 'customFiles', 'static');

// Visible text only: not preceded by a letter, digit, path or identifier char,
// not followed by "-" or "." (file names like Stirling-PDF-server.jar) or letters
// (StirlingPDFLogo..., StirlingTools).
const B = String.raw`(?<![A-Za-z0-9_$/.\\-])`;
const rules = [
  [new RegExp(String.raw`${B}Stirling[ \-‑]PDF(?![-\w\\]|\.\w)`, 'g'), NAME],
  [new RegExp(String.raw`${B}Stirling(?=[ '’"\x60<!?,;:)]|\\'|\.(?![a-z]))`, 'g'), BRAND],
  [/"Stirling\.com"/g, '"Cloud"'],
  // Login is off: never show the "For System Administrators: enable login" banner.
  [/return(!\w+\|\|\w+\?null:\w+\.jsxs\(\w+,\{withBorder:!0,p:"md",radius:"md",style:\{background:"var\(--mantine-color-blue-0\)")/g, 'return!0||$1'],
];
const patch = (s) => rules.reduce((t, [re, to]) => t.replace(re, to), s);

// Translations are plain text, so every "Stirling" goes (incl. Stirling-konto,
// Stirlinget, Stirling이), except URLs/paths and the X-Stirling-* header names.
const toml = (s) => s
  .replace(/(?<![/.\w]|X-)Stirling[ \-‑]PDF(?![-\w])/g, NAME)
  .replace(/(?<![/.\w]|X-)Stirling(?![-.]?(?:Tools|Signature)|[-\w]*\.(?:jar|exe|msi|com)\b)/g, BRAND);

function html(s) {
  return patch(s)
    .replace(/<title>[^<]*<\/title>/g, "<title>PDF Operation</title>")
    .replace(/ - 30M\+ Downloads/g, '');
}

if (!fs.existsSync(jar)) { console.error(`JAR not found: ${jar}`); process.exit(1); }
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pdf-tools-'));
try {
  // Windows tar (bsdtar) reads zip; only the static web folder (no executables).
  const tar = path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'tar.exe');
  execFileSync(tar, ['-xf', jar, '-C', tmp, 'BOOT-INF/classes/static/index.html',
    'BOOT-INF/classes/static/manifest.json', 'BOOT-INF/classes/static/site.webmanifest',
    'BOOT-INF/classes/static/assets', 'BOOT-INF/classes/static/locales'], { stdio: 'inherit' });
  const src = path.join(tmp, 'BOOT-INF', 'classes', 'static');
  const jobs = [['index.html', html], ['manifest.json', patch], ['site.webmanifest', patch]];
  // UI text per language (locales/<lang>/translation.toml)
  for (const lang of fs.readdirSync(path.join(src, 'locales'))) {
    const rel = path.join('locales', lang, 'translation.toml');
    if (fs.existsSync(path.join(src, rel))) jobs.push([rel, toml]);
  }
  // The brandmark is an inline SVG (two red shapes) in the bundle: hide its shapes
  // and paint your mark (scripts/branding.js) as the SVG's background instead, when it exists.
  const hasMark = fs.existsSync(path.join(out, 'modern-logo', 'StirlingPDFLogoNoTextDark.svg'));
  const markCss = '\n' + (hasMark ? '.sui-brandmark g,.sui-logo__mark g{display:none}' +
    '.sui-brandmark,.sui-logo__mark{background:url(/modern-logo/StirlingPDFLogoNoTextDark.svg) center/contain no-repeat}' : '') +
    // Settings: hide entries that are disabled without login (Server, Monitoring),
    // and a whole group when none of its entries is usable.
    '.modal-nav-item[aria-disabled="true"]{display:none}' +
    '.modal-nav-section[data-group]:not(:has(.modal-nav-item:not([aria-disabled="true"]))){display:none}' +
    // Vendor links (footer Terms / Privacy fallback, Discord, GitHub issues; settings):
    // nothing of ours to link to, so they are not shown.
    'a[href*="stirling.com"],a[href*="stirlingpdf.com"],a[href*="discord.gg"],a[href*="github.com/Stirling-Tools"]{display:none!important}\n';
  let ruled = false;
  for (const f of fs.readdirSync(path.join(src, 'assets'))) {
    if (/^index-[\w-]+\.css$/.test(f)) jobs.push([path.join('assets', f), (s) => ui.addCss(patch(s) + markCss)]);
    else if (/^index-[\w-]+\.js$/.test(f)) jobs.push([path.join('assets', f), (s) => {
      const miss = ui.misses(s);
      if (miss.length < ui.jsRules.length) {
        ruled = true;
        if (miss.length) console.warn(`debrand: UI rules without a match in ${f}: ${miss.join(', ')}`);
      }
      return ui.patchJs(patch(s));
    }]);
    else if (/\.(js|css)$/.test(f)) jobs.push([path.join('assets', f), patch]);
  }
  let written = 0;
  // Logos bundled with a hash in assets/ (e.g. StirlingProcessorLogoWhiteText-<hash>.svg):
  // serve your version from customFiles/static/modern-logo/<name>.svg (scripts/branding.js).
  const alias = { 'wordmark-dark': 'BrandTextDark', 'wordmark-light': 'BrandTextLight' };
  for (const f of fs.readdirSync(path.join(src, 'assets'))) {
    const m = f.match(/^(\w*Logo\w*|wordmark-dark|wordmark-light|logo512)-[\w-]+\.(svg|png)$/);
    const own = m && path.join(out, 'modern-logo', (alias[m[1]] || m[1]) + '.' + m[2]);
    if (!own || !fs.existsSync(own)) continue;
    fs.mkdirSync(path.join(out, 'assets'), { recursive: true });
    fs.copyFileSync(own, path.join(out, 'assets', f));
    written++;
  }
  for (const [rel, fn] of jobs) {
    const from = path.join(src, rel);
    if (!fs.existsSync(from)) continue;
    const before = fs.readFileSync(from, 'utf8');
    const after = fn(before);
    if (after === before) continue;
    fs.mkdirSync(path.dirname(path.join(out, rel)), { recursive: true });
    fs.writeFileSync(path.join(out, rel), after);
    written++;
  }
  if (!ruled) console.warn('debrand: no bundle matched the UI rules, check scripts/ui-rules.js');
  const page = path.join(out, 'index.html');
  fs.writeFileSync(page, ui.version(fs.readFileSync(page, 'utf8'), ui.hashIn(path.join(out, 'assets'))));
  // The JAR ships .gz/.br copies; the server would serve those (with the Stirling
  // content) to browsers that accept them. Give every override its own .gz/.br.
  const zlib = require('node:zlib');
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
  let packed = 0;
  for (const f of walk(out)) {
    if (/\.(gz|br)$/.test(f)) continue;
    const buf = fs.readFileSync(f);
    fs.writeFileSync(f + '.gz', zlib.gzipSync(buf, { level: 9 }));
    fs.writeFileSync(f + '.br', zlib.brotliCompressSync(buf));
    packed++;
  }
  console.log(`debrand: ${written} files written, ${packed} compressed (.gz/.br) in customFiles/static`);
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
