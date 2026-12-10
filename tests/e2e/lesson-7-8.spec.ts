import { expect, test, type Locator, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/7-8/';
const FIG = 'fig-7-8a';
const FIG_B = 'fig-7-8b';
const RHO2SIN = '(x² + y²)·sin(1/√(x² + y²))';

/** Set a range input as a student would: the value, then an input event. */
const slide = (s: Locator, v: number) =>
  s.evaluate((el: HTMLInputElement, value) => {
    el.value = String(value);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }, v);

/** Bring a figure into view, wait for its island, stop text steps from driving it, and reset it. */
async function ready(page: Page, fig = FIG) {
  const f = page.locator(`#${fig}`);
  await f.scrollIntoViewIfNeeded();
  await hydrated(f.locator('canvas').first());
  await freezeSteps(page);
  await f.getByRole('button', { name: 'איפוס' }).click();
  return f;
}

// TangentPlane's range inputs, in order (src/sims/TangentPlane.tsx): ρ and ε on a log10 scale, then θ in degrees.
const sliders = (fig: Locator) => {
  const r = fig.locator('input[type=range]');
  return { logRho: r.nth(0), logEps: r.nth(1), theta: r.nth(2) };
};
const task = async (page: Page, fig: string, id: string) => (await progress(page))?.tasks?.[`${fig}:${id}`];
const ro = (fig: Locator, key: string) => fig.locator(`[data-readout="${key}"]`);

/** Click a text step by its id (the figure is not frozen here: the step must drive it). */
async function step(page: Page, id: string) {
  const s = page.locator(`#${id}`);
  await s.scrollIntoViewIfNeeded();
  await s.click();
}

test.describe('lesson 7.8: continuous differentiability, a sufficient condition', () => {
  test('the figure draws, in LTR math space, with the props state (ρ²·sin(1/ρ) at 0, T = (0, 0), ρ = 0.5 is no δ for ε = 0.1)', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page);
    await expect(fig.locator('.sim-stage')).toHaveCSS('direction', 'ltr');
    await expect.poll(() => inked(fig.locator('canvas').first())).toBeGreaterThan(200);
    await expect(ro(fig, 'preset')).toContainText(RHO2SIN);
    await expect(ro(fig, 'preset')).toContainText('T = (0, 0)');
    await expect(ro(fig, 'circle')).toContainText('בכל כיוון');
    await expect(ro(fig, 'delta')).toContainText('ρ אינו מתאים');
    await expect(ro(fig, 'dx')).toHaveCount(0);
  });

  test('rho2sin-delta: ε = 0.02 with ρ = 0.5 does not tick; ρ = 0.01 < ε works as δ and ticks', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page);
    const s = sliders(fig);
    await slide(s.logEps, -1.7);
    await page.waitForTimeout(200);
    expect(await task(page, FIG, 'rho2sin-delta')).toBeFalsy();
    await slide(s.logRho, -2);
    await expect(ro(fig, 'delta')).toContainText('ρ מתאים');
    await expect.poll(() => task(page, FIG, 'rho2sin-delta')).toBeTruthy();
  });

  test('dx-oscillates: the learner opens the ∂ₓf(x, 0) slice; the read-out says the partial is not continuous at 0', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page);
    expect(await task(page, FIG, 'dx-oscillates')).toBeFalsy();
    await fig.getByRole('button', { name: '∂ₓf(x, 0)' }).click();
    await expect(ro(fig, 'dx')).toBeVisible();
    await expect(ro(fig, 'dx')).toContainText('∂ₓf(0, 0) = 0');
    await expect.poll(() => inked(fig.locator('canvas').first())).toBeGreaterThan(50);
    await expect.poll(() => task(page, FIG, 'dx-oscillates')).toBeTruthy();
  });

  test('the paraboloid chip switches the function and drops the slice control', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page);
    await fig.getByRole('button', { name: 'x² + y²', exact: true }).click();
    await expect(ro(fig, 'preset')).toContainText('(1, 1)');
    await expect(fig.getByRole('button', { name: '∂ₓf(x, 0)' })).toHaveCount(0);
  });

  test('the text step of 7.8.4 drives the second figure back to ρ²·sin(1/ρ) with the slice open', async ({ page }) => {
    await page.goto(LESSON);
    const fig = page.locator(`#${FIG_B}`);
    await fig.scrollIntoViewIfNeeded();
    await hydrated(fig.locator('canvas').first());
    await expect(ro(fig, 'dx')).toBeVisible();
    await fig.getByRole('button', { name: 'x² + y²', exact: true }).click();
    await expect(ro(fig, 'dx')).toHaveCount(0);
    await step(page, 'not-c1-step');
    await expect(ro(fig, 'preset')).toContainText(RHO2SIN);
    await expect(ro(fig, 'dx')).toBeVisible();
    await expect(ro(fig, 'circle')).toContainText('ρ = 0.02');
  });

  test('a text step never ticks a task', async ({ page }) => {
    test.setTimeout(120_000);
    await page.goto(LESSON);
    for (const s of await page.locator(`.step[data-fig="${FIG}"], .step[data-fig="${FIG_B}"]`).all()) {
      await s.scrollIntoViewIfNeeded();
      await s.click();
      await page.waitForTimeout(120);
    }
    await page.waitForTimeout(400);
    for (const t of ['rho2sin-delta', 'dx-oscillates']) expect(await task(page, FIG, t)).toBeFalsy();
  });

  test('the Check has its seven bank questions, and worked solutions stay closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of ['Q-7.8-converse', 'Q-7.8-linear-approx', 'Q-7.8-c1', 'Q-7.8-ball', 'Q-7.8-oscillate', 'Q-7.8-ladder', 'Q-7.8-threshold']) {
      await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    }
    const examples = page.locator('[id^="ex-7-8-"]');
    await expect(examples).toHaveCount(6);
    await expect(examples.first().locator('details').first()).not.toHaveAttribute('open', '');
  });

  test('the anchors the misconceptions link to exist, and the numbered statements appear in order', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of ['c1', 'sufficient', 'hypotheses', 'c1-differentiable', 'frobenius', 'not-c1', 'ladder']) {
      await expect(page.locator(`[id="${id}"]`)).toHaveCount(1);
    }
    const labels = await page.locator('strong').allInnerTexts();
    const numbers = labels
      .map((t) => t.trim().match(/^(?:הגדרה|למה|טענה|משפט|מסקנה) 7\.8\.(\d+[א-ת]?)(?: \([^)]*\))?\.$/))
      .filter((m): m is RegExpMatchArray => m !== null)
      .map((m) => m[1]);
    expect(numbers).toEqual(['1', '2', '3', '4']);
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
