import { expect, test, type Locator, type Page } from '@playwright/test';
import { hydrated, inked, progress } from './helpers';

/** The chapter-7 figures on the test-only page /dev/figures-ch7/ (ids fig-dev-c7-<key>). */

const KEYS = [
  'pl-xy', 'pl-parab', 'pl-x3', 'pl-x2y2', 'pl-alpha',
  'ds-poly', 'ds-xy', 'ds-g', 'ds-norm', 'ds-sqrtxy', 'ds-h',
  'tp-paraboloid', 'tp-sqrt', 'tp-cubic', 'tp-square', 'tp-parabola', 'tp-rho2sin', 'tp-rho2sin-dx',
  'gf-ellipse', 'gf-xy', 'gf-saddle', 'gf-wave',
  'cl-T', 'cl-x3', 'cl-x2y', 'cl-saddle', 'cl-xy2', 'cl-exp',
  'sd-x3y2', 'sd-sinxy', 'sd-expcos', 'sd-schwarz',
  'sm-cubic', 'sm-quad', 'sm-wave', 'sm-circle', 'sm-parabola', 'sm-cusp',
  'ps-spiral', 'ps-zigzag', 'ps-bounded', 'ps-sup-uniform', 'ps-sup-moving',
];

const open = async (page: Page, id: string, steps = false) => {
  await page.goto(steps ? '/dev/figures-ch7/?steps' : '/dev/figures-ch7/');
  const fig = page.locator(`#fig-dev-c7-${id}`);
  await fig.scrollIntoViewIfNeeded();
  await hydrated(fig.locator('canvas'));
  if (steps) await page.waitForTimeout(400);
  return fig;
};

const ro = (fig: Locator, name: string) => fig.locator(`[data-readout="${name}"]`);
/** the data-num of a readout span itself (PlaneSequence) */
const num = async (fig: Locator, name: string) => Number(await ro(fig, name).getAttribute('data-num'));
const tasks = async (page: Page) => Object.keys((await progress(page))?.tasks ?? {});
/** the range inputs in order */
const slider = (fig: Locator, i: number) => fig.locator('input[type=range]').nth(i);
const clickStep = (page: Page, key: string) =>
  page.locator(`.step[data-fig="fig-dev-c7-${key}"]`).first().evaluate((el) => (el as HTMLElement).click());

test.describe('chapter 7 figures: every figure and preset', () => {
  test('every figure draws in LTR math space and has a read-out and an LTR slider', async ({ page }) => {
    test.setTimeout(180_000);
    await page.goto('/dev/figures-ch7/');
    for (const key of KEYS) {
      const fig = page.locator(`#fig-dev-c7-${key}`);
      const canvas = fig.locator('canvas');
      await canvas.scrollIntoViewIfNeeded();
      await hydrated(canvas);
      await expect.poll(() => inked(canvas), { message: key }).toBeGreaterThan(50);
      await expect(fig.locator('.sim-stage'), key).toHaveCSS('direction', 'ltr');
      await expect(fig.locator('[data-readout]').first(), key).toBeVisible();
      await expect(slider(fig, 0), key).toHaveAttribute('dir', 'ltr');
    }
  });

  test('nothing widens the page at 390 px', async ({ page }) => {
    test.setTimeout(180_000);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/dev/figures-ch7/');
    for (const key of KEYS) {
      const canvas = page.locator(`#fig-dev-c7-${key} canvas`);
      await canvas.scrollIntoViewIfNeeded();
      await hydrated(canvas);
      await expect.poll(() => inked(canvas), { message: key }).toBeGreaterThan(50);
    }
    const { sw, cw } = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
    expect(sw).toBeLessThanOrEqual(cw);
  });

  test('a Step sets the state of a ported figure and ticks nothing', async ({ page }) => {
    const gf = await open(page, 'gf-ellipse', true);
    await clickStep(page, 'gf-ellipse');
    await expect(ro(gf, 'point')).toContainText('a = (1, 1)');
    const ds = await open(page, 'ds-poly', true);
    await clickStep(page, 'ds-poly');
    await expect(ro(ds, 'direction')).toContainText('θ = 0°');
    expect(await tasks(page)).toEqual([]);
  });
});

