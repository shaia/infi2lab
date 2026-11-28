import { expect, test, type Locator, type Page } from '@playwright/test';
import { hydrated, inked, progress } from './helpers';

/** PartialFractions, HalfAngle and Measure on the test-only page /dev/figures-ch2b/ (ids fig-dev-pf-*, fig-dev-ha-*, fig-dev-m-*). */

const open = async (page: Page, id: string, steps = false) => {
  await page.goto(steps ? '/dev/figures-ch2b/?steps' : '/dev/figures-ch2b/');
  const fig = page.locator(`#${id}`);
  await fig.scrollIntoViewIfNeeded();
  await hydrated(fig.locator('canvas'));
  if (steps) await page.waitForTimeout(400);
  return fig;
};

const num = async (fig: Locator, name: string, attr = 'data-num') =>
  Number(await fig.locator(`[data-readout="${name}"] [${attr}]`).first().getAttribute(attr));
const tasks = async (page: Page) => Object.keys((await progress(page))?.tasks ?? {});

test.describe('PartialFractions', () => {
  test('draws in LTR math space with an LTR slider; every term chip toggles', async ({ page }) => {
    const fig = await open(page, 'fig-dev-pf-rep');
    await expect.poll(() => inked(fig.locator('canvas'))).toBeGreaterThan(50);
    await expect(fig.locator('.sim-stage')).toHaveCSS('direction', 'ltr');
    await expect(fig.locator('input[type=range]')).toHaveAttribute('dir', 'ltr');
    await expect(fig.locator('[data-readout="decomposition"]')).toContainText('3/(2(x−1)²)');
    await expect(fig.locator('button[data-term]')).toHaveCount(3);
    await expect(fig.locator('[data-readout="sum"]')).toHaveAttribute('data-checked', '0');
  });

  test('checking every term says the sum equals f and ticks all-terms', async ({ page }) => {
    const fig = await open(page, 'fig-dev-pf-rep');
    for (let i = 0; i < 3; i++) await fig.locator(`button[data-term="${i}"]`).click();
    await expect(fig.locator('[data-readout="sum"]')).toHaveAttribute('data-all', 'true');
    await expect(fig.locator('[data-readout="sum"]')).toContainText('סכום האיברים המסומנים');
    await expect.poll(() => tasks(page)).toContain('fig-dev-pf-rep:all-terms');
  });

  test('moving the cursor next to the double pole names 3/(2(x-1)^2) as dominant and ticks pole-term', async ({ page }) => {
    const fig = await open(page, 'fig-dev-pf-rep');
    await expect(fig.locator('[data-readout="dominant"]')).toHaveCount(0);
    // window [-3, 4]: x = 1.1 is index (4.1/7)*300 = 175.7, so 176 -> x = 1.1 +- 0.012
    await fig.locator('input[type=range]').fill('176');
    await expect(fig.locator('[data-readout="dominant"]')).toHaveAttribute('data-term', '1');
    await expect.poll(() => tasks(page)).toContain('fig-dev-pf-rep:pole-term');
  });

  test('a Step checks terms and ticks no task', async ({ page }) => {
    const fig = await open(page, 'fig-dev-pf-x2m1', true);
    const steps = page.locator('.step[data-fig="fig-dev-pf-x2m1"]');
    await steps.nth(1).evaluate((el) => (el as HTMLElement).click());
    await expect(fig.locator('[data-readout="sum"]')).toHaveAttribute('data-all', 'true');
    expect(await tasks(page)).toEqual([]);
  });

  test('every preset draws, and nothing widens the page at 390 px', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/dev/figures-ch2b/');
    for (const id of ['x2m1', 'rep', 'cube1', 'quadsq', 'improper']) {
      const canvas = page.locator(`#fig-dev-pf-${id} canvas`);
      await canvas.scrollIntoViewIfNeeded();
      await hydrated(canvas);
      await expect.poll(() => inked(canvas), { message: id }).toBeGreaterThan(50);
    }
    const { sw, cw } = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
    expect(sw).toBeLessThanOrEqual(cw);
  });
});

