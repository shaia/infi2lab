import { expect, test, type Locator, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/4-2/';
const FIG = 'fig-4-2a';

/** The exact number behind a read-out (UniformBand puts it in [data-num]). */
const num = (fig: Locator, key: string) =>
  fig.locator(`[data-readout="${key}"] [data-num]`).first().getAttribute('data-num').then(Number);
const ro = (fig: Locator, key: string) => fig.locator(`[data-readout="${key}"]`);

/** The logarithmic n slider (the first range input): position v gives n = round(10^(v/100)). */
const setN = (fig: Locator, v: number) => fig.locator('input[type=range]').first().fill(String(v));

const tasks = async (page: Page) => (await progress(page))?.tasks ?? {};

/** Bring the figure into view and wait for its island. */
async function figure(page: Page) {
  const f = page.locator(`#${FIG}`);
  await f.scrollIntoViewIfNeeded();
  await hydrated(f.locator('canvas'));
  return f;
}

/** Click a text step by its id and wait until the figure shows its n. */
async function step(page: Page, fig: Locator, id: string, n: number) {
  const s = page.locator(`#${id}`);
  await s.scrollIntoViewIfNeeded();
  await s.click();
  await expect.poll(() => num(fig, 'n')).toBe(n);
}

test.describe('lesson 4.2: uniform convergence', () => {
  test('the figure draws, in LTR math space, with the props state (gauss, n = 5, ε = 0.1: d₅ = e^(−1/2)/√10)', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await figure(page);
    await expect(page.locator('.sim-stage canvas')).toHaveCount(1);
    await expect(fig.locator('.sim-stage')).toHaveCSS('direction', 'ltr');
    await expect.poll(() => inked(fig.locator('canvas'))).toBeGreaterThan(50);
    await freezeSteps(page);
    await fig.getByRole('button', { name: 'איפוס' }).click();
    await expect.poll(() => num(fig, 'n')).toBe(5);
    expect(await num(fig, 'd')).toBeCloseTo(Math.exp(-0.5) / Math.sqrt(10), 6);
    await expect(ro(fig, 'inside')).toHaveAttribute('data-inside', 'false');
  });

  test('the Explore step at n = 74, ε = 0.05 puts the whole graph in the band (N = 73) and ticks no task', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await figure(page);
    const s = page.locator(`.step[data-fig="${FIG}"]`).nth(1);
    await s.scrollIntoViewIfNeeded();
    await s.click();
    await expect.poll(() => num(fig, 'n')).toBe(74);
    await expect(ro(fig, 'inside')).toHaveAttribute('data-inside', 'true');
    expect(await num(fig, 'N')).toBe(73);
    await page.waitForTimeout(300);
    expect((await tasks(page))[`${FIG}:inside`]).toBeFalsy();
  });

  test('xⁿ on [0, 1): d = 1 is not attained, and only the learner moving n past 100 ticks the escape task', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await figure(page);
    await step(page, fig, 'negation', 20);
    await expect(ro(fig, 'd')).toHaveAttribute('data-attained', 'false');
    expect(await num(fig, 'd')).toBe(1);
    expect((await tasks(page))[`${FIG}:escape`]).toBeFalsy();
    await freezeSteps(page);
    await setN(fig, 210);
    await expect.poll(() => num(fig, 'n')).toBe(126);
    expect(await num(fig, 'd')).toBe(1);
    await expect.poll(async () => (await tasks(page))[`${FIG}:escape`]).toBeTruthy();
  });

  test('the moving-point step shows x_n = 2^(−1/n) with the gap 1/2, and the prediction step gives N = 458 on [0, 0.99]', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await figure(page);
    await step(page, fig, 'moving-points', 20);
    await expect.poll(() => num(fig, 'gap')).toBeCloseTo(0.5, 10);
    await step(page, fig, 'prediction-resolved', 459);
    expect(await num(fig, 'a')).toBeCloseTo(0.99, 10);
    expect(await num(fig, 'd')).toBeCloseTo(0.99 ** 459, 10);
    await expect(ro(fig, 'inside')).toHaveAttribute('data-inside', 'true');
    expect(await num(fig, 'N')).toBe(458);
    await page.waitForTimeout(300);
    const t = await tasks(page);
    for (const k of ['inside', 'escape', 'shrink', 'moving']) expect(t[`${FIG}:${k}`]).toBeFalsy();
  });

  test('the Check has its six bank questions, and worked solutions stay closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of [
      'Q-4.2-definition',
      'Q-4.2-negation',
      'Q-4.2-sup-numeric',
      'Q-4.2-point-choice',
      'Q-4.2-cauchy-statement',
      'Q-4.2-consecutive',
    ]) {
      await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    }
    const examples = page.locator('[id^="ex-4-2-"]');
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
