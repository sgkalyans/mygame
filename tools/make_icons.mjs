// Renders icons/icon.svg to PNG icons (192, 512, 180 for iPhone home screens) with the headless browser. Run: node tools/make_icons.mjs
import { createRequire } from 'node:module'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright'), dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'icons'), svg = fs.readFileSync(path.join(dir, 'icon.svg'), 'utf8');
const b = await chromium.launch();
for (const size of [180, 192, 512]) {
  const p = await b.newPage({ viewport: { width: size, height: size } }); await p.setContent(`<body style="margin:0">${svg.replace('<svg ', `<svg width="${size}" height="${size}" `)}</body>`);
  fs.writeFileSync(path.join(dir, `icon-${size}.png`), await p.screenshot({ type: 'png' })); console.log('icon-' + size + '.png');
}
await b.close();
