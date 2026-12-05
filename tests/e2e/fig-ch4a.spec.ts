import { expect, test, type Locator, type Page } from '@playwright/test';
import { hydrated, inked, progress } from './helpers';

/**
 * FunctionSequence on the test-only page /dev/figures-ch4a/ (ids fig-dev-a-<mode>-<preset>, mode pw | int | der). The sliders
 * are, in order: n (logarithmic, positions 0 … 3000 for nMax 200 or 1000), x₀, and in pointwise mode ε (positions 0 … 600).
 */

const open = async (page: Page, key: string, steps = false) => {
  await page.goto(steps ? '/dev/figures-ch4a/?steps' : '/dev/figures-ch4a/');
  const fig = page.locator(`#fig-dev-a-${key}`);
  await fig.scrollIntoViewIfNeeded();
  await hydrated(fig.locator('canvas'));
  if (steps) await page.waitForTimeout(400);
  return fig;
};

const num = async (fig: Locator, name: string) => Number(await fig.locator(`[data-readout="${name}"] [data-num]`).first().getAttribute('data-num'));
const tasks = async (page: Page) => Object.keys((await progress(page))?.tasks ?? {});
const sliders = (fig: Locator) => fig.locator('input[type=range]');
const K = 3000;
/** the n of slider position k, as the component computes it */
const nOfPos = (nMax: number, k: number) => Math.min(nMax, Math.max(1, Math.round(Math.exp((k / K) * Math.log(nMax)))));
/** the least slider position whose n is at least `n` */
const posFor = (nMax: number, n: number) => {
  let k = 0;
  while (nOfPos(nMax, k) < n) k++;
  return k;
};
const epsPos = (e: number) => Math.round((600 * Math.log(e / 0.001)) / Math.log(0.5 / 0.001));

test.describe('FunctionSequence: every mode draws', () => {
  for (const key of ['pw-xn', 'pw-exp', 'int-bump', 'int-tail-mass', 'der-abs-power', 'der-sin-sqrt']) {
    test(`${key}: draws in LTR space with LTR sliders`, async ({ page }) => {
      const fig = await open(page, key);
      await expect.poll(() => inked(fig.locator('canvas'))).toBeGreaterThan(50);
      await expect(fig.locator('.sim-stage')).toHaveCSS('direction', 'ltr');
      await expect(sliders(fig).first()).toHaveAttribute('dir', 'ltr');
      await expect(sliders(fig).nth(1)).toHaveAttribute('dir', 'ltr');
    });
  }
});

