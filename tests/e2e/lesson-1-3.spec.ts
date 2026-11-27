import { expect, test, type Locator, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/1-3/';
const FIG = 'fig-1-3a';

/** A read-out number of DarbouxSums: L, U, gap, mesh, S (the double sits in data-num). */
const num = async (fig: Locator, name: string) => Number(await fig.locator(`[data-readout="${name}"] [data-num]`).getAttribute('data-num'));

/** Bring the figure into view, wait for its island, stop text steps from driving it, and reset it (Riemann's function, n = 8). */
async function ready(page: Page) {
  const f = page.locator(`#${FIG}`);
  await f.scrollIntoViewIfNeeded();
  await hydrated(f.locator('canvas'));
  await freezeSteps(page);
  await f.getByRole('button', { name: 'איפוס' }).click();
  return f;
}

test.describe('lesson 1.3: which functions are integrable', () => {
  test('the figure draws, in LTR math space', async ({ page }) => {
    await page.goto(LESSON);
    const canvas = page.locator(`#${FIG} canvas`);
    await canvas.scrollIntoViewIfNeeded();
    await expect(page.locator(`#${FIG} .sim-stage`)).toHaveCSS('direction', 'ltr');
    await expect.poll(() => inked(canvas)).toBeGreaterThan(50);
    await expect(page.locator(`#${FIG} input[type=range]`)).toHaveAttribute('dir', 'ltr');
  });

  test("Riemann's function: L stays 0, U falls with n, and bringing the gap below 0.2 ticks gap-below", async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page);
    // the props' state: R on 8 equal parts, U = 25/48 (Proposition 1.3.5 (a): sup = 1/q* on each piece)
    expect(await num(fig, 'L')).toBe(0);
    expect(await num(fig, 'U')).toBeCloseTo(25 / 48, 12);
    await expect(fig.locator('[data-readout="note"]')).toBeVisible();
    expect((await progress(page))?.tasks?.[`${FIG}:gap-below`]).toBeFalsy();
    // n = 4: U = 3/4 (the bank's Q-1.3-riemann-upper)
    await fig.locator('input[type=range]').fill('4');
    await expect.poll(() => num(fig, 'U')).toBeCloseTo(0.75, 12);
    // n = 64: U ≈ 0.162 < 0.2, by the learner's own move (U is not monotone in n: n = 48 gives ≈ 0.204)
    await fig.locator('input[type=range]').fill('64');
    await expect.poll(() => num(fig, 'gap')).toBeLessThan(0.2);
    expect(await num(fig, 'L')).toBe(0);
    await expect.poll(async () => (await progress(page))?.tasks?.[`${FIG}:gap-below`]).toBeTruthy();
  });

  test('a text step sets the figure (eˣ, monotone: U − L = (e − 1)/n) and ticks no task', async ({ page }) => {
    await page.goto(LESSON);
    const fig = page.locator(`#${FIG}`);
    await fig.scrollIntoViewIfNeeded();
    await hydrated(fig.locator('canvas'));
    // the step of Theorem 1.3.2 sets exp with n = 16
    await page.locator('#continuous-theorem').evaluate((el) => (el as HTMLElement).click());
    await expect(fig.locator('input[type=range]')).toHaveValue('16');
    await expect.poll(() => num(fig, 'gap')).toBeCloseTo((Math.E - 1) / 16, 10);
    // the step of Proposition 1.3.5 sets Riemann's function with n = 64: the gap is below the target, yet no task ticks
    await page.locator('#riemann-discontinuities').evaluate((el) => (el as HTMLElement).click());
    await expect(fig.locator('input[type=range]')).toHaveValue('64');
    await expect.poll(() => num(fig, 'gap')).toBeLessThan(0.2);
    await page.waitForTimeout(300);
    expect((await progress(page))?.tasks?.[`${FIG}:gap-below`]).toBeFalsy();
  });

  test('the step function: only the piece with the jump counts, U − L = 1/n', async ({ page }) => {
    await page.goto(LESSON);
    const fig = page.locator(`#${FIG}`);
    await fig.scrollIntoViewIfNeeded();
    await hydrated(fig.locator('canvas'));
    await page.locator('#finite-theorem').evaluate((el) => (el as HTMLElement).click());
    await expect(fig.locator('input[type=range]')).toHaveValue('5');
    await expect.poll(() => num(fig, 'gap')).toBeCloseTo(1 / 5, 12);
    await freezeSteps(page);
    await fig.locator('input[type=range]').fill('9');
    await expect.poll(() => num(fig, 'gap')).toBeCloseTo(1 / 9, 12);
  });

  test('the Check has the six bank questions, and the six worked solutions stay closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of [
      'Q-1.3-monotone-gap',
      'Q-1.3-cantor-role',
      'Q-1.3-change-points',
      'Q-1.3-riemann-upper',
      'Q-1.3-open-interval',
      'Q-1.3-which-integrable',
    ]) {
      await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    }
    const examples = page.locator('[id^="ex-1-3-"]');
    await expect(examples).toHaveCount(6);
    await expect(examples.first().locator('details').first()).not.toHaveAttribute('open', '');
  });

  test('no sideways scroll at 390 px', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(LESSON);
    await page.evaluate(() => document.querySelectorAll('details').forEach((d) => ((d as HTMLDetailsElement).open = true)));
    const canvas = page.locator(`#${FIG} canvas`);
    await canvas.scrollIntoViewIfNeeded();
    await hydrated(canvas);
    const { sw, cw } = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
    expect(sw).toBeLessThanOrEqual(cw);
  });
});
