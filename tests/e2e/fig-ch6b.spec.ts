import { expect, test, type Locator, type Page } from '@playwright/test';
import { hydrated, inked, progress } from './helpers';

/** TaylorFit, mode 'series', on the test-only page /dev/figures-ch6b/ (ids fig-dev-tf-<key>). */

const KEYS = ['sin', 'sin-far', 'exp', 'ln', 'arctan', 'binom', 'flat', 'flat-right', 'modes'];

const open = async (page: Page, id: string, steps = false) => {
  await page.goto(steps ? '/dev/figures-ch6b/?steps' : '/dev/figures-ch6b/');
  const fig = page.locator(`#fig-dev-tf-${id}`);
  await fig.scrollIntoViewIfNeeded();
  await hydrated(fig.locator('canvas'));
  if (steps) await page.waitForTimeout(400);
  return fig;
};

const ro = (fig: Locator, name: string) => fig.locator(`[data-readout="${name}"]`);
const num = async (fig: Locator, name: string) => Number(await ro(fig, name).locator('[data-num]').first().getAttribute('data-num'));
const tasks = async (page: Page) => Object.keys((await progress(page))?.tasks ?? {});

test.describe('TaylorFit, mode series', () => {
  test('the series mode draws in LTR math space; N changes S, and S_5(3) of sin is 3 - 27/6 + 243/120', async ({ page }) => {
    const fig = await open(page, 'sin');
    await expect.poll(() => inked(fig.locator('canvas'))).toBeGreaterThan(50);
    await expect(fig.locator('.sim-stage')).toHaveCSS('direction', 'ltr');
    expect(await num(fig, 'N')).toBe(5);
    expect(await num(fig, 'S')).toBeCloseTo(3 - 27 / 6 + 243 / 120, 10);
    expect(await num(fig, 'f')).toBeCloseTo(Math.sin(3), 10);
    expect(await num(fig, 'R')).toBe(Infinity);
    await fig.locator('canvas').focus();
    await page.keyboard.press('ArrowRight');
    await expect.poll(() => num(fig, 'N')).toBe(6);
    await page.keyboard.press('Shift+ArrowRight');
    await expect.poll(() => num(fig, 'N')).toBe(16);
    const S16 = await num(fig, 'S');
    expect(S16).toBeCloseTo(Math.sin(3), 5);
  });

  test('the logarithmic N slider changes S; x1 slider changes err', async ({ page }) => {
    const fig = await open(page, 'sin');
    const sliders = fig.locator('input[type=range]');
    const s0 = await num(fig, 'S');
    await sliders.first().fill('500');
    await expect.poll(() => num(fig, 'N')).toBe(9);
    expect(await num(fig, 'S')).not.toBe(s0);
    const e0 = await num(fig, 'err');
    await sliders.nth(1).fill('9');
    await expect.poll(() => num(fig, 'x1')).toBe(9);
    expect(await num(fig, 'err')).not.toBe(e0);
  });

  test('sin at x1 = 10: the error is 0.00110996 at N = 29 and the far task ticks on the learner\'s own move', async ({ page }) => {
    const fig = await open(page, 'sin-far');
    expect(await num(fig, 'x1')).toBe(10);
    expect(await num(fig, 'err')).toBeGreaterThan(1);
    await fig.locator('canvas').focus();
    for (let i = 0; i < 8; i++) await page.keyboard.press('ArrowRight');
    await expect.poll(() => num(fig, 'N')).toBe(28);
    expect(await num(fig, 'err')).toBeCloseTo(0.0102, 3);
    expect(await tasks(page)).not.toContain('fig-dev-tf-sin-far:far');
    await page.keyboard.press('ArrowRight');
    await expect.poll(() => num(fig, 'N')).toBe(29);
    expect(await num(fig, 'err')).toBeCloseTo(0.00110996, 7);
    await expect.poll(() => tasks(page)).toContain('fig-dev-tf-sin-far:far');
  });

  test('exp at x1 = 5: bound 0.318342 at N = 16, exp-far ticks at N = 16', async ({ page }) => {
    const fig = await open(page, 'exp');
    await fig.locator('canvas').focus();
    for (let i = 0; i < 6; i++) await page.keyboard.press('ArrowRight');
    await expect.poll(() => num(fig, 'N')).toBe(16);
    expect(await num(fig, 'bound')).toBeCloseTo(0.318342, 5);
    await expect(ro(fig, 'bound')).toHaveAttribute('data-kind', 'lagrange');
    await expect.poll(() => tasks(page)).toContain('fig-dev-tf-exp:exp-far');
  });

  test('ln(1 + x) at 1.2 is outside R = 1: where says so, the bound is absent, ln-edge ticks at N = 30', async ({ page }) => {
    const fig = await open(page, 'ln');
    await expect(ro(fig, 'where')).toHaveAttribute('data-where', 'out');
    await expect(ro(fig, 'where')).toContainText('הטור מתבדר כאן');
    expect(await num(fig, 'S')).toBeCloseTo(0.466141, 6);
    await expect(ro(fig, 'bound')).toHaveAttribute('data-kind', 'none');
    expect(await num(fig, 'R')).toBe(1);
    await expect(ro(fig, 'R')).toHaveAttribute('data-ends', 'div,cond');
    await fig.locator('canvas').focus();
    for (let i = 0; i < 2; i++) await page.keyboard.press('Shift+ArrowRight');
    await expect.poll(() => num(fig, 'N')).toBe(30);
    expect(await num(fig, 'S')).toBeCloseTo(-3.46192, 4);
    await expect.poll(() => tasks(page)).toContain('fig-dev-tf-ln:ln-edge');
  });

  test('arctan at x1 = 1: the first omitted term is 1/99 at N = 98 and 1/101 at N = 99; arctan-one ticks at 99', async ({ page }) => {
    const fig = await open(page, 'arctan');
    await expect(ro(fig, 'where')).toHaveAttribute('data-where', 'edge');
    await fig.locator('canvas').focus();
    for (let i = 0; i < 4; i++) await page.keyboard.press('Shift+ArrowRight');
    for (let i = 0; i < 8; i++) await page.keyboard.press('ArrowRight');
    await expect.poll(() => num(fig, 'N')).toBe(98);
    expect(await num(fig, 'bound')).toBeCloseTo(1 / 99, 10);
    expect(await tasks(page)).not.toContain('fig-dev-tf-arctan:arctan-one');
    await page.keyboard.press('ArrowRight');
    await expect.poll(() => num(fig, 'N')).toBe(99);
    expect(await num(fig, 'bound')).toBeCloseTo(1 / 101, 10);
    await expect.poll(() => tasks(page)).toContain('fig-dev-tf-arctan:arctan-one');
  });

  test('binom: the alpha slider works and binom-int ticks at an integer alpha', async ({ page }) => {
    const fig = await open(page, 'binom');
    expect(await num(fig, 'alpha')).toBe(0.5);
    expect(await num(fig, 'R')).toBe(1);
    const alpha = fig.locator('input[type=range]').nth(2);
    await alpha.fill('3');
    await expect.poll(() => num(fig, 'alpha')).toBe(3);
    expect(await num(fig, 'R')).toBe(Infinity);
    expect(await num(fig, 'err')).toBeLessThan(1e-12);
    await expect.poll(() => tasks(page)).toContain('fig-dev-tf-binom:binom-int');
    await alpha.fill('-1.5');
    await expect.poll(() => num(fig, 'alpha')).toBe(-1.5);
    expect(await num(fig, 'R')).toBe(1);
  });

  test('flat: every S_N is 0 and the error is e^-4; flat-zero ticks at N = 20', async ({ page }) => {
    const fig = await open(page, 'flat');
    expect(await num(fig, 'S')).toBe(0);
    expect(await num(fig, 'err')).toBeCloseTo(Math.exp(-4), 10);
    await fig.locator('canvas').focus();
    for (let i = 0; i < 15; i++) await page.keyboard.press('ArrowRight');
    await expect.poll(() => num(fig, 'N')).toBe(20);
    await expect.poll(() => tasks(page)).toContain('fig-dev-tf-flat:flat-zero');
  });

  test('a click on the graph moves x1 (and f is "לא מוגדרת" for ln(1+x) left of -1)', async ({ page }) => {
    const fig = await open(page, 'ln');
    const box = (await fig.locator('canvas').boundingBox())!;
    // window [-1.5, 2]; the plot's left inset is 42-52 px: click at about 3% of the width, inside the box, upper graph
    await page.mouse.click(box.x + box.width * 0.2, box.y + box.height * 0.25);
    await expect.poll(async () => (await num(fig, 'x1')) < 1.2).toBe(true);
    expect(await num(fig, 'x1')).toBeLessThan(-0.5);
    await expect(ro(fig, 'f')).toContainText('לא מוגדרת');
  });

  test('a Step sets N and x1 and ticks nothing; the mode chips reach the old modes', async ({ page }) => {
    const fig = await open(page, 'sin-far', true);
    await page.locator('.step[data-fig="fig-dev-tf-sin-far"]').first().evaluate((el) => (el as HTMLElement).click());
    await expect.poll(() => num(fig, 'N')).toBe(29);
    expect(await num(fig, 'err')).toBeLessThan(0.01);
    expect(await tasks(page)).toEqual([]);
    const modes = await open(page, 'modes');
    await modes.getByRole('button', { name: 'השארית והחסם' }).click();
    await expect(ro(modes, 'bound')).toBeVisible();
    await modes.getByRole('button', { name: 'הטור' }).click();
    await expect(ro(modes, 'S')).toBeVisible();
  });

  test('every figure draws, and nothing widens the page at 390 px', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/dev/figures-ch6b/');
    for (const key of KEYS) {
      const canvas = page.locator(`#fig-dev-tf-${key} canvas`);
      await canvas.scrollIntoViewIfNeeded();
      await hydrated(canvas);
      await expect.poll(() => inked(canvas), { message: key }).toBeGreaterThan(50);
    }
    const { sw, cw } = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
    expect(sw).toBeLessThanOrEqual(cw);
  });
});
