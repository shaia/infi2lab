import { expect, test, type Locator, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/7-5/';
const FIG = 'fig-7-5a';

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

// DirectionalSlice's range inputs, in order (src/sims/DirectionalSlice.tsx): the direction angle θ in degrees, and
// the secant step t on a log10 scale (from −3).
const sliders = (fig: Locator) => {
  const r = fig.locator('input[type=range]');
  return { deg: r.nth(0), logT: r.nth(1) };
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

test.describe('lesson 7.5: what partial and directional derivatives do not give', () => {
  test('the figure draws, in LTR math space, with the props state (xy/(x² + y²) at 10°, a jump below 0.4: no derivative, no task)', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page);
    await expect(page.locator('.sim-stage canvas')).toHaveCount(1);
    await expect(fig.locator('.sim-stage')).toHaveCSS('direction', 'ltr');
    await expect.poll(() => inked(fig.locator('canvas'))).toBeGreaterThan(200);
    await expect(ro(fig, 'preset')).toContainText('xy/(x² + y²)');
    await expect(ro(fig, 'dv')).toContainText('קופצת');
    await expect(ro(fig, 'direction')).toContainText('10°');
    expect(await task(page, 'xy-jump')).toBeFalsy();
  });

  test('xy/(x² + y²): off the axes the slice jumps; at 40° the jump is ≥ 0.4 (xy-jump); on the y-axis D_v f = 0', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page);
    const s = sliders(fig);
    await slide(s.deg, 10);
    await page.waitForTimeout(200);
    expect(await task(page, 'xy-jump')).toBeFalsy();
    await slide(s.deg, 40);
    await expect.poll(() => task(page, 'xy-jump')).toBeTruthy();
    await slide(s.deg, 90);
    await expect(ro(fig, 'dv')).toContainText('D_v f(a) = 0');
  });

  test('x²y/(x⁴ + y²): the direction at 53.1° gives D_v g(0) ≈ 0.4508 and ticks g-value; the x-axis gives 0', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page);
    const s = sliders(fig);
    await preset(fig, 'x²y/(x⁴ + y²)');
    await slide(s.deg, 0);
    await expect(ro(fig, 'dv')).toContainText('D_v f(a) = 0');
    await slide(s.deg, 53.1);
    await expect(ro(fig, 'dv')).toContainText('0.4508');
    await expect.poll(() => task(page, 'g-value')).toBeTruthy();
  });

  test('the parabola indicator h: D_v h(0) = 0 in every direction; at 30° t* = 2/3, at 5° the spike is nearer than 0.1 (h-near)', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page);
    const s = sliders(fig);
    await preset(fig, 'h');
    await slide(s.deg, 30);
    await expect(ro(fig, 'dv')).toContainText('D_v f(a) = 0');
    await expect(ro(fig, 'spike')).toContainText('t* = 0.6667');
    await page.waitForTimeout(200);
    expect(await task(page, 'h-near')).toBeFalsy();
    await slide(s.deg, 5);
    await expect(ro(fig, 'dv')).toContainText('D_v f(a) = 0');
    await expect.poll(() => task(page, 'h-near')).toBeTruthy();
  });

  test('‖x‖: the secant slopes stay 1 and −1, and t = 0.001 ticks norm-sides; √|xy| has a derivative only on the axes', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page);
    const s = sliders(fig);
    await preset(fig, '‖x‖');
    await expect(ro(fig, 'dv')).toContainText('אינה קיימת');
    await slide(s.logT, -3);
    await expect(ro(fig, 'secants')).toContainText('t = 0.001');
    await expect(ro(fig, 'secants')).toContainText('מימין 1');
    await expect.poll(() => task(page, 'norm-sides')).toBeTruthy();
    await preset(fig, '√|xy|');
    await slide(s.deg, 45);
    await expect(ro(fig, 'dv')).toContainText('אינה קיימת');
    await expect(ro(fig, 'dv')).toContainText('0.7071');
    await slide(s.deg, 0);
    await expect(ro(fig, 'dv')).toContainText('D_v f(a) = 0');
  });

  test('the text steps drive the figure: the 7.5.2 step shows g at (0.6, 0.8), the 7.5.4 step shows √|xy|', async ({ page }) => {
    await page.goto(LESSON);
    const fig = page.locator(`#${FIG}`);
    await fig.scrollIntoViewIfNeeded();
    await hydrated(fig.locator('canvas'));
    await step(page, 'directional-step');
    await expect(ro(fig, 'preset')).toContainText('x²y/(x⁴ + y²)');
    await expect(ro(fig, 'direction')).toContainText('v = (0.6, 0.8)');
    await expect(ro(fig, 'dv')).toContainText('D_v f(a) = 0.45');
    await step(page, 'continuous-step');
    await expect(ro(fig, 'preset')).toContainText('√|xy|');
    await expect(ro(fig, 'dv')).toContainText('אינה קיימת');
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
    for (const t of ['xy-jump', 'g-value', 'h-near', 'norm-sides']) expect(await task(page, t)).toBeFalsy();
  });

  test('the Check has its six bank questions, and worked solutions stay closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of ['Q-7.5-axes', 'Q-7.5-partials-imply', 'Q-7.5-dir-value', 'Q-7.5-continuity-gives', 'Q-7.5-which-directions', 'Q-7.5-y2-over-x']) {
      await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    }
    const examples = page.locator('[id^="ex-7-5-"]');
    await expect(examples).toHaveCount(6);
    await expect(examples.first().locator('details').first()).not.toHaveAttribute('open', '');
  });

  test('the anchors the misconceptions link to exist, and the numbered statements appear in order', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of ['partials-no-continuity', 'directional-no-continuity', 'parabola-indicator', 'continuous-no-derivative', 'what-implies-what']) {
      await expect(page.locator(`[id="${id}"]`)).toHaveCount(1);
    }
    const labels = await page.locator('strong').allInnerTexts();
    const numbers = labels
      .map((t) => t.trim().match(/^(?:הגדרה|למה|טענה|משפט|מסקנה) 7\.5\.(\d+[א-ת]?)(?: \([^)]*\))?\.$/))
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
