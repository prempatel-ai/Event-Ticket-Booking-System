import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';
import { comparePngBuffers } from './compare.js';
import { mockLocalInterFonts } from './fonts.js';
import { REFERENCE_PATCHES } from './patches.js';
import { SCREENS } from './screens.js';

const extracted = JSON.parse(
  fs.readFileSync(new URL('../src/design/extracted.json', import.meta.url), 'utf8')
);

const APP_BASE = 'http://127.0.0.1:5173';
const REF_BASE = 'http://127.0.0.1:5174';
const OUT_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), 'output');
const onlySet = process.env.PARITY_ONLY
  ? new Set(
      process.env.PARITY_ONLY.split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    )
  : null;

async function waitForReady(page) {
  await page.evaluate(() => document.fonts.ready);
}

test('reference artboard size matches preview', async ({ page }) => {
  const screen = SCREENS[0];
  await mockLocalInterFonts(page);
  await page.setViewportSize({ width: screen.width, height: screen.height });
  await page.goto(`${REF_BASE}/${screen.file}`, { waitUntil: 'networkidle' });
  await waitForReady(page);
  expect(extracted.artboards[screen.file]).toEqual({ width: screen.width, height: screen.height });
});

test('reference renders Inter font', async ({ page }) => {
  await mockLocalInterFonts(page);
  await page.setViewportSize({ width: 1440, height: 2300 });
  await page.goto(`${REF_BASE}/Main.dc.html`, { waitUntil: 'networkidle' });
  await waitForReady(page);
  const family = await page.evaluate(() => getComputedStyle(document.body).fontFamily);
  expect(family.toLowerCase()).toContain('inter');
});

test('actual page has no horizontal scroll', async ({ page }) => {
  for (const w of [1440, 390]) {
    await page.setViewportSize({ width: w, height: 900 });
    await page.goto(`${APP_BASE}/admin?parity=1`, { waitUntil: 'networkidle' });
    await waitForReady(page);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth
    );
    expect(overflow).toBe(false);
  }
});

for (const screen of SCREENS) {
  if (onlySet && !onlySet.has(screen.id)) continue;

  test(`parity: ${screen.id}`, async ({ page }) => {
    if (screen.status === 'pending') {
      test.skip(true, `pending: ${screen.id} (${screen.file}) awaits later screen ticket`);
    }

    await mockLocalInterFonts(page);
    await page.setViewportSize({ width: screen.width, height: screen.height });

    await page.goto(`${REF_BASE}/${screen.file}`, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => document.body.innerText.includes('EventHub'));
    if (screen.referencePatches?.length) {
      for (const patchName of screen.referencePatches) {
        const fn = REFERENCE_PATCHES[patchName];
        if (fn) {
          await page.evaluate((src) => {
            const patch = new Function(`return ${src}`)();
            patch(document);
          }, fn.toString());
        }
      }
    }
    await waitForReady(page);
    const refShots = [];
    for (const clip of screen.clips) {
      refShots.push({ clip, buf: await page.screenshot({ clip, animations: 'disabled' }) });
    }

    await page.goto(`${APP_BASE}${screen.route}`, { waitUntil: 'networkidle' });
    await waitForReady(page);
    let totalDiff = 0;
    for (const { clip, buf: refBuf } of refShots) {
      const actualBuf = await page.screenshot({ clip, animations: 'disabled' });
      const res = comparePngBuffers(OUT_DIR, `${screen.id}-${clip.name}`, refBuf, actualBuf);
      process.stdout.write(
        `[PARITY] ${screen.id}-${clip.name}: ${res.diffPixels} differing pixels (${res.diffPath})\n`
      );
      totalDiff += res.diffPixels;
    }
    expect(totalDiff).toBeLessThanOrEqual(screen.maxDiffPixels);
  });
}
