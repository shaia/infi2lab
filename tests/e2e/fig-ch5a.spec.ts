import { expect, test, type Locator, type Page } from '@playwright/test';
import { hydrated, inked, progress } from './helpers';

/** SeriesSums on the test-only page /dev/figures-ch5a/ (ids fig-dev-ss-<key>). */

const KEYS = ['cos3', 'xexp', 'xexp-a', 'alt', 'alt-abs', 'geom', 'geom-d', 'nosum', 'dir-sin', 'dir-cos', 'dir-block'];

const open = async (page: Page, id: string, steps = false) => {
  await page.goto(steps ? '/dev/figures-ch5a/?steps' : '/dev/figures-ch5a/');
  const fig = page.locator(`#fig-dev-ss-${id}`);
  await fig.scrollIntoViewIfNeeded();
  await hydrated(fig.locator('canvas'));
  if (steps) await page.waitForTimeout(400);
  return fig;
};

const ro = (fig: Locator, name: string) => fig.locator(`[data-readout="${name}"]`);
const num = async (fig: Locator, name: string) => Number(await ro(fig, name).locator('[data-num]').first().getAttribute('data-num'));
const tasks = async (page: Page) => Object.keys((await progress(page))?.tasks ?? {});
/** the logarithmic N slider (the first range input): position v gives N = round(10^(v/100)) (+ lo − 1 for geom) */
const setN = (fig: Locator, v: number) => fig.locator('input[type=range]').first().fill(String(v));

