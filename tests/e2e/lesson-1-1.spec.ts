import { expect, test, type Locator, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/1-1/';
const FIG = 'fig-1-1a';

/** Set a range input as a student would: the value, then an input event. */
const slide = (s: Locator, v: number) =>
  s.evaluate((el: HTMLInputElement, value) => {
    el.value = String(value);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }, v);

/** The number behind a read-out (DarbouxSums puts it in data-num). */
const readout = (fig: Locator, key: 'L' | 'U' | 'gap' | 'mesh') =>
  fig.locator(`[data-readout="${key}"] [data-value]`).getAttribute('data-num').then(Number);

/** Bring the figure into view and wait for its island. */
async function mounted(page: Page) {
  const f = page.locator(`#${FIG}`);
  await f.scrollIntoViewIfNeeded();
  await hydrated(f.locator('canvas'));
  return f;
}

/** Mounted, text steps frozen, and reset to the props' state (x², four equal parts). */
async function ready(page: Page) {
  const f = await mounted(page);
  await freezeSteps(page);
  await f.getByRole('button', { name: 'איפוס' }).click();
  return f;
}

test.describe('lesson 1.1: partitions and Darboux sums', () => {
  test('the figure draws, in LTR math space, and starts on x² with P₄', async ({ page }) => {
    await page.goto(LESSON);
    const canvases = page.locator('.sim-stage canvas');
    await expect(canvases).toHaveCount(1);
    const c = canvases.first();
    await c.scrollIntoViewIfNeeded();
    await expect(c).toHaveCSS('direction', 'ltr');
    await expect.poll(() => inked(c)).toBeGreaterThan(200);
    const fig = await ready(page);
    // L(x², P₄) = 7/32 and U(x², P₄) = 15/32, as computed in the lesson after definition 1.1.3
    await expect.poll(() => readout(fig, 'L')).toBeCloseTo(7 / 32, 9);
    await expect.poll(() => readout(fig, 'U')).toBeCloseTo(15 / 32, 9);
  });

  test('on the uniform partition of x² the gap is 1/n (proposition 1.1.10)', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page);
    const n = fig.locator('input[type=range]').first();
    for (const v of [2, 8, 16]) {
      await slide(n, v);
      await expect.poll(() => readout(fig, 'gap')).toBeCloseTo(1 / v, 9);
    }
  });

  test('a refinement by the learner raises L and lowers U, and ticks refine-up', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page);
    const [L0, U0] = [await readout(fig, 'L'), await readout(fig, 'U')];
    await fig.getByRole('button', { name: 'חצו את הקטע הרחב ביותר' }).click();
    await expect(fig.locator('[data-readout="refine"]')).toBeVisible();
    // the widest interval of P₄ is [0, ¼]; adding ⅛ moves L by +1/512 and U by −3/512
    await expect.poll(() => readout(fig, 'L')).toBeCloseTo(L0 + 1 / 512, 9);
    await expect.poll(() => readout(fig, 'U')).toBeCloseTo(U0 - 3 / 512, 9);
    await expect.poll(async () => (await progress(page))?.tasks?.[`${FIG}:refine-up`]).toBeTruthy();
  });

  test('a text step drives the figure: the Dirichlet step gives L = 0 and U = 1', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await mounted(page);
    await page.locator('#dirichlet-theorem').click();
    await expect.poll(() => readout(fig, 'L')).toBe(0);
    await expect.poll(() => readout(fig, 'U')).toBe(1);
    await expect.poll(() => readout(fig, 'gap')).toBe(1);
  });

  test('on Dirichlet the gap stays 1 however large n is, and only the learner ticks dirichlet-gap', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await mounted(page);
    // a step that sets Dirichlet with n = 64 (gap 1, n ≥ 16) is exactly the task's state, and must not tick it
    await page.locator('#dirichlet-lessons').click();
    await expect.poll(() => readout(fig, 'gap')).toBe(1);
    await page.waitForTimeout(300);
    expect((await progress(page))?.tasks?.[`${FIG}:dirichlet-gap`]).toBeFalsy();
    await freezeSteps(page);
    const n = fig.locator('input[type=range]').first();
    for (const v of [20, 40, 64]) {
      await slide(n, v);
      await expect.poll(() => readout(fig, 'gap')).toBe(1);
      await expect.poll(() => readout(fig, 'L')).toBe(0);
    }
    await expect.poll(async () => (await progress(page))?.tasks?.[`${FIG}:dirichlet-gap`]).toBeTruthy();
  });

  test('the Check has the six bank questions, and worked solutions stay closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of ['Q-1.1-refinement', 'Q-1.1-refine-effect', 'Q-1.1-def', 'Q-1.1-lower-x2-symmetric', 'Q-1.1-any-two', 'Q-1.1-dirichlet-why']) {
      await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    }
    const examples = page.locator('[id^="ex-1-1-"]');
    await expect(examples).toHaveCount(6);
    await expect(examples.first().locator('details').first()).not.toHaveAttribute('open', '');
  });

  test('no sideways scroll at 390 px, with every solution open', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(LESSON);
    await page.evaluate(() => document.querySelectorAll('details').forEach((d) => d.setAttribute('open', '')));
    await page.locator(`#${FIG}`).scrollIntoViewIfNeeded();
    const { sw, cw } = await page.evaluate(() => ({
      sw: document.documentElement.scrollWidth,
      cw: document.documentElement.clientWidth,
    }));
    expect(sw).toBeLessThanOrEqual(cw);
  });
});
