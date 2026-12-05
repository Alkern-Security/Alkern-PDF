// Builds your logo set for Stirling-PDF from branding/*.png (mark.png 256x256, wordmark.png and
// wordmark-white.png 900x303, transparent background)
// into customFiles/static/{modern-logo,classic-logo}/ and the root favicons.
// Run: node scripts/branding.js, then restart start.bat and hard-reload the browser.
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const src = (f) => fs.readFileSync(path.join(root, 'branding', f));
const b64 = (buf) => buf.toString('base64');

const mark = src('mark.png');                 // 256 x 256 icon
const word = src('wordmark.png');             // 900 x 303, blue text (light mode)
const wordWhite = src('wordmark-white.png');  // 900 x 303, white text (dark mode)

// Crop the padding around the wordmark with the viewBox.
const wordSvg = (png) =>
  `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="60 60 780 180" width="130" height="30">` +
  `<image width="900" height="303" href="data:image/png;base64,${b64(png)}"/></svg>\n`;
// Dark login: rocket in color (from the light wordmark) + white text.
const colorDarkSvg = () =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="60 60 780 180" width="130" height="30">` +
  `<defs><clipPath id="r"><rect x="60" y="60" width="140" height="180"/></clipPath><clipPath id="t"><rect x="200" y="60" width="640" height="180"/></clipPath></defs>` +
  `<g clip-path="url(#r)"><image width="900" height="303" href="data:image/png;base64,${b64(word)}"/></g>` +
  `<g clip-path="url(#t)"><image width="900" height="303" href="data:image/png;base64,${b64(wordWhite)}"/></g></svg>\n`;
// Text only (no rocket): for the UI slots that already show the brandmark beside it.
const textSvg = (png) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="205 105 630 120" width="126" height="24">` +
  `<image width="900" height="303" href="data:image/png;base64,${b64(png)}"/></svg>\n`;
const markSvg = () =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="100" height="100">` +
  `<image width="256" height="256" href="data:image/png;base64,${b64(mark)}"/></svg>\n`;

// ICO with one 256x256 PNG entry (valid since Windows Vista, every current browser).
function ico(png) {
  const head = Buffer.alloc(22);
  head.writeUInt16LE(0, 0); head.writeUInt16LE(1, 2); head.writeUInt16LE(1, 4);
  head.writeUInt8(0, 6); head.writeUInt8(0, 7); // 0 = 256 px
  head.writeUInt16LE(1, 10); head.writeUInt16LE(32, 12);
  head.writeUInt32LE(png.length, 14); head.writeUInt32LE(22, 18);
  return Buffer.concat([head, png]);
}

const files = {
  'StirlingPDFLogoBlackText.svg': wordSvg(word),
  'StirlingPDFLogoGreyText.svg': wordSvg(word),
  'StirlingPDFLogoWhiteText.svg': wordSvg(wordWhite),
  'StirlingLogoBlackText.svg': wordSvg(word),
  'StirlingLogoWhiteText.svg': wordSvg(wordWhite),
  'LoginLightModeHeader.svg': wordSvg(word),
  'LoginDarkModeHeader.svg': colorDarkSvg(),
  'StirlingProcessorLogoBlackText.svg': wordSvg(word),
  'StirlingProcessorLogoWhiteText.svg': wordSvg(wordWhite),
  'StirlingProcessorLogoNoText.svg': markSvg(),
  'BrandTextLight.svg': textSvg(word),
  'BrandTextDark.svg': textSvg(wordWhite),
  'StirlingPDFLogoNoTextDark.svg': markSvg(),
  'StirlingPDFLogoNoTextLight.svg': markSvg(),
  'logo-tooltip.svg': markSvg(),
  'favicon.ico': ico(mark),
  'logo192.png': mark,
  'logo512.png': mark,
};

const out = path.join(root, 'customFiles', 'static');
for (const dir of ['modern-logo', 'classic-logo']) {
  fs.mkdirSync(path.join(out, dir), { recursive: true });
  for (const [name, data] of Object.entries(files)) fs.writeFileSync(path.join(out, dir, name), data);
}
fs.writeFileSync(path.join(out, 'favicon.ico'), ico(mark));
fs.writeFileSync(path.join(out, 'favicon.png'), mark);
fs.writeFileSync(path.join(out, 'favicon.svg'), markSvg());
console.log(`wrote ${Object.keys(files).length * 2 + 3} files to customFiles/static`);
