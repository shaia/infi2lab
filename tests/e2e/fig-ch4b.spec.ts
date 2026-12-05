import { expect, test, type Locator, type Page } from '@playwright/test';
import { hydrated, inked, progress } from './helpers';

/** UniformBand on the test-only page /dev/figures-ch4b/ (ids fig-dev-ub-<key>). */

const KEYS = [
  'xn', 'xn-a95', 'gauss', 'sqrt-shift', 'step', 'step-a', 'atan', 'atan-a', 'tent', 'open-end', 'tilt', 'nsin', 'abs-power', 'nolimit',
  'dini-tilt', 'dini-nsin', 'dini-open-end', 'dini-tent', 'dini-xn',
];

const open = async (page: Page, id: string, steps = false) => {
  await page.goto(steps ? '/dev/figures-ch4b/?steps' : '/dev/figures-ch4b/');
  const fig = page.locator(`#fig-dev-ub-${id}`);
  await fig.scrollIntoViewIfNeeded();
  await hydrated(fig.locator('canvas'));
  if (steps) await page.waitForTimeout(400);
  return fig;
};

const ro = (fig: Locator, name: string) => fig.locator(`[data-readout="${name}"]`);
const num = async (fig: Locator, name: string) => Number(await ro(fig, name).locator('[data-num]').first().getAttribute('data-num'));
const tasks = async (page: Page) => Object.keys((await progress(page))?.tasks ?? {});
/** the logarithmic n slider (the first range input): position v gives n = round(10^(v/100)) */
const setN = (fig: Locator, v: number) => fig.locator('input[type=range]').first().fill(String(v));