test.describe('FunctionSequence: pointwise', () => {
  test('xn at x₀ = 0.5: f_5(x₀) = 1/32, f(x₀) = 0, the n slider moves n and the value', async ({ page }) => {
    const fig = await open(page, 'pw-xn');
    expect(await num(fig, 'n')).toBe(5);
    expect(await num(fig, 'x0')).toBe(0.5);
    expect(await num(fig, 'value')).toBeCloseTo(1 / 32, 12);
    expect(await num(fig, 'limit')).toBe(0);
    await expect(fig.locator('[data-readout="limit"]')).toHaveAttribute('data-shown', 'true');
    await sliders(fig).first().fill(String(posFor(1000, 100)));
    const n = nOfPos(1000, posFor(1000, 100));
    await expect.poll(() => num(fig, 'n')).toBe(n);
    expect(await num(fig, 'value')).toBeCloseTo(0.5 ** n, 30);
  });

  test('N is exact for xn: 6 at (0.5, 0.01); 458 at (0.99, 0.01), said "לכל n > N"', async ({ page }) => {
    const fig = await open(page, 'pw-xn');
    await sliders(fig).nth(2).fill(String(epsPos(0.01)));
    await expect.poll(() => num(fig, 'N')).toBe(6);
    await expect(fig.locator('[data-readout="N"]')).toHaveAttribute('data-exact', 'true');
    await expect(fig.locator('[data-readout="N"]')).toContainText('לכל n > N');
    await sliders(fig).nth(1).fill('0.99');
    await expect.poll(() => num(fig, 'N')).toBeGreaterThanOrEqual(457);
    expect(await num(fig, 'N')).toBeLessThanOrEqual(458);
  });

  test('exp: N is a probe, labelled', async ({ page }) => {
    const fig = await open(page, 'pw-exp');
    await expect(fig.locator('[data-readout="N"]')).toHaveAttribute('data-exact', 'false');
    await expect(fig.locator('[data-readout="N"]')).toContainText('בדיקה מספרית');
    expect(await num(fig, 'limit')).toBeCloseTo(Math.E, 12);
  });

  test('slow-point ticks only with ε ≤ 0.01 and x₀ ≥ 0.99; endpoint ticks at x₀ = 1 exactly', async ({ page }) => {
    const fig = await open(page, 'pw-xn');
    await sliders(fig).nth(1).fill('0.99');
    expect(await tasks(page)).toEqual([]);
    await sliders(fig).nth(2).fill(String(epsPos(0.01) + 1));
    expect(await tasks(page)).toEqual([]);
    await sliders(fig).nth(2).fill(String(epsPos(0.01) - 1));
    await expect.poll(() => tasks(page)).toContain('fig-dev-a-pw-xn:slow-point');
    expect(await tasks(page)).not.toContain('fig-dev-a-pw-xn:endpoint');
    await sliders(fig).nth(1).fill('1');
    await expect.poll(() => tasks(page)).toContain('fig-dev-a-pw-xn:endpoint');
    expect(await num(fig, 'x0')).toBe(1);
    expect(await num(fig, 'value')).toBe(1);
    expect(await num(fig, 'limit')).toBe(1);
    expect(await num(fig, 'N')).toBe(0);
  });

  test('a Step sets x₀ and ε and ticks no task; reaching the state by the learner does', async ({ page }) => {
    const fig = await open(page, 'pw-xn', true);
    await page.locator('.step[data-fig="fig-dev-a-pw-xn"]').nth(0).evaluate((el) => (el as HTMLElement).click());
    await expect.poll(() => num(fig, 'x0')).toBe(0.99);
    expect(await num(fig, 'eps')).toBeCloseTo(0.01, 12);
    expect(await num(fig, 'N')).toBe(458);
    expect(await tasks(page)).toEqual([]);
    await sliders(fig).nth(1).fill('0.98');
    await sliders(fig).nth(1).fill('0.99');
    await sliders(fig).nth(2).fill(String(epsPos(0.01)));
    await expect.poll(() => tasks(page)).toContain('fig-dev-a-pw-xn:slow-point');
  });

  test('showLimit false: no limit and no N; a Step then shows them', async ({ page }) => {
    const fig = await open(page, 'pw-xn-nolimit', true);
    await expect(fig.locator('[data-readout="limit"]')).toHaveAttribute('data-shown', 'false');
    await expect(fig.locator('[data-readout="limit"] [data-value]')).toHaveText('—');
    await expect(fig.locator('[data-readout="N"] [data-value]')).toHaveText('—');
    await page.locator('.step[data-fig="fig-dev-a-pw-xn-nolimit"]').nth(0).evaluate((el) => (el as HTMLElement).click());
    await expect(fig.locator('[data-readout="limit"]')).toHaveAttribute('data-shown', 'true');
    expect(await num(fig, 'limit')).toBe(0);
    expect(await tasks(page)).toEqual([]);
  });

  test('the keyboard moves n, Shift ×10, and reset returns to the props', async ({ page }) => {
    const fig = await open(page, 'pw-xn');
    await fig.locator('canvas').focus();
    await page.keyboard.press('ArrowRight');
    await expect.poll(() => num(fig, 'n')).toBe(6);
    await page.keyboard.press('Shift+ArrowRight');
    await expect.poll(() => num(fig, 'n')).toBe(16);
    await page.keyboard.press('ArrowLeft');
    await expect.poll(() => num(fig, 'n')).toBe(15);
    await fig.getByRole('button', { name: 'איפוס' }).click();
    await expect.poll(() => num(fig, 'n')).toBe(5);
  });
});

