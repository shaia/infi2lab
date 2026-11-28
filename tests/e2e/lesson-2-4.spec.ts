import { expect, test, type Locator, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/2-4/';

/** Set a range input as a student would: the value, then an input event. */
const slide = (s: Locator, v: number) =>
  s.evaluate((el: HTMLInputElement, value) => {
    el.value = String(value);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }, v);

/** The exact number behind a read-out (the figures put it in [data-num]). */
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

test.describe('lesson 2.4: trigonometric substitutions and roots', () => {
  test('both figures draw, in LTR math space', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of ['fig-2-4a', 'fig-2-4b']) {
      const c = page.locator(`#${id} .sim-stage canvas`).first();
      await c.scrollIntoViewIfNeeded();
      await expect(c).toHaveCSS('direction', 'ltr');
      await expect.poll(() => inked(c)).toBeGreaterThan(200);
    }
  });

  test('on the circle, 2t/(1+t²) is sin x, and dragging x near π ticks near-pi', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-2-4a');
    const x = fig.locator('input[type=range]').first();
    // 201 positions over [−(π − 0.02), π − 0.02]: position 150 is x = (π − 0.02)/2
    await slide(x, 150);
    await expect.poll(() => num(fig, 'x')).toBeCloseTo((Math.PI - 0.02) / 2, 6);
    const ref = Number(await fig.locator('[data-readout="sin"]').getAttribute('data-ref'));
    await expect.poll(() => num(fig, 'sin')).toBeCloseTo(ref, 9);
    await expect.poll(() => num(fig, 't')).toBeCloseTo(Math.tan((Math.PI - 0.02) / 4), 6);
    // the last position is x = π − 0.02 > 3: t leaves the view
    await slide(x, 200);
    await expect(fig.locator('[data-readout="far"]')).toBeVisible();
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-2-4a:near-pi']).toBeTruthy();
  });

  test('a text step switches to the gluing, and the learner glues: G(2π) − G(0) = 2π/√3', async ({ page }) => {
    await page.goto(LESSON);
    const fig = page.locator('#fig-2-4a');
    await fig.scrollIntoViewIfNeeded();
    await hydrated(fig.locator('canvas').first());
    const step = page.locator('#glue-explore');
    await step.scrollIntoViewIfNeeded();
    await step.click();
    await expect(fig.locator('[data-readout="naive"]')).toBeVisible();
    await expect.poll(() => num(fig, 'naive')).toBeCloseTo(0, 9);
    await freezeSteps(page);
    // the step left the gluing off: no task yet
    expect((await progress(page))?.tasks?.['fig-2-4a:glue-jump']).toBeFalsy();
    await fig.getByRole('button', { name: 'הדביקו' }).click();
    await expect
      .poll(async () => Number(await fig.locator('[data-readout="glued"]').getAttribute('data-num')))
      .toBeCloseTo((2 * Math.PI) / Math.sqrt(3), 6);
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-2-4a:glue-jump']).toBeTruthy();
  });

  test('text steps set the figures and never tick a task', async ({ page }) => {
    await page.goto(LESSON);
    const fig = page.locator('#fig-2-4a');
    await fig.scrollIntoViewIfNeeded();
    await hydrated(fig.locator('canvas').first());
    // the Explore step at x = 3.1 and the step that turns the gluing on are both text steps
    for (const s of await page.locator('.step[data-fig="fig-2-4a"]').all()) {
      await s.scrollIntoViewIfNeeded();
      await page.waitForTimeout(120);
    }
    const last = page.locator('#glue-picture');
    await last.scrollIntoViewIfNeeded();
    await last.click();
    await expect(fig.locator('[data-readout="glued"]')).toHaveAttribute('data-num', /\d/);
    await page.waitForTimeout(400);
    const tasks = (await progress(page))?.tasks ?? {};
    expect(tasks['fig-2-4a:near-pi']).toBeFalsy();
    expect(tasks['fig-2-4a:glue-jump']).toBeFalsy();
  });

  test('x = sin θ: the slice integrals match, the totals are π/4, and three positions tick slice-match', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-2-4b');
    await expect.poll(() => num(fig, 'total-src')).toBeCloseTo(Math.PI / 4, 9);
    await expect.poll(() => num(fig, 'total-tgt')).toBeCloseTo(Math.PI / 4, 9);
    const x = fig.locator('input[type=range]').first();
    for (const k of [20, 80, 150]) {
      await slide(x, k);
      const src = await num(fig, 'slice-src');
      await expect.poll(() => num(fig, 'slice-tgt')).toBeCloseTo(src, 9);
    }
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-2-4b:slice-match']).toBeTruthy();
  });

  test('the Check has its six bank questions, and worked solutions stay closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of [
      'Q-2.4-odd-power',
      'Q-2.4-sin2',
      'Q-2.4-weierstrass-dx',
      'Q-2.4-cosec',
      'Q-2.4-sqrt-choose',
      'Q-2.4-sqrt-sign',
    ]) {
      await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    }
    const examples = page.locator('[id^="ex-2-4-"]');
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
