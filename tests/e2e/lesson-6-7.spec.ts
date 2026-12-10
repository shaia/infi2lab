import { expect, test, type Locator, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/6-7/';
const FIG = 'fig-6-7a';
const TASKS = ['ln-edge', 'arctan-one'];

/** The exact number behind a read-out (TaylorFit's series mode puts it in [data-num]). */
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

test.describe('lesson 6.7: expansions of the elementary functions', () => {
  test('the figure draws, in LTR math space, with the props state (ln(1 + x), N = 10, x1 = 1.2: outside R = 1)', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await figure(page);
    await expect(page.locator('.sim-stage canvas')).toHaveCount(1);
    await expect(fig.locator('.sim-stage')).toHaveCSS('direction', 'ltr');
    await expect.poll(() => inked(fig.locator('canvas'))).toBeGreaterThan(50);
    await freezeSteps(page);
    await fig.getByRole('button', { name: 'איפוס' }).click();
    await expect.poll(() => num(fig, 'N')).toBe(10);
    expect(await num(fig, 'x1')).toBeCloseTo(1.2, 10);
    expect(await num(fig, 'S')).toBeCloseTo(0.466141, 6);
    expect(await num(fig, 'R')).toBe(1);
    await expect(ro(fig, 'where')).toHaveAttribute('data-where', 'out');
  });

  test('the step of 6.7.3 shows arctan with N = 3 at x1 = 0.2: error about x1^5/5, and no task ticks', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await figure(page);
    await step(page, fig, 'limit-by-expansion', 3);
    expect(await num(fig, 'x1')).toBeCloseTo(0.2, 10);
    expect(await num(fig, 'err')).toBeCloseTo(6.22265e-5, 9);
    await expect(ro(fig, 'where')).toHaveAttribute('data-where', 'in');
    await step(page, fig, 'operations', 5);
    await page.waitForTimeout(300);
    const t = await tasks(page);
    for (const k of TASKS) expect(t[`${FIG}:${k}`]).toBeFalsy();
  });

  test('ln-edge ticks only when the learner moves both N to 30 and x1 to 1.2 themselves', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await figure(page);
    await step(page, fig, 'where-expansions-hold', 10);
    expect(await num(fig, 'x1')).toBeCloseTo(0.5, 10);
    await freezeSteps(page);
    await fig.locator('canvas').focus();
    for (let i = 0; i < 2; i++) await page.keyboard.press('Shift+ArrowRight');
    await expect.poll(() => num(fig, 'N')).toBe(30);
    expect((await tasks(page))[`${FIG}:ln-edge`]).toBeFalsy();
    await fig.locator('input[type=range]').nth(1).fill('1.2');
    await expect.poll(() => num(fig, 'x1')).toBeCloseTo(1.2, 10);
    expect(await num(fig, 'S')).toBeCloseTo(-3.46192, 4);
    await expect.poll(async () => (await tasks(page))[`${FIG}:ln-edge`]).toBeTruthy();
  });

  test('arctan-one ticks when the learner takes x1 to 1 and N past 99 themselves', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await figure(page);
    await step(page, fig, 'limit-by-expansion', 3);
    await freezeSteps(page);
    await fig.locator('input[type=range]').nth(1).fill('1');
    await expect.poll(() => num(fig, 'x1')).toBeCloseTo(1, 10);
    await expect(ro(fig, 'where')).toHaveAttribute('data-where', 'edge');
    await fig.locator('canvas').focus();
    for (let i = 0; i < 10; i++) await page.keyboard.press('Shift+ArrowRight');
    await expect.poll(() => num(fig, 'N')).toBe(103);
    expect(await num(fig, 'bound')).toBeCloseTo(1 / 105, 10);
    await expect.poll(async () => (await tasks(page))[`${FIG}:arctan-one`]).toBeTruthy();
  });

  test('the Check has its five bank questions, and worked solutions stay closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of ['Q-6.7-ln-where', 'Q-6.7-limit-sin', 'Q-6.7-exp-sin', 'Q-6.7-product-radius', 'Q-6.7-harmonic-sum']) {
      await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    }
    const examples = page.locator('[id^="ex-6-7-"]');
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
