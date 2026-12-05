import { expect, test, type Locator, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/4-1/';

/** The exact number behind a read-out (FunctionSequence puts it in [data-num]). */
const num = (fig: Locator, key: string) =>
  fig.locator(`[data-readout="${key}"] [data-num]`).first().getAttribute('data-num').then(Number);

/** FunctionSequence's sliders, in order: n, x₀, and (pointwise mode only) ε. x₀ is linear in the preset's window. */
const x0Slider = (fig: Locator) => fig.locator('input[type=range]').nth(1);

/** Bring the figure into view, wait for its island, stop text steps from driving it, and reset it to its props. */
async function ready(page: Page) {
  const f = page.locator('#fig-4-1a');
  await f.scrollIntoViewIfNeeded();
  await hydrated(f.locator('canvas'));
  await freezeSteps(page);
  await f.getByRole('button', { name: 'איפוס' }).click();
  return f;
}

test.describe('lesson 4.1: pointwise convergence and what it does not preserve', () => {
  test('the figure draws, in LTR math space', async ({ page }) => {
    await page.goto(LESSON);
    const canvases = page.locator('.sim-stage canvas');
    await expect(canvases).toHaveCount(1);
    const c = canvases.first();
    await c.scrollIntoViewIfNeeded();
    await expect(c).toHaveCSS('direction', 'ltr');
    await expect.poll(() => inked(c)).toBeGreaterThan(50);
  });

  test('N depends on x₀: 6 at 0.5, and only the learner moving x₀ past 0.99 ticks slow-point', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page);
    await expect.poll(() => num(fig, 'x0')).toBeCloseTo(0.5, 6);
    await expect.poll(() => num(fig, 'N')).toBe(6);
    expect((await progress(page))?.tasks?.['fig-4-1a:slow-point']).toBeFalsy();
    await x0Slider(fig).fill('0.99');
    await expect.poll(() => num(fig, 'x0')).toBeCloseTo(0.99, 6);
    // the xn slider steps by 0.005 and 0.995 snaps to 1, so 0.99 is the last stop below 1: 0.99^458 ≥ 0.01 > 0.99^459, N = 458
    await expect.poll(() => num(fig, 'N')).toBe(458);
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-4-1a:slow-point']).toBeTruthy();
  });

  test('at the endpoint x₀ = 1 the sequence is constant 1, and the learner setting it ticks endpoint', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page);
    expect((await progress(page))?.tasks?.['fig-4-1a:endpoint']).toBeFalsy();
    await x0Slider(fig).fill('1');
    await expect.poll(() => num(fig, 'x0')).toBe(1);
    await expect.poll(() => num(fig, 'value')).toBe(1);
    await expect.poll(() => num(fig, 'limit')).toBe(1);
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-4-1a:endpoint']).toBeTruthy();
  });

  test('text steps set the figure (bump: ∫ = 1; |x|^(1+1/n): slope 0 and no limit slope; x/(1+n²x²): slope 1), and no step ticks a task', async ({ page }) => {
    await page.goto(LESSON);
    const fig = page.locator('#fig-4-1a');
    await fig.scrollIntoViewIfNeeded();
    await hydrated(fig.locator('canvas'));

    const bump = page.locator('#integral-lost');
    await bump.scrollIntoViewIfNeeded();
    await bump.click();
    await expect.poll(() => num(fig, 'n')).toBe(30);
    await expect.poll(() => num(fig, 'integral')).toBeCloseTo(1, 10);

    const corner = page.locator('#derivative-lost');
    await corner.scrollIntoViewIfNeeded();
    await corner.click();
    await expect.poll(() => num(fig, 'slope')).toBeCloseTo(0, 10);
    await expect(fig.locator('[data-readout="limitSlope"]')).toHaveAttribute('data-exists', 'false');

    const fold = page.locator('#slope-one');
    await fold.scrollIntoViewIfNeeded();
    await fold.click();
    await expect.poll(() => num(fig, 'slope')).toBeCloseTo(1, 10);

    // walk every step of the lesson (the Explore steps visit x₀ = 0.99, the bump at n = 10 and sin(nx)/√n at n = 16)
    for (const s of await page.locator('.step[data-fig="fig-4-1a"]').all()) {
      await s.scrollIntoViewIfNeeded();
      await s.click();
      await page.waitForTimeout(120);
    }
    await page.waitForTimeout(400);
    const tasks = (await progress(page))?.tasks ?? {};
    for (const t of ['slow-point', 'endpoint', 'area-one', 'slope']) expect(tasks[`fig-4-1a:${t}`]).toBeFalsy();
  });

  test('the Check has its five bank questions, and worked solutions stay closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of ['Q-4.1-definition', 'Q-4.1-ratio-limit', 'Q-4.1-proof-discontinuous', 'Q-4.1-tent', 'Q-4.1-sin-derivative']) {
      await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    }
    const examples = page.locator('[id^="ex-4-1-"]');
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