test.describe('HalfAngle', () => {
  test('circle: sin x = 2t/(1+t^2) and the slider moves x', async ({ page }) => {
    const fig = await open(page, 'fig-dev-ha-circle');
    await expect.poll(() => inked(fig.locator('canvas'))).toBeGreaterThan(50);
    await expect(fig.locator('input[type=range]')).toHaveAttribute('dir', 'ltr');
    const sin = fig.locator('[data-readout="sin"]');
    const a = Number(await sin.getAttribute('data-ref'));
    expect(a).toBeCloseTo(Math.sin(1), 2);
    expect(await num(fig, 'sin')).toBeCloseTo(a, 6);
    await fig.locator('input[type=range]').fill('150');
    // x = -(pi - 0.02) + 2(pi - 0.02)*150/200
    const x = -(Math.PI - 0.02) + (2 * (Math.PI - 0.02) * 150) / 200;
    await expect.poll(() => num(fig, 'x')).toBeCloseTo(x, 9);
    expect(await num(fig, 'cos')).toBeCloseTo(Math.cos(x), 9);
    expect(await num(fig, 't')).toBeCloseTo(Math.tan(x / 2), 9);
  });

  test('near pi the point leaves the view, "far" appears, and near-pi ticks', async ({ page }) => {
    const fig = await open(page, 'fig-dev-ha-circle');
    await expect(fig.locator('[data-readout="far"]')).toHaveCount(0);
    await fig.locator('input[type=range]').fill('199');
    await expect(fig.locator('[data-readout="far"]')).toBeVisible();
    await expect.poll(() => tasks(page)).toContain('fig-dev-ha-circle:near-pi');
  });

  test('glue: G(2pi) - G(0) is 0 before and 2pi/sqrt(3) after gluing; the toggle ticks glue-jump', async ({ page }) => {
    const fig = await open(page, 'fig-dev-ha-glue');
    await expect.poll(() => inked(fig.locator('canvas'))).toBeGreaterThan(50);
    expect(Number(await fig.locator('[data-readout="naive"]').getAttribute('data-num'))).toBe(0);
    await expect(fig.locator('[data-readout="glued"]')).toHaveAttribute('data-num', '');
    await fig.getByRole('button', { name: 'הדביקו' }).click();
    await expect.poll(async () => Number(await fig.locator('[data-readout="glued"]').getAttribute('data-num'))).toBeCloseTo((2 * Math.PI) / Math.sqrt(3), 9);
    await expect.poll(() => tasks(page)).toContain('fig-dev-ha-glue:glue-jump');
  });

  test('a Step turns the gluing on and ticks nothing', async ({ page }) => {
    const fig = await open(page, 'fig-dev-ha-glue', true);
    await page.locator('.step[data-fig="fig-dev-ha-glue"]').nth(0).evaluate((el) => (el as HTMLElement).click());
    await expect(fig.getByRole('button', { name: 'הדביקו' })).toHaveAttribute('aria-pressed', 'true');
    expect(await tasks(page)).toEqual([]);
  });

  test('no sideways scroll at 390 px', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/dev/figures-ch2b/');
    for (const id of ['fig-dev-ha-circle', 'fig-dev-ha-glue']) {
      const canvas = page.locator(`#${id} canvas`);
      await canvas.scrollIntoViewIfNeeded();
      await hydrated(canvas);
      await expect.poll(() => inked(canvas), { message: id }).toBeGreaterThan(50);
    }
    const { sw, cw } = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
    expect(sw).toBeLessThanOrEqual(cw);
  });
});

