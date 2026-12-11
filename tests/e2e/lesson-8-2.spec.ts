import { expect, test, type Locator, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/8-2/';
const FIG = 'fig-8-2a';

/** The exact number behind a read-out (MeasureZero puts it in [data-num]). */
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

/** Click a text step (by its id, or the k-th step of the figure) and wait until the figure shows its ε. */
async function step(page: Page, fig: Locator, which: string | number, eps: number) {
  const s = typeof which === 'string' ? page.locator(`#${which}`) : page.locator(`.step[data-fig="${FIG}"]`).nth(which);
  await s.scrollIntoViewIfNeeded();
  await s.click();
  await expect.poll(() => num(fig, 'eps')).toBeCloseTo(eps, 10);
}

test.describe('lesson 8.2: measure zero and the Cantor set', () => {
  test('the figure draws, in LTR math space, with the props state (8 rationals, ε = 0.5: total ε(1 − 2⁻⁸)/2)', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await figure(page);
    await expect(page.locator('.sim-stage canvas')).toHaveCount(1);
    await expect(fig.locator('.sim-stage')).toHaveCSS('direction', 'ltr');
    await expect.poll(() => inked(fig.locator('canvas'))).toBeGreaterThan(50);
    await freezeSteps(page);
    await fig.getByRole('button', { name: 'איפוס' }).click();
    await expect.poll(() => num(fig, 'N')).toBe(8);
    expect(await num(fig, 'total')).toBeCloseTo((0.5 * (1 - 2 ** -8)) / 2, 10);
    await expect(ro(fig, 'under')).toHaveAttribute('data-under', 'true');
  });

  test('the Cantor step starts at n = 2 (total 4/9) and only the learner reaching n = 6 ticks cantor-under-eps', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await figure(page);
    await step(page, fig, 1, 0.1);
    await expect.poll(() => num(fig, 'n')).toBe(2);
    expect(await num(fig, 'total')).toBeCloseTo(4 / 9, 10);
    await expect(ro(fig, 'under')).toHaveAttribute('data-under', 'false');
    await page.waitForTimeout(300);
    expect((await tasks(page))[`${FIG}:cantor-under-eps`]).toBeFalsy();
    await freezeSteps(page);
    const stage = fig.locator('input[type=range]').first();
    await stage.fill('5');
    await expect.poll(() => num(fig, 'n')).toBe(5);
    await expect(ro(fig, 'under')).toHaveAttribute('data-under', 'false');
    expect((await tasks(page))[`${FIG}:cantor-under-eps`]).toBeFalsy();
    await stage.fill('6');
    await expect.poll(() => num(fig, 'n')).toBe(6);
    expect(await num(fig, 'total')).toBeCloseTo(64 / 729, 10);
    await expect(ro(fig, 'under')).toHaveAttribute('data-under', 'true');
    await expect.poll(async () => (await tasks(page))[`${FIG}:cantor-under-eps`]).toBeTruthy();
  });

  test('the middle-half step shows C′₃: 8 pieces of total 1/8, and a step ticks nothing', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await figure(page);
    await step(page, fig, 'middle-half', 0.2);
    await expect.poll(() => num(fig, 'n')).toBe(3);
    expect(await num(fig, 'pieces')).toBe(8);
    expect(await num(fig, 'total')).toBeCloseTo(1 / 8, 10);
    await page.waitForTimeout(300);
    expect((await tasks(page))[`${FIG}:cantor-under-eps`]).toBeFalsy();
  });

  test('the interval step asks with N = 200 and ε = 0.99: the uncovered part reads 1 − ε = 0.01, whatever N', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await figure(page);
    await step(page, fig, 2, 0.99);
    await expect.poll(() => num(fig, 'N')).toBe(200);
    expect(await num(fig, 'uncovered')).toBeCloseTo(0.01, 10);
  });

  test('the Check has its five bank questions, and worked solutions stay closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of ['Q-8.2-def', 'Q-8.2-countable', 'Q-8.2-converse', 'Q-8.2-no-seven', 'Q-8.2-irrationals']) {
      await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    }
    const examples = page.locator('[id^="ex-8-2-"]');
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
