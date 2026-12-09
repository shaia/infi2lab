import { expect, test, type Locator, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/5-3/';
const FIG = 'fig-5-3a';

/** The exact number behind a read-out ([data-num]). */
const num = (fig: Locator, key: string) =>
  fig.locator(`[data-readout="${key}"] [data-num]`).first().getAttribute('data-num').then(Number);
const nSlider = (fig: Locator) => fig.locator('input[type=range]').first();
const task = async (page: Page, id: string) => (await progress(page))?.tasks?.[id];

/** SeriesSums: the N slider position v gives N = round(10^(v/100)) + lo − 1 (lo = 1 for xexp, 0 for geom). */
const posFor = (n: number, lo: number) => {
  let v = 0;
  while (Math.round(10 ** (v / 100)) + lo - 1 < n) v++;
  return v;
};

/** sup over [−a, a] of |R′_N| for the geometric series: R′_N(a) = ((N + 1)a^N(1 − a) + a^(N + 1))/(1 − a)². */
const supRd = (a: number, N: number) => ((N + 1) * a ** N * (1 - a) + a ** (N + 1)) / (1 - a) ** 2;

async function ready(page: Page) {
  const f = page.locator(`#${FIG}`);
  await f.scrollIntoViewIfNeeded();
  await hydrated(f.locator('canvas'));
  return f;
}

const stepWith = (page: Page, fragment: string) => page.locator(`.step[data-fig="${FIG}"][data-state*='${fragment}']`).first();

test.describe('lesson 5.3: continuity, integration and differentiation of series', () => {
  test('the figure draws, in LTR math space, with the props state (geom, a = 0.5, N = 3)', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page);
    const canvas = fig.locator('canvas').first();
    await expect(canvas).toHaveCSS('direction', 'ltr');
    await expect.poll(() => inked(canvas)).toBeGreaterThan(50);
    await expect(nSlider(fig)).toHaveAttribute('dir', 'ltr');
    await freezeSteps(page);
    await fig.getByRole('button', { name: 'איפוס' }).click();
    await expect.poll(() => num(fig, 'N')).toBe(3);
    // sup over [−1/2, 1/2] of |x^4/(1 − x)| = (1/16)/(1/2)
    expect(await num(fig, 'supR')).toBeCloseTo(0.125, 8);
  });

  test('a text step switches on the derivative series: sup |R′_3| on [−1/2, 1/2] is 1.25', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page);
    const step = stepWith(page, '"a":0.5,"N":3,"derivative":true');
    await step.scrollIntoViewIfNeeded();
    await step.click();
    await expect.poll(() => num(fig, 'supR')).toBeCloseTo(supRd(0.5, 3), 8);
    expect(supRd(0.5, 3)).toBeCloseTo(1.25, 12);
  });

  test('edge: at a = 0.9 only the learner reaching N = 88 (sup |R′_N| < 0.1) ticks the task', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page);
    const step = stepWith(page, '"a":0.9,"N":10,"derivative":true');
    await step.scrollIntoViewIfNeeded();
    await step.click();
    await expect.poll(() => num(fig, 'N')).toBe(10);
    expect(await num(fig, 'supR')).toBeCloseTo(supRd(0.9, 10), 6);
    await freezeSteps(page);
    expect(await task(page, `${FIG}:edge`)).toBeFalsy();
    await fig.locator('canvas').first().focus();
    for (let i = 0; i < 7; i++) await page.keyboard.press('Shift+ArrowRight');
    for (let i = 0; i < 7; i++) await page.keyboard.press('ArrowRight');
    await expect.poll(() => num(fig, 'N')).toBe(87);
    expect(await num(fig, 'supR')).toBeCloseTo(0.101361, 6);
    expect(await task(page, `${FIG}:edge`)).toBeFalsy();
    await page.keyboard.press('ArrowRight');
    await expect.poll(() => num(fig, 'N')).toBe(88);
    expect(await num(fig, 'supR')).toBeLessThan(0.1);
    await expect.poll(() => task(page, `${FIG}:edge`)).toBeTruthy();
  });

  test('jump: x e^(−nx) at a = 0, the sup of the tail stays 1, and N ≥ 30 by the learner ticks the task', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page);
    const step = stepWith(page, '"preset":"xexp","a":0,"N":10');
    await step.scrollIntoViewIfNeeded();
    await step.click();
    await expect.poll(() => num(fig, 'N')).toBe(10);
    await expect(fig.locator('[data-readout="supR"]')).toHaveAttribute('data-attained', 'false');
    expect(await num(fig, 'supR')).toBe(1);
    await freezeSteps(page);
    await fig.scrollIntoViewIfNeeded();
    await nSlider(fig).fill(String(posFor(29, 1)));
    await expect.poll(() => num(fig, 'N')).toBe(29);
    expect(await task(page, `${FIG}:jump`)).toBeFalsy();
    await nSlider(fig).fill(String(posFor(30, 1)));
    await expect.poll(() => num(fig, 'N')).toBe(30);
    expect(await num(fig, 'supR')).toBe(1);
    await expect.poll(() => task(page, `${FIG}:jump`)).toBeTruthy();
  });

  test('walking every text step ticks no task; the 5.3.4 step shows N = 88 at a = 0.9', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page);
    const geo = page.locator('#geometric-derivative');
    await geo.scrollIntoViewIfNeeded();
    await geo.click();
    await expect.poll(() => num(fig, 'N')).toBe(88);
    expect(await num(fig, 'supR')).toBeCloseTo(supRd(0.9, 88), 8);
    for (const s of await page.locator(`.step[data-fig="${FIG}"]`).all()) {
      await s.scrollIntoViewIfNeeded();
      await s.click();
      await page.waitForTimeout(120);
    }
    await page.waitForTimeout(400);
    const tasks = (await progress(page))?.tasks ?? {};
    for (const t of [`${FIG}:edge`, `${FIG}:jump`]) expect(tasks[t]).toBeFalsy();
  });

  test('the prediction is committed once and kept', async ({ page }) => {
    await page.goto(LESSON);
    const pred = page.locator('[data-predict-id="pred-5-3"]');
    await pred.scrollIntoViewIfNeeded();
    await hydrated(pred);
    await expect(pred).not.toHaveClass(/is-open/);
    await pred.locator('input[type=radio]').nth(2).check();
    await pred.getByRole('button', { name: 'זה החיזוי שלי' }).click();
    await expect(pred).toHaveClass(/is-open/);
    await expect.poll(async () => (await progress(page))?.predictions?.['pred-5-3']?.choice).toBe('2');
    await expect(pred.locator('input[type=radio]').first()).toBeDisabled();
    await page.goto(LESSON);
    const again = page.locator('[data-predict-id="pred-5-3"]');
    await again.scrollIntoViewIfNeeded();
    await hydrated(again);
    await expect(again).toHaveClass(/is-open/);
    expect((await progress(page))?.predictions?.['pred-5-3']?.choice).toBe('2');
  });

  test('the Check has its five bank questions, and worked solutions stay closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of ['Q-5.3-continuity', 'Q-5.3-discontinuous-sum', 'Q-5.3-sin-n3', 'Q-5.3-which-step', 'Q-5.3-ln2']) {
      await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    }
    const examples = page.locator('[id^="ex-5-3-"]');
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
