import { expect, test, type Locator, type Page } from '@playwright/test';
import { hydrated, inked, progress } from './helpers';

/** IntegralTest on the test-only page /dev/figures-ch3b/ (ids fig-dev-it-<preset> and fig-dev-it-tail). */

const open = async (page: Page, id: string, steps = false) => {
  await page.goto(steps ? '/dev/figures-ch3b/?steps' : '/dev/figures-ch3b/');
  const fig = page.locator(`#${id}`);
  await fig.scrollIntoViewIfNeeded();
  await hydrated(fig.locator('canvas'));
  if (steps) await page.waitForTimeout(400);
  return fig;
};

const num = async (fig: Locator, name: string, attr = 'data-num') =>
  Number(await fig.locator(`[data-readout="${name}"] [${attr}]`).first().getAttribute(attr));
const tasks = async (page: Page) => Object.keys((await progress(page))?.tasks ?? {});
/** the logarithmic slider: position v gives N = round(10^(v/100)) */
const setPos = (fig: Locator, v: number) => fig.locator('input[type=range]').fill(String(v));

test.describe('IntegralTest', () => {
  test('draws in LTR math space with an LTR logarithmic slider; the sandwich holds in the read-outs', async ({ page }) => {
    const fig = await open(page, 'fig-dev-it-p2');
    await expect.poll(() => inked(fig.locator('canvas'))).toBeGreaterThan(50);
    await expect(fig.locator('.sim-stage')).toHaveCSS('direction', 'ltr');
    await expect(fig.locator('input[type=range]')).toHaveAttribute('dir', 'ltr');
    expect(await num(fig, 'N')).toBe(5);
    const s = await num(fig, 'S');
    expect(s).toBeCloseTo(1 + 1 / 4 + 1 / 9 + 1 / 16 + 1 / 25, 5);
    expect(await num(fig, 'lower')).toBeLessThanOrEqual(s);
    expect(await num(fig, 'upper')).toBeGreaterThanOrEqual(s);
    await setPos(fig, 200);
    await expect.poll(() => num(fig, 'N')).toBe(100);
    expect(await num(fig, 'S')).toBeGreaterThan(s);
  });

  test('p2: N = 1000 reads "1/1001 < R_N < 1/1000" and ticks tail-1000; stairs ticks after three values', async ({ page }) => {
    const fig = await open(page, 'fig-dev-it-p2');
    await expect(fig.locator('[data-readout="tail"]')).toContainText('1/6 < R_N < 1/5');
    await setPos(fig, 100);
    await setPos(fig, 200);
    expect(await tasks(page)).not.toContain('fig-dev-it-p2:tail-1000');
    await setPos(fig, 300);
    await expect(fig.locator('[data-readout="N"] [data-value]')).toHaveText('1000');
    await expect(fig.locator('[data-readout="tail"]')).toContainText('1/1001 < R_N < 1/1000');
    await expect.poll(() => tasks(page)).toContain('fig-dev-it-p2:tail-1000');
    await expect.poll(() => tasks(page)).toContain('fig-dev-it-p2:stairs');
  });

  test('the arrow keys move N, and the tail mode shows the read-out of a convergent preset', async ({ page }) => {
    const fig = await open(page, 'fig-dev-it-tail');
    await expect.poll(() => inked(fig.locator('canvas'))).toBeGreaterThan(50);
    await expect(fig.locator('[data-readout="tail"]')).toContainText('1/21 < R_N < 1/20');
    await fig.locator('canvas').focus();
    await page.keyboard.press('ArrowRight');
    await expect.poll(() => num(fig, 'N')).toBe(21);
    await page.keyboard.press('Shift+ArrowLeft');
    await expect.poll(() => num(fig, 'N')).toBe(11);
  });

  test('harmonic: the d panel is on, the note says it diverges, and euler ticks at N = 100', async ({ page }) => {
    const fig = await open(page, 'fig-dev-it-harmonic');
    await expect.poll(() => inked(fig.locator('canvas'))).toBeGreaterThan(50);
    await expect(fig.locator('[data-readout="tail"]')).toHaveCount(0);
    await expect(fig.locator('[data-readout="note"]')).toContainText('הטור מתבדר');
    await expect(fig.locator('[data-readout="d"]')).toBeVisible();
    await setPos(fig, 200);
    await expect.poll(() => num(fig, 'd')).toBeLessThan(0.5772156649015329 + 0.005);
    await expect.poll(() => tasks(page)).toContain('fig-dev-it-harmonic:euler');
  });

  test('abssin: the note says f is not decreasing, there is no upper bound, and no-monotone ticks at N >= 10', async ({ page }) => {
    const fig = await open(page, 'fig-dev-it-abssin');
    await expect.poll(() => inked(fig.locator('canvas'))).toBeGreaterThan(50);
    await expect(fig.locator('[data-readout="note"]')).toContainText('f אינה יורדת: ההשוואה של מבחן האינטגרל אינה חלה');
    await expect(fig.locator('[data-readout="upper"]')).toHaveCount(0);
    expect(await num(fig, 'S')).toBe(0);
    await setPos(fig, 100);
    await expect.poll(() => num(fig, 'lower')).toBeCloseTo((2 * 10) / Math.PI, 5);
    await expect.poll(() => tasks(page)).toContain('fig-dev-it-abssin:no-monotone');
  });

  test('N = 10^6: the columns are cut at 40 and the read-outs still answer', async ({ page }) => {
    const fig = await open(page, 'fig-dev-it-harmonic');
    await setPos(fig, 600);
    await expect.poll(() => num(fig, 'N')).toBe(1_000_000);
    expect(await num(fig, 'S')).toBeGreaterThan(14);
    expect(Math.abs((await num(fig, 'd')) - 0.5772156649015329)).toBeLessThan(1e-5);
  });

  test('a Step sets N and ticks nothing', async ({ page }) => {
    const fig = await open(page, 'fig-dev-it-p2', true);
    await page.locator('.step[data-fig="fig-dev-it-p2"]').nth(1).evaluate((el) => (el as HTMLElement).click());
    await expect.poll(() => num(fig, 'N')).toBe(1000);
    await expect(fig.locator('[data-readout="tail"]')).toContainText('1/1001 < R_N < 1/1000');
    expect(await tasks(page)).toEqual([]);
  });

  test('every preset draws, and nothing widens the page at 390 px', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/dev/figures-ch3b/');
    for (const id of ['p2', 'harmonic', 'p32', 'nlog2', 'nlogn', 'abssin', 'tail']) {
      const canvas = page.locator(`#fig-dev-it-${id} canvas`);
      await canvas.scrollIntoViewIfNeeded();
      await hydrated(canvas);
      await expect.poll(() => inked(canvas), { message: id }).toBeGreaterThan(50);
    }
    const { sw, cw } = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
    expect(sw).toBeLessThanOrEqual(cw);
  });
});