test.describe('SeriesSums', () => {
  test('tail mode draws in LTR math space; the N slider changes supR, which matches 3^-N/2 for cos3', async ({ page }) => {
    const fig = await open(page, 'cos3');
    await expect.poll(() => inked(fig.locator('canvas'))).toBeGreaterThan(50);
    await expect(fig.locator('.sim-stage')).toHaveCSS('direction', 'ltr');
    await expect(fig.locator('input[type=range]').first()).toHaveAttribute('dir', 'ltr');
    expect(await num(fig, 'N')).toBe(5);
    expect(await num(fig, 'supR')).toBeCloseTo(3 ** -5 / 2, 8);
    await expect(ro(fig, 'supR')).toHaveAttribute('data-attained', 'true');
    await setN(fig, 100);
    await expect.poll(() => num(fig, 'N')).toBe(10);
    await expect.poll(() => num(fig, 'supR')).toBeCloseTo(3 ** -10 / 2, 10);
    await expect(ro(fig, 'inside')).toHaveAttribute('data-inside', 'true');
  });

  test('the arrow keys move N by 1 and by 10 with Shift', async ({ page }) => {
    const fig = await open(page, 'cos3');
    await fig.locator('canvas').focus();
    await page.keyboard.press('ArrowRight');
    await expect.poll(() => num(fig, 'N')).toBe(6);
    await page.keyboard.press('Shift+ArrowRight');
    await expect.poll(() => num(fig, 'N')).toBe(16);
    await page.keyboard.press('ArrowLeft');
    await expect.poll(() => num(fig, 'N')).toBe(15);
  });

  test('xexp at a = 0: supR = 1 is not attained, M-test does not apply, and escape ticks only after the learner moves to N >= 50', async ({ page }) => {
    const fig = await open(page, 'xexp');
    await expect(ro(fig, 'supR')).toHaveAttribute('data-attained', 'false');
    expect(await num(fig, 'supR')).toBe(1);
    expect(await num(fig, 'mTail')).toBe(Infinity);
    await setN(fig, 150);
    await expect.poll(() => num(fig, 'N')).toBe(32);
    expect(await tasks(page)).not.toContain('fig-dev-ss-xexp:escape');
    await expect.poll(() => tasks(page)).toContain('fig-dev-ss-xexp:jump');
    await setN(fig, 200);
    await expect.poll(() => num(fig, 'N')).toBe(100);
    await expect.poll(() => tasks(page)).toContain('fig-dev-ss-xexp:escape');
    expect(await num(fig, 'supR')).toBe(1);
  });

  test('xexp at a = 0.1: R_N(a) at N = 5, and shrink ticks once supR < 0.01 (N = 46)', async ({ page }) => {
    const fig = await open(page, 'xexp-a');
    expect(await num(fig, 'a')).toBe(0.1);
    expect(await num(fig, 'supR')).toBeCloseTo((0.1 * Math.exp(-0.5)) / Math.expm1(0.1), 8);
    await fig.locator('canvas').focus();
    for (let i = 0; i < 4; i++) await page.keyboard.press('Shift+ArrowRight');
    await expect.poll(() => num(fig, 'N')).toBe(45);
    expect(await tasks(page)).not.toContain('fig-dev-ss-xexp-a:shrink');
    await page.keyboard.press('ArrowRight');
    await expect.poll(() => num(fig, 'N')).toBe(46);
    await expect.poll(() => tasks(page)).toContain('fig-dev-ss-xexp-a:shrink');
  });

  test('alt-xexp: the Leibniz bound read-out is 1/(e(N+1)), the task ticks at N = 36', async ({ page }) => {
    const fig = await open(page, 'alt');
    expect(await num(fig, 'leibniz')).toBeCloseTo(1 / (Math.E * 6), 8);
    await fig.locator('canvas').focus();
    for (let i = 0; i < 3; i++) await page.keyboard.press('Shift+ArrowRight');
    await page.keyboard.press('ArrowRight');
    await expect.poll(() => num(fig, 'N')).toBe(36);
    await expect.poll(() => tasks(page)).toContain('fig-dev-ss-alt:leibniz');
  });

  test('geom with the derivative on: supR is sup |R\'_N|, 0.101361 at N = 87 and edge ticks at N = 88', async ({ page }) => {
    const fig = await open(page, 'geom-d');
    await fig.locator('canvas').focus();
    for (let i = 0; i < 6; i++) await page.keyboard.press('Shift+ArrowRight');
    for (let i = 0; i < 7; i++) await page.keyboard.press('ArrowRight');
    await expect.poll(() => num(fig, 'N')).toBe(87);
    expect(await num(fig, 'supR')).toBeCloseTo(0.101361, 6);
    expect(await tasks(page)).not.toContain('fig-dev-ss-geom-d:edge');
    await page.keyboard.press('ArrowRight');
    await expect.poll(() => num(fig, 'N')).toBe(88);
    await expect.poll(() => tasks(page)).toContain('fig-dev-ss-geom-d:edge');
  });

  test('dirichlet mode draws; M = 2 at delta = pi/3; the block at N = 10 is 2.33468 and the bound sqrt(N)/2', async ({ page }) => {
    const fig = await open(page, 'dir-block');
    await expect.poll(() => inked(fig.locator('canvas'))).toBeGreaterThan(50);
    expect(await num(fig, 'M')).toBeCloseTo(2, 5);
    expect(await num(fig, 'block')).toBeCloseTo(2.33468, 4);
    expect(await num(fig, 'blockBound')).toBeCloseTo(Math.sqrt(10) / 2, 5);
    expect(await num(fig, 'tailBound')).toBeCloseTo(4 / Math.sqrt(11), 6);
    expect(await num(fig, 'maxG')).toBeLessThanOrEqual(2 + 1e-9);
    await setN(fig, 200);
    await expect.poll(() => num(fig, 'N')).toBe(100);
    expect(await num(fig, 'block')).toBeCloseTo(7.38604, 4);
    await expect.poll(() => tasks(page)).toContain('fig-dev-ss-dir-block:block');
  });

  test('dirichlet: the inside task ticks when tailBound < 0.25 (N = 256 at delta = pi/3), not at the step state', async ({ page }) => {
    const fig = await open(page, 'dir-sin');
    await setN(fig, 240);
    await expect.poll(() => num(fig, 'N')).toBe(251);
    await fig.locator('canvas').focus();
    await page.keyboard.press('Shift+ArrowRight');
    await expect.poll(() => num(fig, 'N')).toBe(261);
    expect(await num(fig, 'tailBound')).toBeLessThan(0.25);
    await expect.poll(() => tasks(page)).toContain('fig-dev-ss-dir-sin:inside');
  });

  test('showSum false hides the sum (the band and its status line) but keeps the tail read-outs', async ({ page }) => {
    const fig = await open(page, 'nosum');
    await expect.poll(() => inked(fig.locator('canvas'))).toBeGreaterThan(50);
    await expect(fig.getByRole('button', { name: 'הסכום' })).toHaveAttribute('aria-pressed', 'false');
    expect(await num(fig, 'supR')).toBeCloseTo(3 ** -5 / 2, 8);
  });

  test('a Step sets N and ticks nothing', async ({ page }) => {
    const fig = await open(page, 'cos3', true);
    await page.locator('.step[data-fig="fig-dev-ss-cos3"]').first().evaluate((el) => (el as HTMLElement).click());
    await expect.poll(() => num(fig, 'N')).toBe(6);
    expect(await num(fig, 'supR')).toBeLessThan(0.001);
    expect(await tasks(page)).toEqual([]);
  });

  test('every figure draws, and nothing widens the page at 390 px', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/dev/figures-ch5a/');
    for (const key of KEYS) {
      const canvas = page.locator(`#fig-dev-ss-${key} canvas`);
      await canvas.scrollIntoViewIfNeeded();
      await hydrated(canvas);
      await expect.poll(() => inked(canvas), { message: key }).toBeGreaterThan(50);
    }
    const { sw, cw } = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
    expect(sw).toBeLessThanOrEqual(cw);
  });
});
