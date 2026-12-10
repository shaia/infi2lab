import { expect, test, type Locator, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/7-6/';
const FIG = 'fig-7-6a';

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

// TangentPlane's range inputs, in order (src/sims/TangentPlane.tsx): ρ and ε on a log10 scale, then θ in degrees.
const sliders = (fig: Locator) => {
  const r = fig.locator('input[type=range]');
  return { logRho: r.nth(0), logEps: r.nth(1), theta: r.nth(2) };
};
const preset = (fig: Locator, formula: string) => fig.getByRole('button', { name: formula, exact: true }).click();
const task = async (page: Page, id: string) => (await progress(page))?.tasks?.[`${FIG}:${id}`];
const ro = (fig: Locator, key: string) => fig.locator(`[data-readout="${key}"]`);

test.describe('lesson 7.6: differentiability', () => {
  test('the figure draws in the 2D view, in LTR math space, without loading three.js', async ({ page }) => {
    await page.goto(LESSON);
    const canvases = page.locator('.sim-stage canvas');
    await expect(canvases).toHaveCount(1);
    const c = canvases.first();
    await c.scrollIntoViewIfNeeded();
    await hydrated(c);
    await expect(c).toHaveCSS('direction', 'ltr');
    await expect.poll(() => inked(c)).toBeGreaterThan(200);
    const loaded3d = await page.evaluate(() => performance.getEntriesByType('resource').some((e) => /TangentPlane3D|three/i.test(e.name)));
    expect(loaded3d).toBe(false);
  });

  test('x² + y² at (1, 1): the candidate is (2, 2); with ε = 0.049, ρ = 0.1 fails and ρ = 0.0398 works as δ and ticks the task', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page);
    const s = sliders(fig);
    await expect(ro(fig, 'preset')).toContainText('x² + y²');
    await expect(ro(fig, 'preset')).toContainText('(2, 2)');
    await slide(s.logEps, -1.31);
    await slide(s.logRho, -1);
    await expect(ro(fig, 'delta')).toContainText('אינו מתאים');
    await page.waitForTimeout(200);
    expect(await task(page, 'paraboloid-delta')).toBeFalsy();
    await slide(s.logRho, -1.4);
    await expect(ro(fig, 'delta')).toContainText('ρ מתאים כ-δ.');
    await expect(ro(fig, 'circle')).toContainText('S(ρ) = 0.0398');
    await expect.poll(() => task(page, 'paraboloid-delta')).toBeTruthy();
  });

  test('x²y²/(x² + y²) at 0: S(ρ) = ρ/4, so with ε ≈ 0.00977 the radius ρ ≈ 0.0316 works and ticks square-delta', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page);
    const s = sliders(fig);
    await preset(fig, 'x²y²/(x² + y²)');
    await expect(ro(fig, 'preset')).toContainText('(0, 0)');
    await expect(ro(fig, 'circle')).toContainText('S(ρ) = 0.125');
    await slide(s.logEps, -2.01);
    await slide(s.logRho, -1.5);
    await expect(ro(fig, 'delta')).toContainText('ρ מתאים כ-δ.');
    await expect.poll(() => task(page, 'square-delta')).toBeTruthy();
  });

  test('the 3D toggle degrades gracefully: it either draws the 3D view or says it is unavailable, and the figure keeps drawing', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(LESSON);
    const fig = await ready(page);
    await fig.getByRole('button', { name: 'תלת-ממד', exact: true }).click();
    await expect(ro(fig, 'view3d')).toContainText(/תלת-ממד:|אינה זמינה/, { timeout: 15_000 });
    await expect.poll(() => inked(fig.locator('canvas'))).toBeGreaterThan(200);
    await slide(sliders(fig).logRho, -1);
    await expect(ro(fig, 'circle')).toContainText('S(ρ) = 0.1');
    expect(errors).toEqual([]);
  });

  test('a text step drives the figure: the second Explore step shows x²y²/(x² + y²)', async ({ page }) => {
    await page.goto(LESSON);
    const fig = page.locator(`#${FIG}`);
    await fig.scrollIntoViewIfNeeded();
    await hydrated(fig.locator('canvas'));
    const step = page.locator(`.step[data-fig="${FIG}"]`).nth(1);
    await step.scrollIntoViewIfNeeded();
    await step.click();
    await expect(ro(fig, 'preset')).toContainText('x²y²/(x² + y²)');
    await expect(ro(fig, 'circle')).toContainText('S(ρ) = 0.125');
  });

  test('a text step never ticks a task', async ({ page }) => {
    test.setTimeout(120_000);
    await page.goto(LESSON);
    for (const step of await page.locator(`.step[data-fig="${FIG}"]`).all()) {
      await step.scrollIntoViewIfNeeded();
      await step.click();
      await page.waitForTimeout(120);
    }
    await page.waitForTimeout(400);
    const tasks = (await progress(page))?.tasks ?? {};
    for (const t of ['paraboloid-delta', 'square-delta']) expect(tasks[`${FIG}:${t}`]).toBeFalsy();
  });

  test('the Check has its eight bank questions, and worked solutions stay closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of ['Q-7.6-def', 'Q-7.6-uniq', 'Q-7.6-affine', 'Q-7.6-components', 'Q-7.6-frobenius', 'Q-7.6-continuous', 'Q-7.6-quad-bound', 'Q-7.6-local-bound']) {
      await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    }
    const examples = page.locator('[id^="ex-7-6-"]');
    await expect(examples).toHaveCount(6);
    await expect(examples.first().locator('details').first()).not.toHaveAttribute('open', '');
  });

  test('the anchors other pages link to exist, and the numbered statements appear in order', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of ['definition', 'divide', 'uniqueness', 'differential', 'prediction-resolved', 'examples', 'square', 'components', 'frobenius', 'continuity', 'partials-not-enough']) {
      await expect(page.locator(`[id="${id}"]`)).toHaveCount(1);
    }
    const labels = await page.locator('strong').allInnerTexts();
    const numbers = labels
      .map((t) => t.trim().match(/^(?:הגדרה|דוגמה|למה|טענה|משפט|מסקנה) 7\.6\.(\d+[א-ת]?)(?: \([^)]*\))?\.$/))
      .filter((m): m is RegExpMatchArray => m !== null)
      .map((m) => m[1]);
    expect(numbers).toEqual(['1', '2', '3', '4', '5', '6']);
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
