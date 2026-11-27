import { expect, test, type Locator, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/1-5/';

/** Set a range input as a student would: the value, then an input event. */
const slide = (s: Locator, v: number) =>
  s.evaluate((el: HTMLInputElement, value) => {
    el.value = String(value);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }, v);

/** The exact number behind a read-out (AccumulatedArea puts it in [data-num]). */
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

test.describe('lesson 1.5: the fundamental theorem of calculus', () => {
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

  test('on x² the accumulated area is x³/3, and moving x ticks drag-x', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-1-5a');
    const x = fig.locator('input[type=range]').first();
    // the slider has 201 positions over [0, 1]: position 100 is x = ½, where F = 1/24
    await slide(x, 100);
    await expect.poll(() => num(fig, 'x')).toBeCloseTo(0.5, 6);
    await expect.poll(() => num(fig, 'F')).toBeCloseTo(1 / 24, 6);
    await expect.poll(() => num(fig, 'f')).toBeCloseTo(0.25, 6);
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-1-5a:drag-x']).toBeTruthy();
  });

  test('on sgn at 0 the figure shows a corner with slopes −1 and 1, and ticks the corner task', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-1-5a');
    await fig.getByRole('button', { name: 'סימן' }).click();
    // sgn lives on [−1, 1]: position 100 of 200 is x = 0, the jump
    await slide(fig.locator('input[type=range]').first(), 100);
    await expect(fig.locator('[data-readout="corner"]')).toBeVisible();
    await expect.poll(() => num(fig, 'F')).toBeCloseTo(-1, 6);
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-1-5a:corner']).toBeTruthy();
  });

  test('a text step sets the figure, and never ticks a task', async ({ page }) => {
    await page.goto(LESSON);
    const fig = page.locator('#fig-1-5b');
    await fig.scrollIntoViewIfNeeded();
    await hydrated(fig.locator('canvas'));
    // the step at #ftc-hypothesis puts the removable preset at x = 1: F(1) = 1/2
    const step = page.locator('#ftc-hypothesis');
    await step.scrollIntoViewIfNeeded();
    await step.click();
    await expect.poll(() => num(fig, 'F')).toBeCloseTo(0.5, 6);
    await expect.poll(() => num(fig, 'x')).toBeCloseTo(1, 6);
    // walk the Explore steps of 1.5א, including the one that sets sgn at its jump
    for (const s of await page.locator('.step[data-fig="fig-1-5a"]').all()) {
      await s.scrollIntoViewIfNeeded();
      await page.waitForTimeout(120);
    }
    await page.waitForTimeout(400);
    expect((await progress(page))?.tasks?.['fig-1-5a:corner']).toBeFalsy();
  });

  test('the Check has its six bank questions, and worked solutions stay closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of [
      'Q-1.5-F-continuous',
      'Q-1.5-F-corner',
      'Q-1.5-nl-mixed',
      'Q-1.5-nl-singularity',
      'Q-1.5-var-chain',
      'Q-1.5-sgn-no-antiderivative',
    ]) {
      await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    }
    const examples = page.locator('[id^="ex-1-5-"]');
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
