import { expect, test, type Locator, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/7-2/';
const FIG = 'fig-7-2a';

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

// PathLimit's range inputs, in order (src/sims/PathLimit.tsx): the slope m, the parabola coefficient k, the radius ρ
// (α appears only with the |x|^α y/(x² + y²) preset, which this lesson does not offer).
const sliders = (fig: Locator) => {
  const r = fig.locator('input[type=range]');
  return { m: r.nth(0), k: r.nth(1), rho: r.nth(2) };
};
const button = (fig: Locator, name: string) => fig.getByRole('button', { name, exact: true }).click();
const tasks = async (page: Page) => (await progress(page))?.tasks ?? {};

test.describe('lesson 7.2: limits and continuity in several variables', () => {
  test('the figure draws, in LTR math space', async ({ page }) => {
    await page.goto(LESSON);
    const canvases = page.locator('.sim-stage canvas');
    await expect(canvases).toHaveCount(1);
    const c = canvases.first();
    await c.scrollIntoViewIfNeeded();
    await expect(c).toHaveCSS('direction', 'ltr');
    await expect.poll(() => inked(c)).toBeGreaterThan(200);
  });

  test('xy/(x²+y²) is ½ on y = x and 0.4 on y = 2x (the level set L₀.₄), and only the learner ticks line-04', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page);
    const s = sliders(fig);
    await expect(fig.locator('[data-readout="path-limit"]')).toContainText('0.5');
    expect((await tasks(page))[`${FIG}:line-04`]).toBeFalsy();
    await slide(s.m, 2);
    await expect(fig.locator('[data-readout="path-limit"]')).toContainText('0.4');
    await expect.poll(async () => (await tasks(page))[`${FIG}:line-04`]).toBeTruthy();
  });

  test('x³/(x²+y²) on circles: the largest |f| on the circle is ρ, and ρ = 0.04 ticks circle-small', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page);
    const s = sliders(fig);
    await button(fig, 'x³/(x² + y²)');
    await button(fig, 'מעגל');
    await slide(s.rho, 0.3);
    await expect(fig.locator('[data-readout="circle"]')).toContainText('0.3');
    expect((await tasks(page))[`${FIG}:circle-small`]).toBeFalsy();
    await slide(s.rho, 0.04);
    await expect(fig.locator('[data-readout="circle"]')).toContainText('0.04');
    await expect.poll(async () => (await tasks(page))[`${FIG}:circle-small`]).toBeTruthy();
  });

  test('a text step drives the figure: the second Explore step shows x²y²/(x²+y²) on the circle ρ = 0.5 (sup 0.0625)', async ({ page }) => {
    await page.goto(LESSON);
    const fig = page.locator(`#${FIG}`);
    await fig.scrollIntoViewIfNeeded();
    await hydrated(fig.locator('canvas'));
    const step = page.locator(`.step[data-fig="${FIG}"]`).nth(1);
    await step.scrollIntoViewIfNeeded();
    await step.click();
    await expect(fig.locator('[data-readout="preset"]')).toContainText('x²y²/(x² + y²)');
    await expect(fig.locator('[data-readout="circle"]')).toContainText('0.0625');
  });

  test('the level-set step shows the line y = 2x, and the prediction step the line y = x', async ({ page }) => {
    await page.goto(LESSON);
    const fig = page.locator(`#${FIG}`);
    await fig.scrollIntoViewIfNeeded();
    await hydrated(fig.locator('canvas'));
    for (const [id, slope, value] of [
      ['levels-xy', '2', '0.4'],
      ['prediction-resolved', '1', '0.5'],
    ] as const) {
      const s = page.locator(`#${id}`);
      await s.scrollIntoViewIfNeeded();
      await s.click();
      await expect(fig.locator('[data-readout="path"]')).toContainText(`y = ${slope}·x`);
      await expect(fig.locator('[data-readout="path-limit"]')).toContainText(value);
    }
  });

  test('the step after definition 7.2.3 answers the third Explore step: on the circle ρ = 0.2 the largest |x³/(x²+y²)| is 0.2', async ({ page }) => {
    await page.goto(LESSON);
    const fig = page.locator(`#${FIG}`);
    await fig.scrollIntoViewIfNeeded();
    await hydrated(fig.locator('canvas'));
    const s = page.locator('#explore-x3-resolved');
    await s.scrollIntoViewIfNeeded();
    await s.click();
    await expect(fig.locator('[data-readout="preset"]')).toContainText('x³/(x² + y²)');
    await expect(fig.locator('[data-readout="circle"]')).toContainText('0.2');
  });

  test('a text step never ticks a task', async ({ page }) => {
    test.setTimeout(120_000);
    await page.goto(LESSON);
    for (const step of await page.locator(`.step[data-fig="${FIG}"]`).all()) {
      await step.scrollIntoViewIfNeeded();
      await page.waitForTimeout(120);
    }
    await page.waitForTimeout(400);
    const t = await tasks(page);
    for (const k of ['line-04', 'circle-small']) expect(t[`${FIG}:${k}`]).toBeFalsy();
  });

  test('the Check has its six bank questions, and worked solutions stay closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of [
      'Q-7.2-level',
      'Q-7.2-accumulation',
      'Q-7.2-fill-in',
      'Q-7.2-components',
      'Q-7.2-composition',
      'Q-7.2-continuous-off-line',
    ]) {
      await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    }
    const examples = page.locator('[id^="ex-7-2-"]');
    await expect(examples).toHaveCount(6);
    await expect(examples.first().locator('details').first()).not.toHaveAttribute('open', '');
  });

  test('the anchors other pages link to exist, and the numbered statements appear in order', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of [
      'graph-levels',
      'levels-xy',
      'limit-def',
      'accumulation',
      'limit-definition',
      'explore-x3-resolved',
      'continuity-def',
      'sequences',
      'sequential',
      'limit-not-continuity',
      'prediction-resolved',
      'components',
      'operations',
      'composition-needs-continuity',
      'level-sets',
      'level-set-claim',
    ]) {
      await expect(page.locator(`[id="${id}"]`)).toHaveCount(1);
    }
    const labels = await page.locator('strong').allInnerTexts();
    const numbers = labels
      .map((t) => t.trim().match(/^(?:הגדרה|למה|טענה|משפט|מסקנה) 7\.2\.(\d+[א-ת]?)(?: \([^)]*\))?\.$/))
      .filter((m): m is RegExpMatchArray => m !== null)
      .map((m) => m[1]);
    expect(numbers).toEqual(['1', '2', '3', '4', '5', '6', '7']);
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
