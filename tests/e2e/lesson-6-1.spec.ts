import { expect, test, type Locator, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/6-1/';
const FIG = 'fig-6-1a';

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

/** Press an arrow key on the figure's canvas k times (the canvas takes ← →, Shift +10). */
async function press(page: Page, fig: Locator, key: string, k: number) {
  await fig.locator('canvas').first().focus();
  for (let i = 0; i < k; i++) await page.keyboard.press(key);
}

test.describe('lesson 6.1: power series, the radius of convergence, Cauchy–Hadamard', () => {
  test('the figure draws, in LTR math space, with the props state (two-rates, N = 10: root 2.38709, L = 3)', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await figure(page);
    await expect(fig.locator('.sim-stage')).toHaveCSS('direction', 'ltr');
    await expect.poll(() => inked(fig.locator('canvas').first())).toBeGreaterThan(50);
    await freezeSteps(page);
    await fig.getByRole('button', { name: 'איפוס' }).click();
    await expect.poll(() => num(fig, 'N')).toBe(10);
    expect(Math.abs((await num(fig, 'root')) - 2.3870853)).toBeLessThan(1e-5);
    expect(await num(fig, 'L')).toBeCloseTo(3, 10);
  });

  test('the Cauchy–Hadamard step sets N = 100 (root 2.86498) and ticks no task', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await figure(page);
    await step(page, fig, 'cauchy-hadamard', 100);
    expect(Math.abs((await num(fig, 'root')) - 2.8649778)).toBeLessThan(1e-5);
    await step(page, fig, 'limsup-lemma', 64);
    await page.waitForTimeout(300);
    const t = await tasks(page);
    for (const k of ['beyond', 'limsup']) expect(t[`${FIG}:${k}`]).toBeFalsy();
  });

  test('squares: the step at N = 64 ticks nothing; the learner moving N from 20 to 70 ticks limsup', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await figure(page);
    await step(page, fig, 'limsup-lemma', 64);
    // the root at m = 64 = 8² is 2^(1/8)
    expect(Math.abs((await num(fig, 'root')) - 2 ** (1 / 8))).toBeLessThan(1e-9);
    await step(page, fig, 'explore-squares', 20);
    await freezeSteps(page);
    expect((await tasks(page))[`${FIG}:limsup`]).toBeFalsy();
    await press(page, fig, 'Shift+ArrowRight', 5);
    await expect.poll(() => num(fig, 'N')).toBe(70);
    await expect.poll(async () => (await tasks(page))[`${FIG}:limsup`]).toBeTruthy();
  });

  test('the probe point: inside at x = 0.9, outside at x = 1.05 (term at N = 200 is 1.05^200/ln 201), on the edge at x = 1', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await figure(page);
    await step(page, fig, 'abel-lemma', 100);
    await expect(ro(fig, 'where')).toHaveAttribute('data-where', 'in');
    await step(page, fig, 'radius-theorem', 200);
    await expect(ro(fig, 'where')).toHaveAttribute('data-where', 'out');
    const term = await num(fig, 'term');
    const want = 1.05 ** 200 / Math.log(201);
    expect(Math.abs(term - want) / want).toBeLessThan(1e-6);
    await page.waitForTimeout(300);
    // the step put |x - x0| > R with N >= 100, but a step never ticks a task
    expect((await tasks(page))[`${FIG}:beyond`]).toBeFalsy();
    await step(page, fig, 'prediction-resolved', 100);
    await expect(ro(fig, 'where')).toHaveAttribute('data-where', 'edge');
  });

  test('beyond: the learner moving N on from the state of a step (outside, N = 200) ticks the task', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await figure(page);
    await step(page, fig, 'radius-theorem', 200);
    await freezeSteps(page);
    await press(page, fig, 'ArrowRight', 1);
    await expect.poll(() => num(fig, 'N')).toBe(201);
    await expect.poll(async () => (await tasks(page))[`${FIG}:beyond`]).toBeTruthy();
  });

  test('the Check has its six bank questions, and worked solutions stay closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of ['Q-6.1-converge-at-3', 'Q-6.1-bounds-on-R', 'Q-6.1-which-sets', 'Q-6.1-abel-lemma-proof', 'Q-6.1-cauchy-hadamard', 'Q-6.1-root-e']) {
      await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    }
    const examples = page.locator('[id^="ex-6-1-"]');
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
