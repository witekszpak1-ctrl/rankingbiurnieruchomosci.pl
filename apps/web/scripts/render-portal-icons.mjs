// Generuje pliki ikon portali 3-8 z brand/marks.json do brand/<slug>/ (icon.svg, apple-icon.png 180,
// icon-192.png, icon-512.png, favicon.ico 16/32/48). Portal nieruchomosci ma własne pliki i jest pomijany.
// Uruchomienie z katalogu apps/web:  node scripts/render-portal-icons.mjs [slug ...]
// Wymaga pakietu playwright (Chromium) jak scripts/render_icons.cjs; wynik trafia do repozytorium.
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const marks = JSON.parse(fs.readFileSync(path.join(root, "brand/marks.json"), "utf8"));

// Te funkcje muszą dawać to samo co lib/brand-marks.ts (pilnuje tego tests/brand-marks.test.ts).
const glyph = (m, c) => m.glyph.replaceAll("{c2}", c.c2).replaceAll("{c}", c.c);
const scaled = (m) =>
  `<g transform="translate(32 32) scale(${m.icon.scale}) translate(-32 -32)">${glyph(m, m.icon)}</g>`;
const iconSvg = (m) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">` +
  `<rect width="64" height="64" rx="${m.icon.r}" fill="${m.icon.bg}"/>${scaled(m)}</svg>`;
const appleSvg = (m) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">` +
  `<rect width="64" height="64" fill="${m.icon.bg}"/>${scaled(m)}</svg>`;

/** ICO z obrazów PNG (16, 32, 48 px), układ jak w poprzednim favicon.ico. */
function ico(pngs) {
  const head = Buffer.alloc(6 + 16 * pngs.length);
  head.writeUInt16LE(0, 0);
  head.writeUInt16LE(1, 2);
  head.writeUInt16LE(pngs.length, 4);
  let offset = head.length;
  pngs.forEach(({ size, buf }, i) => {
    const o = 6 + 16 * i;
    head.writeUInt8(size, o);
    head.writeUInt8(size, o + 1);
    head.writeUInt16LE(1, o + 4);
    head.writeUInt16LE(32, o + 6);
    head.writeUInt32LE(buf.length, o + 8);
    head.writeUInt32LE(offset, o + 12);
    offset += buf.length;
  });
  return Buffer.concat([head, ...pngs.map((p) => p.buf)]);
}

const only = process.argv.slice(2);
const slugs = Object.keys(marks).filter((k) => !k.startsWith("_") && (only.length === 0 || only.includes(k)));
const browser = await chromium.launch();
async function png(svg, size, transparent) {
  const page = await browser.newPage({ viewport: { width: size, height: size }, deviceScaleFactor: 1 });
  await page.setContent(
    `<html><body style="margin:0;background:transparent">${svg.replace("<svg ", `<svg style="display:block;width:${size}px;height:${size}px" `)}</body></html>`,
  );
  const buf = await page.screenshot({ clip: { x: 0, y: 0, width: size, height: size }, omitBackground: transparent });
  await page.close();
  return buf;
}
for (const slug of slugs) {
  const m = marks[slug];
  const dir = path.join(root, "brand", slug);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "icon.svg"), iconSvg(m));
  fs.writeFileSync(path.join(dir, "apple-icon.png"), await png(appleSvg(m), 180, false));
  fs.writeFileSync(path.join(dir, "icon-192.png"), await png(iconSvg(m), 192, true));
  fs.writeFileSync(path.join(dir, "icon-512.png"), await png(iconSvg(m), 512, true));
  const icos = [];
  for (const size of [16, 32, 48]) icos.push({ size, buf: await png(iconSvg(m), size, true) });
  fs.writeFileSync(path.join(dir, "favicon.ico"), ico(icos));
  console.log("zapisano brand/" + slug);
}
await browser.close();
