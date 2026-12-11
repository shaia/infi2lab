import { expect, test, type Locator, type Page } from '@playwright/test';
import { hydrated, inked, progress } from './helpers';

/** MeasureZero on the test-only page /dev/figures-ch8b/ (ids fig-dev-mz-<key>). */

const KEYS = ['rat', 'rat-big', 'cantor', 'mid', 'interval', 'riemann', 'jumps', 'xchi', 'cind'];

const open = async (page: Page, id: string, steps = false) => {
  await page.goto(steps ? '/dev/figures-ch8b/?steps' : '/dev/figures-ch8b/');
  const fig = page.locator(`#fig-dev-mz-${id}`);
  await fig.scrollIntoViewIfNeeded();
  await hydrated(fig.locator('canvas'));
  if (steps) await page.waitForTimeout(400);
  return fig;
};

const ro = (fig: Locator, name: string) => fig.locator(`[data-readout="${name}"]`);
const num = async (fig: Locator, name: string) => Number(await ro(fig, name).locator('[data-num]').first().getAttribute('data-num'));
const tasks = async (page: Page) => Object.keys((await progress(page))?.tasks ?? {});
/** the first range input: N (logarithmic: position v gives N = round(10^(v/100))), n (linear) or epsilon (position 0..600) */
const setFirst = (fig: Locator, v: number) => fig.locator('input[type=range]').first().fill(String(v));

test.describe('MeasureZero', () => {
  test('rationals: LTR canvas; the N slider changes total, which is eps(1 - 2^-N)/2', async ({ page }) => {
    const fig = await open(page, 'rat');
    await expect.poll(() => inked(fig.locator('canvas'))).toBeGreaterThan(50);
    await expect(fig.locator('.sim-stage')).toHaveCSS('direction', 'ltr');
    await expect(fig.locator('input[type=range]').first()).toHaveAttribute('dir', 'ltr');
    expect(await num(fig, 'N')).toBe(8);
    expect(await num(fig, 'total')).toBeCloseTo(255 / 1024, 9);
    await expect(ro(fig, 'under')).toHaveAttribute('data-under', 'true');
    await setFirst(fig, 100);
    await expect.poll(() => num(fig, 'N')).toBe(10);
    await expect.poll(() => num(fig, 'total')).toBeCloseTo((0.5 * (1 - 2 ** -10)) / 2, 9);
  });

  test('the arrow keys move N by 1 and by 10 with Shift', async ({ page }) => {
    const fig = await open(page, 'rat');
    await fig.locator('canvas').focus();
    await page.keyboard.press('ArrowRight');
    await expect.poll(() => num(fig, 'N')).toBe(9);
    await page.keyboard.press('Shift+ArrowRight');
    await expect.poll(() => num(fig, 'N')).toBe(19);
    await page.keyboard.press('ArrowLeft');
    await expect.poll(() => num(fig, 'N')).toBe(18);
  });

  test('cantor with eps 0.1: (2/3)^n at n = 2 is 4/9, and the task ticks only when the learner reaches n = 6', async ({ page }) => {
    const fig = await open(page, 'cantor');
    expect(await num(fig, 'n')).toBe(2);
    expect(await num(fig, 'pieces')).toBe(4);
    expect(await num(fig, 'total')).toBeCloseTo(4 / 9, 9);
    await fig.locator('canvas').focus();
    for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowRight');
    await expect.poll(() => num(fig, 'n')).toBe(5);
    await expect(ro(fig, 'under')).toHaveAttribute('data-under', 'false');
    expect(await tasks(page)).not.toContain('fig-dev-mz-cantor:cantor-under-eps');
    await page.keyboard.press('ArrowRight');
    await expect.poll(() => num(fig, 'n')).toBe(6);
    expect(await num(fig, 'total')).toBeCloseTo(64 / 729, 9);
    await expect(ro(fig, 'under')).toHaveAttribute('data-under', 'true');
    await expect.poll(() => tasks(page)).toContain('fig-dev-mz-cantor:cantor-under-eps');
  });

  test('middle-half at n = 10 has 1024 intervals and total 1/1024', async ({ page }) => {
    const fig = await open(page, 'mid');
    await expect.poll(() => inked(fig.locator('canvas'))).toBeGreaterThan(50);
    expect(await num(fig, 'pieces')).toBe(1024);
    expect(await num(fig, 'total')).toBeCloseTo(1 / 1024, 9);
  });

  test('interval: the uncovered part is 1 - eps, and no total below 1 covers', async ({ page }) => {
    const fig = await open(page, 'interval');
    expect(await num(fig, 'uncovered')).toBeCloseTo(0.5, 9);
    await expect(ro(fig, 'under')).toHaveAttribute('data-under', 'true');
  });

  test("riemann: |D_eps| = 11 at eps = 1/5; the task ticks when the learner's eps is in (1/6, 1/5], not before", async ({ page }) => {
    const fig = await open(page, 'riemann');
    expect(await num(fig, 'd-eps-count')).toBe(11);
    expect(await num(fig, 'Q')).toBe(5);
    expect(await tasks(page)).toEqual([]);
    await setFirst(fig, 300);
    await expect.poll(() => num(fig, 'Q')).toBe(31);
    expect(await tasks(page)).not.toContain('fig-dev-mz-riemann:count-d-eps');
    await setFirst(fig, 451);
    await expect.poll(() => num(fig, 'd-eps-count')).toBe(11);
    await expect.poll(() => tasks(page)).toContain('fig-dev-mz-riemann:count-d-eps');
  });

  test('jumps counts 2 jumps >= 0.2; xchi reports one interval; cantor-ind reports 2^n intervals', async ({ page }) => {
    const jumps = await open(page, 'jumps');
    expect(await num(jumps, 'd-eps-count')).toBe(2);
    const xchi = page.locator('#fig-dev-mz-xchi');
    await xchi.scrollIntoViewIfNeeded();
    await hydrated(xchi.locator('canvas'));
    expect(await num(xchi, 'd-eps-count')).toBe(1);
    expect(await num(xchi, 'd-eps-length')).toBeCloseTo(0.8, 9);
    const cind = page.locator('#fig-dev-mz-cind');
    await cind.scrollIntoViewIfNeeded();
    await hydrated(cind.locator('canvas'));
    expect(await num(cind, 'd-eps-count')).toBe(8);
  });

  test('a Step sets n and ticks nothing', async ({ page }) => {
    const fig = await open(page, 'cantor', true);
    await page.locator('.step[data-fig="fig-dev-mz-cantor"]').first().evaluate((el) => (el as HTMLElement).click());
    await expect.poll(() => num(fig, 'n')).toBe(6);
    await expect(ro(fig, 'under')).toHaveAttribute('data-under', 'true');
    expect(await tasks(page)).toEqual([]);
  });

  test('every figure draws, and nothing widens the page at 390 px', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/dev/figures-ch8b/');
    for (const key of KEYS) {
      const canvas = page.locator(`#fig-dev-mz-${key} canvas`);
      await canvas.scrollIntoViewIfNeeded();
      await hydrated(canvas);
      await expect.poll(() => inked(canvas), { message: key }).toBeGreaterThan(50);
    }
    const { sw, cw } = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
    expect(sw).toBeLessThanOrEqual(cw);
  });
});
