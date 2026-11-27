import { expect, test, type Locator, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/1-2/';
const FIG = 'fig-1-2a';

/** Set a range input as a student would: the value, then an input event. */
const slide = (s: Locator, v: number) =>
  s.evaluate((el: HTMLInputElement, value) => {
    el.value = String(value);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }, v);

/** The number behind a read-out (DarbouxSums puts it in data-num). */
const readout = (fig: Locator, key: 'L' | 'U' | 'gap' | 'mesh' | 'S') =>
  fig.locator(`[data-readout="${key}"] [data-value]`).getAttribute('data-num').then(Number);

const tasks = async (page: Page) => Object.keys((await progress(page))?.tasks ?? {});

/** Bring the figure into view and wait for its island. */
async function mounted(page: Page) {
  const f = page.locator(`#${FIG}`);
  await f.scrollIntoViewIfNeeded();
  await hydrated(f.locator('canvas'));
  return f;
}

/** Mounted, text steps frozen, and reset to the props' state (x², four equal parts, both sums). */
async function ready(page: Page) {
  const f = await mounted(page);
  await freezeSteps(page);
  await f.getByRole('button', { name: 'איפוס' }).click();
  return f;
}

test.describe('lesson 1.2: the Riemann criterion and Riemann sums', () => {
  test('the figure draws, in LTR math space, and starts on x² with P₄ and U − L = 1/4', async ({ page }) => {
    await page.goto(LESSON);
    const canvases = page.locator('.sim-stage canvas');
    await expect(canvases).toHaveCount(1);
    const c = canvases.first();
    await c.scrollIntoViewIfNeeded();
    await expect(c).toHaveCSS('direction', 'ltr');
    await expect.poll(() => inked(c)).toBeGreaterThan(200);
    const fig = await ready(page);
    await expect(fig.locator('input[type=range]').first()).toHaveAttribute('dir', 'ltr');
    // x² on [0,1], P₄: L = 7/32, U = 15/32, gap 1/4 (the first Explore step and the Hook)
    await expect.poll(() => readout(fig, 'L')).toBeCloseTo(7 / 32, 9);
    expect(await readout(fig, 'U')).toBeCloseTo(15 / 32, 9);
    expect(await readout(fig, 'gap')).toBeCloseTo(0.25, 9);
  });

  test('the gap of x² is 1/n: n = 10 leaves it at 0.1, n = 21 closes it below 0.05 and ticks gap-below', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page);
    const n = fig.locator('input[type=range]').first();
    // n = 20 gives exactly 0.05 in exact arithmetic: in floating point it may land on either side, so test n = 10
    await slide(n, 10);
    await expect.poll(() => readout(fig, 'gap')).toBeCloseTo(0.1, 9);
    expect(await tasks(page)).not.toContain(`${FIG}:gap-below`);
    await slide(n, 21);
    await expect.poll(() => readout(fig, 'gap')).toBeCloseTo(1 / 21, 9);
    await expect.poll(() => tasks(page)).toContain(`${FIG}:gap-below`);
  });

  test('in Riemann mode the sum lies between L and U, and with 21 parts the three tag choices agree within 0.05', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page);
    await fig.getByRole('button', { name: 'סכום רימן' }).click();
    await fig.getByRole('button', { name: 'אמצעית' }).click();
    // x², P₄, midpoints: S = 21/64, as in the Hook
    await expect.poll(() => readout(fig, 'S')).toBeCloseTo(21 / 64, 9);
    expect(await readout(fig, 'S')).toBeGreaterThanOrEqual(await readout(fig, 'L'));
    expect(await readout(fig, 'S')).toBeLessThanOrEqual(await readout(fig, 'U'));
    expect(await tasks(page)).not.toContain(`${FIG}:tags-agree`);
    await slide(fig.locator('input[type=range]').first(), 21);
    await expect.poll(() => tasks(page)).toContain(`${FIG}:tags-agree`);
  });

  test('a text step sets the figure: the mesh step draws P = {0, 0.2, 0.3, 0.9, 1} with λ(P) = 0.6', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await mounted(page);
    const step = page.locator('#mesh');
    await step.scrollIntoViewIfNeeded();
    await step.click();
    await expect.poll(() => readout(fig, 'mesh')).toBeCloseTo(0.6, 9);
  });

  test('text steps never tick a task, even one that closes the gap (x², 64 parts)', async ({ page }) => {
    await page.goto(LESSON);
    await mounted(page);
    for (const step of await page.locator(`.step[data-fig="${FIG}"]`).all()) {
      await step.scrollIntoViewIfNeeded();
      await page.waitForTimeout(120);
    }
    await page.waitForTimeout(400);
    const done = await tasks(page);
    expect(done).not.toContain(`${FIG}:gap-below`);
    expect(done).not.toContain(`${FIG}:tags-agree`);
  });

  test('the Check has the six bank questions, and the six worked solutions stay closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of [
      'Q-1.2-criterion-statement',
      'Q-1.2-mesh',
      'Q-1.2-sum-between',
      'Q-1.2-k-over-n2',
      'Q-1.2-sequence-criterion',
      'Q-1.2-which-integral',
    ]) {
      await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    }
    const examples = page.locator('[id^="ex-1-2-"]');
    await expect(examples).toHaveCount(6);
    await expect(examples.first().locator('details').first()).not.toHaveAttribute('open', '');
  });

  test('no sideways scroll at 390 px, with every solution open', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(LESSON);
    await mounted(page);
    await page.evaluate(() => document.querySelectorAll('details').forEach((d) => d.setAttribute('open', '')));
    await page.waitForTimeout(300);
    const { sw, cw } = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
    expect(sw).toBeLessThanOrEqual(cw + 1);
  });
});