test.describe('TangentPlane: the rho2sin preset and the slice of the partial derivative', () => {
  test('ρ²·sin(1/ρ): T = (0, 0), differentiable; a small ρ works as δ for ε = 0.02, and the learner ticks rho2sin-delta', async ({ page }) => {
    const fig = await open(page, 'tp-rho2sin');
    await expect(ro(fig, 'preset')).toContainText('T = (0, 0)');
    await expect(ro(fig, 'delta')).toContainText('ρ אינו מתאים');
    expect(await tasks(page)).toEqual([]);
    await slider(fig, 1).fill('-1.7'); // ε = 0.02
    await slider(fig, 0).fill('-2'); // ρ = 0.01: D(ρ) ≤ ρ < ε
    await expect(ro(fig, 'delta')).toContainText('ρ מתאים');
    await expect.poll(() => tasks(page)).toContain('fig-dev-c7-tp-rho2sin:rho2sin-delta');
  });

  test('the ∂ₓf(x, 0) toggle swaps the lower panel, shows the read-out, and ticks dx-oscillates only by the learner', async ({ page }) => {
    const fig = await open(page, 'tp-rho2sin');
    await expect(ro(fig, 'dx')).toHaveCount(0);
    await fig.getByRole('button', { name: '∂ₓf(x, 0)' }).click();
    await expect(ro(fig, 'dx')).toBeVisible();
    await expect.poll(() => inked(fig.locator('canvas'))).toBeGreaterThan(50);
    await expect.poll(() => tasks(page)).toContain('fig-dev-c7-tp-rho2sin:dx-oscillates');
  });

  test('the slice opens on request (dx prop), and a step turns it off without ticking a task', async ({ page }) => {
    const fig = await open(page, 'tp-rho2sin-dx', true);
    await expect(ro(fig, 'dx')).toBeVisible();
    await clickStep(page, 'tp-rho2sin-dx');
    await expect(ro(fig, 'dx')).toHaveCount(0);
    expect(await tasks(page)).toEqual([]);
  });

  test('the step of tp-rho2sin sets ρ and opens the slice, ticking nothing', async ({ page }) => {
    const fig = await open(page, 'tp-rho2sin', true);
    await clickStep(page, 'tp-rho2sin');
    await expect(ro(fig, 'dx')).toBeVisible();
    await expect(ro(fig, 'circle')).toContainText('ρ = 0.02');
    expect(await tasks(page)).toEqual([]);
  });
});

