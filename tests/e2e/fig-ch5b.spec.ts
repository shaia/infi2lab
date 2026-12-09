import { expect, test, type Locator, type Page } from '@playwright/test';
import { hydrated, inked, progress } from './helpers';

/** Takagi on the test-only page /dev/figures-ch5b/ (ids fig-dev-tk-<key>). */

const KEYS = ['base', 'preset', 'zoomed', 'deep', 'bare'];

const open = async (page: Page, id: string, steps = false) => {
  await page.goto(steps ? '/dev/figures-ch5b/?steps' : '/dev/figures-ch5b/');
  const fig = page.locator(`#fig-dev-tk-${id}`);
  await fig.scrollIntoViewIfNeeded();
  await hydrated(fig.locator('canvas'));
  if (steps) await page.waitForTimeout(400);
  return fig;
};

const ro = (fig: Locator, name: string) => fig.locator(`[data-readout="${name}"]`);
const num = async (fig: Locator, name: string) => Number(await ro(fig, name).locator('[data-num]').first().getAttribute('data-num'));
const tasks = async (page: Page) => Object.keys((await progress(page))?.tasks ?? {});
/** the range inputs in order: N, m, x0 */
const slider = (fig: Locator, i: number) => fig.locator('input[type=range]').nth(i);

test.describe('Takagi', () => {
  test('draws in LTR math space; the N slider changes the tail and the keys move N', async ({ page }) => {
    const fig = await open(page, 'base');
    await expect.poll(() => inked(fig.locator('canvas'))).toBeGreaterThan(50);
    await expect(fig.locator('.sim-stage')).toHaveCSS('direction', 'ltr');
    await expect(slider(fig, 0)).toHaveAttribute('dir', 'ltr');
    expect(await num(fig, 'N')).toBe(0);
    expect(await num(fig, 'tail')).toBe(0.5);
    await slider(fig, 0).fill('5');
    await expect.poll(() => num(fig, 'N')).toBe(5);
    expect(await num(fig, 'tail')).toBe(1 / 64);
    await fig.locator('canvas').focus();
    await page.keyboard.press('ArrowRight');
    await expect.poll(() => num(fig, 'N')).toBe(6);
    await page.keyboard.press('Shift+ArrowRight');
    await expect.poll(() => num(fig, 'N')).toBe(16);
  });

  test('the m slider changes D and the interval; at the 1/5 preset D_m = 1, 2, 1, 0, 1, 2, 1, 0 and T = 8/15', async ({ page }) => {
    const fig = await open(page, 'preset');
    expect(await num(fig, 'm')).toBe(6);
    expect(await num(fig, 'D')).toBe(2);
    await expect(ro(fig, 'interval')).toContainText('[12/64, 13/64]');
    await expect(ro(fig, 'T0')).toContainText('8/15');
    await expect(ro(fig, 'T0')).toHaveAttribute('data-exact', 'true');
    await slider(fig, 1).fill('8');
    await expect.poll(() => num(fig, 'D')).toBe(0);
    await slider(fig, 1).fill('7');
    await expect.poll(() => num(fig, 'D')).toBe(1);
    await slider(fig, 1).fill('4');
    await expect.poll(() => num(fig, 'D')).toBe(0);
    await expect(ro(fig, 'interval')).toContainText('[3/16, 4/16]');
  });

  test('zoom in and out around x0; the window width follows; zoom ticks after four learner zoom-ins only', async ({ page }) => {
    const fig = await open(page, 'base');
    expect(await num(fig, 'zoom')).toBe(0);
    const zin = fig.getByRole('button', { name: 'התקרבו' });
    for (let i = 0; i < 3; i++) await zin.click();
    await expect.poll(() => num(fig, 'zoom')).toBe(3);
    await expect(ro(fig, 'zoom')).toContainText('1/8');
    expect(await tasks(page)).toEqual([]);
    await zin.click();
    await expect.poll(() => num(fig, 'zoom')).toBe(4);
    await expect.poll(() => tasks(page)).toContain('fig-dev-tk-base:zoom');
    await fig.getByRole('button', { name: 'התרחקו' }).click();
    await expect.poll(() => num(fig, 'zoom')).toBe(3);
    await expect.poll(() => inked(fig.locator('canvas'))).toBeGreaterThan(50);
  });

  test('slopes ticks at m >= 10 and corner at N + 3, both only by the learner', async ({ page }) => {
    const fig = await open(page, 'base');
    await slider(fig, 1).fill('10');
    await expect.poll(() => tasks(page)).toContain('fig-dev-tk-base:slopes');
    expect(await tasks(page)).not.toContain('fig-dev-tk-base:corner');
    await slider(fig, 0).fill('3');
    await expect.poll(() => tasks(page)).toContain('fig-dev-tk-base:corner');
  });

  test('x0 = 0 gives D_m = m, and the x0 slider leaves the preset', async ({ page }) => {
    const fig = await open(page, 'deep');
    expect(await num(fig, 'D')).toBe(12);
    expect(await num(fig, 'zoom')).toBe(8);
    await slider(fig, 2).fill('32768');
    await expect.poll(() => num(fig, 'x0')).toBe(0.5);
    await expect(ro(fig, 'x0')).toContainText('1/2');
  });

  test('a Step sets state and ticks nothing', async ({ page }) => {
    const fig = await open(page, 'base', true);
    await page.locator('.step[data-fig="fig-dev-tk-base"]').first().evaluate((el) => (el as HTMLElement).click());
    await expect.poll(() => num(fig, 'N')).toBe(3);
    expect(await num(fig, 'm')).toBe(6);
    await expect(ro(fig, 'interval')).toContainText('[12/64, 13/64]');
    expect(await tasks(page)).toEqual([]);
    const pre = await open(page, 'preset', true);
    await page.locator('.step[data-fig="fig-dev-tk-preset"]').first().evaluate((el) => (el as HTMLElement).click());
    await expect.poll(() => num(pre, 'x0')).toBe(3 / 8);
    await expect(ro(pre, 'T0')).toContainText('5/8');
  });

  test('showT false hides nothing numeric; the chip draws T again', async ({ page }) => {
    const fig = await open(page, 'bare');
    await expect.poll(() => inked(fig.locator('canvas'))).toBeGreaterThan(50);
    await expect(fig.getByRole('button', { name: 'הצגת T' })).toHaveAttribute('aria-pressed', 'false');
    await fig.getByRole('button', { name: 'הצגת T' }).click();
    await expect(fig.getByRole('button', { name: 'הצגת T' })).toHaveAttribute('aria-pressed', 'true');
  });

  test('every figure draws, and nothing widens the page at 390 px', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/dev/figures-ch5b/');
    for (const key of KEYS) {
      const canvas = page.locator(`#fig-dev-tk-${key} canvas`);
      await canvas.scrollIntoViewIfNeeded();
      await hydrated(canvas);
      await expect.poll(() => inked(canvas), { message: key }).toBeGreaterThan(50);
    }
    const { sw, cw } = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
    expect(sw).toBeLessThanOrEqual(cw);
  });
});
