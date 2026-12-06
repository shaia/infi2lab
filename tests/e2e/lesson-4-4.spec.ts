import { expect, test, type Locator, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/4-4/';
const FIG = 'fig-4-4a';

/** The exact number behind a read-out (UniformBand puts it in [data-num]). */
const num = (fig: Locator, key: string) =>
  fig.locator(`[data-readout="${key}"] [data-num]`).first().getAttribute('data-num').then(Number);
const ro = (fig: Locator, key: string) => fig.locator(`[data-readout="${key}"]`);
const taskDone = async (page: Page, t: string) => !!(await progress(page))?.tasks?.[`${FIG}:${t}`];

/** The n slider is logarithmic: position v gives n = round(10^(v/100)). */
const setN = (fig: Locator, v: number) => fig.locator('input[type=range]').first().fill(String(v));

/** d_n of x^(1 + 1/n) on [0, 1]: (n/(n+1))^n/(n+1) (lesson 4.4, example 1). */
const dTilt = (n: number) => (n / (n + 1)) ** n / (n + 1);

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

test.describe('lesson 4.4: Dini’s theorem', () => {
  test('the figure draws, in LTR math space', async ({ page }) => {
    await page.goto(LESSON);
    const canvases = page.locator('.sim-stage canvas');
    await expect(canvases).toHaveCount(1);
    const c = canvases.first();
    await c.scrollIntoViewIfNeeded();
    await expect(c).toHaveCSS('direction', 'ltr');
    await expect.poll(() => inked(c)).toBeGreaterThan(50);
  });

  test('the starting state is x^(1+1/n) at n = 3, ε = 0.02, in Dini mode: the bad set is not empty', async ({ page }) => {
    await page.goto(LESSON);
    const fig = page.locator(`#${FIG}`);
    await fig.scrollIntoViewIfNeeded();
    await hydrated(fig.locator('canvas'));
    await freezeSteps(page);
    await fig.getByRole('button', { name: 'איפוס' }).click();
    await expect.poll(() => num(fig, 'n')).toBe(3);
    expect(await num(fig, 'd')).toBeCloseTo(dTilt(3), 8);
    await expect(ro(fig, 'bad')).toHaveAttribute('data-empty', 'false');
  });

  test('the Dini step sets x^(1+1/n) at n = 18, ε = 0.02: the bad set is empty and d₁₈ = (18/19)^18/19', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await viaStep(page, 'dini');
    await expect.poll(() => num(fig, 'n')).toBe(18);
    await expect(ro(fig, 'bad')).toHaveAttribute('data-empty', 'true');
    expect(await num(fig, 'd')).toBeCloseTo(dTilt(18), 8);
    // the step's own state never ticks the task; one step to the right by the learner does
    expect(await taskDone(page, 'dini-ok')).toBe(false);
    await fig.locator('canvas').focus();
    await page.keyboard.press('ArrowRight');
    await expect.poll(() => num(fig, 'n')).toBe(19);
    await expect.poll(() => taskDone(page, 'dini-ok')).toBe(true);
  });

  test('the hypotheses step sets 1/(1 + nx) on (0, 1] at n = 50: the exact bad set (0, 0.18] never empties', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await viaStep(page, 'dini-hypotheses');
    await expect.poll(() => num(fig, 'n')).toBe(50);
    await expect(ro(fig, 'bad')).toHaveAttribute('data-empty', 'false');
    await expect(ro(fig, 'bad')).toHaveAttribute('data-exact', 'true');
    expect(await taskDone(page, 'dini-fail')).toBe(false);
    await setN(fig, 200);
    await expect.poll(() => num(fig, 'n')).toBe(100);
    await expect(ro(fig, 'bad')).toHaveAttribute('data-empty', 'false');
    await expect.poll(() => taskDone(page, 'dini-fail')).toBe(true);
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
    for (const t of ['dini-ok', 'dini-fail']) expect(await taskDone(page, t)).toBe(false);
  });

  test('the prediction is stored as a commitment and opens its flap', async ({ page }) => {
    await page.goto(LESSON);
    const pred = page.locator('[data-predict-id="pred-4-4"]');
    await pred.scrollIntoViewIfNeeded();
    await hydrated(pred);
    await expect(pred).not.toHaveClass(/is-open/);
    await pred.locator('.q-choice').nth(1).click();
    await pred.getByRole('button', { name: 'זה החיזוי שלי' }).click();
    await expect(pred).toHaveClass(/is-open/);
    expect((await progress(page))?.predictions?.['pred-4-4']?.choice).toBe('1');
    // a commitment survives a new visit and cannot be changed
    await page.goto(LESSON);
    const again = page.locator('[data-predict-id="pred-4-4"]');
    await again.scrollIntoViewIfNeeded();
    await hydrated(again);
    await expect(again).toHaveClass(/is-open/);
    await expect(again.locator('input[type=radio]').first()).toBeDisabled();
  });

  test('the Check has its five bank questions, and worked solutions stay closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of [
      'Q-4.4-dini-statement',
      'Q-4.4-sqrt-sup',
      'Q-4.4-hypothesis-continuity',
      'Q-4.4-hypothesis-compact',
      'Q-4.4-broken-step',
    ]) {
      await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    }
    const examples = page.locator('[id^="ex-4-4-"]');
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
