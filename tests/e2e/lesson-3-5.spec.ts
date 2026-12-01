import { expect, test, type Locator, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/3-5/';

/** The number behind a read-out (ImproperTail puts it in [data-num]). */
const num = (fig: Locator, key: string) =>
  fig.locator(`[data-readout="${key}"] [data-num]`).first().getAttribute('data-num').then(Number);

const slider = (fig: Locator) => fig.locator('input[type=range]').first();

/** Bring a figure into view, wait for its island, stop text steps from driving it, and reset it. */
async function ready(page: Page, fig: string) {
  const f = page.locator(`#${fig}`);
  await f.scrollIntoViewIfNeeded();
  await hydrated(f.locator('canvas').first());
  await freezeSteps(page);
  await f.getByRole('button', { name: 'איפוס' }).click();
  return f;
}

// Si(R) = ∫₀^R sin x/x dx, recomputed with mpmath (30 digits) on 2026-11-30.
const SI_100PI = 1.5676132924282870; // π/2 − 0.0031830343666093
const SI_40PI = 1.5628395867363207;

test.describe('lesson 3.5: absolute and conditional convergence, Dirichlet and Abel', () => {
  test('both figures draw, in LTR math space', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of ['fig-3-5a', 'fig-3-5b']) {
      const c = page.locator(`#${id} .sim-stage canvas`).first();
      await c.scrollIntoViewIfNeeded();
      await expect(c).toHaveCSS('direction', 'ltr');
      await expect.poll(() => inked(c)).toBeGreaterThan(200);
    }
  });

  test('the step of 3.5.5 shows sin x/x at R = 100π with the band 2/R and no limit line', async ({ page }) => {
    await page.goto(LESSON);
    const fig = page.locator('#fig-3-5b');
    await fig.scrollIntoViewIfNeeded();
    await hydrated(fig.locator('canvas').first());
    const step = page.locator('#sinc-converges');
    await step.scrollIntoViewIfNeeded();
    await step.click();
    await expect.poll(() => num(fig, 'F')).toBeCloseTo(SI_100PI, 6);
    await expect.poll(() => num(fig, 'bound')).toBeCloseTo(2 / (100 * Math.PI), 9);
    await expect(fig.locator('[data-readout="limit"]')).toHaveAttribute('data-shown', 'false');
  });

  test('the lesson never draws the limit π/2: no text step of 3.5ב shows the limit line', async ({ page }) => {
    // the value π/2 is workbook challenge W-3.5-c1, not a result of the lesson (spine, "As written")
    await page.goto(LESSON);
    const fig = page.locator('#fig-3-5b');
    await fig.scrollIntoViewIfNeeded();
    await hydrated(fig.locator('canvas').first());
    const steps = await page.locator('.step[data-fig="fig-3-5b"]').all();
    expect(steps.length).toBeGreaterThan(5);
    for (const s of steps) {
      await s.scrollIntoViewIfNeeded();
      await s.click();
      await expect(fig.locator('[data-readout="limit"]')).toHaveAttribute('data-shown', 'false');
    }
    // the last step (the remark on the value) did drive the figure: sin x/x at R = 40π
    await expect.poll(() => num(fig, 'F')).toBeCloseTo(SI_40PI, 6);
    await expect(fig.locator('[data-readout="limit"]')).toHaveAttribute('data-shown', 'false');
  });

  test('a text step sets the figure and never ticks a task; the learner moving R past 100 ticks settle-sinc', async ({ page }) => {
    await page.goto(LESSON);
    const fig = page.locator('#fig-3-5a');
    await fig.scrollIntoViewIfNeeded();
    await hydrated(fig.locator('canvas').first());
    // walk the Explore steps of 3.5א: sinc at 4π and 40π, with abs at 40π, and dirichlet-fail at R = 1000
    for (const s of await page.locator('.step[data-fig="fig-3-5a"]').all()) {
      await s.scrollIntoViewIfNeeded();
      await page.waitForTimeout(120);
    }
    await page.waitForTimeout(400);
    const tasks = (await progress(page))?.tasks ?? {};
    expect(tasks['fig-3-5a:settle-sinc']).toBeFalsy();
    expect(tasks['fig-3-5a:abs-grows']).toBeFalsy();
    expect(tasks['fig-3-5a:no-monotone']).toBeFalsy();
    // back to the props (sinc, R = 4π), then the learner drags R to the end of the slider (R = 400π)
    const f = await ready(page, 'fig-3-5a');
    await expect.poll(() => num(f, 'R')).toBeCloseTo(4 * Math.PI, 6);
    await slider(f).fill(await slider(f).getAttribute('max') ?? '600');
    await expect.poll(() => num(f, 'R')).toBeGreaterThan(100);
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-3-5a:settle-sinc']).toBeTruthy();
  });

  test('the Check has its six bank questions, and worked solutions stay closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of [
      'Q-3.5-def',
      'Q-3.5-converse',
      'Q-3.5-dirichlet-statement',
      'Q-3.5-sinx-zero',
      'Q-3.5-classify',
      'Q-3.5-abel',
    ]) {
      await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    }
    const examples = page.locator('[id^="ex-3-5-"]');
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
