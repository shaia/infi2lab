import { expect, test, type Locator, type Page } from '@playwright/test';
import { hydrated, inked, progress } from './helpers';

/** Bernstein on the test-only page /dev/figures-ch8c/ (ids fig-dev-bn-<key>). */

const KEYS = ['abs', 'square', 'exp', 'sin', 'sqrt', 'sqrtabs', 'step'];

const open = async (page: Page, id: string, steps = false) => {
  await page.goto(steps ? '/dev/figures-ch8c/?steps' : '/dev/figures-ch8c/');
  const fig = page.locator(`#fig-dev-bn-${id}`);
  await fig.scrollIntoViewIfNeeded();
  await hydrated(fig.locator('canvas'));
  if (steps) await page.waitForTimeout(400);
  return fig;
};

const ro = (fig: Locator, name: string) => fig.locator(`[data-readout="${name}"]`);
const num = async (fig: Locator, name: string) => Number(await ro(fig, name).locator('[data-num]').first().getAttribute('data-num'));
const tasks = async (page: Page) => Object.keys((await progress(page))?.tasks ?? {});
/** the logarithmic n slider (the first range input): position v gives n = round(10^(v/100)); the last position is 400 */
const setN = (fig: Locator, v: number) => fig.locator('input[type=range]').first().fill(String(v));

