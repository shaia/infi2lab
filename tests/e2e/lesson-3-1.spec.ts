import { expect, test, type Locator, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/3-1/';

/** The exact number behind a read-out (ImproperTail puts it in [data-num]). */
const num = (fig: Locator, key: string) =>
  fig.locator(`[data-readout="${key}"] [data-num]`).first().getAttribute('data-num').then(Number);

const slider = (fig: Locator) => fig.locator('input[type=range]').first();

/** R slider of the 'p' preset: logarithmic on [1, 10⁴], positions 0 … 600, so R = 10^(4k/600). */
const K = 600;
const posR = (R: number) => Math.ceil((K * Math.log10(R)) / 4 - 1e-9);

/** Bring a figure into view, wait for its island, stop text steps from driving it, and reset it. */
async function ready(page: Page, fig: string) {
  const f = page.locator(`#${fig}`);
  await f.scrollIntoViewIfNeeded();
  await hydrated(f.locator('canvas'));
  await freezeSteps(page);
  await f.getByRole('button', { name: 'איפוס' }).click();
  return f;
}

test.describe('lesson 3.1: improper integrals, definition and basic examples', () => {
  test('both figures draw, in LTR math space', async ({ page }) => {
    await page.goto(LESSON);
    const canvases = page.locator('.sim-stage canvas');
    await expect(canvases).toHaveCount(2);
    for (let i = 0; i < 2; i++) {
      const c = canvases.nth(i);
      await c.scrollIntoViewIfNeeded();
      await expect(c).toHaveCSS('direction', 'ltr');
      await expect.poll(() => inked(c)).toBeGreaterThan(50);
    }
  });

  test('1/x² from 1 to R: F(10) = 0.9 with the limit 1; past R = 100 the learner ticks settle', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-3-1a');
    await expect.poll(() => num(fig, 'F')).toBeCloseTo(0.9, 10);
    await expect(fig.locator('[data-readout="limit"]')).toHaveAttribute('data-shown', 'true');
    expect(await num(fig, 'limit')).toBe(1);
    // just below R = 100 the gap 1/R is still above 0.01
    await slider(fig).fill(String(posR(100) - 1));
    await expect.poll(() => num(fig, 'R')).toBeLessThan(100);
    expect((await progress(page))?.tasks?.['fig-3-1a:settle']).toBeFalsy();
    await slider(fig).fill(String(posR(101)));
    await expect.poll(() => num(fig, 'R')).toBeGreaterThan(100);
    const R = await num(fig, 'R');
    expect(await num(fig, 'F')).toBeCloseTo(1 - 1 / R, 10);
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-3-1a:settle']).toBeTruthy();
  });

  test('a text step sets the figure (p = 1.5, R = 100: F = 1.8, limit 2), and the Explore steps tick no task', async ({ page }) => {
    await page.goto(LESSON);
    const figB = page.locator('#fig-3-1b');
    await figB.scrollIntoViewIfNeeded();
    await hydrated(figB.locator('canvas'));
    const step = page.locator('#p-integrals');
    await step.scrollIntoViewIfNeeded();
    await step.click();
    await expect.poll(() => num(figB, 'param')).toBeCloseTo(1.5, 10);
    await expect.poll(() => num(figB, 'F')).toBeCloseTo(1.8, 10);
    expect(await num(figB, 'limit')).toBeCloseTo(2, 10);
    // the spikes step: F stays below the bound 1
    const spikes = page.locator('#no-limit-needed');
    await spikes.scrollIntoViewIfNeeded();
    await spikes.click();
    await expect(figB.locator('[data-readout="bound"]')).toHaveCount(1);
    await expect.poll(() => num(figB, 'F')).toBeLessThan(1);
    // walk the Explore steps of 3.1א, which visit p = 1 at R = 1000, ε = 0.01 and the spikes
    const figA = page.locator('#fig-3-1a');
    await figA.scrollIntoViewIfNeeded();
    await hydrated(figA.locator('canvas'));
    for (const s of await page.locator('.step[data-fig="fig-3-1a"]').all()) {
      await s.scrollIntoViewIfNeeded();
      await page.waitForTimeout(120);
    }
    await page.waitForTimeout(400);
    const tasks = (await progress(page))?.tasks ?? {};
    for (const t of ['settle', 'p-one', 'spikes', 'shrink-eps']) expect(tasks[`fig-3-1a:${t}`]).toBeFalsy();
  });

  test('the Check has its six bank questions, and worked solutions stay closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of [
      'Q-3.1-def-ray',
      'Q-3.1-p-zero',
      'Q-3.1-inner-point',
      'Q-3.1-never-both',
      'Q-3.1-cauchy-statement',
      'Q-3.1-spikes',
    ]) {
      await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    }
    const examples = page.locator('[id^="ex-3-1-"]');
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