test.describe('PlaneSequence', () => {
  test('spiral: ‖x^(k) − a‖ = 0.85^k, the least N at ε = 0.2 is 9, and the N slider moves the read-outs', async ({ page }) => {
    const fig = await open(page, 'ps-spiral');
    await expect.poll(() => inked(fig.locator('canvas'))).toBeGreaterThan(50);
    expect(await num(fig, 'eps')).toBe(0.2);
    expect(await num(fig, 'N')).toBe(0);
    expect(await num(fig, 'leastN')).toBe(9);
    expect(await num(fig, 'dist')).toBeCloseTo(0.85, 10);
    await slider(fig, 1).fill('9');
    await expect.poll(() => num(fig, 'N')).toBe(9);
    expect(await num(fig, 'dist')).toBeCloseTo(0.85 ** 9, 10);
    expect(await ro(fig, 'inside').getAttribute('data-num')).toBe(await ro(fig, 'inside').getAttribute('data-total'));
  });

  test('the arrow keys move N by 1 and by 10 with Shift', async ({ page }) => {
    const fig = await open(page, 'ps-spiral');
    await fig.locator('canvas').focus();
    await page.keyboard.press('ArrowRight');
    await expect.poll(() => num(fig, 'N')).toBe(1);
    await page.keyboard.press('Shift+ArrowRight');
    await expect.poll(() => num(fig, 'N')).toBe(11);
  });

  test('inside-ball ticks when the learner sets N to the least N, and not before', async ({ page }) => {
    const fig = await open(page, 'ps-spiral');
    await slider(fig, 1).fill('8');
    await expect.poll(() => num(fig, 'N')).toBe(8);
    expect(await tasks(page)).toEqual([]);
    await slider(fig, 1).fill('9');
    await expect.poll(() => tasks(page)).toContain('fig-dev-c7-ps-spiral:inside-ball');
  });

  test('a Step sets ε and N and ticks nothing, even when it lands on the least N', async ({ page }) => {
    const fig = await open(page, 'ps-spiral', true);
    await clickStep(page, 'ps-spiral');
    await expect.poll(() => num(fig, 'N')).toBe(14);
    expect(await num(fig, 'eps')).toBe(0.1);
    expect(await num(fig, 'leastN')).toBe(14);
    expect(await tasks(page)).toEqual([]);
  });

  test('zigzag: the coordinates have their own N (y: 8, x: 18 at ε = 0.05); N = 10 ticks coordinates', async ({ page }) => {
    const fig = await open(page, 'ps-zigzag');
    expect(Number(await ro(fig, 'coordN').getAttribute('data-x'))).toBe(18);
    expect(Number(await ro(fig, 'coordN').getAttribute('data-y'))).toBe(8);
    expect(await num(fig, 'leastN')).toBe(18);
    await slider(fig, 1).fill('10');
    await expect.poll(() => tasks(page)).toContain('fig-dev-c7-ps-zigzag:coordinates');
  });

  test('bounded: the whole sequence has no N; the subsequence toggle shows the subsequence read-out and ticks subsequence', async ({ page }) => {
    const fig = await open(page, 'ps-bounded');
    await expect(ro(fig, 'leastN')).toContainText('אין N');
    await expect(ro(fig, 'sub')).toHaveCount(0);
    await fig.getByRole('button', { name: 'תת-סדרה' }).click();
    await expect(ro(fig, 'sub')).toBeVisible();
    await slider(fig, 1).fill('8');
    await expect.poll(() => tasks(page)).toContain('fig-dev-c7-ps-bounded:subsequence');
  });

  test('sup mode: d_n = 1/n for sup-uniform (least N 20 at ε = 0.05), and d_n = 1/2 forever for sup-moving', async ({ page }) => {
    const u = await open(page, 'ps-sup-uniform');
    expect(await num(u, 'leastN')).toBe(20);
    expect(await num(u, 'dist')).toBeCloseTo(1 / 5, 12);
    await slider(u, 1).fill('20');
    await expect.poll(() => tasks(page)).toContain('fig-dev-c7-ps-sup-uniform:sup-distance');
    const m = await open(page, 'ps-sup-moving');
    expect(await num(m, 'dist')).toBe(0.5);
    await slider(m, 1).fill('30');
    await expect.poll(() => tasks(page)).toContain('fig-dev-c7-ps-sup-moving:sup-no-N');
    expect(await num(m, 'dist')).toBe(0.5);
  });

  test('the preset chips switch between the plane and the sup mode', async ({ page }) => {
    const fig = await open(page, 'ps-spiral');
    await fig.getByRole('button', { name: 'f_n ⇉ f' }).click();
    await expect(ro(fig, 'dist')).toHaveAttribute('data-at', /.+/);
    await expect(ro(fig, 'coords')).toHaveCount(0);
    await fig.getByRole('button', { name: 'חסומה' }).click();
    await expect(ro(fig, 'coords')).toBeVisible();
    expect(await tasks(page)).toEqual([]);
  });
});
