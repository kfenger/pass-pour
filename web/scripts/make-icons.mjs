// Renders public/logo.svg into the PNG icons iOS and Android need.
// Usage: node scripts/make-icons.mjs   (needs Playwright + Chromium)
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const svg = readFileSync(join(root, 'public/logo.svg'), 'utf8');
const targets = [
  ['icons/icon-192.png', 192, 0],
  ['icons/icon-512.png', 512, 0],
  ['icons/maskable-512.png', 512, 0.12],
  ['icons/apple-touch-icon.png', 180, 0],
  ['icons/favicon-32.png', 32, 0],
];
const browser = await chromium.launch();
const page = await browser.newPage();
for (const [file, size, pad] of targets) {
  await page.setViewportSize({ width: size, height: size });
  const inner = Math.round(size * (1 - pad * 2));
  await page.setContent(`<html><body style="margin:0;background:#FF7A45;display:grid;place-items:center;width:${size}px;height:${size}px">
    <div style="width:${inner}px;height:${inner}px">${svg.replace('<svg ', '<svg width="100%" height="100%" ')}</div></body></html>`);
  writeFileSync(join(root, 'public', file), await page.screenshot({ omitBackground: false }));
  console.log('wrote', file);
}
await browser.close();
