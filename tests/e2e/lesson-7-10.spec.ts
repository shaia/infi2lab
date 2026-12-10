import { expect, test, type Locator, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/7-10/';
const FIG = 'fig-7-10a';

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

// CurveOnLevels' range inputs, in order (src/sims/CurveOnLevels.tsx): the parameter t, then the line's slope m (only
// when the curve is the line).
const sliders = (fig: Locator) => {
  const r = fig.locator('input[type=range]');
  return { t: r.nth(0), m: r.nth(1) };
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

test.describe('lesson 7.10: the chain rule', () => {
  test('the figure draws, in LTR math space, with the props state (T along (t², t³))', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page);
    await expect(page.locator('.sim-stage canvas')).toHaveCount(1);
    await expect(fig.locator('.sim-stage')).toHaveCSS('direction', 'ltr');
    await expect.poll(() => inked(fig.locator('canvas'))).toBeGreaterThan(200);
    await expect(ro(fig, 'func')).toContainText('x² − xy + y');
    await expect(ro(fig, 'func')).toContainText('(t², t³)');
  });

  test('T = x² − xy + y along (t², t³) at t = 1: the chain-rule number is 2, the graph agrees, rate-two ticks', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page);
    const s = sliders(fig);
    await slide(s.t, 0.9);
    await page.waitForTimeout(200);
    expect(await task(page, 'rate-two')).toBeFalsy();
    await slide(s.t, 1);
    await expect(ro(fig, 'vectors')).toContainText('(1, 0)');
    await expect(ro(fig, 'vectors')).toContainText('(2, 3)');
    await expect(ro(fig, 'chain')).toHaveText(/= 2$/);
    await expect(ro(fig, 'slope')).toContainText('≈ 2');
    await expect.poll(() => task(page, 'rate-two')).toBeTruthy();
  });

  test('x³/(x² + y²) on the line (t, t) at t = 0: formula 1, graph ½, and formula-fails ticks', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page);
    await pick(fig, 'f = x³/(x² + y²)');
    await pick(fig, 'γ(t) = (t, t)');
    const s = sliders(fig);
    await slide(s.t, 0);
    await expect(ro(fig, 'chain')).toHaveText(/= 1$/);
    await expect(ro(fig, 'slope')).toContainText('≈ 0.5');
    await expect(ro(fig, 'slope')).toContainText('שונה');
    await expect.poll(() => task(page, 'formula-fails')).toBeTruthy();
  });

  test('x²y/(x² + y²) on the line (t, 2t) at t = 0: formula 0, graph 2/5 (as in Q-7.10-hyp)', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page);
    await pick(fig, 'f = x²y/(x² + y²)');
    await pick(fig, 'γ(t) = (t, t)');
    const s = sliders(fig);
    await slide(s.m, 2);
    await slide(s.t, 0);
    await expect(ro(fig, 'chain')).toHaveText(/= 0$/);
    await expect(ro(fig, 'slope')).toContainText('≈ 0.4');
    await expect(ro(fig, 'slope')).toContainText('שונה');
  });

  test('x² − y² along (eᵗ, 1 + 2t) at t = 0.839: γ′ ⊥ ∇f, and tangent ticks', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page);
    await pick(fig, 'f = x² − y²');
    await pick(fig, 'γ(t) = (eᵗ, 1 + 2t)');
    const s = sliders(fig);
    await slide(s.t, 0.5);
    await page.waitForTimeout(200);
    expect(await task(page, 'tangent')).toBeFalsy();
    await slide(s.t, 0.839);
    // the angle prints with four significant digits: 89.99° or 90.01° at this grid point
    await expect(ro(fig, 'vectors')).toContainText(/(89\.9\d|90(\.0\d)?)°/);
    await expect.poll(() => task(page, 'tangent')).toBeTruthy();
  });

  test('the text steps drive the figure: the second Explore step, then the steps of 7.10.3 and 7.10.4', async ({ page }) => {
    await page.goto(LESSON);
    const fig = page.locator(`#${FIG}`);
    await fig.scrollIntoViewIfNeeded();
    await hydrated(fig.locator('canvas'));
    const explore = page.locator(`.step[data-fig="${FIG}"]`).nth(1);
    await explore.scrollIntoViewIfNeeded();
    await explore.click();
    await expect(ro(fig, 'func')).toContainText('x² − y²');
    await expect(ro(fig, 'func')).toContainText('eᵗ');
    await step(page, 'opening-proved');
    await expect(ro(fig, 'func')).toContainText('x² − xy + y');
    await expect(ro(fig, 'chain')).toHaveText(/= 2$/);
    await step(page, 'hypotheses-step');
    await expect(ro(fig, 'func')).toContainText('x²y/(x² + y²)');
    await expect(ro(fig, 'chain')).toHaveText(/= 0$/);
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
    for (const t of ['rate-two', 'tangent', 'formula-fails']) expect(await task(page, t)).toBeFalsy();
  });

  test('the Check has its six bank questions, and worked solutions stay closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of ['Q-7.10-statement', 'Q-7.10-curve', 'Q-7.10-matrix', 'Q-7.10-constant', 'Q-7.10-one-path', 'Q-7.10-curved-path']) {
      await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    }
    const examples = page.locator('[id^="ex-7-10-"]');
    await expect(examples).toHaveCount(6);
    await expect(examples.first().locator('details').first()).not.toHaveAttribute('open', '');
  });

  test('the anchors the misconceptions link to exist, and the numbered statements appear in order', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of ['statement', 'matrices', 'paths', 'hypotheses', 'opening-proved', 'level-step', 'hypotheses-step']) {
      await expect(page.locator(`[id="${id}"]`)).toHaveCount(1);
    }
    const labels = await page.locator('strong').allInnerTexts();
    const numbers = labels
      .map((t) => t.trim().match(/^(?:הגדרה|למה|טענה|משפט|מסקנה) 7\.10\.(\d+[א-ת]?)(?: \([^)]*\))?\.$/))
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