test.describe('UniformBand', () => {
  test('band mode draws in LTR math space; the n slider changes d and N, which match the closed forms', async ({ page }) => {
    const fig = await open(page, 'gauss');
    await expect.poll(() => inked(fig.locator('canvas'))).toBeGreaterThan(50);
    await expect(fig.locator('.sim-stage')).toHaveCSS('direction', 'ltr');
    await expect(fig.locator('input[type=range]').first()).toHaveAttribute('dir', 'ltr');
    expect(await num(fig, 'n')).toBe(5);
    expect(await num(fig, 'd')).toBeCloseTo(Math.exp(-0.5) / Math.sqrt(10), 6);
    expect(await num(fig, 'N')).toBe(73);
    await expect(ro(fig, 'inside')).toHaveAttribute('data-inside', 'false');
    await setN(fig, 200);
    await expect.poll(() => num(fig, 'n')).toBe(100);
    await expect.poll(() => num(fig, 'd')).toBeCloseTo(Math.exp(-0.5) / Math.sqrt(200), 6);
    await expect(ro(fig, 'inside')).toHaveAttribute('data-inside', 'true');
  });

  test('the arrow keys move n by 1 and by 10 with Shift', async ({ page }) => {
    const fig = await open(page, 'gauss');
    await fig.locator('canvas').focus();
    await page.keyboard.press('ArrowRight');
    await expect.poll(() => num(fig, 'n')).toBe(6);
    await page.keyboard.press('Shift+ArrowRight');
    await expect.poll(() => num(fig, 'n')).toBe(16);
    await page.keyboard.press('ArrowLeft');
    await expect.poll(() => num(fig, 'n')).toBe(15);
  });

  test('xn on [0, 1): d = 1 is not attained, and the escape task ticks at n >= 100 only after the learner moves', async ({ page }) => {
    const fig = await open(page, 'xn');
    await expect(ro(fig, 'd')).toHaveAttribute('data-attained', 'false');
    expect(await num(fig, 'd')).toBe(1);
    await expect(ro(fig, 'N')).toContainText('אין');
    await setN(fig, 150);
    await expect.poll(() => num(fig, 'n')).toBe(32);
    expect(await tasks(page)).not.toContain('fig-dev-ub-xn:escape');
    await setN(fig, 200);
    await expect.poll(() => num(fig, 'n')).toBe(100);
    await expect.poll(() => tasks(page)).toContain('fig-dev-ub-xn:escape');
  });

  test('xn at a = 0.95: d = 0.95^n, N = 89 at eps 0.01, the moving point leaves the domain, shrink ticks at n = 90', async ({ page }) => {
    const fig = await open(page, 'xn-a95');
    expect(await num(fig, 'N')).toBe(89);
    expect(await num(fig, 'a')).toBe(0.95);
    expect(await num(fig, 'd')).toBeCloseTo(0.95 ** 5, 8);
    expect(await num(fig, 'gap')).toBeCloseTo(0.5, 5);
    await fig.locator('canvas').focus();
    await page.keyboard.press('Shift+ArrowRight');
    await page.keyboard.press('Shift+ArrowRight');
    await page.keyboard.press('Shift+ArrowRight');
    await page.keyboard.press('Shift+ArrowRight');
    await page.keyboard.press('Shift+ArrowRight');
    await page.keyboard.press('Shift+ArrowRight');
    await page.keyboard.press('Shift+ArrowRight');
    await page.keyboard.press('Shift+ArrowRight');
    await page.keyboard.press('Shift+ArrowRight');
    await expect.poll(() => num(fig, 'n')).toBe(95);
    expect(await num(fig, 'd')).toBeLessThan(0.01);
    await expect.poll(() => tasks(page)).toContain('fig-dev-ub-xn-a95:shrink');
    await expect.poll(() => tasks(page)).toContain('fig-dev-ub-xn-a95:moving');
    await expect(ro(fig, 'gap')).toContainText('מחוץ לתחום');
  });

  test('dini mode: tilt at eps 0.02 has an empty bad set exactly from n = 18; the task ticks, "ריקה" is shown', async ({ page }) => {
    const fig = await open(page, 'dini-tilt');
    await expect.poll(() => inked(fig.locator('canvas'))).toBeGreaterThan(50);
    await expect(ro(fig, 'bad')).toHaveAttribute('data-empty', 'false');
    await expect(ro(fig, 'bad')).toHaveAttribute('data-exact', 'false');
    await fig.locator('canvas').focus();
    for (let i = 0; i < 7; i++) await page.keyboard.press('ArrowRight');
    await expect.poll(() => num(fig, 'n')).toBe(17);
    await expect(ro(fig, 'bad')).toHaveAttribute('data-empty', 'false');
    expect(await tasks(page)).not.toContain('fig-dev-ub-dini-tilt:dini-ok');
    await page.keyboard.press('ArrowRight');
    await expect.poll(() => num(fig, 'n')).toBe(18);
    await expect(ro(fig, 'bad')).toHaveAttribute('data-empty', 'true');
    await expect(ro(fig, 'bad')).toContainText('ריקה');
    await expect.poll(() => tasks(page)).toContain('fig-dev-ub-dini-tilt:dini-ok');
  });

  test('dini mode: the tent bad set is exact and one interval at n = 2 and eps 0.6; open-end is never empty', async ({ page }) => {
    const fig = await open(page, 'dini-tent');
    await expect(ro(fig, 'bad')).toHaveAttribute('data-exact', 'true');
    expect(await num(fig, 'bad')).toBe(1);
    const oe = await open(page, 'dini-open-end');
    await expect(ro(oe, 'bad')).toHaveAttribute('data-empty', 'false');
    await setN(oe, 300);
    await expect.poll(() => num(oe, 'n')).toBe(1000);
    await expect(ro(oe, 'bad')).toHaveAttribute('data-empty', 'false');
    await expect.poll(() => tasks(page)).toContain('fig-dev-ub-dini-open-end:dini-fail');
  });

  test('showLimit false hides the limit read-outs ("—")', async ({ page }) => {
    const fig = await open(page, 'nolimit');
    await expect.poll(() => inked(fig.locator('canvas'))).toBeGreaterThan(50);
    await expect(ro(fig, 'd').locator('[data-value]')).toHaveText('—');
    await expect(ro(fig, 'N').locator('[data-value]')).toHaveText('—');
  });

  test('a Step sets n and ticks nothing', async ({ page }) => {
    const fig = await open(page, 'gauss', true);
    await page.locator('.step[data-fig="fig-dev-ub-gauss"]').first().evaluate((el) => (el as HTMLElement).click());
    await expect.poll(() => num(fig, 'n')).toBe(74);
    await expect(ro(fig, 'inside')).toHaveAttribute('data-inside', 'true');
    expect(await tasks(page)).toEqual([]);
  });

  test('every figure draws, and nothing widens the page at 390 px', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/dev/figures-ch4b/');
    for (const key of KEYS) {
      const canvas = page.locator(`#fig-dev-ub-${key} canvas`);
      await canvas.scrollIntoViewIfNeeded();
      await hydrated(canvas);
      await expect.poll(() => inked(canvas), { message: key }).toBeGreaterThan(50);
    }
    const { sw, cw } = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
    expect(sw).toBeLessThanOrEqual(cw);
  });
});
