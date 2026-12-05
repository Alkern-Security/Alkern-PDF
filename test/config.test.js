const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const compose = read('docker-compose.yml');
const bat = read('start.bat');

test('image is pinned to an exact version', () => {
  const m = compose.match(/image:\s*\S+stirling-pdf:(\S+)/);
  assert.ok(m, 'image line missing');
  assert.match(m[1], /^\d+\.\d+\.\d+$/);
  assert.ok(read('README.md').includes(`v${m[1]}`), 'README names another version');
});

test('bound to localhost only', () => {
  assert.match(compose, /"127\.0\.0\.1:3700:8080"/);
  assert.match(bat, /set SERVER_ADDRESS=127\.0\.0\.1/);
});

test('login off, analytics off (compose and JAR mode)', () => {
  for (const [name, text] of [['compose', compose], ['start.bat', bat]]) {
    assert.match(text, /SECURITY_ENABLELOGIN[:=]\s*"?false/, name);
    for (const k of ['SYSTEM_ENABLEANALYTICS', 'SYSTEM_ENABLEPOSTHOG', 'SYSTEM_ENABLESCARF', 'SYSTEM_ENABLEFEEDBACK']) {
      assert.match(text, new RegExp(`${k}[:=]\\s*"?false`), `${name}: ${k}`);
    }
  }
});

test('runtime data and secrets are git-ignored', () => {
  const gi = read('.gitignore').split(/\r?\n/);
  for (const p of ['.env', 'configs/', 'logs/', 'storage/', 'pipeline/', 'bin/*.jar']) assert.ok(gi.includes(p), p);
});

test('no initial-login settings left', () => {
  assert.doesNotMatch(compose + bat, /SECURITY_INITIALLOGIN/);
});

test('UI rules: rail, docs and tools are patched', () => {
  const ui = require('../scripts/ui-rules');
  const src = 'x({groups:[F,P],onReturnHome:()=>1,onOpenDocs:S,docsActive:d,onInvite:1});onOpenDocs:s,docsActive:a=!1;s.hideUnavailableTools&&(!b||x)||(k[v]=g)';
  assert.deepStrictEqual(ui.misses(src), []);
  const out = ui.patchJs(src);
  assert.match(out, /filter\(i=>!i\.disabled\)/);
  assert.match(out, /onOpenDocs:void 0,docsActive/);
  assert.match(out, /\(!b\|\|x\|\|g\.subcategoryId==="developerTools"\)\|\|\(k\[v\]=g\)/);
  assert.strictEqual(ui.patchJs(out), out);
  assert.strictEqual(ui.addCss(ui.addCss('a{}')), ui.addCss('a{}'));
});

test('phone features off (localhost only)', () => {
  for (const text of [compose, bat]) {
    for (const k of ['SYSTEM_ENABLEMOBILESCANNER', 'SYSTEM_ENABLEMOBILESIGNATURE']) assert.match(text, new RegExp(`${k}[:=]\\s*"?false`));
  }
});

test('index.html gets versioned bundle URLs (assets are cached for a year)', () => {
  const ui = require('../scripts/ui-rules');
  const src = '<script type="module" crossorigin src="./assets/index-A1.js"></script><link href="./assets/index-B2.css"><link href="./assets/vendor-x.js">';
  const once = ui.version(src, () => 'abc');
  assert.match(once, /importmap">\{"imports":\{"\.\/assets\/index-A1\.js":"\.\/assets\/index-A1\.js\?v=abc"\}\}/);
  assert.match(once, /src="\.\/assets\/index-A1\.js\?v=abc"/);
  assert.match(once, /href="\.\/assets\/index-B2\.css\?v=abc"/);
  assert.match(once, /href="\.\/assets\/vendor-x\.js"/);
  assert.ok(once.indexOf('importmap') < once.indexOf('type="module"'));
  assert.match(ui.version(once, () => 'def'), /index-A1\.js\?v=def"/);
  assert.strictEqual((ui.version(once, () => 'def').match(/importmap/g) || []).length, 1);
});

