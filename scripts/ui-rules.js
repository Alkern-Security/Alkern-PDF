// UI entries that are not shown: anything that cannot be used in
// this setup (no login), and documentation. Used by debrand.js for every build.
// Run directly to patch the already generated bundles only (index js + css):
//   node scripts/ui-rules.js
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');

const jsRules = [
  // Left rail: leave out disabled items (Processor). They return once usable.
  ['rail: disabled items', /groups:\[(\w+),(\w+)\],onReturnHome:/g,
    'groups:[$1,$2].map(g=>g.filter(i=>!i.disabled)),onReturnHome:'],
  // Left rail: no Documentation button.
  ['rail: documentation', /onOpenDocs:(?!void 0)\w+,docsActive:(?=\w+,)/g, 'onOpenDocs:void 0,docsActive:'],
  // Tools: unavailable ones always hidden (not only by preference), no Developer Tools group.
  ['tools: unavailable + developer tools', /\w+\.hideUnavailableTools&&\(!(\w+)\|\|(\w+)\)\|\|\((\w+)\[(\w+)\]=(\w+)\)/g,
    '(!$1||$2||$5.subcategoryId==="developerTools")||($3[$4]=$5)'],
];

const css = '\n/* ui-rules */' +
  // Shared signing needs login + storage.
  '.sign-menu--unavailable .sign-menu__sessions{display:none}' +
  // Links to the documentation sites.
  'a[href*="docs.stirlingpdf.com"],a[href*="registry.scalar.com"],a[href*="app.swaggerhub.com"]{display:none!important}' +
  // Setting without effect: unavailable tools are always hidden.
  '#setting-hide-unavailable-tools{display:none!important}' +
  // Login: a wide wordmark is sized by width (the vendor sets a height).
  '.auth-logo-block img.auth-logo-header{width:17rem;max-width:100%;height:auto}' +
  // Login in the brand colors.
  'body:has(.auth-logo-block){--brand-a:#0891b2;--brand-b:#7c3aed}' +
  'body:has(.auth-logo-block)::before{content:"";position:fixed;inset:0;pointer-events:none;z-index:1;' +
  'background:radial-gradient(38rem 26rem at 22% 18%,color-mix(in srgb,var(--brand-a) 30%,transparent),transparent 70%),' +
  'radial-gradient(36rem 26rem at 80% 85%,color-mix(in srgb,var(--brand-b) 26%,transparent),transparent 70%)}' +
  'button.oauth-button-fullwidth.oauth-button-fullwidth.oauth-button-fullwidth{border:0;color:#fff;background:linear-gradient(100deg,var(--brand-a),var(--brand-b));' +
  'box-shadow:0 6px 22px color-mix(in srgb,var(--brand-a) 40%,transparent);transition:filter .15s}' +
  'button.oauth-button-fullwidth.oauth-button-fullwidth.oauth-button-fullwidth:hover:not(:disabled){filter:brightness(1.12)}' +
  'button.oauth-button-fullwidth.oauth-button-fullwidth *{color:#fff}' +
  // Login title under the logo.
  '.auth-logo-block::after{content:"PDF Tools";margin-top:1.1rem;color:var(--c-text);font-size:1.5rem;font-weight:700;letter-spacing:.01em}' +
  // Login footer: no vendor links.
  '.footer-link{display:none!important}' +
  'div:has(>div>.footer-link){background:transparent!important;border-top-color:transparent!important}\n';

const patchJs = (s) => jsRules.reduce((t, [, re, to]) => t.replace(re, to), s);
const addCss = (s) => s.replace(/\n\/\* ui-rules \*\/[\s\S]*$/, '') + css;

// Names of the rules that do not match exactly once (an upgrade changed the bundle).
const misses = (s) => jsRules.filter(([, re]) => (s.match(re) || []).length !== 1).map(([name]) => name);

// Assets are served immutable for a year, so a changed bundle needs a new URL: add
// ?v=<content hash> to the main bundle and stylesheet in index.html. The import map
// sends the other chunks' imports to the same URL (otherwise the app loads twice).
function version(html, hashOf) {
  let s = html.replace(/\s*<script type="importmap">[^<]*<\/script>/, '');
  const imports = {};
  s = s.replace(/"(\.\/assets\/(index-[\w-]+\.(js|css)))(?:\?v=\w+)?"/g, (m, url, name, ext) => {
    const h = hashOf(name);
    if (!h) return m;
    if (ext === 'js') imports[url] = `${url}?v=${h}`;
    return `"${url}?v=${h}"`;
  });
  if (!Object.keys(imports).length) return s;
  return s.replace(/<script type="module"/, (m) => `<script type="importmap">${JSON.stringify({ imports })}</script>\n    ${m}`);
}
const hashIn = (dir) => (name) => {
  const p = path.join(dir, name);
  return fs.existsSync(p) && crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex').slice(0, 10);
};

module.exports = { version, hashIn, jsRules, patchJs, addCss, misses, css };

if (require.main === module) {
  const dir = path.join(__dirname, '..', 'customFiles', 'static', 'assets');
  const files = fs.readdirSync(dir);
  const write = (f, s) => {
    const buf = Buffer.from(s), p = path.join(dir, f);
    fs.writeFileSync(p, buf);
    fs.writeFileSync(p + '.gz', zlib.gzipSync(buf, { level: 9 }));
    fs.writeFileSync(p + '.br', zlib.brotliCompressSync(buf));
    console.log('patched', f);
  };
  const main = files.filter((f) => /^index-[\w-]+\.js$/.test(f))
    .find((f) => !misses(fs.readFileSync(path.join(dir, f), 'utf8')).length);
  if (main) write(main, patchJs(fs.readFileSync(path.join(dir, main), 'utf8')));
  else console.log('no bundle where every rule matches (already patched, or changed by an upgrade)');
  for (const f of files.filter((n) => /^index-[\w-]+\.css$/.test(n))) {
    const s = fs.readFileSync(path.join(dir, f), 'utf8');
    if (addCss(s) !== s) write(f, addCss(s));
  }
  const page = fs.readFileSync(path.join(dir, '..', 'index.html'), 'utf8');
  const next = version(page, hashIn(dir));
  if (next !== page) write(path.join('..', 'index.html'), next);
}
