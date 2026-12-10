import { expect, test, type Locator, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/6-8/';
const FIG = 'fig-6-8a';
const TASKS = ['binom-int'];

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

test.describe('lesson 6.8: the binomial series', () => {
  test('the figure draws, in LTR math space, with the props state (alpha = 1/2, N = 10, x1 = 0.5: inside R = 1)', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await figure(page);
    await expect(page.locator('.sim-stage canvas')).toHaveCount(1);
    await expect(fig.locator('.sim-stage')).toHaveCSS('direction', 'ltr');
    await expect.poll(() => inked(fig.locator('canvas'))).toBeGreaterThan(50);
    await freezeSteps(page);
    await fig.getByRole('button', { name: 'איפוס' }).click();
    await expect.poll(() => num(fig, 'N')).toBe(10);
    expect(await num(fig, 'alpha')).toBe(0.5);
    expect(await num(fig, 'x1')).toBeCloseTo(0.5, 10);
    expect(await num(fig, 'S')).toBeCloseTo(1.2247421, 6);
    expect(await num(fig, 'R')).toBe(1);
    await expect(ro(fig, 'where')).toHaveAttribute('data-where', 'in');
  });

  test('the hypothesis step puts x1 = 3 on the binomial series with alpha = 1/2: outside, R = 1, and no task ticks', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await figure(page);
    await step(page, fig, 'binomial-hypothesis', 30);
    expect(await num(fig, 'alpha')).toBe(0.5);
    expect(await num(fig, 'x1')).toBeCloseTo(3, 10);
    expect(await num(fig, 'R')).toBe(1);
    await expect(ro(fig, 'where')).toHaveAttribute('data-where', 'out');
    await step(page, fig, 'arcsin', 10);
    expect(await num(fig, 'alpha')).toBe(-0.5);
    await page.waitForTimeout(300);
    const t = await tasks(page);
    for (const k of TASKS) expect(t[`${FIG}:${k}`]).toBeFalsy();
  });

  test('the step of 6.8.3 shows alpha = -1/2 at x1 = -0.9, where the Lagrange bound fails: the error at N = 40 is about 0.0107', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await figure(page);
    await step(page, fig, 'binomial-theorem', 40);
    expect(await num(fig, 'alpha')).toBe(-0.5);
    expect(await num(fig, 'x1')).toBeCloseTo(-0.9, 10);
    expect(await num(fig, 'err')).toBeCloseTo(0.0107036, 6);
    await expect(ro(fig, 'where')).toHaveAttribute('data-where', 'in');
  });

  test('binom-int ticks when the learner sets alpha to an integer; alpha = 2 makes R infinite', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await figure(page);
    await step(page, fig, 'binomial-radius', 10);
    expect(await num(fig, 'alpha')).toBe(0.5);
    await freezeSteps(page);
    await fig.locator('input[type=range]').nth(2).fill('2');
    await expect.poll(() => num(fig, 'alpha')).toBe(2);
    expect(await num(fig, 'R')).toBe(Infinity);
    expect(await num(fig, 'err')).toBeLessThan(1e-12);
    await expect.poll(async () => (await tasks(page))[`${FIG}:binom-int`]).toBeTruthy();
  });

  test('the Check has its five bank questions, and worked solutions stay closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of ['Q-6.8-sqrt-coefficient', 'Q-6.8-binomial-radius', 'Q-6.8-which-approx', 'Q-6.8-arcsin', 'Q-6.8-binomial-proof']) {
      await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    }
    const examples = page.locator('[id^="ex-6-8-"]');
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
