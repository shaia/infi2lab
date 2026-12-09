import { expect, test, type Locator, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/5-2/';
const FIG = 'fig-5-2a';

/** The exact number behind a read-out (SeriesSums puts it in [data-num]). */
const num = (fig: Locator, key: string) =>
  fig.locator(`[data-readout="${key}"] [data-num]`).first().getAttribute('data-num').then(Number);

/** The logarithmic N slider (the first range input): position v gives N = round(10^(v/100)). */
const setN = (fig: Locator, v: number) => fig.locator('input[type=range]').first().fill(String(v));

const tasks = async (page: Page) => (await progress(page))?.tasks ?? {};

/** Bring the figure into view and wait for its island. */
async function figure(page: Page) {
  const f = page.locator(`#${FIG}`);
  await f.scrollIntoViewIfNeeded();
  await hydrated(f.locator('canvas'));
  return f;
}

/** Click a text step by its id and wait until the figure shows its N. */
async function step(page: Page, fig: Locator, id: string, n: number) {
  const s = page.locator(`#${id}`);
  await s.scrollIntoViewIfNeeded();
  await s.click();
  await expect.poll(() => num(fig, 'N')).toBe(n);
}

/** Back to the props' state (sin-sqrt, N = 10, δ = π/3, block off), with the text steps frozen. */
async function reset(page: Page, fig: Locator) {
  await freezeSteps(page);
  await fig.getByRole('button', { name: 'איפוס' }).click();
  await expect.poll(() => num(fig, 'N')).toBe(10);
}

test.describe('lesson 5.2: the uniform Dirichlet and Abel tests', () => {
  test('the figure draws, in LTR math space, with the props state (sin-sqrt, N = 10, δ = π/3: M = 2, block at π/40)', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await figure(page);
    await expect(fig.locator('.sim-stage')).toHaveCSS('direction', 'ltr');
    await expect.poll(() => inked(fig.locator('canvas'))).toBeGreaterThan(50);
    await reset(page, fig);
    expect(await num(fig, 'delta')).toBeCloseTo(Math.PI / 3, 10);
    expect(await num(fig, 'M')).toBeCloseTo(2, 10);
    // B_10(π/40) = Σ_{k=11}^{20} sin(kπ/40)/√k ≈ 2.33468 ≥ √10/2 (mpmath, 2026-12-09)
    expect(await num(fig, 'block')).toBeCloseTo(2.33468, 4);
    expect(await num(fig, 'blockBound')).toBeCloseTo(Math.sqrt(10) / 2, 10);
    // the tail bound 2a_11/sin(π/6) = 4/√11
    expect(await num(fig, 'tailBound')).toBeCloseTo(4 / Math.sqrt(11), 10);
  });

  test('the step at N = 100 shows the block 7.38604 ≥ 5, and a text step ticks no task', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await figure(page);
    await step(page, fig, 'block-grows', 100);
    expect(await num(fig, 'block')).toBeCloseTo(7.38604, 4);
    expect(await num(fig, 'blockBound')).toBeCloseTo(5, 10);
    expect(await num(fig, 'tailBound')).toBeCloseTo(4 / Math.sqrt(101), 10);
    await step(page, fig, 'small-delta', 100);
    expect(await num(fig, 'delta')).toBeCloseTo(0.2, 10);
    expect(await num(fig, 'M')).toBeCloseTo(1 / Math.sin(0.1), 8);
    await page.waitForTimeout(300);
    const t = await tasks(page);
    for (const k of ['block', 'inside']) expect(t[`${FIG}:${k}`]).toBeFalsy();
  });

  test('the learner moving N to 50 with the block on ticks the block task', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await figure(page);
    await reset(page, fig);
    await fig.getByRole('button', { name: 'הבלוק' }).click();
    expect((await tasks(page))[`${FIG}:block`]).toBeFalsy();
    await setN(fig, 170);
    await expect.poll(() => num(fig, 'N')).toBe(50);
    // B_50(π/200) ≈ 5.22265 ≥ √50/2 ≈ 3.53553
    expect(await num(fig, 'block')).toBeCloseTo(5.22265, 4);
    await expect.poll(async () => (await tasks(page))[`${FIG}:block`]).toBeTruthy();
  });

  test('the learner reaching a tail bound below 0.25 at δ = π/3 ticks the inside task (least N = 256)', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await figure(page);
    await reset(page, fig);
    // position 240 gives N = round(10^2.4) = 251: the bound 4/√252 ≈ 0.252 is not yet below 0.25
    await setN(fig, 240);
    await expect.poll(() => num(fig, 'N')).toBe(251);
    expect(await num(fig, 'tailBound')).toBeGreaterThan(0.25);
    expect((await tasks(page))[`${FIG}:inside`]).toBeFalsy();
    // position 241 gives N = 257 ≥ 256
    await setN(fig, 241);
    await expect.poll(() => num(fig, 'N')).toBe(257);
    expect(await num(fig, 'tailBound')).toBeLessThan(0.25);
    await expect.poll(async () => (await tasks(page))[`${FIG}:inside`]).toBeTruthy();
  });

  test('the Check has its six bank questions, and worked solutions stay closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of [
      'Q-5.2-dirichlet-statement',
      'Q-5.2-abel-statement',
      'Q-5.2-bound-numeric',
      'Q-5.2-abel-exp',
      'Q-5.2-intervals',
      'Q-5.2-dirichlet-proof',
    ]) {
      await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    }
    const examples = page.locator('[id^="ex-5-2-"]');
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
