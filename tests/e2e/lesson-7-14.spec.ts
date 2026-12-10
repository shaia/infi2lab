import { expect, test, type Locator, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/7-14/';
const FIG = 'fig-7-14a';

/** Set a range input as a student would: the value, then an input event. */
const slide = (s: Locator, v: number) =>
  s.evaluate((el: HTMLInputElement, value) => {
    el.value = String(value);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }, v);

/** Bring the figure into view, wait for its island, stop text steps from driving it, and reset it. */
async function ready(page: Page) {
  const f = page.locator(`#${FIG}`);
  await f.scrollIntoViewIfNeeded();
  await hydrated(f.locator('canvas'));
  await freezeSteps(page);
  await f.getByRole('button', { name: 'איפוס' }).click();
  return f;
}

// SecondDifference's range inputs, in order (src/sims/SecondDifference.tsx): log₁₀ r, then h/r, then k/r.
const sliders = (fig: Locator) => {
  const r = fig.locator('input[type=range]');
  return { logr: r.nth(0), u: r.nth(1), v: r.nth(2) };
};
const pick = (fig: Locator, label: string) => fig.getByRole('button', { name: label, exact: true }).click();
const task = async (page: Page, id: string) => (await progress(page))?.tasks?.[`${FIG}:${id}`];
const ro = (fig: Locator, key: string) => fig.locator(`[data-readout="${key}"]`);

/** Click a text step by its id (the figure is not frozen here: the step must drive it). */
async function step(page: Page, id: string) {
  const s = page.locator(`#${id}`);
  await s.scrollIntoViewIfNeeded();
  await s.click();
}

test.describe('lesson 7.14: when the mixed partials differ', () => {
  test('the figure draws, in LTR math space, with the props state (the counterexample at the origin)', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page);
    await expect(page.locator('.sim-stage canvas')).toHaveCount(1);
    await expect(fig.locator('.sim-stage')).toHaveCSS('direction', 'ltr');
    await expect.poll(() => inked(fig.locator('canvas'))).toBeGreaterThan(200);
    await expect(ro(fig, 'fn')).toContainText('xy(x² − y²)/(x² + y²)');
    await expect(ro(fig, 'fn')).toContainText('(0, 0)');
    // the two iterated limits of טענה 7.14.2 (ג): −1 first-x, 1 first-y
    await expect(ro(fig, 'iterated')).toContainText('∂²f/∂y∂x(a, b) = −1');
    await expect(ro(fig, 'iterated')).toContainText('∂²f/∂x∂y(a, b) = 1');
  });

  test('minus-one and plus-one tick only in a square of radius ≤ 0.01', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page);
    const s = sliders(fig);
    // at r = 1 the point (h, k) = (0.05, 1)·r has Q = (h² − k²)/(h² + k²) ≈ −0.995, but the square is too large
    await slide(s.u, 0.05);
    await slide(s.v, 1);
    await page.waitForTimeout(200);
    expect(await task(page, 'minus-one')).toBeFalsy();
    await slide(s.logr, -2);
    await slide(s.u, 0.06);
    await slide(s.u, 0.05);
    await expect.poll(() => task(page, 'minus-one')).toBeTruthy();
    expect(await task(page, 'plus-one')).toBeFalsy();
    await slide(s.u, 1);
    await slide(s.v, 0.05);
    await expect.poll(() => task(page, 'plus-one')).toBeTruthy();
  });

  test('half ticks on the ray k = h/√3 in a square of radius ≤ 0.001', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page);
    const s = sliders(fig);
    await slide(s.logr, -3);
    await slide(s.u, 1);
    await slide(s.v, 0.58);
    await expect(ro(fig, 'probe')).toContainText('0.49');
    await expect.poll(() => task(page, 'half')).toBeTruthy();
  });

  test('eˣ cos y at (0, π/2): both iterated limits are −1', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page);
    await pick(fig, 'f = eˣ cos y');
    await expect(ro(fig, 'fn')).toContainText('(0, π/2)');
    await expect(ro(fig, 'iterated')).toContainText('∂²f/∂y∂x(a, b) = −1');
    await expect(ro(fig, 'iterated')).toContainText('∂²f/∂x∂y(a, b) = −1');
  });

  test('the text steps drive the figure: the second Explore step, then the steps of 7.14.2', async ({ page }) => {
    await page.goto(LESSON);
    const fig = page.locator(`#${FIG}`);
    await fig.scrollIntoViewIfNeeded();
    await hydrated(fig.locator('canvas'));
    const explore = page.locator(`.step[data-fig="${FIG}"]`).nth(1);
    await explore.scrollIntoViewIfNeeded();
    await explore.click();
    await expect(ro(fig, 'fn')).toContainText('eˣ cos y');
    await step(page, 'counterexample-step');
    await expect(ro(fig, 'fn')).toContainText('xy(x² − y²)/(x² + y²)');
    // the which-fails step stays on the counterexample; eˣ cos y comes back only where the text compares with it
    await step(page, 'which-fails');
    await expect(ro(fig, 'fn')).toContainText('xy(x² − y²)/(x² + y²)');
    await step(page, 'smooth-compare');
    await expect(ro(fig, 'fn')).toContainText('eˣ cos y');
  });

  test('a text step never ticks a task', async ({ page }) => {
    test.setTimeout(120_000);
    await page.goto(LESSON);
    for (const s of await page.locator(`.step[data-fig="${FIG}"]`).all()) {
      await s.scrollIntoViewIfNeeded();
      await s.click();
      await page.waitForTimeout(120);
    }
    await page.waitForTimeout(400);
    for (const t of ['minus-one', 'plus-one', 'half']) expect(await task(page, t)).toBeFalsy();
  });

  test('the Check has its six bank questions, and worked solutions stay closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of ['Q-7.14-combine', 'Q-7.14-fx-axis', 'Q-7.14-iterated', 'Q-7.14-chain-diagonal', 'Q-7.14-alpha', 'Q-7.14-not-c2']) {
      await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    }
    const examples = page.locator('[id^="ex-7-14-"]');
    await expect(examples).toHaveCount(6);
    await expect(examples.first().locator('details').first()).not.toHaveAttribute('open', '');
  });

  test('the anchors the misconceptions link to exist, and the numbered statements appear in order', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of ['schwarz-weak', 'counterexample', 'counterexample-step', 'which-fails', 'smooth-compare', 'consequences', 'not-sufficient', 'chain-twice']) {
      await expect(page.locator(`[id="${id}"]`)).toHaveCount(1);
    }
    const labels = await page.locator('strong').allInnerTexts();
    const numbers = labels
      .map((t) => t.trim().match(/^(?:הגדרה|למה|טענה|משפט|מסקנה) 7\.14\.(\d+[א-ת]?)(?: \([^)]*\))?\.$/))
      .filter((m): m is RegExpMatchArray => m !== null)
      .map((m) => m[1]);
    expect(numbers).toEqual(['1', '2', '3', '3א', '4']);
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
