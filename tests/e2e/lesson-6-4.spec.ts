import { expect, test, type Locator, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/6-4/';
const FIG = 'fig-6-4a';

/** The exact number behind a read-out (PowerSeriesDisk puts it in [data-num]). */
const num = (fig: Locator, key: string) =>
  fig.locator(`[data-readout="${key}"] [data-num]`).first().getAttribute('data-num').then(Number);
const ro = (fig: Locator, key: string) => fig.locator(`[data-readout="${key}"]`);
const tasks = async (page: Page) => (await progress(page))?.tasks ?? {};
/** The range inputs of the figure: in mode 'uniform' the first is N (logarithmic), the second r. */
const slider = (fig: Locator, k: number) => fig.locator('input[type=range]').nth(k);

/** sum_{n>N, n odd} r^n / n for the arctan series, from a long finite sum. */
const arctanTail = (N: number, r: number) => {
  let s = 0;
  for (let n = N + 1; n < 4000; n++) if (n % 2 === 1) s += r ** n / n;
  return s;
};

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

test.describe('lesson 6.4: termwise differentiation and integration of power series', () => {
  test('the figure draws in LTR math space with the props state (log, derivative on, r = 0.9, N = 10: M-tail 0.9^10/0.1)', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await figure(page);
    await expect(fig.locator('.sim-stage')).toHaveCSS('direction', 'ltr');
    await expect(slider(fig, 0)).toHaveAttribute('dir', 'ltr');
    await expect.poll(() => inked(fig.locator('canvas'))).toBeGreaterThan(50);
    await freezeSteps(page);
    await fig.getByRole('button', { name: 'איפוס' }).click();
    await expect.poll(() => num(fig, 'N')).toBe(10);
    expect(await num(fig, 'r')).toBeCloseTo(0.9, 9);
    expect(await num(fig, 'mTail')).toBeCloseTo(3.486784401, 8);
    expect(await num(fig, 'needN')).toBe(66);
    await expect(ro(fig, 'mTail')).toHaveAttribute('data-exact', 'true');
  });

  // The figure skips the exact state the last step produced (keyOf === stepKey), so the learner ticks at N = 67, not at 66.
  test('the step of 6.4.1 (N = 66) ticks nothing; the learner at N = 65 ticks nothing, at N = 67 ticks derived', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await figure(page);
    await step(page, fig, 'termwise-derivative', 66);
    expect(await num(fig, 'mTail')).toBeCloseTo(0.9 ** 66 / 0.1, 10);
    await page.waitForTimeout(300);
    expect((await tasks(page))[`${FIG}:derived`]).toBeFalsy();
    await freezeSteps(page);
    await press(page, fig, 'ArrowLeft', 1);
    await expect.poll(() => num(fig, 'N')).toBe(65);
    expect(await num(fig, 'mTail')).toBeCloseTo(0.0106112, 6);
    expect((await tasks(page))[`${FIG}:derived`]).toBeFalsy();
    await press(page, fig, 'ArrowRight', 2);
    await expect.poll(() => num(fig, 'N')).toBe(67);
    await expect.poll(async () => (await tasks(page))[`${FIG}:derived`]).toBeTruthy();
  });

  test('the arctan series at r = 0.9, N = 30: M-tail 0.0053063; moving r to the edge ticks edge, the step does not', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await figure(page);
    await step(page, fig, 'log-arctan', 30);
    expect(await num(fig, 'mTail')).toBeCloseTo(arctanTail(30, 0.9), 8);
    expect(await num(fig, 'mTail')).toBeCloseTo(0.0053063141, 8);
    await page.waitForTimeout(300);
    expect((await tasks(page))[`${FIG}:edge`]).toBeFalsy();
    await freezeSteps(page);
    await slider(fig, 1).fill('0.995');
    await expect.poll(async () => (await tasks(page))[`${FIG}:edge`]).toBeTruthy();
  });

  test('the Check has its five bank questions, and worked solutions stay closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of ['Q-6.4-third-derivative', 'Q-6.4-arctan-coef', 'Q-6.4-why-closed', 'Q-6.4-log-expansion', 'Q-6.4-log-partial-fractions']) {
      await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    }
    const examples = page.locator('[id^="ex-6-4-"]');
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
