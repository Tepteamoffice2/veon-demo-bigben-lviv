// Key scenarios of the demo homepage (Playwright from ~/.veon/tools or the project).
// Usage: node tests/e2e.mjs [url]   (default http://localhost:4321/; run `npm run dev` or `npm run preview` first)
import { createRequire } from 'node:module';
import os from 'node:os';
import fs from 'node:fs';
import path from 'node:path';

const url = process.argv[2] || 'http://localhost:4321/';
function loadPw() {
  for (const base of [process.cwd(), process.env.VEON_TOOLS_DIR, path.join(os.homedir(), '.veon', 'tools')].filter(Boolean)) {
    try { return createRequire(path.join(base, 'noop.js'))('playwright'); } catch { /* next */ }
  }
  console.error('Playwright not found (~/.veon/tools or npm i -D playwright).');
  process.exit(2);
}
const { chromium } = loadPw();
let failed = 0;
const ok = (cond, msg) => { console.log(`${cond ? 'PASS' : 'FAIL'}  ${msg}`); if (!cond) failed++; };

async function launch() {
  const tries = [];
  if (process.env.CHROME_PATH) tries.push({ executablePath: process.env.CHROME_PATH });
  try { const env = JSON.parse(fs.readFileSync(path.join(os.homedir(), '.veon', 'env.json'), 'utf8')); if (env.chrome_path && fs.existsSync(env.chrome_path)) tries.push({ executablePath: env.chrome_path }); } catch { /* none */ }
  tries.push({ channel: 'chrome' }, {});
  let err;
  for (const t of tries) { try { return await chromium.launch({ headless: true, ...t }); } catch (e) { err = e; } }
  throw err;
}
const browser = await launch();
try {
  // 1. Structure and links
  {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await page.goto(url, { waitUntil: 'networkidle' });
    ok((await page.locator('h1').count()) === 1, 'one H1');
    ok((await page.locator('h1').innerText()).replace(/\s+/g, ' ').trim() === 'Курси іноземних мов у Львові', 'H1 text exact');
    for (const id of ['hero', 'languages', 'poland', 'format', 'services', 'kids', 'contacts']) ok(await page.locator(`section#${id}`).count() === 1, `section #${id}`);
    ok((await page.locator('meta[name="robots"][content*="noindex"]').count()) === 1, 'noindex');
    const hrefs = await page.$$eval('a[href]', (as) => as.map((a) => a.getAttribute('href')));
    ok(!hrefs.some((h) => /bigben\.lviv\.ua/i.test(h)), 'no links to the old site');
    ok(!hrefs.some((h) => h === '#' || h === ''), 'no empty links');
    const bad = hrefs.filter((h) => !(h.startsWith('#') || h.startsWith('tel:') || h.startsWith('mailto:') || h.startsWith('https://www.google.com/maps/')));
    ok(bad.length === 0, `only anchors, tel:, mailto:, map links ${bad.join(' ')}`);
    const fl = await page.$$eval('.future-link', (els) => els.every((e) => !e.hasAttribute('href') && e.getAttribute('aria-disabled') === 'true'));
    ok(fl, 'FutureLink: no href, aria-disabled');
    const recs = await page.$$eval('[data-rec]', (els) => [...new Set(els.flatMap((e) => e.dataset.rec.split(',')))].sort());
    ok(['R-001', 'R-002', 'R-003', 'R-009'].every((r) => recs.includes(r)), `data-rec present: ${recs.join(',')}`);
    // FutureLink tooltip on focus
    await page.locator('.future-link').first().focus();
    await page.waitForTimeout(400);
    ok(await page.locator('.future-link').first().locator('.future-link__note').evaluate((n) => getComputedStyle(n).opacity !== '0'), 'FutureLink note visible on focus');

    // 2. C2: choose German, mailto with subject
    await page.click('[data-switch] [data-pick="de"]');
    ok(await page.locator('#lang-de').isVisible() && !(await page.locator('#lang-en').isVisible()), 'switch to German shows its panel');
    const mail = await page.locator('#lang-de a[href^="mailto:"]').getAttribute('href');
    ok(decodeURIComponent(mail).includes('Курс німецької мови'), 'German mailto subject');
    ok((await page.locator('[data-pick="de"][aria-pressed="true"]').count()) === 1, 'aria-pressed on chosen language');
    // hero self-name opens Polish
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.click('.hero__name[data-pick="pl"]');
    await page.waitForTimeout(900);
    ok(await page.locator('#lang-pl').isVisible(), 'hero «Polski» opens Polish panel');
    // C1: Poland anchor + call
    ok((await page.locator('#poland a[href="tel:+380965852615"]').count()) >= 1, 'call in #poland');
    ok((await page.locator('#contacts a[href^="https://www.google.com/maps/"]').count()) === 1, 'route link in #contacts');
    await page.close();
  }

  // 3. No horizontal scroll; key controls inside the viewport
  for (const w of [320, 375, 390, 768, 1024, 1280, 1440]) {
    const page = await browser.newPage({ viewport: { width: w, height: 844 } });
    await page.goto(url, { waitUntil: 'networkidle' });
    const r = await page.evaluate(() => {
      const de = document.documentElement;
      const outside = [...document.querySelectorAll('h1, h2, .btn, .site-header a, .site-header button, .contacts__phone, .lang-panel__giant')]
        .filter((e) => e.offsetParent && (e.getBoundingClientRect().right > de.clientWidth + 1 || e.getBoundingClientRect().left < -1))
        .map((e) => e.className || e.tagName);
      return { sw: de.scrollWidth, cw: de.clientWidth, outside };
    });
    ok(r.sw <= r.cw && r.outside.length === 0, `${w}px: no horizontal scroll (${r.sw}/${r.cw}) ${r.outside.join(' ')}`);
    await page.close();
  }

  // 4. Mobile 390: call in first screen, menu, action bar
  {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    await page.goto(url, { waitUntil: 'networkidle' });
    const call = await page.locator('.hero__call').boundingBox();
    const choose = await page.locator('#hero a[href="#languages"].btn').boundingBox();
    ok(call && call.y + call.height <= 844 && choose && choose.y + choose.height <= 844, '390: «Подзвонити» and «Обрати мову» in the first screen');
    await page.click('[data-menu-open]');
    ok(await page.locator('#mobile-menu').isVisible(), '390: menu opens');
    await page.keyboard.press('Escape');
    ok(!(await page.locator('#mobile-menu').isVisible()), '390: Esc closes menu');
    await page.click('[data-menu-open]');
    await page.click('#mobile-menu a[href="#contacts"]');
    await page.waitForTimeout(1000);
    ok(!(await page.locator('#mobile-menu').isVisible()), '390: menu closes on item');
    ok(await page.locator('.action-bar').evaluate((e) => e.classList.contains('is-shown') || getComputedStyle(e).visibility === 'visible'), '390: action bar after hero');
    await page.close();
  }

  // 5. Reduced motion and no-JS
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    await page.goto(url, { waitUntil: 'networkidle' });
    const t = await page.locator('.track__bar').first().evaluate((e) => getComputedStyle(e).transform);
    ok(t === 'none' || t === 'matrix(1, 0, 0, 1, 0, 0)', 'reduced motion: level track filled at once');
    await ctx.close();
    const nojs = await browser.newContext({ viewport: { width: 390, height: 844 }, javaScriptEnabled: false });
    const p2 = await nojs.newPage();
    await p2.goto(url, { waitUntil: 'networkidle' });
    ok((await p2.locator('.lang-panel:visible').count()) === 6, 'no JS: all 6 languages listed');
    ok(await p2.locator('.hero__names li').first().evaluate((e) => getComputedStyle(e).opacity === '1'), 'no JS: hero names visible');
    await nojs.close();
  }
} finally {
  await browser.close();
}
console.log(failed ? `\n${failed} FAIL` : '\nALL PASS');
process.exit(failed ? 1 : 0);
