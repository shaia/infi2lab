import { expect, test, type Locator, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/6-3/';
const FIG = 'fig-6-3a';

/** The exact number behind a read-out (PowerSeriesDisk puts it in [data-num]). */
const num = (fig: Locator, key: string) =>
  fig.locator(`[data-readout="${key}"] [data-num]`).first().getAttribute('data-num').then(Number);
const ro = (fig: Locator, key: string) => fig.locator(`[data-readout="${key}"]`);
const tasks = async (page: Page) => (await progress(page))?.tasks ?? {};
/** The range inputs of the figure: in mode 'uniform' the first is N (logarithmic), the second r. */
const slider = (fig: Locator, k: number) => fig.locator('input[type=range]').nth(k);

/** sum_{n>N} r^n / n for the log series, from a long finite sum (the figure uses its own tail sum). */
const logTail = (N: number, r: number) => {
  let s = 0;
  for (let n = N + 1; n < 4000; n++) s += r ** n / n;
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

test.describe('lesson 6.3: uniform convergence and continuity of power series', () => {
  test('the figure draws in LTR math space with the props state (log, r = 0.5, N = 5: M-tail 0.0046055)', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await figure(page);
    await expect(fig.locator('.sim-stage')).toHaveCSS('direction', 'ltr');
    await expect(slider(fig, 0)).toHaveAttribute('dir', 'ltr');
    await expect.poll(() => inked(fig.locator('canvas'))).toBeGreaterThan(50);
    await freezeSteps(page);
    await fig.getByRole('button', { name: 'איפוס' }).click();
    await expect.poll(() => num(fig, 'N')).toBe(5);
    expect(await num(fig, 'r')).toBeCloseTo(0.5, 9);
    expect(await num(fig, 'mTail')).toBeCloseTo(logTail(5, 0.5), 8);
    expect(await num(fig, 'mTail')).toBeCloseTo(0.0046055139, 8);
    await expect(ro(fig, 'mTail')).toHaveAttribute('data-exact', 'true');
  });

  test('the step of 6.3.1 (r = 0.9, N = 30) ticks nothing; the learner moving on to N = 31 ticks m-tail', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await figure(page);
    await step(page, fig, 'uniform-inside', 30);
    expect(await num(fig, 'r')).toBeCloseTo(0.9, 9);
    expect(await num(fig, 'mTail')).toBeCloseTo(0.0099550098, 8);
    expect(await num(fig, 'needN')).toBe(30);
    await page.waitForTimeout(300);
    expect((await tasks(page))[`${FIG}:m-tail`]).toBeFalsy();
    await freezeSteps(page);
    await press(page, fig, 'ArrowLeft', 1);
    await expect.poll(() => num(fig, 'N')).toBe(29);
    expect(await num(fig, 'mTail')).toBeCloseTo(0.011368048, 8);
    expect((await tasks(page))[`${FIG}:m-tail`]).toBeFalsy();
    // N = 30 is the exact state the step produced, which never ticks (the figure remembers it); N = 31 is the learner's.
    await press(page, fig, 'ArrowRight', 2);
    await expect.poll(() => num(fig, 'N')).toBe(31);
    await expect.poll(async () => (await tasks(page))[`${FIG}:m-tail`]).toBeTruthy();
  });

  test('the prediction series at r = 0.99 is a labelled probe with no N up to 400; the step does not tick edge, the learner does', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await figure(page);
    await step(page, fig, 'uniform-not-open', 100);
    expect(await num(fig, 'r')).toBeCloseTo(0.99, 9);
    await expect(ro(fig, 'mTail')).toHaveAttribute('data-exact', 'false');
    expect(await num(fig, 'mTail')).toBeCloseTo(6.9999143, 3);
    expect(Number.isNaN(await num(fig, 'needN'))).toBe(true);
    await page.waitForTimeout(300);
    expect((await tasks(page))[`${FIG}:edge`]).toBeFalsy();
    await step(page, fig, 'sum-continuous', 10);
    await freezeSteps(page);
    await slider(fig, 1).fill('0.995');
    await expect.poll(async () => (await tasks(page))[`${FIG}:edge`]).toBeTruthy();
  });

  test('the step of lemma 6.3.3 shows the derived series of the log series: M-tail 0.9^10/0.1', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await figure(page);
    await step(page, fig, 'derived-radius', 10);
    expect(await num(fig, 'r')).toBeCloseTo(0.9, 9);
    expect(await num(fig, 'mTail')).toBeCloseTo(0.9 ** 10 / 0.1, 8);
  });

  test('the Check has its six bank questions, and worked solutions stay closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of [
      'Q-6.3-where-uniform',
      'Q-6.3-same-radius',
      'Q-6.3-uniform-closed-endpoints',
      'Q-6.3-endpoint-lost',
      'Q-6.3-what-follows',
      'Q-6.3-log-ends',
    ]) {
      await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    }
    const examples = page.locator('[id^="ex-6-3-"]');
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
