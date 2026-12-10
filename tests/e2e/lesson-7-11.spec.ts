import { expect, test, type Locator, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/7-11/';
const FIG = 'fig-7-11a';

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

// CurveOnLevels' range inputs on the circle, in order (src/sims/CurveOnLevels.tsx): the angle θ in degrees, then the
// radius r.
const sliders = (fig: Locator) => {
  const r = fig.locator('input[type=range]');
  return { theta: r.nth(0), r: r.nth(1) };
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

test.describe('lesson 7.11: polar coordinates, differentiation rules and Euler', () => {
  test('the figure draws, in LTR math space, with the props state (x² − y² on the circle of radius 2)', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page);
    await expect(page.locator('.sim-stage canvas')).toHaveCount(1);
    await expect(fig.locator('.sim-stage')).toHaveCSS('direction', 'ltr');
    await expect.poll(() => inked(fig.locator('canvas'))).toBeGreaterThan(200);
    await expect(ro(fig, 'func')).toContainText('x² − y²');
    await expect(ro(fig, 'func')).toContainText('cos θ');
    // at θ = 0 the gradient (4, 0) is radial: the rate along the circle is 0 (the prediction's first choice)
    await expect(ro(fig, 'chain')).toHaveText(/= 0$/);
  });

  test('x² − y² on r = 2: ∂g/∂θ = −8 at θ = 45°, and polar-min ticks only there', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page);
    const s = sliders(fig);
    await slide(s.theta, 30);
    await page.waitForTimeout(200);
    expect(await task(page, 'polar-min')).toBeFalsy();
    await slide(s.theta, 45);
    await expect(ro(fig, 'chain')).toHaveText(/= −8$/);
    await expect(ro(fig, 'slope')).toContainText('≈ −8');
    await expect.poll(() => task(page, 'polar-min')).toBeTruthy();
  });

  test('xy² on the unit circle: θ = 0 (zero gradient) does not tick, θ ≈ 54.74° does', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page);
    await pick(fig, 'f = xy²');
    const s = sliders(fig);
    await slide(s.r, 1);
    await slide(s.theta, 0);
    await page.waitForTimeout(200);
    await expect(ro(fig, 'chain')).toHaveText(/= 0$/);
    expect(await task(page, 'polar-zero')).toBeFalsy();
    await slide(s.theta, 54.75);
    await expect.poll(() => task(page, 'polar-zero')).toBeTruthy();
  });

  test('the text steps drive the figure: the second Explore step, then the steps of 7.11.1', async ({ page }) => {
    await page.goto(LESSON);
    const fig = page.locator(`#${FIG}`);
    await fig.scrollIntoViewIfNeeded();
    await hydrated(fig.locator('canvas'));
    const explore = page.locator(`.step[data-fig="${FIG}"]`).nth(1);
    await explore.scrollIntoViewIfNeeded();
    await explore.click();
    await expect(ro(fig, 'func')).toContainText('xy²');
    await step(page, 'polar-statement');
    await expect(ro(fig, 'func')).toContainText('x² − y²');
    await expect(ro(fig, 'chain')).toHaveText(/= −8$/);
    await step(page, 'polar-tangent');
    await expect(ro(fig, 'func')).toContainText('xy²');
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
    for (const t of ['polar-min', 'polar-zero']) expect(await task(page, t)).toBeFalsy();
  });

  test('the Check has its six bank questions, and worked solutions stay closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of [
      'Q-7.11-polar-r',
      'Q-7.11-polar-theta',
      'Q-7.11-euler-check',
      'Q-7.11-quotient',
      'Q-7.11-euler-value',
      'Q-7.11-radial-gradient',
    ]) {
      await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    }
    const examples = page.locator('[id^="ex-7-11-"]');
    await expect(examples).toHaveCount(6);
    await expect(examples.first().locator('details').first()).not.toHaveAttribute('open', '');
  });

  test('the anchors the misconceptions link to exist, and the numbered statements appear in order', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of ['polar', 'rules', 'euler', 'polar-statement', 'polar-tangent']) {
      await expect(page.locator(`[id="${id}"]`)).toHaveCount(1);
    }
    const labels = await page.locator('strong').allInnerTexts();
    const numbers = labels
      .map((t) => t.trim().match(/^(?:הגדרה|למה|טענה|משפט|מסקנה) 7\.11\.(\d+[א-ת]?)(?: \([^)]*\))?\.$/))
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
