import { expect, test, type Locator, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/4-5/';

/** The exact number behind a read-out (FunctionSequence puts it in [data-num]). */
const num = (fig: Locator, key: string) =>
  fig.locator(`[data-readout="${key}"] [data-num]`).first().getAttribute('data-num').then(Number);

const nSlider = (fig: Locator) => fig.locator('input[type=range]').first();
const task = async (page: Page, id: string) => (await progress(page))?.tasks?.[id];

/** FunctionSequence: the n slider is logarithmic, positions 0 … 3000; nMax = 200 for the presets the tasks use (xn has 1000; no test moves its slider). */
const K = 3000;
const nOfPos = (nMax: number, k: number) => Math.min(nMax, Math.max(1, Math.round(Math.exp((k / K) * Math.log(nMax)))));
const posFor = (nMax: number, n: number) => {
  let k = 0;
  while (nOfPos(nMax, k) < n) k++;
  return k;
};

/** ∫₀¹ n ln(1 + x/n) dx, the exact read-out of the n-log preset. */
const nLog = (n: number) => n * ((n + 1) * Math.log1p(1 / n) - 1);

async function ready(page: Page) {
  const f = page.locator('#fig-4-5a');
  await f.scrollIntoViewIfNeeded();
  await hydrated(f.locator('canvas'));
  return f;
}

test.describe('lesson 4.5: interchanging the limit and the integral', () => {
  test('the figure draws, in LTR math space', async ({ page }) => {
    await page.goto(LESSON);
    const canvases = page.locator('.sim-stage canvas');
    await expect(canvases).toHaveCount(1);
    const c = canvases.first();
    await c.scrollIntoViewIfNeeded();
    await expect(c).toHaveCSS('direction', 'ltr');
    await expect.poll(() => inked(c)).toBeGreaterThan(50);
  });

  test('n log(1 + x/n): the integral read-out is exact, and only the gap below 0.005 (n = 33) ticks uniform-area', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page);
    await freezeSteps(page);
    await fig.getByRole('button', { name: 'איפוס' }).click();
    await expect.poll(() => num(fig, 'n')).toBe(5);
    expect(await num(fig, 'integral')).toBeCloseTo(nLog(5), 10);
    expect(await num(fig, 'limitIntegral')).toBeCloseTo(0.5, 12);
    await nSlider(fig).fill(String(posFor(200, 32)));
    await expect.poll(() => num(fig, 'n')).toBe(32);
    expect(await num(fig, 'gap')).toBeGreaterThan(0.005);
    expect(await task(page, 'fig-4-5a:uniform-area')).toBeFalsy();
    await nSlider(fig).fill(String(posFor(200, 33)));
    await expect.poll(() => num(fig, 'n')).toBe(33);
    expect(await num(fig, 'gap')).toBeLessThan(0.005);
    await expect.poll(() => task(page, 'fig-4-5a:uniform-area')).toBeTruthy();
  });

  test('the tail: the sup is 1/(en), the integral stays 1, and the learner moving n to 20 ticks tail-mass', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page);
    const step = page.locator('.step[data-fig="fig-4-5a"][data-state*="tail-mass"]').first();
    await step.scrollIntoViewIfNeeded();
    await step.click();
    await expect.poll(() => num(fig, 'sup')).toBeCloseTo(1 / (5 * Math.E), 10);
    expect(await num(fig, 'integral')).toBeCloseTo(1, 12);
    await freezeSteps(page);
    expect(await task(page, 'fig-4-5a:tail-mass')).toBeFalsy();
    await fig.scrollIntoViewIfNeeded();
    await nSlider(fig).fill(String(posFor(200, 20)));
    await expect.poll(() => num(fig, 'n')).toBeGreaterThanOrEqual(20);
    expect(await num(fig, 'sup')).toBeLessThanOrEqual(1 / (20 * Math.E) + 1e-12);
    expect(await num(fig, 'integral')).toBeCloseTo(1, 12);
    await expect.poll(() => task(page, 'fig-4-5a:tail-mass')).toBeTruthy();
  });

  test('text steps set the figure (bounded-interval: n = 10, sup 1/(10e), ∫ = 1; converse-remark: x^n, ∫ = 1/31), and no step ticks a task', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page);
    const bounded = page.locator('#bounded-interval');
    await bounded.scrollIntoViewIfNeeded();
    await bounded.click();
    await expect.poll(() => num(fig, 'n')).toBe(10);
    expect(await num(fig, 'sup')).toBeCloseTo(1 / (10 * Math.E), 10);
    expect(await num(fig, 'integral')).toBeCloseTo(1, 12);
    // the visible part of the tail on [0, 60]: 1 − (1 + 60/n)e^(−60/n)
    expect(await num(fig, 'visible')).toBeCloseTo(1 - 7 * Math.exp(-6), 10);

    const converse = page.locator('#converse-remark');
    await converse.scrollIntoViewIfNeeded();
    await converse.click();
    await expect.poll(() => num(fig, 'n')).toBe(30);
    // x^n on [0, 1]: ∫ = 1/(n + 1), and the limit's integral is 0
    expect(await num(fig, 'integral')).toBeCloseTo(1 / 31, 12);
    expect(await num(fig, 'limitIntegral')).toBeCloseTo(0, 12);

    for (const s of await page.locator('.step[data-fig="fig-4-5a"]').all()) {
      await s.scrollIntoViewIfNeeded();
      await s.click();
      await page.waitForTimeout(120);
    }
    await page.waitForTimeout(400);
    const tasks = (await progress(page))?.tasks ?? {};
    for (const t of ['fig-4-5a:uniform-area', 'fig-4-5a:tail-mass']) expect(tasks[t]).toBeFalsy();
  });

  test('the prediction is stored once committed, opens its flap, and is not overwritten', async ({ page }) => {
    await page.goto(LESSON);
    const box = page.locator('[data-predict-id="pred-4-5"]');
    await box.scrollIntoViewIfNeeded();
    await hydrated(box);
    await expect(box).not.toHaveClass(/is-open/);
    await box.locator('label.q-choice').nth(0).click();
    await box.getByRole('button', { name: 'זה החיזוי שלי' }).click();
    await expect(box).toHaveClass(/is-open/);
    await expect.poll(async () => (await progress(page))?.predictions?.['pred-4-5']?.choice).toBe('0');
    // a committed prediction is final: the choices are disabled after a reload
    await page.goto(LESSON);
    const again = page.locator('[data-predict-id="pred-4-5"]');
    await again.scrollIntoViewIfNeeded();
    await expect(again).toHaveClass(/is-open/);
    await expect(again.locator('input[type=radio]').nth(1)).toBeDisabled();
    expect((await progress(page))?.predictions?.['pred-4-5']?.choice).toBe('0');
  });

  test('the Check has its five bank questions, and worked solutions stay closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of ['Q-4.5-statement', 'Q-4.5-exp-integral', 'Q-4.5-which-swap', 'Q-4.5-split-choice', 'Q-4.5-split-near-zero']) {
      await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    }
    const examples = page.locator('[id^="ex-4-5-"]');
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
