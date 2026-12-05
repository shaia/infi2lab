import { expect, test, type Locator, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/4-4/';

/** The exact number behind a read-out (both figures put it in [data-num]). */
const num = (fig: Locator, key: string) =>
  fig.locator(`[data-readout="${key}"] [data-num]`).first().getAttribute('data-num').then(Number);

const nSlider = (fig: Locator) => fig.locator('input[type=range]').first();
const task = async (page: Page, id: string) => (await progress(page))?.tasks?.[id];

/** FunctionSequence: the n slider is logarithmic, positions 0 … 3000; nMax = 200 for the presets of this lesson. */
const K = 3000;
const nOfPos = (nMax: number, k: number) => Math.min(nMax, Math.max(1, Math.round(Math.exp((k / K) * Math.log(nMax)))));
const posFor = (nMax: number, n: number) => {
  let k = 0;
  while (nOfPos(nMax, k) < n) k++;
  return k;
};
/** UniformBand: the n slider position v gives n = round(10^(v/100)). */
const bandPos = (n: number) => {
  let v = 0;
  while (Math.round(10 ** (v / 100)) < n) v++;
  return v;
};

/** ∫₀¹ n ln(1 + x/n) dx, the exact read-out of the n-log preset. */
const nLog = (n: number) => n * ((n + 1) * Math.log1p(1 / n) - 1);
/** d_n of |x|^(1+1/n) on [−1, 1]. */
const dAbs = (n: number) => (n / (n + 1)) ** n / (n + 1);

async function ready(page: Page, fig: string) {
  const f = page.locator(`#${fig}`);
  await f.scrollIntoViewIfNeeded();
  await hydrated(f.locator('canvas'));
  return f;
}

test.describe('lesson 4.4: interchanging the limit with the integral and the derivative', () => {
  test('both figures draw, in LTR math space', async ({ page }) => {
    await page.goto(LESSON);
    const canvases = page.locator('.sim-stage canvas');
    await expect(canvases).toHaveCount(2);
    for (let i = 0; i < 2; i++) {
      const c = canvases.nth(i);
      await c.scrollIntoViewIfNeeded();
      await expect(c).toHaveCSS('direction', 'ltr');
      await expect.poll(() => inked(c)).toBeGreaterThan(50);
    }
  });

  test('n log(1 + x/n): the integral read-out is exact, and only the gap below 0.005 (n = 33) ticks uniform-area', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-4-4a');
    await freezeSteps(page);
    await fig.getByRole('button', { name: 'איפוס' }).click();
    await expect.poll(() => num(fig, 'n')).toBe(5);
    expect(await num(fig, 'integral')).toBeCloseTo(nLog(5), 10);
    expect(await num(fig, 'limitIntegral')).toBeCloseTo(0.5, 12);
    await nSlider(fig).fill(String(posFor(200, 32)));
    await expect.poll(() => num(fig, 'n')).toBe(32);
    expect(await num(fig, 'gap')).toBeGreaterThan(0.005);
    expect(await task(page, 'fig-4-4a:uniform-area')).toBeFalsy();
    await nSlider(fig).fill(String(posFor(200, 33)));
    await expect.poll(() => num(fig, 'n')).toBe(33);
    expect(await num(fig, 'gap')).toBeLessThan(0.005);
    await expect.poll(() => task(page, 'fig-4-4a:uniform-area')).toBeTruthy();
  });

  test('the tail: the sup is 1/(en), the integral stays 1, and the learner moving n to 20 ticks tail-mass', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-4-4a');
    const step = page.locator('.step[data-fig="fig-4-4a"][data-state*="tail-mass"]').first();
    await step.scrollIntoViewIfNeeded();
    await step.click();
    await expect.poll(() => num(fig, 'sup')).toBeCloseTo(1 / (5 * Math.E), 10);
    expect(await num(fig, 'integral')).toBeCloseTo(1, 12);
    await freezeSteps(page);
    expect(await task(page, 'fig-4-4a:tail-mass')).toBeFalsy();
    await fig.scrollIntoViewIfNeeded();
    await nSlider(fig).fill(String(posFor(200, 20)));
    await expect.poll(() => num(fig, 'n')).toBeGreaterThanOrEqual(20);
    expect(await num(fig, 'sup')).toBeLessThanOrEqual(1 / (20 * Math.E) + 1e-12);
    expect(await num(fig, 'integral')).toBeCloseTo(1, 12);
    await expect.poll(() => task(page, 'fig-4-4a:tail-mass')).toBeTruthy();
  });

  test('|x|^(1+1/n): d_n is the closed form, and only d_n < 0.02 (n = 18) ticks corner', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-4-4b');
    await freezeSteps(page);
    await fig.getByRole('button', { name: 'איפוס' }).click();
    await expect.poll(() => num(fig, 'n')).toBe(5);
    expect(await num(fig, 'd')).toBeCloseTo(dAbs(5), 8);
    await nSlider(fig).fill(String(bandPos(17)));
    await expect.poll(() => num(fig, 'n')).toBe(17);
    expect(await num(fig, 'd')).toBeGreaterThan(0.02);
    expect(await task(page, 'fig-4-4b:corner')).toBeFalsy();
    await nSlider(fig).fill(String(bandPos(18)));
    await expect.poll(() => num(fig, 'n')).toBe(18);
    expect(await num(fig, 'd')).toBeLessThan(0.02);
    await expect.poll(() => task(page, 'fig-4-4b:corner')).toBeTruthy();
  });

  test('text steps set the figures, and walking the Explore steps ticks no task', async ({ page }) => {
    await page.goto(LESSON);
    const figB = await ready(page, 'fig-4-4b');
    const hyp = page.locator('#termwise-hypotheses');
    await hyp.scrollIntoViewIfNeeded();
    await hyp.click();
    await expect.poll(() => num(figB, 'n')).toBe(10);
    expect(await num(figB, 'd')).toBeCloseTo(dAbs(10), 8);
    const figA = await ready(page, 'fig-4-4a');
    const bounded = page.locator('#bounded-interval');
    await bounded.scrollIntoViewIfNeeded();
    await bounded.click();
    await expect.poll(() => num(figA, 'n')).toBe(10);
    expect(await num(figA, 'sup')).toBeCloseTo(1 / (10 * Math.E), 10);
    expect(await num(figA, 'integral')).toBeCloseTo(1, 12);
    for (const s of await page.locator('.step[data-fig="fig-4-4a"]').all()) {
      await s.scrollIntoViewIfNeeded();
      await page.waitForTimeout(120);
    }
    await page.waitForTimeout(400);
    const tasks = (await progress(page))?.tasks ?? {};
    for (const t of ['fig-4-4a:uniform-area', 'fig-4-4a:tail-mass', 'fig-4-4b:corner']) expect(tasks[t]).toBeFalsy();
  });

  test('the Check has its five bank questions, and worked solutions stay closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of ['Q-4.4-statement', 'Q-4.4-termwise-statement', 'Q-4.4-converse', 'Q-4.4-sqrt-trap', 'Q-4.4-sin-expr']) {
      await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    }
    const examples = page.locator('[id^="ex-4-4-"]');
    await expect(examples).toHaveCount(6);
    await expect(examples.first().locator('details').first()).not.toHaveAttribute('open', '');
  });

  test('no sideways scroll at 390 px, with every solution open', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(LESSON);
    await page.evaluate(() => document.querySelectorAll('details').forEach((d) => d.setAttribute('open', '')));
    const { sw, cw } = await page.evaluate(() => ({
      sw: document.documentElement.scrollWidth,
      cw: document.documentElement.clientWidth,
    }));
    expect(sw).toBeLessThanOrEqual(cw);
  });
});
