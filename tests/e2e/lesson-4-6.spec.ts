import { expect, test, type Locator, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/4-6/';

/** The exact number behind a read-out (both figures put it in [data-num]). */
const num = (fig: Locator, key: string) =>
  fig.locator(`[data-readout="${key}"] [data-num]`).first().getAttribute('data-num').then(Number);

const nSlider = (fig: Locator) => fig.locator('input[type=range]').first();
const task = async (page: Page, id: string) => (await progress(page))?.tasks?.[id];

/** FunctionSequence: the n slider is logarithmic, positions 0 … 3000; nMax = 200 for the derivative presets. */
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

/** d_n of |x|^(1+1/n) on [−1, 1]. */
const dAbs = (n: number) => (n / (n + 1)) ** n / (n + 1);

async function ready(page: Page, fig: string) {
  const f = page.locator(`#${fig}`);
  await f.scrollIntoViewIfNeeded();
  await hydrated(f.locator('canvas'));
  return f;
}

test.describe('lesson 4.6: term-by-term differentiation', () => {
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

  test('|x|^(1+1/n) at x₀ = 0: slope 0 and the limit has no slope (the figure props)', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-4-6a');
    await freezeSteps(page);
    await fig.getByRole('button', { name: 'איפוס' }).click();
    await expect.poll(() => num(fig, 'n')).toBe(5);
    await expect.poll(() => num(fig, 'slope')).toBeCloseTo(0, 10);
    await expect(fig.locator('[data-readout="limitSlope"]')).toHaveAttribute('data-exists', 'false');
  });

  test('sin(nx)/√n: the slope at 0 is √n, and only the learner moving n to 25 ticks slope', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-4-6a');
    const step = page.locator('.step[data-fig="fig-4-6a"][data-state*="sin-sqrt"]').first();
    await step.scrollIntoViewIfNeeded();
    await step.click();
    await expect.poll(() => num(fig, 'n')).toBe(16);
    await expect.poll(() => num(fig, 'slope')).toBeCloseTo(4, 10);
    await freezeSteps(page);
    expect(await task(page, 'fig-4-6a:slope')).toBeFalsy();
    await fig.scrollIntoViewIfNeeded();
    await nSlider(fig).fill(String(posFor(200, 24)));
    await expect.poll(() => num(fig, 'n')).toBe(24);
    expect(await task(page, 'fig-4-6a:slope')).toBeFalsy();
    await nSlider(fig).fill(String(posFor(200, 25)));
    await expect.poll(() => num(fig, 'n')).toBe(25);
    expect(await num(fig, 'slope')).toBeCloseTo(5, 10);
    await expect.poll(() => task(page, 'fig-4-6a:slope')).toBeTruthy();
  });

  test('|x|^(1+1/n) in the band: d_n is the closed form, and only d_n < 0.02 (n = 18) ticks corner', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-4-6b');
    await freezeSteps(page);
    await fig.getByRole('button', { name: 'איפוס' }).click();
    await expect.poll(() => num(fig, 'n')).toBe(5);
    expect(await num(fig, 'd')).toBeCloseTo(dAbs(5), 8);
    await nSlider(fig).fill(String(bandPos(17)));
    await expect.poll(() => num(fig, 'n')).toBe(17);
    expect(await num(fig, 'd')).toBeGreaterThan(0.02);
    expect(await task(page, 'fig-4-6b:corner')).toBeFalsy();
    await nSlider(fig).fill(String(bandPos(18)));
    await expect.poll(() => num(fig, 'n')).toBe(18);
    expect(await num(fig, 'd')).toBeLessThan(0.02);
    await expect.poll(() => task(page, 'fig-4-6b:corner')).toBeTruthy();
  });

  test('text steps set the figures, and walking every step ticks no task', async ({ page }) => {
    await page.goto(LESSON);
    const figA = await ready(page, 'fig-4-6a');
    const one = page.locator('.step[data-fig="fig-4-6a"][data-state*="slope-one"]').first();
    await one.scrollIntoViewIfNeeded();
    await one.click();
    await expect.poll(() => num(figA, 'n')).toBe(10);
    await expect.poll(() => num(figA, 'slope')).toBeCloseTo(1, 10);

    const figB = await ready(page, 'fig-4-6b');
    const hyp = page.locator('#termwise-hypotheses');
    await hyp.scrollIntoViewIfNeeded();
    await hyp.click();
    await expect.poll(() => num(figB, 'n')).toBe(10);
    expect(await num(figB, 'd')).toBeCloseTo(dAbs(10), 8);

    for (const s of await page.locator('.step[data-fig^="fig-4-6"]').all()) {
      await s.scrollIntoViewIfNeeded();
      await s.click();
      await page.waitForTimeout(120);
    }
    await page.waitForTimeout(400);
    const tasks = (await progress(page))?.tasks ?? {};
    for (const t of ['fig-4-6a:slope', 'fig-4-6b:corner']) expect(tasks[t]).toBeFalsy();
  });

  test('the prediction is committed once and kept', async ({ page }) => {
    await page.goto(LESSON);
    const pred = page.locator('[data-predict-id="pred-4-6"]');
    await pred.scrollIntoViewIfNeeded();
    await hydrated(pred);
    await expect(pred).not.toHaveClass(/is-open/);
    await pred.locator('input[type=radio]').nth(3).check();
    await pred.getByRole('button', { name: 'זה החיזוי שלי' }).click();
    await expect(pred).toHaveClass(/is-open/);
    await expect.poll(async () => (await progress(page))?.predictions?.['pred-4-6']?.choice).toBe('3');
    await expect(pred.locator('input[type=radio]').first()).toBeDisabled();
    await page.goto(LESSON);
    const again = page.locator('[data-predict-id="pred-4-6"]');
    await again.scrollIntoViewIfNeeded();
    await hydrated(again);
    await expect(again).toHaveClass(/is-open/);
    expect((await progress(page))?.predictions?.['pred-4-6']?.choice).toBe('3');
  });

  test('the Check has its five bank questions (one at exam level), and worked solutions stay closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of ['Q-4.6-termwise-statement', 'Q-4.6-g-continuous', 'Q-4.6-arctan', 'Q-4.6-sin-expr', 'Q-4.6-integral-anchor']) {
      await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    }
    const examples = page.locator('[id^="ex-4-6-"]');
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
