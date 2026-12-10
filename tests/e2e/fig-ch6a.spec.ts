import { expect, test, type Locator, type Page } from '@playwright/test';
import { hydrated, inked, progress } from './helpers';

/** PowerSeriesDisk on the test-only page /dev/figures-ch6a/ (ids fig-dev-ps-<key>). */

const KEYS = [
  'r-two-rates', 'r-squares', 'r-log-coef', 'r-alt-log', 'r-p32', 'r-geom', 'r-fact', 'r-inv-fact', 'r-central', 'r-terms', 'r-compare', 'r-terms-fact',
  'u-log', 'u-log-d', 'u-arctan', 'u-log-coef', 'a-log', 'a-arctan', 'a-alt-n1', 'a-pm', 'a-period3',
];

const open = async (page: Page, id: string, steps = false) => {
  await page.goto(steps ? '/dev/figures-ch6a/?steps' : '/dev/figures-ch6a/');
  const fig = page.locator(`#fig-dev-ps-${id}`);
  await fig.scrollIntoViewIfNeeded();
  await hydrated(fig.locator('canvas'));
  if (steps) await page.waitForTimeout(400);
  return fig;
};

const ro = (fig: Locator, name: string) => fig.locator(`[data-readout="${name}"]`);
const num = async (fig: Locator, name: string) => Number(await ro(fig, name).locator('[data-num]').first().getAttribute('data-num'));
const tasks = async (page: Page) => Object.keys((await progress(page))?.tasks ?? {});
/** the range inputs of a figure: the logarithmic N slider is the first, then x (radius, abel) or r (uniform) */
const slider = (fig: Locator, k: number) => fig.locator('input[type=range]').nth(k);
/** N slider position v gives N = round(10^(v/100)) */
const setN = (fig: Locator, v: number) => slider(fig, 0).fill(String(v));

