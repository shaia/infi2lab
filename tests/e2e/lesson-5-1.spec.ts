import { expect, test, type Locator, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/5-1/';
const FIG = 'fig-5-1a';

/** The exact number behind a read-out (SeriesSums puts it in [data-num]). */
const num = (fig: Locator, key: string) =>
  fig.locator(`[data-readout="${key}"] [data-num]`).first().getAttribute('data-num').then(Number);
const ro = (fig: Locator, key: string) => fig.locator(`[data-readout="${key}"]`);

const tasks = async (page: Page) => (await progress(page))?.tasks ?? {};

/** Bring the figure into view and wait for its island. */
async function figure(page: Page) {
  const f = page.locator(`#${FIG}`);
  await f.scrollIntoViewIfNeeded();
  await hydrated(f.locator('canvas'));
  return f;
}

/** Click a text step by its id and wait until the figure shows its N. */
async function step(page: Page, fig: Locator, id: string, N: number) {
  const s = page.locator(`#${id}`);
  await s.scrollIntoViewIfNeeded();
  await s.click();
  await expect.poll(() => num(fig, 'N')).toBe(N);
}

/** Press an arrow key on the figure's canvas k times (the canvas takes ← →, Shift ×10). */
async function press(page: Page, fig: Locator, key: string, k: number) {
  await fig.locator('canvas').focus();
  for (let i = 0; i < k; i++) await page.keyboard.press(key);
}

test.describe('lesson 5.1: series of functions and the M-test', () => {
  test('the figure draws, in LTR math space, with the props state (cos3, N = 2: sup|R_2| = M-tail = 1/18)', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await figure(page);
    await expect(page.locator('.sim-stage canvas')).toHaveCount(1);
    await expect(fig.locator('.sim-stage')).toHaveCSS('direction', 'ltr');
    await expect.poll(() => inked(fig.locator('canvas'))).toBeGreaterThan(50);
    await freezeSteps(page);
    await fig.getByRole('button', { name: 'איפוס' }).click();
    await expect.poll(() => num(fig, 'N')).toBe(2);
    expect(await num(fig, 'supR')).toBeCloseTo(1 / 18, 8);
    expect(await num(fig, 'mTail')).toBeCloseTo(1 / 18, 8);
    await expect(ro(fig, 'supR')).toHaveAttribute('data-attained', 'true');
  });

  test('the M-test step at N = 6 ticks no task; the learner moving N from 2 to 6 ticks m-bound (sup = 1/1458)', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await figure(page);
    await step(page, fig, 'm-test', 6);
    expect(await num(fig, 'supR')).toBeCloseTo(1 / 1458, 10);
    await page.waitForTimeout(300);
    expect((await tasks(page))[`${FIG}:m-bound`]).toBeFalsy();
    await step(page, fig, 'series-definition', 2);
    await freezeSteps(page);
    await press(page, fig, 'ArrowRight', 3);
    await expect.poll(() => num(fig, 'N')).toBe(5);
    expect(await num(fig, 'supR')).toBeCloseTo(1 / 486, 10);
    expect((await tasks(page))[`${FIG}:m-bound`]).toBeFalsy();
    await press(page, fig, 'ArrowRight', 1);
    await expect.poll(() => num(fig, 'N')).toBe(6);
    await expect.poll(async () => (await tasks(page))[`${FIG}:m-bound`]).toBeTruthy();
  });

  test('Σ x e^(−nx) at a = 0: sup R_N = 1 is not attained, and only the learner moving N to 50 ticks escape', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await figure(page);
    await step(page, fig, 'absolute-not-uniform', 5);
    await expect(ro(fig, 'supR')).toHaveAttribute('data-attained', 'false');
    expect(await num(fig, 'supR')).toBe(1);
    expect(await num(fig, 'mTail')).toBe(Infinity);
    expect((await tasks(page))[`${FIG}:escape`]).toBeFalsy();
    await freezeSteps(page);
    await press(page, fig, 'Shift+ArrowRight', 5);
    await expect.poll(() => num(fig, 'N')).toBe(55);
    expect(await num(fig, 'supR')).toBe(1);
    await expect.poll(async () => (await tasks(page))[`${FIG}:escape`]).toBeTruthy();
  });

  test('on [0.2, 4] the supremum is the value at the left end, R_5(0.2) = 0.2 e^(−1)/(e^0.2 − 1); the prediction step ticks nothing', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await figure(page);
    await step(page, fig, 'absolute-ray', 5);
    expect(await num(fig, 'a')).toBeCloseTo(0.2, 10);
    expect(await num(fig, 'supR')).toBeCloseTo((0.2 * Math.exp(-1)) / Math.expm1(0.2), 8);
    await expect(ro(fig, 'supR')).toHaveAttribute('data-attained', 'true');
    await step(page, fig, 'prediction-resolved', 50);
    expect(await num(fig, 'supR')).toBe(1);
    await step(page, fig, 'alternating-preview', 10);
    expect(await num(fig, 'leibniz')).toBeCloseTo(1 / (Math.E * 11), 10);
    await page.waitForTimeout(300);
    const t = await tasks(page);
    for (const k of ['m-bound', 'escape', 'shrink', 'leibniz']) expect(t[`${FIG}:${k}`]).toBeFalsy();
  });

  test('the Check has its five bank questions, and worked solutions stay closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of ['Q-5.1-definition', 'Q-5.1-terms-necessary', 'Q-5.1-m-expr', 'Q-5.1-m-apply', 'Q-5.1-leibniz']) {
      await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    }
    const examples = page.locator('[id^="ex-5-1-"]');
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
