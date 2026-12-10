import { expect, test, type Locator, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/7-7/';
const FIG = 'fig-7-7a';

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

/** Click a text step by its id (the figure is not frozen here: the step must drive it). */
async function step(page: Page, id: string) {
  const s = page.locator(`#${id}`);
  await s.scrollIntoViewIfNeeded();
  await s.click();
}

test.describe('lesson 7.7: directional derivatives, the Jacobian matrix, deciding differentiability', () => {
  test('the figure draws in the 2D view, in LTR math space, without loading three.js, with the props state (√|xy|)', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page);
    await expect(page.locator('.sim-stage canvas')).toHaveCount(1);
    await expect(fig.locator('.sim-stage')).toHaveCSS('direction', 'ltr');
    await expect.poll(() => inked(fig.locator('canvas'))).toBeGreaterThan(200);
    await expect(ro(fig, 'preset')).toContainText('√|xy|');
    await expect(ro(fig, 'preset')).toContainText('(0, 0)');
    const loaded3d = await page.evaluate(() => performance.getEntriesByType('resource').some((e) => /TangentPlane3D|three/i.test(e.name)));
    expect(loaded3d).toBe(false);
  });

  test('√|xy|: the sup on the circle stays 1/√2 ≈ 0.707 at every zoom; θ = 45° with ρ = 0.01 ticks sqrt-worst', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page);
    const s = sliders(fig);
    await expect(ro(fig, 'circle')).toContainText('0.707');
    await slide(s.logRho, -2);
    await expect(ro(fig, 'circle')).toContainText('0.707');
    await page.waitForTimeout(200);
    expect(await task(page, 'sqrt-worst')).toBeFalsy();
    await slide(s.theta, 45);
    await expect(ro(fig, 'ratio')).toContainText('0.707');
    await expect.poll(() => task(page, 'sqrt-worst')).toBeTruthy();
  });

  test('x³/(x² + y²): candidate (1, 0); the worst direction is θ ≈ 54.7° with ratio 2/(3√3) ≈ 0.385; θ = 0 gives 0, θ = 54.5° ticks cubic-worst', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page);
    const s = sliders(fig);
    await preset(fig, 'x³/(x² + y²)');
    await expect(ro(fig, 'preset')).toContainText('(1, 0)');
    await expect(ro(fig, 'circle')).toContainText('0.385');
    await expect(ro(fig, 'circle')).toContainText('54.7');
    await slide(s.theta, 0);
    await expect(ro(fig, 'ratio')).toContainText('≈ 0 ');
    await page.waitForTimeout(200);
    expect(await task(page, 'cubic-worst')).toBeFalsy();
    await slide(s.theta, 54.5);
    await expect.poll(() => task(page, 'cubic-worst')).toBeTruthy();
  });

  test('x²y/(x⁴ + y²): S(ρ) = 1/(2ρ) is 10.2 at ρ = 0.049, the disk sup is ∞, and θ = 3° there ticks parabola-blowup', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page);
    const s = sliders(fig);
    await preset(fig, 'x²y/(x⁴ + y²)');
    await slide(s.logRho, -1.31);
    await expect(ro(fig, 'circle')).toContainText('10.2');
    await expect(ro(fig, 'delta')).toContainText('∞');
    await slide(s.theta, 3);
    await expect.poll(() => task(page, 'parabola-blowup')).toBeTruthy();
  });

  test('x²y²/(x² + y²) (the differentiable contrast of 7.7.3(ה)): S(ρ) = ρ/4, 0.125 at ρ = 0.5', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page);
    await preset(fig, 'x²y²/(x² + y²)');
    await expect(ro(fig, 'circle')).toContainText('S(ρ) = 0.125');
  });

  test('the 3D toggle degrades gracefully: it either draws the 3D view or says it is unavailable, and the figure keeps drawing', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(LESSON);
    const fig = await ready(page);
    await fig.getByRole('button', { name: 'תלת-ממד', exact: true }).click();
    await expect(ro(fig, 'view3d')).toContainText(/תלת-ממד:|אינה זמינה/, { timeout: 15_000 });
    await expect.poll(() => inked(fig.locator('canvas'))).toBeGreaterThan(200);
    await expect(ro(fig, 'circle')).toContainText('0.707');
    expect(errors).toEqual([]);
  });

  test('the text steps drive the figure: the Explore step shows the cubic, the 7.7.3(ד) step the parabola, the (ה) step the square', async ({ page }) => {
    await page.goto(LESSON);
    const fig = page.locator(`#${FIG}`);
    await fig.scrollIntoViewIfNeeded();
    await hydrated(fig.locator('canvas'));
    await step(page, 'explore-cubic');
    await expect(ro(fig, 'preset')).toContainText('x³/(x² + y²)');
    await expect(ro(fig, 'circle')).toContainText('0.385');
    await step(page, 'parabola-step');
    await expect(ro(fig, 'preset')).toContainText('x²y/(x⁴ + y²)');
    await step(page, 'square-step');
    await expect(ro(fig, 'preset')).toContainText('x²y²/(x² + y²)');
    await step(page, 'sqrt-step');
    await expect(ro(fig, 'ratio')).toContainText('0.707');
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
    for (const t of ['sqrt-worst', 'cubic-worst', 'parabola-blowup']) expect(await task(page, t)).toBeFalsy();
  });

  test('the Check has its six bank questions, and worked solutions stay closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of ['Q-7.7-shape', 'Q-7.7-jacobian', 'Q-7.7-dir', 'Q-7.7-candidate', 'Q-7.7-cuberoot', 'Q-7.7-steep-path']) {
      await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    }
    const examples = page.locator('[id^="ex-7-7-"]');
    await expect(examples).toHaveCount(6);
    await expect(examples.first().locator('details').first()).not.toHaveAttribute('open', '');
  });

  test('the anchors the misconceptions link to exist, and the numbered statements appear in order', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of ['jacobian-section', 'jacobian', 'special-point', 'recipe', 'decisions', 'gateaux']) {
      await expect(page.locator(`[id="${id}"]`)).toHaveCount(1);
    }
    const labels = await page.locator('strong').allInnerTexts();
    const numbers = labels
      .map((t) => t.trim().match(/^(?:הגדרה|למה|טענה|משפט|מסקנה) 7\.7\.(\d+[א-ת]?)(?: \([^)]*\))?\.$/))
      .filter((m): m is RegExpMatchArray => m !== null)
      .map((m) => m[1]);
    expect(numbers).toEqual(['1', '2', '3']);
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
