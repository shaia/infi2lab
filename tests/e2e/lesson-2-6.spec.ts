import { expect, test, type Locator, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/2-6/';

/** Set a range input as a student would: the value, then an input event. */
const slide = (s: Locator, v: number) =>
  s.evaluate((el: HTMLInputElement, value) => {
    el.value = String(value);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }, v);

/** The exact number behind a read-out (PowerSine and LogFactorial put it in [data-num]). */
const num = (fig: Locator, key: string) =>
  fig.locator(`[data-readout="${key}"] [data-num]`).first().getAttribute('data-num').then(Number);

/** Bring a figure into view, wait for its island, stop text steps from driving it, and reset it. */
async function ready(page: Page, fig: string) {
  const f = page.locator(`#${fig}`);
  await f.scrollIntoViewIfNeeded();
  await hydrated(f.locator('canvas'));
  await freezeSteps(page);
  await f.getByRole('button', { name: 'איפוס' }).click();
  return f;
}

// P₃₉ = π/2 − 0.0099100902… (sympy, 2026-11-28): the least n with |Pₙ − π/2| < 0.01
const P39 = 1.5608862366;
// 9!/(√(18π)(9/e)⁹) = 1.009298426… (sympy, 2026-11-28): the least n with the Stirling ratio < 1.01
const RATIO9 = 1.009298426;

test.describe('lesson 2.6: Wallis and Stirling', () => {
  test('both figures draw, in LTR math space', async ({ page }) => {
    await page.goto(LESSON);
    const canvases = page.locator('.sim-stage canvas');
    await expect(canvases).toHaveCount(2);
    for (let i = 0; i < 2; i++) {
      const c = canvases.nth(i);
      await c.scrollIntoViewIfNeeded();
      await expect(c).toHaveCSS('direction', 'ltr');
      await expect.poll(() => inked(c)).toBeGreaterThan(200);
    }
  });

  test('moving n to 39 in the Wallis figure brings Pₙ within 0.01 of π/2 and ticks wallis-close', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-2-6a');
    const n = fig.locator('input[type=range]').first();
    await slide(n, 38);
    await expect.poll(() => num(fig, 'gap')).toBeGreaterThan(0.01);
    expect((await progress(page))?.tasks?.['fig-2-6a:wallis-close']).toBeFalsy();
    await slide(n, 39);
    await expect.poll(() => num(fig, 'P')).toBeCloseTo(P39, 6);
    await expect.poll(() => num(fig, 'gap')).toBeLessThan(0.01);
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-2-6a:wallis-close']).toBeTruthy();
  });

  test('in the log-factorial figure n = 9 is the first ratio below 1.01, and the tangents task ticks', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-2-6b');
    const n = fig.locator('input[type=range]').first();
    await slide(n, 8);
    await expect.poll(() => num(fig, 'ratio')).toBeGreaterThan(1.01);
    await slide(n, 9);
    await expect.poll(() => num(fig, 'ratio')).toBeCloseTo(RATIO9, 6);
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-2-6b:ratio-close']).toBeTruthy();
    // dₙ stays above 1 − C₀ = 0.8918…
    await expect.poll(() => num(fig, 'd')).toBeGreaterThan(0.8918);
    await fig.getByRole('button', { name: 'משיקים' }).click();
    await slide(n, 12);
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-2-6b:chord-gap']).toBeTruthy();
  });

  test('a text step sets the figure, and never ticks a task', async ({ page }) => {
    await page.goto(LESSON);
    const a = page.locator('#fig-2-6a');
    await a.scrollIntoViewIfNeeded();
    await hydrated(a.locator('canvas'));
    // the step at #wallis sets n = 39, which satisfies wallis-close: the step itself must not tick it
    const wallis = page.locator('#wallis');
    await wallis.scrollIntoViewIfNeeded();
    await wallis.click();
    await expect.poll(() => num(a, 'P')).toBeCloseTo(P39, 6);
    const b = page.locator('#fig-2-6b');
    await b.scrollIntoViewIfNeeded();
    await hydrated(b.locator('canvas'));
    // the step at #stirling sets n = 20, where the ratio is below 1.01
    const stirling = page.locator('#stirling');
    await stirling.scrollIntoViewIfNeeded();
    await stirling.click();
    await expect.poll(() => num(b, 'ratio')).toBeLessThan(1.01);
    // the step at #tangents turns the tangents on at n = 8
    const tangents = page.locator('#tangents');
    await tangents.scrollIntoViewIfNeeded();
    await tangents.click();
    await page.waitForTimeout(400);
    const tasks = (await progress(page))?.tasks ?? {};
    expect(tasks['fig-2-6a:wallis-close']).toBeFalsy();
    expect(tasks['fig-2-6b:ratio-close']).toBeFalsy();
    expect(tasks['fig-2-6b:chord-gap']).toBeFalsy();
  });

  test('the Check has its six bank questions, and worked solutions stay closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of [
      'Q-2.6-wallis-statement',
      'Q-2.6-ratio',
      'Q-2.6-stirling-statement',
      'Q-2.6-difference',
      'Q-2.6-int-ln',
      'Q-2.6-sum-bound',
    ]) {
      await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    }
    const examples = page.locator('[id^="ex-2-6-"]');
    await expect(examples).toHaveCount(6);
    await expect(examples.first().locator('details').first()).not.toHaveAttribute('open', '');
  });

  test('the lesson is marked as enrichment', async ({ page }) => {
    await page.goto(LESSON);
    await expect(page.locator('.chip', { hasText: 'העשרה' }).first()).toBeVisible();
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