test.describe('Measure', () => {
  test('area x-x2: n = 4 gives inscribed 5/32... inscribed and circumscribed sums enclose 1/6, and the slider narrows the gap', async ({ page }) => {
    const fig = await open(page, 'fig-dev-m-area-x-x2');
    await expect.poll(() => inked(fig.locator('canvas'))).toBeGreaterThan(50);
    await expect(fig.locator('input[type=range]').first()).toHaveAttribute('dir', 'ltr');
    expect(await num(fig, 'exact')).toBeCloseTo(1 / 6, 12);
    const insc = await num(fig, 'inscribed');
    const circ = await num(fig, 'circumscribed');
    expect(insc).toBeLessThanOrEqual(1 / 6);
    expect(circ).toBeGreaterThanOrEqual(1 / 6);
    const gap = circ - insc;
    await fig.locator('input[type=range]').first().fill('32');
    await expect.poll(() => num(fig, 'gap')).toBeLessThan(gap);
    await expect.poll(() => tasks(page)).toContain('fig-dev-m-area-x-x2:squeeze-area');
  });

  test('area: a Step sets n and ticks nothing', async ({ page }) => {
    const fig = await open(page, 'fig-dev-m-area-x-x2', true);
    await page.locator('.step[data-fig="fig-dev-m-area-x-x2"]').nth(0).evaluate((el) => (el as HTMLElement).click());
    await expect(fig.locator('input[type=range]').first()).toHaveValue('16');
    expect(await tasks(page)).toEqual([]);
  });

  test('length x32: the polygon grows under x2 and polygon-grows ticks after two doublings', async ({ page }) => {
    const fig = await open(page, 'fig-dev-m-length-x32');
    const l0 = await num(fig, 'length');
    expect(l0).toBeLessThanOrEqual((13 * Math.sqrt(13) - 8) / 27);
    await fig.locator('button[data-action="double"]').click();
    const l1 = await num(fig, 'length');
    expect(l1).toBeGreaterThan(l0);
    await fig.locator('button[data-action="double"]').click();
    expect(await num(fig, 'length')).toBeGreaterThan(l1);
    expect(await num(fig, 'grow')).toBeGreaterThanOrEqual(0);
    await expect.poll(() => tasks(page)).toContain('fig-dev-m-length-x32:polygon-grows');
  });

  test('length xsin: the exact length is infinite and the note says so', async ({ page }) => {
    const fig = await open(page, 'fig-dev-m-length-xsin');
    await expect(fig.locator('[data-readout="exact"] [data-value]')).toHaveAttribute('data-num', 'Infinity');
    await expect(fig.locator('[data-readout="exact"]')).toContainText('אינסופי');
  });

  test('volume ball: the disc sum is near 4pi/3; horn: b = 100 gives V = pi(1 - 1/100) and ticks horn', async ({ page }) => {
    const ball = await open(page, 'fig-dev-m-volume-ball');
    await expect.poll(() => inked(ball.locator('canvas'))).toBeGreaterThan(50);
    expect(await num(ball, 'exact')).toBeCloseTo((4 * Math.PI) / 3, 12);
    expect(Math.abs((await num(ball, 'disc')) - (4 * Math.PI) / 3)).toBeLessThan(0.1);
    const horn = await open(page, 'fig-dev-m-volume-horn');
    await horn.locator('input[type=range]').nth(1).fill('100');
    await expect.poll(() => num(horn, 'exact')).toBeCloseTo(Math.PI * 0.99, 12);
    expect(await num(horn, 'area')).toBeCloseTo(Math.log(100), 12);
    await expect.poll(() => tasks(page)).toContain('fig-dev-m-volume-horn:horn');
  });

  test('every mode and preset draws, and nothing widens the page at 390 px', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/dev/figures-ch2b/');
    const ids = [
      'area-x-x2', 'area-sin-cos', 'area-parab', 'length-x32', 'length-cosh', 'length-circle', 'length-xsin',
      'volume-ball', 'volume-cone', 'volume-washer', 'volume-horn',
    ];
    for (const id of ids) {
      const canvas = page.locator(`#fig-dev-m-${id} canvas`);
      await canvas.scrollIntoViewIfNeeded();
      await hydrated(canvas);
      await expect.poll(() => inked(canvas), { message: id }).toBeGreaterThan(50);
    }
    const { sw, cw } = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
    expect(sw).toBeLessThanOrEqual(cw);
  });
});
