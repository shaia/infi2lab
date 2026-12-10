import { expect, test, type Locator, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/6-6/';
const FIG = 'fig-6-6a';

/** The exact number behind a read-out (TaylorFit series mode puts it in [data-num]). */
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

/** Press a key on the figure's canvas k times (the canvas takes ← → for N, Shift ×10). */
async function press(page: Page, fig: Locator, key: string, k: number) {
  await fig.locator('canvas').focus();
  for (let i = 0; i < k; i++) await page.keyboard.press(key);
}

test.describe('lesson 6.6: Taylor series', () => {
  test('the figure draws, in LTR math space, with the props state (sin, N = 5, x1 = 3)', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await figure(page);
    await expect(page.locator('.sim-stage canvas')).toHaveCount(1);
    await expect(fig.locator('.sim-stage')).toHaveCSS('direction', 'ltr');
    await expect.poll(() => inked(fig.locator('canvas'))).toBeGreaterThan(50);
    await freezeSteps(page);
    await fig.getByRole('button', { name: 'איפוס' }).click();
    await expect.poll(() => num(fig, 'N')).toBe(5);
    expect(await num(fig, 'x1')).toBe(3);
    expect(await num(fig, 'S')).toBeCloseTo(3 - 27 / 6 + 243 / 120, 10);
    expect(await num(fig, 'f')).toBeCloseTo(Math.sin(3), 10);
    expect(await num(fig, 'R')).toBe(Infinity);
  });

  test('a step changes the figure: the prediction step shows sin at x1 = 10, N = 29 (error 0.00110996), and ticks no task', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await figure(page);
    await step(page, fig, 'prediction-resolved', 29);
    expect(await num(fig, 'x1')).toBe(10);
    expect(await num(fig, 'err')).toBeCloseTo(0.00110996, 7);
    await step(page, fig, 'bounded-derivatives', 16);
    expect(await num(fig, 'x1')).toBe(5);
    expect(await num(fig, 'err')).toBeCloseTo(0.00294883, 7);
    expect(await num(fig, 'bound')).toBeCloseTo(0.318342, 5);
    await expect(ro(fig, 'bound')).toHaveAttribute('data-kind', 'lagrange');
    await page.waitForTimeout(300);
    const t = await tasks(page);
    for (const k of ['far', 'flat-zero', 'exp-far']) expect(t[`${FIG}:${k}`]).toBeFalsy();
  });

  test('exp at x1 = 5: the learner moving N from 10 to 16 ticks exp-far (0.0102417 at 15, 0.00294883 at 16)', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await figure(page);
    await step(page, fig, 'explore-exp', 10);
    await freezeSteps(page);
    await press(page, fig, 'ArrowRight', 5);
    await expect.poll(() => num(fig, 'N')).toBe(15);
    expect(await num(fig, 'err')).toBeCloseTo(0.0102417, 6);
    expect((await tasks(page))[`${FIG}:exp-far`]).toBeFalsy();
    await press(page, fig, 'ArrowRight', 1);
    await expect.poll(() => num(fig, 'N')).toBe(16);
    await expect.poll(async () => (await tasks(page))[`${FIG}:exp-far`]).toBeTruthy();
    // The lesson's "חסם אינו שגיאה": the Lagrange bound with M = e^5 first drops below 0.01 at N = 19.
    await press(page, fig, 'ArrowRight', 2);
    await expect.poll(() => num(fig, 'N')).toBe(18);
    expect(await num(fig, 'bound')).toBeCloseTo(0.0232706, 6);
    await press(page, fig, 'ArrowRight', 1);
    await expect.poll(() => num(fig, 'N')).toBe(19);
    expect(await num(fig, 'bound')).toBeCloseTo(0.00581765, 7);
  });

  test('the flat function: every S_N is 0, the error at 0.5 stays e^(-4); the learner raising N to 20 ticks flat-zero', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await figure(page);
    await step(page, fig, 'explore-flat', 4);
    expect(await num(fig, 'S')).toBe(0);
    expect(await num(fig, 'f')).toBeCloseTo(Math.exp(-4), 10);
    await freezeSteps(page);
    await press(page, fig, 'Shift+ArrowRight', 2);
    await expect.poll(() => num(fig, 'N')).toBe(24);
    expect(await num(fig, 'S')).toBe(0);
    expect(await num(fig, 'err')).toBeCloseTo(Math.exp(-4), 10);
    await expect.poll(async () => (await tasks(page))[`${FIG}:flat-zero`]).toBeTruthy();
  });

  test('the Check has its five bank questions, and worked solutions stay closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of ['Q-6.6-definition', 'Q-6.6-far-cos', 'Q-6.6-arctan-ninth', 'Q-6.6-which-equal', 'Q-6.6-flat-proof']) {
      await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    }
    const examples = page.locator('[id^="ex-6-6-"]');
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