test.describe('Bernstein', () => {
  test('draws in LTR math space; at n = 4 the error at 1/2 is exactly 3/16 and equals the grid sup (numerical probe)', async ({ page }) => {
    const fig = await open(page, 'abs');
    await expect.poll(() => inked(fig.locator('canvas'))).toBeGreaterThan(50);
    await expect(fig.locator('.sim-stage')).toHaveCSS('direction', 'ltr');
    await expect(fig.locator('input[type=range]').first()).toHaveAttribute('dir', 'ltr');
    expect(await num(fig, 'n')).toBe(4);
    expect(await num(fig, 'err-x')).toBeCloseTo(3 / 16, 12);
    await expect(ro(fig, 'err-x')).toHaveAttribute('data-exact', 'true');
    await expect(ro(fig, 'err-x')).toHaveAttribute('data-frac', '3/16');
    expect(await num(fig, 'sup-err')).toBeCloseTo(3 / 16, 10);
    await expect(ro(fig, 'sup-err')).toHaveAttribute('data-exact', 'false');
    expect(await num(fig, 'lip-bound')).toBeCloseTo(1 / 4, 12);
  });

  test('the arrow keys move n by 1 and by 10 with Shift; the slider reaches 400', async ({ page }) => {
    const fig = await open(page, 'abs');
    await fig.locator('canvas').focus();
    await page.keyboard.press('ArrowRight');
    await expect.poll(() => num(fig, 'n')).toBe(5);
    await page.keyboard.press('Shift+ArrowRight');
    await expect.poll(() => num(fig, 'n')).toBe(15);
    await page.keyboard.press('ArrowLeft');
    await expect.poll(() => num(fig, 'n')).toBe(14);
    await setN(fig, 260);
    await expect.poll(() => num(fig, 'n')).toBe(400);
    expect(await num(fig, 'sup-err')).toBeCloseTo(0.0199346509818964638883674812873, 8);
  });

  test('abs-under ticks only when the learner reaches n = 16 (error 6435/65536 < 0.1), not at n = 15', async ({ page }) => {
    const fig = await open(page, 'abs');
    await fig.locator('canvas').focus();
    await page.keyboard.press('Shift+ArrowRight');
    await page.keyboard.press('ArrowRight');
    await expect.poll(() => num(fig, 'n')).toBe(15);
    expect(await tasks(page)).not.toContain('fig-dev-bn-abs:abs-under');
    await page.keyboard.press('ArrowRight');
    await expect.poll(() => num(fig, 'n')).toBe(16);
    await expect(ro(fig, 'err-x')).toHaveAttribute('data-frac', '6435/65536');
    await expect.poll(() => tasks(page)).toContain('fig-dev-bn-abs:abs-under');
  });

  test('lip-under ticks at n = 25 (L/(2 sqrt n) = 0.1 on abs), not at n = 24, and the sup read-out says where it is attained', async ({ page }) => {
    const fig = await open(page, 'abs');
    await fig.locator('canvas').focus();
    await page.keyboard.press('Shift+ArrowRight');
    await page.keyboard.press('Shift+ArrowRight');
    await expect.poll(() => num(fig, 'n')).toBe(24);
    expect(await tasks(page)).not.toContain('fig-dev-bn-abs:lip-under');
    await page.keyboard.press('ArrowRight');
    await expect.poll(() => num(fig, 'n')).toBe(25);
    await expect.poll(() => tasks(page)).toContain('fig-dev-bn-abs:lip-under');
    expect(Number(await ro(fig, 'sup-err').locator('[data-sup-at]').getAttribute('data-num'))).toBeCloseTo(0.5, 12);
  });

  test('sqrtabs: B_n f(1/2) is 0.2379 at n = 30 (probe, not exact) and has no lip-bound', async ({ page }) => {
    const fig = await open(page, 'sqrtabs');
    expect(await num(fig, 'n')).toBe(30);
    expect(await num(fig, 'bnf-x')).toBeCloseTo(0.2379, 3);
    await expect(ro(fig, 'err-x')).toHaveAttribute('data-exact', 'false');
    await expect(ro(fig, 'lip-bound')).toHaveCount(0);
  });

  test('the weights task ticks when x(1-x)/(n delta^2) < 0.05 (n = 400, delta = 0.15 gives 0.0278), the far mass stays below it', async ({ page }) => {
    const fig = await open(page, 'abs');
    expect(await num(fig, 'far-bound')).toBeCloseTo(0.25 / (4 * 0.0225), 9);
    expect(await num(fig, 'far-mass')).toBeLessThanOrEqual(await num(fig, 'far-bound'));
    expect(await tasks(page)).not.toContain('fig-dev-bn-abs:weights');
    await setN(fig, 260);
    await expect.poll(() => num(fig, 'n')).toBe(400);
    expect(await num(fig, 'far-bound')).toBeCloseTo(0.0277777777778, 9);
    await expect.poll(() => tasks(page)).toContain('fig-dev-bn-abs:weights');
  });

  test('square: the sup error is exact 1/(4n) and the error at x is x(1-x)/n', async ({ page }) => {
    const fig = await open(page, 'square');
    await expect(ro(fig, 'sup-err')).toHaveAttribute('data-exact', 'true');
    expect(await num(fig, 'sup-err')).toBeCloseTo(1 / 40, 12);
    await expect(ro(fig, 'err-x')).toHaveAttribute('data-exact', 'true');
    expect(await num(fig, 'err-x')).toBeCloseTo((0.3 * 0.7) / 10, 12);
  });

  test('step: the error at 1/2 stays above 0.4 (1 - 308333/524288 at n = 20) and the sup does not go to 0', async ({ page }) => {
    const fig = await open(page, 'step');
    await expect(ro(fig, 'err-x')).toHaveAttribute('data-frac', '215955/524288');
    await setN(fig, 260);
    await expect.poll(() => num(fig, 'n')).toBe(400);
    expect(await num(fig, 'err-x')).toBeGreaterThan(0.4);
    expect(await num(fig, 'sup-err')).toBeGreaterThan(0.4);
  });

  test('a preset chip switches the function and a Step sets n and ticks nothing', async ({ page }) => {
    const fig = await open(page, 'abs', true);
    await page.locator('.step[data-fig="fig-dev-bn-abs"]').first().evaluate((el) => (el as HTMLElement).click());
    await expect.poll(() => num(fig, 'n')).toBe(16);
    await expect(ro(fig, 'err-x')).toHaveAttribute('data-frac', '6435/65536');
    expect(await tasks(page)).toEqual([]);
  });

  test('every figure draws, and nothing widens the page at 390 px', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/dev/figures-ch8c/');
    for (const key of KEYS) {
      const canvas = page.locator(`#fig-dev-bn-${key} canvas`);
      await canvas.scrollIntoViewIfNeeded();
      await hydrated(canvas);
      await expect.poll(() => inked(canvas), { message: key }).toBeGreaterThan(50);
    }
    const { sw, cw } = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
    expect(sw).toBeLessThanOrEqual(cw);
  });
});
