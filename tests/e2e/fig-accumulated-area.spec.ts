import { expect, test, type Locator, type Page } from '@playwright/test';
import { hydrated, inked, progress } from './helpers';

/** AccumulatedArea on the test-only page /dev/figures/ (figure ids fig-dev-a-<preset>). */

/** `steps`: wire the page's text steps to the figures (?steps); off by default, so scrolling cannot reset a figure */
const open = async (page: Page, preset: string, steps = false) => {
  await page.goto(steps ? '/dev/figures/?steps' : '/dev/figures/');
  const fig = page.locator(`#fig-dev-a-${preset}`);
  await fig.scrollIntoViewIfNeeded();
  await hydrated(fig.locator('canvas'));
  // a step the scroll brought to mid-screen has fired by now
  if (steps) await page.waitForTimeout(400);
  return fig;
};

const num = async (fig: Locator, name: string) => Number(await fig.locator(`[data-readout="${name}"] [data-num]`).getAttribute('data-num'));

const tasks = async (page: Page) => Object.keys((await progress(page))?.tasks ?? {});

test.describe('AccumulatedArea', () => {
  test('draws two panels in LTR math space, with an LTR slider', async ({ page }) => {
    const fig = await open(page, 'x2');
    await expect.poll(() => inked(fig.locator('canvas'))).toBeGreaterThan(50);
    await expect(fig.locator('.sim-stage')).toHaveCSS('direction', 'ltr');
    await expect(fig.locator('input[type=range]')).toHaveAttribute('dir', 'ltr');
    // x = 0.6 of the way: F(0.6) = 0.6³/3 = 0.072, f(0.6) = 0.36
    expect(await num(fig, 'x')).toBeCloseTo(0.6, 12);
    expect(await num(fig, 'F')).toBeCloseTo(0.072, 12);
    expect(await num(fig, 'f')).toBeCloseTo(0.36, 12);
  });

  test('the x slider moves F(x) along x³/3 and the difference quotients follow f', async ({ page }) => {
    const fig = await open(page, 'x2');
    await fig.locator('input[type=range]').fill('200');
    await expect.poll(() => num(fig, 'F')).toBeCloseTo(1 / 3, 12);
    await fig.locator('input[type=range]').fill('100');
    await expect.poll(() => num(fig, 'F')).toBeCloseTo(1 / 24, 12);
    expect(Number(await fig.locator('[data-left]').getAttribute('data-left'))).toBeCloseTo(0.25, 3);
    expect(Number(await fig.locator('[data-right]').getAttribute('data-right'))).toBeCloseTo(0.25, 3);
    expect(await tasks(page)).toContain('fig-dev-a-x2:drag-x');
  });

  test('at the jump of the step function F has two one-sided slopes, and the read-out says it is not differentiable', async ({ page }) => {
    const fig = await open(page, 'step');
    expect(await num(fig, 'x')).toBeCloseTo(0.5, 12);
    await expect(fig.locator('[data-readout="corner"]')).toContainText('אינה גזירה');
    expect(Number(await fig.locator('[data-left]').getAttribute('data-left'))).toBeCloseTo(0, 3);
    expect(Number(await fig.locator('[data-right]').getAttribute('data-right'))).toBeCloseTo(1, 3);
    await fig.locator('input[type=range]').fill('150');
    await expect(fig.locator('[data-readout="corner"]')).toHaveCount(0);
    expect(Number(await fig.locator('[data-left]').getAttribute('data-left'))).toBeCloseTo(1, 3);
  });

  test('sgn: F(0) = −1 with a corner; removable: F is differentiable at 1 although f(1) = 3', async ({ page }) => {
    const sgn = await open(page, 'sgn');
    expect(await num(sgn, 'F')).toBeCloseTo(-1, 12);
    await expect(sgn.locator('[data-readout="corner"]')).toContainText('אינה גזירה');
    // a negative number inside Hebrew text is an LTR island, or its minus lands on the wrong side
    for (const sel of ['[data-readout="F"] [data-value] bdi[dir="ltr"]', '[data-readout="slope"] [data-left] bdi[dir="ltr"]', '[data-readout="corner"] bdi[dir="ltr"]']) {
      await expect(sgn.locator(sel).first()).toBeVisible();
    }
    await expect(sgn.locator('[data-readout="slope"] [data-left] bdi[dir="ltr"]')).toHaveText('−1');
    await expect(sgn.locator('[data-readout="corner"] bdi[dir="ltr"]', { hasText: '−1' }).first()).toBeVisible();
    const rem = page.locator('#fig-dev-a-removable');
    await rem.scrollIntoViewIfNeeded();
    await hydrated(rem.locator('canvas'));
    expect(await num(rem, 'f')).toBe(3);
    expect(await num(rem, 'F')).toBeCloseTo(0.5, 12);
    await expect(rem.locator('[data-readout="corner"]')).toContainText('גזירה בנקודה');
    expect(Number(await rem.locator('[data-right]').getAttribute('data-right'))).toBeCloseTo(1, 3);
  });

  test('a Step sets the state and ticks no task; the learner then ticks drag-x and corner', async ({ page }) => {
    const fig = await open(page, 'x2', true);
    await page.locator('.step[data-fig="fig-dev-a-x2"]').first().evaluate((el) => (el as HTMLElement).click());
    await expect(fig.locator('input[type=range]')).toHaveValue('50');
    await expect.poll(() => num(fig, 'x')).toBeCloseTo(0.25, 12);
    expect(await tasks(page)).toEqual([]);
    await fig.getByRole('button', { name: 'פונקציית מדרגה' }).click();
    await fig.locator('input[type=range]').fill('100');
    await expect(fig.locator('[data-readout="corner"]')).toBeVisible();
    await expect.poll(() => tasks(page)).toEqual(expect.arrayContaining(['fig-dev-a-x2:drag-x', 'fig-dev-a-x2:corner']));
  });

  test('mean rectangle: the point c with f(c) = F(x)/(x − a) lies in [a, x]; mean-point ticks after two places', async ({ page }) => {
    const fig = await open(page, 'x2');
    // x = 0.6: F(x)/x = 0.12 and c² = 0.12
    await expect(fig.locator('[data-readout="mean"] [data-c]')).toContainText('0.346');
    // x = 0.8: F/x = 0.8²/3 = 0.2133, c = 0.462
    await fig.locator('input[type=range]').fill('160');
    await expect(fig.locator('[data-readout="mean"] [data-c]')).toContainText('0.462');
    await fig.locator('input[type=range]').fill('180');
    await expect.poll(() => tasks(page)).toContain('fig-dev-a-x2:mean-point');
  });

  test('both panels draw for every preset and no figure widens the page at 390 px', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/dev/figures/');
    for (const id of ['x2', 'sqrt', 'step', 'sgn', 'exp', 'sin', 'removable']) {
      const canvas = page.locator(`#fig-dev-a-${id} canvas`);
      await canvas.scrollIntoViewIfNeeded();
      await hydrated(canvas);
      await expect.poll(() => inked(canvas), { message: id }).toBeGreaterThan(50);
    }
    const { sw, cw } = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
    expect(sw).toBeLessThanOrEqual(cw);
  });
});
