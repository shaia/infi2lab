import { expect, test, type Locator, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/7-1/';
const FIG = 'fig-7-1a';

/** The exact number behind a read-out (PlaneSequence puts it in data-num, or data-x / data-y / data-at). */
const attr = (fig: Locator, key: string, a = 'data-num') =>
  fig.locator(`[data-readout="${key}"]`).first().getAttribute(a).then(Number);
const num = (fig: Locator, key: string) => attr(fig, key);

/** The two sliders: [0] ε on a log10 scale (step 0.01), [1] N. */
// the log slider's step grid starts at its min (not at 0), so fill() rejects an off-grid value: set it as the browser does, which snaps to the grid
const setLogEps = (fig: Locator, log10: number) =>
  fig.locator('input[type=range]').nth(0).evaluate((el: HTMLInputElement, v) => {
    el.value = String(v);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }, log10);
const setN = (fig: Locator, n: number) => fig.locator('input[type=range]').nth(1).fill(String(n));

const tasks = async (page: Page) => (await progress(page))?.tasks ?? {};

/** Bring the figure into view and wait for its island. */
async function figure(page: Page) {
  const f = page.locator(`#${FIG}`);
  await f.scrollIntoViewIfNeeded();
  await hydrated(f.locator('canvas'));
  return f;
}

/** Click a text step by its id and wait until the figure shows its ε and N. */
async function step(page: Page, fig: Locator, id: string, eps: number, n: number) {
  const s = page.locator(`#${id}`);
  await s.scrollIntoViewIfNeeded();
  await s.click();
  await expect.poll(() => num(fig, 'eps')).toBeCloseTo(eps, 10);
  await expect.poll(() => num(fig, 'N')).toBe(n);
}

test.describe('lesson 7.1: a first step in Rⁿ', () => {
  test('the figure draws, in LTR math space, with the props state (spiral, ε = 0.5: ‖x⁽¹⁾ − a‖ = 0.85, least N = 4)', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await figure(page);
    await expect(page.locator('.sim-stage canvas')).toHaveCount(1);
    await expect(fig.locator('.sim-stage')).toHaveCSS('direction', 'ltr');
    await expect.poll(() => inked(fig.locator('canvas'))).toBeGreaterThan(50);
    await freezeSteps(page);
    await fig.getByRole('button', { name: 'איפוס' }).click();
    await expect.poll(() => num(fig, 'N')).toBe(0);
    expect(await num(fig, 'eps')).toBeCloseTo(0.5, 10);
    expect(await num(fig, 'dist')).toBeCloseTo(0.85, 12);
    expect(await num(fig, 'leastN')).toBe(4);
  });

  test('the zigzag step at ε = 0.12 gives N = 5 for x₂, 7 for x₁ and 8 for the ball, and ticks no task', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await figure(page);
    await step(page, fig, 'coordinates-bound', 0.12, 0);
    expect(await num(fig, 'leastN')).toBe(8);
    expect(await attr(fig, 'coordN', 'data-x')).toBe(7);
    expect(await attr(fig, 'coordN', 'data-y')).toBe(5);
    await page.waitForTimeout(300);
    const t = await tasks(page);
    for (const k of ['inside-ball', 'coordinates', 'subsequence', 'sup-distance', 'sup-no-N']) expect(t[`${FIG}:${k}`]).toBeFalsy();
  });

  test('only the learner moving ε to 0.2 and N to the least N (9) in the spiral ticks inside-ball', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await figure(page);
    await step(page, fig, 'norm-def', 0.5, 0);
    expect((await tasks(page))[`${FIG}:inside-ball`]).toBeFalsy();
    await freezeSteps(page);
    await setLogEps(fig, -0.7); // snaps to the grid at −0.699: 10^−0.699 ≈ 0.1999, shown to two figures: ε = 0.2
    await expect.poll(() => num(fig, 'eps')).toBeCloseTo(0.2, 10);
    expect(await num(fig, 'leastN')).toBe(9);
    await setN(fig, 8);
    await page.waitForTimeout(200);
    expect((await tasks(page))[`${FIG}:inside-ball`]).toBeFalsy();
    await setN(fig, 9);
    await expect.poll(async () => (await tasks(page))[`${FIG}:inside-ball`]).toBeTruthy();
  });

  test('the sup steps: d(fₙ, f) = 1/10 for x + sin(nx)/n at n = 10, and 1/2 at x = 1/5 for nx/(1 + n²x²) at n = 5', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await figure(page);
    await step(page, fig, 'sup-distance-claim', 0.1, 10);
    expect(await num(fig, 'dist')).toBeCloseTo(0.1, 12);
    expect(await num(fig, 'leastN')).toBe(10);
    await step(page, fig, 'sup-moving-step', 0.3, 5);
    expect(await num(fig, 'dist')).toBeCloseTo(0.5, 12);
    expect(await attr(fig, 'dist', 'data-at')).toBeCloseTo(0.2, 12);
    await page.waitForTimeout(300);
    expect((await tasks(page))[`${FIG}:sup-no-N`]).toBeFalsy();
  });

  test('the Check has its seven bank questions, and worked solutions stay closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of ['Q-7.1-norm', 'Q-7.1-cs-equality', 'Q-7.1-componentwise', 'Q-7.1-bw', 'Q-7.1-open-multi', 'Q-7.1-sup-uniform', 'Q-7.1-closed-hyperbola']) {
      await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    }
    const examples = page.locator('[id^="ex-7-1-"]');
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
