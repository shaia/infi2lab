import { expect, test, type Locator, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/4-3/';
const FIG = 'fig-4-3a';

/** The exact number behind a read-out (UniformBand puts it in [data-num]). */
const num = (fig: Locator, key: string) =>
  fig.locator(`[data-readout="${key}"] [data-num]`).first().getAttribute('data-num').then(Number);
const ro = (fig: Locator, key: string) => fig.locator(`[data-readout="${key}"]`);
const taskDone = async (page: Page, t: string) => !!(await progress(page))?.tasks?.[`${FIG}:${t}`];

/** The n slider is logarithmic: position v gives n = round(10^(v/100)). */
const setN = (fig: Locator, v: number) => fig.locator('input[type=range]').first().fill(String(v));

/** Click a text step (it drives the figure), wait for the figure to follow, then stop the text from driving it. */
async function viaStep(page: Page, stepId: string) {
  const fig = page.locator(`#${FIG}`);
  await fig.scrollIntoViewIfNeeded();
  await hydrated(fig.locator('canvas'));
  const step = page.locator(`#${stepId}`);
  await step.scrollIntoViewIfNeeded();
  await step.click();
  await page.waitForTimeout(300);
  await freezeSteps(page);
  return fig;
}

test.describe('lesson 4.3: continuity of a uniform limit', () => {
  test('the figure draws, in LTR math space', async ({ page }) => {
    await page.goto(LESSON);
    const canvases = page.locator('.sim-stage canvas');
    await expect(canvases).toHaveCount(1);
    const c = canvases.first();
    await c.scrollIntoViewIfNeeded();
    await expect(c).toHaveCSS('direction', 'ltr');
    await expect.poll(() => inked(c)).toBeGreaterThan(50);
  });

  test('the starting state is arctan(nx) on [−3, 3]: the supremum π/2 is not attained', async ({ page }) => {
    await page.goto(LESSON);
    const fig = page.locator(`#${FIG}`);
    await fig.scrollIntoViewIfNeeded();
    await hydrated(fig.locator('canvas'));
    await freezeSteps(page);
    await fig.getByRole('button', { name: 'איפוס' }).click();
    await expect.poll(() => num(fig, 'n')).toBe(10);
    await expect(ro(fig, 'd')).toHaveAttribute('data-attained', 'false');
    expect(await num(fig, 'd')).toBeCloseTo(Math.PI / 2, 6);
  });

  test('the first Explore step shows the moving point 1/n with the gap π/4; the learner’s n ≥ 20 ticks “moving”', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await viaStep(page, 'explore-moving');
    await expect.poll(() => num(fig, 'n')).toBe(10);
    expect(await num(fig, 'gap')).toBeCloseTo(Math.PI / 4, 8);
    // the step's own state never ticks the task; the learner's move to n = 20 does
    expect(await taskDone(page, 'moving')).toBe(false);
    await fig.locator('canvas').focus();
    await page.keyboard.press('Shift+ArrowRight');
    await expect.poll(() => num(fig, 'n')).toBe(20);
    expect(await num(fig, 'gap')).toBeCloseTo(Math.PI / 4, 8);
    await expect.poll(() => taskDone(page, 'moving')).toBe(true);
  });

  test('the converse step sets the tent at n = 4: d = 1, the bad set never empties, and the learner’s n ≥ 50 ticks “dini-fail”', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await viaStep(page, 'converse-false');
    await expect.poll(() => num(fig, 'n')).toBe(4);
    expect(await num(fig, 'd')).toBeCloseTo(1, 10);
    await expect(ro(fig, 'bad')).toHaveAttribute('data-empty', 'false');
    expect(await taskDone(page, 'dini-fail')).toBe(false);
    await setN(fig, 200);
    await expect.poll(() => num(fig, 'n')).toBe(100);
    expect(await num(fig, 'd')).toBeCloseTo(1, 10);
    await expect(ro(fig, 'bad')).toHaveAttribute('data-empty', 'false');
    await expect.poll(() => taskDone(page, 'dini-fail')).toBe(true);
  });

  test('the local-continuity step restricts arctan(nx) to [0.5, 3]: d₁₀ = π/2 − arctan 5, attained at the end', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await viaStep(page, 'local-continuity');
    await expect.poll(() => num(fig, 'n')).toBe(10);
    await expect(ro(fig, 'd')).toHaveAttribute('data-attained', 'true');
    expect(await num(fig, 'd')).toBeCloseTo(Math.PI / 2 - Math.atan(5), 8);
    expect(await num(fig, 'xstar')).toBeCloseTo(0.5, 8);
  });

  test('walking every text step ticks no task', async ({ page }) => {
    await page.goto(LESSON);
    const fig = page.locator(`#${FIG}`);
    await fig.scrollIntoViewIfNeeded();
    await hydrated(fig.locator('canvas'));
    for (const s of await page.locator(`.step[data-fig="${FIG}"]`).all()) {
      await s.scrollIntoViewIfNeeded();
      await page.waitForTimeout(120);
    }
    await page.waitForTimeout(400);
    for (const t of ['moving', 'dini-fail']) expect(await taskDone(page, t)).toBe(false);
  });

  test('the prediction is stored as a commitment and opens its flap', async ({ page }) => {
    await page.goto(LESSON);
    const pred = page.locator('[data-predict-id="pred-4-3"]');
    await pred.scrollIntoViewIfNeeded();
    await hydrated(pred);
    await expect(pred).not.toHaveClass(/is-open/);
    await pred.locator('.q-choice').nth(0).click();
    await pred.getByRole('button', { name: 'זה החיזוי שלי' }).click();
    await expect(pred).toHaveClass(/is-open/);
    expect((await progress(page))?.predictions?.['pred-4-3']?.choice).toBe('0');
    // a commitment survives a new visit and cannot be changed
    await page.goto(LESSON);
    const again = page.locator('[data-predict-id="pred-4-3"]');
    await again.scrollIntoViewIfNeeded();
    await hydrated(again);
    await expect(again).toHaveClass(/is-open/);
    await expect(again.locator('input[type=radio]').first()).toBeDisabled();
  });

  test('the Check has its five bank questions, and worked solutions stay closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of [
      'Q-4.3-value-at-gap',
      'Q-4.3-which-discontinuous',
      'Q-4.3-which-suffice',
      'Q-4.3-jump-shrinks',
      'Q-4.3-local-continuity',
    ]) {
      await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    }
    const examples = page.locator('[id^="ex-4-3-"]');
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
