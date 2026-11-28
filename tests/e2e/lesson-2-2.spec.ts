import { expect, test, type Locator, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/2-2/';

/** Set a range input as a student would: the value, then an input event. */
const slide = (s: Locator, v: number) =>
  s.evaluate((el: HTMLInputElement, value) => {
    el.value = String(value);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }, v);

/** The exact number behind a read-out (PartsArea and PowerSine put it in [data-num]). */
const num = (fig: Locator, key: string) =>
  fig.locator(`[data-readout="${key}"] [data-num]`).first().getAttribute('data-num').then(Number);

/** Bring a figure into view, wait for its island, stop text steps from driving it, and reset it. */
async function ready(page: Page, fig: string) {
  const f = page.locator(`#${fig}`);
  await f.scrollIntoViewIfNeeded();
  await hydrated(f.locator('canvas').first());
  await freezeSteps(page);
  await f.getByRole('button', { name: 'איפוס' }).click();
  return f;
}

test.describe('lesson 2.2: integration by parts and reduction formulas', () => {
  test('the three figures draw, in LTR math space', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of ['fig-2-2a', 'fig-2-2b', 'fig-2-2c']) {
      const c = page.locator(`#${id} canvas`).first();
      await c.scrollIntoViewIfNeeded();
      await expect(c).toHaveCSS('direction', 'ltr');
      await expect.poll(() => inked(c)).toBeGreaterThan(200);
    }
  });

  test('on x·eˣ the two areas fill the rectangle, and moving t₁ three times ticks drag-end', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-2-2a');
    const t1 = fig.locator('input[type=range]').first();
    // the slider has 201 positions over [0, 1.5]: positions 40 and 120 first, then 200, where t₁ = 1.5
    await slide(t1, 40);
    await slide(t1, 120);
    await slide(t1, 200);
    const e15 = Math.exp(1.5);
    await expect.poll(() => num(fig, 'udv')).toBeCloseTo(0.5 * e15 + 1, 6); // ∫₀^1.5 t eᵗ dt = (t₁ − 1)e^t₁ + 1
    await expect.poll(() => num(fig, 'vdu')).toBeCloseTo(e15 - 1, 6); // ∫₀^1.5 eᵗ dt
    await expect.poll(() => num(fig, 'bracket')).toBeCloseTo(1.5 * e15, 6); // u(t₁)v(t₁) − u(t₀)v(t₀)
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-2-2a:drag-end']).toBeTruthy();
  });

  test('W₆ reads 5π/32, and raising n to 20 ticks shrink', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-2-2b');
    const n = fig.locator('input[type=range]').first();
    await slide(n, 6);
    await expect.poll(() => num(fig, 'W')).toBeCloseTo((5 * Math.PI) / 32, 9);
    await slide(n, 20);
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-2-2b:shrink']).toBeTruthy();
  });

  test('a text step sets the figure, and never ticks a task', async ({ page }) => {
    await page.goto(LESSON);
    const fig = page.locator('#fig-2-2b');
    await fig.scrollIntoViewIfNeeded();
    await hydrated(fig.locator('canvas').first());
    // the step at #wallis-integrals sets n = 10: W₁₀ = 63π/512, the number of the Hook
    const step = page.locator('#wallis-integrals');
    await step.scrollIntoViewIfNeeded();
    await step.click();
    await expect.poll(() => num(fig, 'W')).toBeCloseTo((63 * Math.PI) / 512, 9);
    // the step at #wallis-decreasing sets n = 25, past both task thresholds: still no task may tick
    const step25 = page.locator('#wallis-decreasing');
    await step25.scrollIntoViewIfNeeded();
    await step25.click();
    await expect.poll(() => num(fig, 'ratio')).toBeGreaterThan(0.98);
    await page.waitForTimeout(400);
    const tasks = (await progress(page))?.tasks ?? {};
    expect(tasks['fig-2-2b:shrink']).toBeFalsy();
    expect(tasks['fig-2-2b:ratio-near-one']).toBeFalsy();
  });

  test('the Check has its six bank questions, and worked solutions stay closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of [
      'Q-2.2-choose-u',
      'Q-2.2-w4',
      'Q-2.2-remainder-form',
      'Q-2.2-exsin',
      'Q-2.2-w-decreasing',
      'Q-2.2-remainder-e',
    ]) {
      await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    }
    const examples = page.locator('[id^="ex-2-2-"]');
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