test.describe('PowerSeriesDisk', () => {
  test('radius: draws in LTR math space, shows the exact L and R of two-rates, and the root at N = 10 is 2.38709', async ({ page }) => {
    const fig = await open(page, 'r-two-rates');
    await expect.poll(() => inked(fig.locator('canvas'))).toBeGreaterThan(50);
    await expect(fig.locator('.sim-stage')).toHaveCSS('direction', 'ltr');
    await expect(slider(fig, 0)).toHaveAttribute('dir', 'ltr');
    expect(await num(fig, 'N')).toBe(10);
    expect(await num(fig, 'L')).toBe(3);
    expect(await num(fig, 'R')).toBeCloseTo(1 / 3, 12);
    expect(await num(fig, 'root')).toBeCloseTo(2.38709, 4);
    await setN(fig, 200);
    await expect.poll(() => num(fig, 'N')).toBe(100);
    await expect.poll(() => num(fig, 'root')).toBeCloseTo(2.86498, 4);
  });

  test('the arrow keys move N by 1 and by 10 with Shift', async ({ page }) => {
    const fig = await open(page, 'r-two-rates');
    await fig.locator('canvas').focus();
    await page.keyboard.press('ArrowRight');
    await expect.poll(() => num(fig, 'N')).toBe(11);
    await page.keyboard.press('Shift+ArrowRight');
    await expect.poll(() => num(fig, 'N')).toBe(21);
    await page.keyboard.press('ArrowLeft');
    await expect.poll(() => num(fig, 'N')).toBe(20);
  });

  test('radius: the x slider moves dist and where; beyond ticks only after the learner is outside with N >= 100', async ({ page }) => {
    const fig = await open(page, 'r-two-rates');
    expect(await num(fig, 'dist')).toBeCloseTo(0.15, 6);
    await expect(ro(fig, 'where')).toHaveAttribute('data-where', 'in');
    await slider(fig, 1).fill('0.5');
    await expect.poll(() => num(fig, 'dist')).toBeCloseTo(0.5, 6);
    await expect(ro(fig, 'where')).toHaveAttribute('data-where', 'out');
    expect(await tasks(page)).not.toContain('fig-dev-ps-r-two-rates:beyond');
    await setN(fig, 200);
    await expect.poll(() => tasks(page)).toContain('fig-dev-ps-r-two-rates:beyond');
    const term = await ro(fig, 'term').locator('[data-num]').first().getAttribute('data-num');
    expect(Number(term)).toBeGreaterThan(1e10);
  });

  test('radius: the endpoint buttons put x exactly on x0 ± R, "בקצה", and the ends task needs both', async ({ page }) => {
    const fig = await open(page, 'r-log-coef');
    await fig.getByRole('button', { name: 'x בקצה הימני' }).click();
    await expect(ro(fig, 'where')).toHaveAttribute('data-where', 'edge');
    expect(await num(fig, 'dist')).toBe(1);
    expect(await tasks(page)).not.toContain('fig-dev-ps-r-log-coef:ends');
    await fig.getByRole('button', { name: 'x בקצה השמאלי' }).click();
    await expect.poll(() => tasks(page)).toContain('fig-dev-ps-r-log-coef:ends');
  });

  test('radius: squares has gaps (root 0 at N = 63, 2^(1/8) at 64) and limsup ticks at N >= 64', async ({ page }) => {
    const fig = await open(page, 'r-squares');
    expect(await num(fig, 'L')).toBe(1);
    await setN(fig, 180);
    await expect.poll(() => num(fig, 'N')).toBe(63);
    expect(await num(fig, 'root')).toBe(0);
    expect(await tasks(page)).not.toContain('fig-dev-ps-r-squares:limsup');
    await fig.locator('canvas').focus();
    await page.keyboard.press('ArrowRight');
    await expect.poll(() => num(fig, 'N')).toBe(64);
    expect(await num(fig, 'root')).toBeCloseTo(2 ** (1 / 8), 4);
    await expect.poll(() => tasks(page)).toContain('fig-dev-ps-r-squares:limsup');
  });

  test('radius: fact has R = 0 and L = ∞; inv-fact R = ∞; the terms view of fact draws', async ({ page }) => {
    const fig = await open(page, 'r-fact');
    expect(await num(fig, 'R')).toBe(0);
    expect(await num(fig, 'L')).toBe(Infinity);
    await expect(ro(fig, 'where')).toHaveAttribute('data-where', 'out');
    const inv = await open(page, 'r-inv-fact');
    expect(await num(inv, 'R')).toBe(Infinity);
    await expect(ro(inv, 'where')).toHaveAttribute('data-where', 'in');
    const t = await open(page, 'r-terms-fact');
    await expect.poll(() => inked(t.locator('canvas'))).toBeGreaterThan(50);
  });

  test('uniform: mTail of log at r = 0.9 is 0.00995501 at N = 30, needN = 30, and m-tail ticks when the learner gets there', async ({ page }) => {
    const fig = await open(page, 'u-log');
    expect(await num(fig, 'needN')).toBe(30);
    expect(await num(fig, 'r')).toBeCloseTo(0.9, 9);
    await setN(fig, 148);
    await expect.poll(() => num(fig, 'N')).toBe(30);
    expect(await num(fig, 'mTail')).toBeCloseTo(0.00995501, 7);
    await expect(ro(fig, 'mTail')).toHaveAttribute('data-exact', 'true');
    await expect.poll(() => tasks(page)).toContain('fig-dev-ps-u-log:m-tail');
    await slider(fig, 1).fill('0.995');
    await expect.poll(() => tasks(page)).toContain('fig-dev-ps-u-log:edge');
  });

  test('uniform: derivative on, r = 0.9: mTailDeriv 0.00955005 at N = 66, and derived ticks there', async ({ page }) => {
    const fig = await open(page, 'u-log-d');
    expect(await num(fig, 'needN')).toBe(66);
    await setN(fig, 182);
    await expect.poll(() => num(fig, 'N')).toBe(66);
    expect(await num(fig, 'mTail')).toBeCloseTo(0.00955005, 7);
    await expect.poll(() => tasks(page)).toContain('fig-dev-ps-u-log-d:derived');
  });

  test('abel: log at x = 0.99 has gap 0.00501254 and Leibniz 1/101 at N = 100; both tasks tick', async ({ page }) => {
    const fig = await open(page, 'a-log');
    expect(await num(fig, 'fx')).toBeCloseTo(Math.log(1.9), 6);
    await slider(fig, 1).fill('0.99');
    await expect.poll(() => num(fig, 'gap')).toBeCloseTo(0.00501254, 7);
    await expect.poll(() => tasks(page)).toContain('fig-dev-ps-a-log:approach');
    await setN(fig, 200);
    await expect.poll(() => num(fig, 'N')).toBe(100);
    expect(await num(fig, 'leibniz')).toBeCloseTo(1 / 101, 9);
    await expect.poll(() => tasks(page)).toContain('fig-dev-ps-a-log:uniform-01');
    await expect(ro(fig, 'endValue')).toHaveAttribute('data-converges', 'true');
  });

  test('abel: alt-n1 diverges at 1 with limit 1/4; f(0.99) = 0.252519; converse ticks at x >= 0.99 and N >= 20', async ({ page }) => {
    const fig = await open(page, 'a-alt-n1');
    await expect(ro(fig, 'endValue')).toHaveAttribute('data-converges', 'false');
    await expect(ro(fig, 'endValue')).toHaveAttribute('data-limit', '0.25');
    await slider(fig, 1).fill('0.99');
    await expect.poll(() => num(fig, 'fx')).toBeCloseTo(0.252519, 6);
    expect(await tasks(page)).not.toContain('fig-dev-ps-a-alt-n1:converse');
    await setN(fig, 130);
    await expect.poll(() => num(fig, 'N')).toBe(20);
    await expect.poll(() => tasks(page)).toContain('fig-dev-ps-a-alt-n1:converse');
    expect(await num(fig, 'SN1')).toBe(11);
  });

  test('a Step sets N and x and ticks nothing', async ({ page }) => {
    const fig = await open(page, 'r-two-rates', true);
    await page.locator('.step[data-fig="fig-dev-ps-r-two-rates"]').first().evaluate((el) => (el as HTMLElement).click());
    await expect.poll(() => num(fig, 'N')).toBe(100);
    expect(await num(fig, 'x')).toBe(0.5);
    expect(await tasks(page)).toEqual([]);
  });

  test('every figure draws, and nothing widens the page at 390 px', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/dev/figures-ch6a/');
    for (const key of KEYS) {
      const canvas = page.locator(`#fig-dev-ps-${key} canvas`);
      await canvas.scrollIntoViewIfNeeded();
      await hydrated(canvas);
      await expect.poll(() => inked(canvas), { message: key }).toBeGreaterThan(50);
    }
    const { sw, cw } = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
    expect(sw).toBeLessThanOrEqual(cw);
  });
});
