import { expect, test, type Locator, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/8-3/';
const FIG = 'fig-8-3a';

/** The exact number behind a read-out (MeasureZero puts it in [data-num]). */
const num = (fig: Locator, key: string) =>
  fig.locator(`[data-readout="${key}"] [data-num]`).first().getAttribute('data-num').then(Number);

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

test.describe('lesson 8.3: oscillation and Lebesgue', () => {
  test('the figure draws, in LTR math space, with the props state (Riemann, ε = 1/4: the 7 points of the text)', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await figure(page);
    await expect(page.locator('.sim-stage canvas')).toHaveCount(1);
    await expect(fig.locator('.sim-stage')).toHaveCSS('direction', 'ltr');
    await expect.poll(() => inked(fig.locator('canvas'))).toBeGreaterThan(50);
    await freezeSteps(page);
    await fig.getByRole('button', { name: 'איפוס' }).click();
    await expect.poll(() => num(fig, 'eps')).toBeCloseTo(0.25, 10);
    await expect.poll(() => num(fig, 'd-eps-count')).toBe(7);
  });

  test('Riemann at ε = 1/4 has 7 points, and the learner moving ε into (1/6, 1/5] reads 11 and ticks count-d-eps', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await figure(page);
    await step(page, fig, 'oscillation-examples', 0.25);
    await expect.poll(() => num(fig, 'd-eps-count')).toBe(7);
    await page.waitForTimeout(300);
    expect((await tasks(page))[`${FIG}:count-d-eps`]).toBeFalsy();
    await freezeSteps(page);
    // the ε slider is logarithmic: position v gives ε = 10^(−3 + v/200); v = 450 is ε ≈ 0.178
    await fig.locator('input[type=range]').first().fill('450');
    await expect.poll(() => num(fig, 'd-eps-count')).toBe(11);
    await expect.poll(async () => (await tasks(page))[`${FIG}:count-d-eps`]).toBeTruthy();
  });

  test('a step that lands on ε = 0.2 shows 11 points but ticks nothing; x·1_Q has D_ε an interval', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await figure(page);
    await step(page, fig, 'lebesgue-corollaries', 0.2);
    await expect.poll(() => num(fig, 'd-eps-count')).toBe(11);
    await page.waitForTimeout(300);
    expect((await tasks(page))[`${FIG}:count-d-eps`]).toBeFalsy();
    await step(page, fig, 'oscillation-xchi', 0.3);
    await expect.poll(() => num(fig, 'd-eps-length')).toBeCloseTo(0.7, 10);
    expect((await tasks(page))[`${FIG}:count-d-eps`]).toBeFalsy();
  });

  test('the Check has its five bank questions, and worked solutions stay closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of ['Q-8.3-osc-riemann', 'Q-8.3-osc-closed', 'Q-8.3-statement', 'Q-8.3-riemann', 'Q-8.3-composition']) {
      await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    }
    const examples = page.locator('[id^="ex-8-3-"]');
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
