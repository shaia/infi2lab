import { expect, test, type Locator, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/2-1/';

/** The exact number behind a read-out (SubstitutionMap puts it in [data-num]). */
const num = (fig: Locator, key: string) =>
  fig.locator(`[data-readout="${key}"] [data-num]`).first().getAttribute('data-num').then(Number);

const slider = (fig: Locator) => fig.locator('input[type=range]').first();

/** Bring a figure into view, wait for its island, stop text steps from driving it, and reset it. */
async function ready(page: Page, fig: string) {
  const f = page.locator(`#${fig}`);
  await f.scrollIntoViewIfNeeded();
  await hydrated(f.locator('canvas'));
  await freezeSteps(page);
  await f.getByRole('button', { name: 'איפוס' }).click();
  return f;
}

test.describe('lesson 2.1: antiderivative and substitution', () => {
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

  test('on 2x·e^(x²) both sides agree (e − 1 in total), and three slice positions tick slice-match', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-2-1a');
    await expect.poll(() => num(fig, 'total-src')).toBeCloseTo(Math.E - 1, 9);
    await expect.poll(() => num(fig, 'total-tgt')).toBeCloseTo(Math.E - 1, 9);
    // slider position k is x = k/240 on [0, 1]; the default slice width is 1/12
    for (const k of [0, 100, 200]) {
      await slider(fig).fill(String(k));
      const x = k / 240;
      const want = Math.exp((x + 1 / 12) ** 2) - Math.exp(x ** 2);
      await expect.poll(() => num(fig, 'slice-src')).toBeCloseTo(want, 9);
      await expect.poll(() => num(fig, 'slice-tgt')).toBeCloseTo(want, 9);
    }
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-2-1a:slice-match']).toBeTruthy();
  });

  test('on 2x·cos(x²) over [−1, 2] the image folds back, the total is sin 4 − sin 1, and fold-back ticks', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-2-1a');
    await fig.getByRole('button', { name: '2x·cos(x²)' }).click();
    await expect.poll(() => num(fig, 'total-src')).toBeCloseTo(Math.sin(4) - Math.sin(1), 9);
    await expect.poll(() => num(fig, 'total-tgt')).toBeCloseTo(Math.sin(4) - Math.sin(1), 9);
    // x = −1 + 3k/240 with h = 1/4: k = 40 gives [−0.5, −0.25] inside [−1, 0); k = 120 gives [0.5, 0.75] inside (0, 1]
    await slider(fig).fill('40');
    await expect(fig.locator('[data-readout="dir"]')).toHaveAttribute('data-dir', 'left');
    expect((await progress(page))?.tasks?.['fig-2-1a:fold-back']).toBeFalsy();
    await slider(fig).fill('120');
    await expect(fig.locator('[data-readout="dir"]')).toHaveAttribute('data-dir', 'right');
    await expect.poll(() => num(fig, 'slice-src')).toBeCloseTo(Math.sin(0.5625) - Math.sin(0.25), 9);
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-2-1a:fold-back']).toBeTruthy();
  });

  test('a text step sets the figure, and never ticks a task', async ({ page }) => {
    await page.goto(LESSON);
    const fig = page.locator('#fig-2-1b');
    await fig.scrollIntoViewIfNeeded();
    await hydrated(fig.locator('canvas'));
    // the step at #not-injective puts x2fold with the slice [−0.75, −0.5]: the image runs left, the total is sin 4 − sin 1
    const step = page.locator('#not-injective');
    await step.scrollIntoViewIfNeeded();
    await step.click();
    await expect.poll(() => num(fig, 'total-src')).toBeCloseTo(Math.sin(4) - Math.sin(1), 9);
    await expect(fig.locator('[data-readout="dir"]')).toHaveAttribute('data-dir', 'left');
    // walk the Explore steps of 2.1א, which visit several slice positions and the folded preset
    for (const s of await page.locator('.step[data-fig="fig-2-1a"]').all()) {
      await s.scrollIntoViewIfNeeded();
      await page.waitForTimeout(120);
    }
    await page.waitForTimeout(400);
    const tasks = (await progress(page))?.tasks ?? {};
    expect(tasks['fig-2-1a:slice-match']).toBeFalsy();
    expect(tasks['fig-2-1a:fold-back']).toBeFalsy();
  });

  test('the Check has its six bank questions, and worked solutions stay closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of [
      'Q-2.1-def',
      'Q-2.1-xex2',
      'Q-2.1-non-interval',
      'Q-2.1-not-injective',
      'Q-2.1-check',
      'Q-2.1-sqrt',
    ]) {
      await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    }
    const examples = page.locator('[id^="ex-2-1-"]');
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
