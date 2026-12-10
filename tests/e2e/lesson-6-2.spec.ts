import { expect, test, type Locator, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/6-2/';
const FIG = 'fig-6-2a';

/** The exact number behind a read-out (PowerSeriesDisk puts it in [data-num]). */
const num = (fig: Locator, key: string) =>
  fig.locator(`[data-readout="${key}"] [data-num]`).first().getAttribute('data-num').then(Number);
const ro = (fig: Locator, key: string) => fig.locator(`[data-readout="${key}"]`);

const tasks = async (page: Page) => (await progress(page))?.tasks ?? {};

/** Bring the figure into view and wait for its island. */
async function figure(page: Page) {
  const f = page.locator(`#${FIG}`);
  await f.scrollIntoViewIfNeeded();
  await hydrated(f.locator('canvas').first());
  return f;
}

/** Click a text step by its id and wait until the figure shows its N. */
async function step(page: Page, fig: Locator, id: string, N: number) {
  const s = page.locator(`#${id}`);
  await s.scrollIntoViewIfNeeded();
  await s.click();
  await expect.poll(() => num(fig, 'N')).toBe(N);
}

/** (n!)² / (2n)! as a product, and its n-th root */
const centralRoot = (n: number) => {
  let a = 1;
  for (let j = 1; j <= n; j++) a *= j / (n + j);
  return a ** (1 / n);
};

test.describe('lesson 6.2: the ratio formula, substitution, endpoints', () => {
  test('the figure draws, in LTR math space, with the props state (central, N = 10: root 0.297399, L = 1/4, R = 4)', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await figure(page);
    await expect(fig.locator('.sim-stage')).toHaveCSS('direction', 'ltr');
    await expect.poll(() => inked(fig.locator('canvas').first())).toBeGreaterThan(50);
    await freezeSteps(page);
    await fig.getByRole('button', { name: 'איפוס' }).click();
    await expect.poll(() => num(fig, 'N')).toBe(10);
    expect(Math.abs((await num(fig, 'root')) - centralRoot(10))).toBeLessThan(1e-9);
    expect(Math.abs((await num(fig, 'root')) - 0.2973994)).toBeLessThan(1e-6);
    expect(await num(fig, 'L')).toBeCloseTo(0.25, 10);
    expect(await num(fig, 'R')).toBeCloseTo(4, 10);
  });

  test('the second Explore step sets N = 100 (root 0.257295) and ticks no task', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await figure(page);
    await step(page, fig, 'explore-ratio-100', 100);
    expect(Math.abs((await num(fig, 'root')) - 0.2572949)).toBeLessThan(1e-6);
    await page.waitForTimeout(300);
    const t = await tasks(page);
    for (const k of ['ends', 'beyond']) expect(t[`${FIG}:${k}`]).toBeFalsy();
  });

  test('the endpoint step puts x on the edge without ticking; the learner clicking both endpoint buttons ticks ends', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await figure(page);
    await step(page, fig, 'endpoints', 100);
    await expect(ro(fig, 'where')).toHaveAttribute('data-where', 'edge');
    await page.waitForTimeout(300);
    expect((await tasks(page))[`${FIG}:ends`]).toBeFalsy();
    await step(page, fig, 'explore-ends', 100);
    await freezeSteps(page);
    await fig.getByRole('button', { name: 'x בקצה הימני' }).click();
    await expect(ro(fig, 'where')).toHaveAttribute('data-where', 'edge');
    expect((await tasks(page))[`${FIG}:ends`]).toBeFalsy();
    await fig.getByRole('button', { name: 'x בקצה השמאלי' }).click();
    await expect.poll(async () => (await tasks(page))[`${FIG}:ends`]).toBeTruthy();
  });

  test('the substitution step shows the odd-powers series (R = 1); the prediction step shows the geometric series inside', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await figure(page);
    await step(page, fig, 'substitution', 50);
    expect(await num(fig, 'R')).toBeCloseTo(1, 10);
    expect(await num(fig, 'L')).toBeCloseTo(1, 10);
    await step(page, fig, 'prediction-resolved-6-2', 20);
    await expect(ro(fig, 'where')).toHaveAttribute('data-where', 'in');
  });

  test('the Check has its five bank questions, and worked solutions stay closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of ['Q-6.2-ratio-n2', 'Q-6.2-match-interval', 'Q-6.2-ratio-no-limit', 'Q-6.2-shifted-interval', 'Q-6.2-triple-factorial']) {
      await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    }
    const examples = page.locator('[id^="ex-6-2-"]');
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