test.describe('FunctionSequence: integral', () => {
  test('bump: ∫ f_n = 1 for every n, ∫ f = 0, gap 1; area-one ticks from n = 30', async ({ page }) => {
    const fig = await open(page, 'int-bump');
    expect(await num(fig, 'integral')).toBe(1);
    expect(await num(fig, 'limitIntegral')).toBe(0);
    expect(await num(fig, 'gap')).toBe(1);
    const k = posFor(200, 30);
    await sliders(fig).first().fill(String(k - 1));
    await expect.poll(() => num(fig, 'n')).toBeLessThan(30);
    expect(await tasks(page)).toEqual([]);
    await sliders(fig).first().fill(String(k));
    await expect.poll(() => tasks(page)).toContain('fig-dev-a-int-bump:area-one');
    expect(await num(fig, 'n')).toBe(30);
    expect(await num(fig, 'integral')).toBe(1);
  });

  test('n-log: the exact integral; uniform-area ticks at n = 33, not at 32', async ({ page }) => {
    const fig = await open(page, 'int-n-log');
    const I = (n: number) => n * ((n + 1) * Math.log1p(1 / n) - 1);
    expect(await num(fig, 'integral')).toBeCloseTo(I(5), 12);
    expect(await num(fig, 'limitIntegral')).toBe(0.5);
    await sliders(fig).first().fill(String(posFor(200, 32)));
    await expect.poll(() => num(fig, 'n')).toBe(32);
    expect(await tasks(page)).toEqual([]);
    expect(await num(fig, 'gap')).toBeCloseTo(0.5 - I(32), 10);
    await sliders(fig).first().fill(String(posFor(200, 33)));
    await expect.poll(() => num(fig, 'n')).toBe(33);
    await expect.poll(() => tasks(page)).toContain('fig-dev-a-int-n-log:uniform-area');
    expect(await num(fig, 'gap')).toBeLessThan(0.005);
  });

  test('tail-mass: ∫ = 1 for every n, sup = 1/(en), the visible part; tail-mass ticks from n = 20', async ({ page }) => {
    const fig = await open(page, 'int-tail-mass');
    expect(await num(fig, 'integral')).toBe(1);
    expect(await num(fig, 'sup')).toBeCloseTo(1 / (Math.E * 5), 12);
    expect(await num(fig, 'visible')).toBeCloseTo(1 - Math.exp(-12) * 13, 12);
    const k = posFor(200, 20);
    await sliders(fig).first().fill(String(k - 1));
    expect(await tasks(page)).toEqual([]);
    await sliders(fig).first().fill(String(k));
    await expect.poll(() => tasks(page)).toContain('fig-dev-a-int-tail-mass:tail-mass');
    expect(await num(fig, 'sup')).toBeLessThanOrEqual(1 / (20 * Math.E) + 1e-12);
  });

  test('a Step sets n and ticks no task', async ({ page }) => {
    const fig = await open(page, 'int-bump', true);
    await page.locator('.step[data-fig="fig-dev-a-int-bump"]').nth(0).evaluate((el) => (el as HTMLElement).click());
    await expect.poll(() => num(fig, 'n')).toBe(100);
    expect(await tasks(page)).toEqual([]);
  });
});

test.describe('FunctionSequence: derivative', () => {
  test('sin-sqrt at x₀ = 0: slope √n, f′(0) = 0; slope ticks from n = 25', async ({ page }) => {
    const fig = await open(page, 'der-sin-sqrt');
    expect(await num(fig, 'slope')).toBeCloseTo(Math.sqrt(5), 12);
    expect(await num(fig, 'limitSlope')).toBe(0);
    const k = posFor(200, 25);
    await sliders(fig).first().fill(String(k - 1));
    expect(await tasks(page)).toEqual([]);
    await sliders(fig).first().fill(String(k));
    await expect.poll(() => tasks(page)).toContain('fig-dev-a-der-sin-sqrt:slope');
    expect(await num(fig, 'slope')).toBe(5);
  });

  test('abs-power at x₀ = 0: slope 0 and f′(0) does not exist; at x₀ = 0.5 it is 1', async ({ page }) => {
    const fig = await open(page, 'der-abs-power');
    expect(await num(fig, 'slope')).toBe(0);
    await expect(fig.locator('[data-readout="limitSlope"]')).toHaveAttribute('data-exists', 'false');
    await expect(fig.locator('[data-readout="limitSlope"]')).toContainText('לא קיימת');
    await sliders(fig).nth(1).fill('0.5');
    await expect(fig.locator('[data-readout="limitSlope"]')).toHaveAttribute('data-exists', 'true');
    expect(await num(fig, 'limitSlope')).toBe(1);
  });

  test('slope-one: the slope at 0 is 1 for every n', async ({ page }) => {
    const fig = await open(page, 'der-slope-one');
    await sliders(fig).first().fill('3000');
    await expect.poll(() => num(fig, 'n')).toBe(200);
    expect(await num(fig, 'slope')).toBe(1);
    expect(await num(fig, 'limitSlope')).toBe(0);
  });
});

test('every mode and preset draws at 390 px with no sideways scroll', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto('/dev/figures-ch4a/');
  const keys: string[] = [];
  for (const m of ['pw', 'int', 'der']) for (const p of ['xn', 'exp', 'bump', 'n-log', 'tail-mass', 'abs-power', 'sin-sqrt', 'slope-one']) keys.push(`${m}-${p}`);
  keys.push('pw-xn-nolimit');
  for (const key of keys) {
    const canvas = page.locator(`#fig-dev-a-${key} canvas`);
    await canvas.scrollIntoViewIfNeeded();
    await hydrated(canvas);
    await expect.poll(() => inked(canvas), { message: key }).toBeGreaterThan(50);
  }
  const { sw, cw } = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
  expect(sw).toBeLessThanOrEqual(cw);
});
