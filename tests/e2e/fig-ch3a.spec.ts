import { expect, test, type Locator, type Page } from '@playwright/test';
import { hydrated, inked, progress } from './helpers';

/** ImproperTail on the test-only page /dev/figures-ch3a/ (ids fig-dev-t-<key>). Slider positions run 0 … 600. */

const open = async (page: Page, key: string, steps = false) => {
  await page.goto(steps ? '/dev/figures-ch3a/?steps' : '/dev/figures-ch3a/');
  const fig = page.locator(`#fig-dev-t-${key}`);
  await fig.scrollIntoViewIfNeeded();
  await hydrated(fig.locator('canvas'));
  if (steps) await page.waitForTimeout(400);
  return fig;
};

const num = async (fig: Locator, name: string) => Number(await fig.locator(`[data-readout="${name}"] [data-num]`).first().getAttribute('data-num'));
const tasks = async (page: Page) => Object.keys((await progress(page))?.tasks ?? {});
const sliders = (fig: Locator) => fig.locator('input[type=range]');
const K = 600;
/** R = Rmin·(Rmax/Rmin)^(k/K) on the logarithmic slider */
const logR = (rmin: number, rmax: number, k: number) => rmin * (rmax / rmin) ** (k / K);
const logPos = (rmin: number, rmax: number, R: number) => Math.ceil((K * Math.log(R / rmin)) / Math.log(rmax / rmin) - 1e-9);

test.describe('ImproperTail: ray', () => {
  test('p = 2: draws in LTR space, F(R) = 1 − 1/R exact, the limit 1 is shown with its gap', async ({ page }) => {
    const fig = await open(page, 'ray-p');
    await expect.poll(() => inked(fig.locator('canvas'))).toBeGreaterThan(50);
    await expect(fig.locator('.sim-stage')).toHaveCSS('direction', 'ltr');
    await expect(sliders(fig).first()).toHaveAttribute('dir', 'ltr');
    const R = await num(fig, 'R');
    expect(R).toBeCloseTo(3, 12);
    expect(await num(fig, 'F')).toBeCloseTo(1 - 1 / 3, 12);
    await expect(fig.locator('[data-readout="F"]')).toHaveAttribute('data-exact', 'true');
    await expect(fig.locator('[data-readout="limit"]')).toHaveAttribute('data-shown', 'true');
    expect(await num(fig, 'limit')).toBe(1);
    expect(await num(fig, 'gap')).toBeCloseTo(1 / 3, 12);
    expect(await num(fig, 'param')).toBe(2);
  });

  test('the slider moves R and the read-outs; settle ticks only past R = 100', async ({ page }) => {
    const fig = await open(page, 'ray-p');
    await sliders(fig).first().fill('299');
    await expect.poll(() => num(fig, 'R')).toBeLessThan(100);
    expect(await tasks(page)).toEqual([]);
    await sliders(fig).first().fill('301');
    await expect.poll(() => tasks(page)).toContain('fig-dev-t-ray-p:settle');
    const R = await num(fig, 'R');
    expect(await num(fig, 'gap')).toBeCloseTo(1 / R, 10);
    expect(await num(fig, 'F')).toBeCloseTo(1 - 1 / R, 10);
  });

  test('p = 1 and R ≥ 1000 ticks p-one; F = ln R, no limit (it diverges)', async ({ page }) => {
    const fig = await open(page, 'ray-p');
    await sliders(fig).nth(1).fill('1');
    await sliders(fig).first().fill('450');
    await expect.poll(() => tasks(page)).toContain('fig-dev-t-ray-p:p-one');
    const R = await num(fig, 'R');
    expect(await num(fig, 'F')).toBeCloseTo(Math.log(R), 10);
    await expect(fig.locator('[data-readout="limit"]')).toContainText('מתבדר');
    await expect(fig.locator('[data-readout="gap"]')).toHaveCount(0);
  });

  test('p = 2.5 shows the exact limit 2/3', async ({ page }) => {
    const fig = await open(page, 'ray-p');
    await sliders(fig).nth(1).fill('2.5');
    await expect.poll(() => num(fig, 'param')).toBe(2.5);
    await expect(fig.locator('[data-readout="limit"] [data-value]')).toContainText('2/3');
    expect(await num(fig, 'limit')).toBeCloseTo(2 / 3, 12);
  });

  test('showLimit false: no limit and no gap; a Step then shows them, and ticks no task', async ({ page }) => {
    const fig = await open(page, 'ray-p-nolimit', true);
    await expect(fig.locator('[data-readout="limit"]')).toHaveAttribute('data-shown', 'false');
    await expect(fig.locator('[data-readout="limit"] [data-value]')).toHaveText('—');
    await expect(fig.locator('[data-readout="gap"]')).toHaveCount(0);
    await page.locator('.step[data-fig="fig-dev-t-ray-p-nolimit"]').nth(0).evaluate((el) => (el as HTMLElement).click());
    await expect(fig.locator('[data-readout="limit"]')).toHaveAttribute('data-shown', 'true');
    expect(await num(fig, 'gap')).toBeGreaterThan(0);
    expect(await tasks(page)).toEqual([]);
  });

  test('a Step sets p and R and ticks no task; a nearby state reached by the learner does', async ({ page }) => {
    const fig = await open(page, 'ray-p', true);
    await page.locator('.step[data-fig="fig-dev-t-ray-p"]').nth(0).evaluate((el) => (el as HTMLElement).click());
    await expect.poll(() => num(fig, 'param')).toBe(1);
    expect(await num(fig, 'R')).toBeCloseTo(1000, 6);
    expect(await tasks(page)).toEqual([]);
    // moving the slider off the step's state and back reaches R = 1000 by the learner's own action
    await sliders(fig).first().fill('449');
    await sliders(fig).first().fill('451');
    await expect.poll(() => tasks(page)).toContain('fig-dev-t-ray-p:p-one');
  });

  test('exp: F = 1 − e^(−R), limit 1', async ({ page }) => {
    const fig = await open(page, 'ray-exp');
    await expect.poll(() => inked(fig.locator('canvas'))).toBeGreaterThan(50);
    expect(await num(fig, 'F')).toBeCloseTo(1 - Math.exp(-1), 12);
    expect(await num(fig, 'limit')).toBe(1);
    await sliders(fig).first().fill('300');
    await expect.poll(() => num(fig, 'F')).toBeCloseTo(1 - Math.exp(-6), 12);
  });

  test('spikes: F < 1 always, the bound is printed, spikes ticks from R = 20', async ({ page }) => {
    const fig = await open(page, 'ray-spikes');
    await expect.poll(() => inked(fig.locator('canvas'))).toBeGreaterThan(50);
    await expect(fig.locator('[data-readout="bound"]')).toContainText('F(R) < 1');
    await expect(fig.locator('[data-readout="limit"] [data-value]')).toHaveText('—');
    await sliders(fig).first().fill(String(logPos(1, 1e4, 20) - 1));
    expect(await tasks(page)).toEqual([]);
    await sliders(fig).first().fill(String(logPos(1, 1e4, 20)));
    await expect.poll(() => tasks(page)).toContain('fig-dev-t-ray-spikes:spikes');
    await sliders(fig).first().fill('600');
    await expect.poll(() => num(fig, 'R')).toBeCloseTo(1e4, 3);
    const F = await num(fig, 'F');
    expect(F).toBeLessThan(1);
    // Σ_{k≥2} 1/k² = π²/6 − 1 = 0.6449…, and the sum up to 10⁴ is within 1/10⁴ of it
    expect(F).toBeGreaterThan(0.6448);
    expect(F).toBeLessThan(Math.PI ** 2 / 6 - 1);
  });

  test('spikes-tall draws and stays below 1', async ({ page }) => {
    const fig = await open(page, 'ray-spikes-tall');
    await expect.poll(() => inked(fig.locator('canvas'))).toBeGreaterThan(50);
    await sliders(fig).first().fill('600');
    await expect.poll(() => num(fig, 'F')).toBeLessThan(1);
    expect(await num(fig, 'F')).toBeGreaterThan(0.6448);
  });

  test('sinc: a probe, no limit shown by default; the band 2/R; settle-sinc ticks from R = 100', async ({ page }) => {
    const fig = await open(page, 'ray-sinc');
    await expect.poll(() => inked(fig.locator('canvas'))).toBeGreaterThan(50);
    await expect(fig.locator('[data-readout="F"]')).toHaveAttribute('data-exact', 'false');
    await expect(fig.locator('[data-readout="F"]')).toContainText('בדיקה מספרית');
    await expect(fig.locator('[data-readout="limit"]')).toHaveAttribute('data-shown', 'false');
    // Si(5) = 1.5499312449446741
    const R = await num(fig, 'R');
    expect(R).toBeCloseTo(5, 6);
    expect(await num(fig, 'F')).toBeCloseTo(1.5499312449446741, 6);
    expect(await num(fig, 'bound')).toBeCloseTo(2 / R, 10);
    const k = logPos(0.5, 400 * Math.PI, 100);
    await sliders(fig).first().fill(String(k - 1));
    expect(await tasks(page)).toEqual([]);
    await sliders(fig).first().fill(String(k));
    await expect.poll(() => tasks(page)).toContain('fig-dev-t-ray-sinc:settle-sinc');
    const R2 = await num(fig, 'R');
    expect(Math.abs((await num(fig, 'F')) - Math.PI / 2)).toBeLessThanOrEqual(2 / R2);
  });

  test('abs-sinc: the staircase bound, abs-grows ticks from R = 30π', async ({ page }) => {
    const fig = await open(page, 'ray-abs-sinc');
    await expect.poll(() => inked(fig.locator('canvas'))).toBeGreaterThan(50);
    const k = logPos(0.5, 400 * Math.PI, 30 * Math.PI);
    await sliders(fig).first().fill(String(k - 2));
    expect(await tasks(page)).toEqual([]);
    await sliders(fig).first().fill(String(k));
    await expect.poll(() => tasks(page)).toContain('fig-dev-t-ray-abs-sinc:abs-grows');
    expect(await num(fig, 'bound')).toBeGreaterThan(1.9);
    expect(await num(fig, 'F')).toBeGreaterThan(await num(fig, 'bound'));
  });

  test('dirichlet-fail: F grows past ½ ln R; no-monotone ticks from R = 1000', async ({ page }) => {
    const fig = await open(page, 'ray-dirichlet');
    await expect.poll(() => inked(fig.locator('canvas'))).toBeGreaterThan(50);
    const k = logPos(1, 400 * Math.PI, 1000);
    await sliders(fig).first().fill(String(k - 2));
    expect(await tasks(page)).toEqual([]);
    await sliders(fig).first().fill(String(k));
    await expect.poll(() => tasks(page)).toContain('fig-dev-t-ray-dirichlet:no-monotone');
    const R = await num(fig, 'R');
    const dev = (await num(fig, 'F')) - Math.log(R) / 2;
    expect(dev).toBeGreaterThan(0.5);
    expect(dev).toBeLessThan(1.5);
  });

  test('sin(x³): draws, a probe, and the read-out says it converges without a value', async ({ page }) => {
    const fig = await open(page, 'ray-sin-x3');
    await expect.poll(() => inked(fig.locator('canvas'))).toBeGreaterThan(50);
    await expect(fig.locator('[data-readout="F"]')).toHaveAttribute('data-exact', 'false');
    await expect(fig.locator('[data-readout="limit"]')).toHaveAttribute('data-shown', 'false');
    await sliders(fig).first().fill('600');
    await expect.poll(() => num(fig, 'R')).toBeCloseTo(5, 9);
  });
});

test.describe('ImproperTail: point', () => {
  test('p0: F(ε) = (1 − √ε)/(1/2), limit 2; shrink-eps ticks from ε = 0.001, not before', async ({ page }) => {
    const fig = await open(page, 'point-p0');
    await expect.poll(() => inked(fig.locator('canvas'))).toBeGreaterThan(50);
    await expect(sliders(fig).first()).toHaveAttribute('dir', 'ltr');
    const eps = await num(fig, 'eps');
    expect(await num(fig, 'F')).toBeCloseTo((1 - Math.sqrt(eps)) / 0.5, 10);
    expect(await num(fig, 'limit')).toBe(2);
    await sliders(fig).first().fill('299');
    await expect.poll(() => num(fig, 'eps')).toBeGreaterThan(0.001);
    expect(await tasks(page)).toEqual([]);
    await sliders(fig).first().fill('300');
    await expect.poll(() => tasks(page)).toContain('fig-dev-t-point-p0:shrink-eps');
    expect(await num(fig, 'eps')).toBeCloseTo(0.001, 12);
    expect(await num(fig, 'F')).toBeCloseTo((1 - Math.sqrt(0.001)) / 0.5, 10);
    expect(await num(fig, 'gap')).toBeCloseTo(2 - (1 - Math.sqrt(0.001)) / 0.5, 10);
  });

  test('p0 with p = 1 diverges (F = −ln ε)', async ({ page }) => {
    const fig = await open(page, 'point-p0');
    await sliders(fig).nth(1).fill('1');
    await sliders(fig).first().fill('600');
    await expect.poll(() => num(fig, 'F')).toBeCloseTo(-Math.log(1e-6), 8);
    await expect(fig.locator('[data-readout="limit"]')).toContainText('מתבדר');
  });

  test('ln: F(ε) = −1 − ε ln ε + ε, limit −1', async ({ page }) => {
    const fig = await open(page, 'point-ln');
    await expect.poll(() => inked(fig.locator('canvas'))).toBeGreaterThan(50);
    const eps = await num(fig, 'eps');
    expect(await num(fig, 'F')).toBeCloseTo(-1 - eps * Math.log(eps) + eps, 12);
    expect(await num(fig, 'limit')).toBe(-1);
    await sliders(fig).first().fill('600');
    await expect.poll(() => num(fig, 'F')).toBeCloseTo(-1 - 1e-6 * Math.log(1e-6) + 1e-6, 12);
  });
});

test.describe('ImproperTail: both', () => {
  const SQRT_PI = Math.sqrt(Math.PI);
  /** Γ(s) not shown: "—" with no number behind it, and the limit reported hidden */
  const hidden = async (fig: Locator) => {
    await expect(fig.locator('[data-readout="gamma"] [data-value]')).toContainText('—');
    await expect(fig.locator('[data-readout="gamma"] [data-num]')).toHaveCount(0);
    await expect(fig.locator('[data-readout="limit"]')).toHaveAttribute('data-shown', 'false');
  };

  test('gamma, showLimit false (default): Γ(s) reads "—" at every s; s = 0.5 ticks gamma-half', async ({ page }) => {
    const fig = await open(page, 'both-gamma');
    await expect.poll(() => inked(fig.locator('canvas'))).toBeGreaterThan(50);
    await hidden(fig);
    await expect(fig.locator('[data-readout="F"]')).toHaveAttribute('data-exact', 'false');
    const F0 = await num(fig, 'F');
    expect(F0).toBeLessThan(SQRT_PI / 2);
    await sliders(fig).nth(2).fill('3');
    await expect.poll(() => num(fig, 'param')).toBe(3);
    await hidden(fig);
    await sliders(fig).nth(2).fill('0.5');
    await expect.poll(() => tasks(page)).toContain('fig-dev-t-both-gamma:gamma-half');
    await hidden(fig);
  });

  test('gamma: the ε and R sliders change F; at s = 3 the probe F comes close to 2', async ({ page }) => {
    const fig = await open(page, 'both-gamma');
    const F0 = await num(fig, 'F');
    await sliders(fig).first().fill('600');
    await expect.poll(() => num(fig, 'F')).toBeGreaterThan(F0);
    await sliders(fig).nth(2).fill('3');
    await expect.poll(() => num(fig, 'param')).toBe(3);
    await sliders(fig).nth(1).fill('600');
    // Γ(3) − F(10⁻⁶, 60) is below 10⁻¹⁷ (sympy): the probe agrees with Γ(3) = 2
    await expect.poll(() => num(fig, 'F')).toBeCloseTo(2, 6);
  });

  test('gamma, showLimit true: Γ(3/2) = √π/2, Γ(3) = 2, Γ(½) = √π exactly; a non-exact Γ(s) stays hidden', async ({ page }) => {
    const fig = await open(page, 'both-gamma-proved');
    await expect(fig.locator('[data-readout="gamma"] [data-value]')).toContainText('√π/2');
    expect(await num(fig, 'gamma')).toBeCloseTo(SQRT_PI / 2, 12);
    await expect(fig.locator('[data-readout="gamma"]')).toHaveAttribute('data-exact', 'true');
    await expect(fig.locator('[data-readout="limit"]')).toHaveAttribute('data-shown', 'true');
    await sliders(fig).nth(2).fill('3');
    await expect.poll(() => num(fig, 'gamma')).toBe(2);
    await sliders(fig).nth(2).fill('0.5');
    await expect.poll(() => num(fig, 'gamma')).toBeCloseTo(SQRT_PI, 12);
    await expect(fig.locator('[data-readout="gamma"] [data-value]')).toContainText('√π');
    // s = 0.75 is neither whole nor a half-integer: its Γ is never shown
    await sliders(fig).nth(2).fill('0.75');
    await expect.poll(() => num(fig, 'param')).toBe(0.75);
    await hidden(fig);
  });

  test('a Step setting showLimit "integers" shows Γ(3) = 2, hides Γ(1.5), and ticks no task', async ({ page }) => {
    const fig = await open(page, 'both-gamma', true);
    await page.locator('.step[data-fig="fig-dev-t-both-gamma"]').nth(0).evaluate((el) => (el as HTMLElement).click());
    await expect.poll(() => num(fig, 'gamma')).toBe(2);
    expect(await num(fig, 'eps')).toBeCloseTo(0.001, 12);
    await expect(fig.locator('[data-readout="limit"]')).toHaveAttribute('data-shown', 'true');
    await sliders(fig).nth(2).fill('1.5');
    await expect.poll(() => num(fig, 'param')).toBe(1.5);
    await hidden(fig);
    expect(await tasks(page)).toEqual([]);
  });

  test('a Step setting s = 0.5 under showLimit true shows Γ(½) = √π', async ({ page }) => {
    const fig = await open(page, 'both-gamma-proved', true);
    await page.locator('.step[data-fig="fig-dev-t-both-gamma-proved"]').nth(0).evaluate((el) => (el as HTMLElement).click());
    await expect.poll(() => num(fig, 'gamma')).toBeCloseTo(SQRT_PI, 12);
  });
});

test.describe('ImproperTail: compare', () => {
  test('gauss1: Upper = arctan R exact, limit π/2, and Lower ≤ Upper', async ({ page }) => {
    const fig = await open(page, 'compare-gauss1');
    await expect.poll(() => inked(fig.locator('canvas'))).toBeGreaterThan(50);
    expect(await num(fig, 'bound')).toBeCloseTo(Math.atan(2), 12);
    expect(await num(fig, 'limit')).toBeCloseTo(Math.PI / 2, 12);
    await expect(fig.locator('[data-readout="limit"] [data-value]')).toContainText('π/2');
    expect(await num(fig, 'lower')).toBeLessThan(await num(fig, 'bound'));
    // erf(2)·√π/2 = 0.8820813907624215
    expect(await num(fig, 'lower')).toBeCloseTo(0.8820813907624215, 8);
  });

  test('below: ½ ln R and 2 ln(1 + √R) − 2 ln 2; squeeze-up ticks from R = 1000', async ({ page }) => {
    const fig = await open(page, 'compare-below');
    await expect.poll(() => inked(fig.locator('canvas'))).toBeGreaterThan(50);
    await sliders(fig).first().fill('449');
    expect(await tasks(page)).toEqual([]);
    await sliders(fig).first().fill('450');
    await expect.poll(() => tasks(page)).toContain('fig-dev-t-compare-below:squeeze-up');
    const R = await num(fig, 'R');
    expect(await num(fig, 'lower')).toBeCloseTo(Math.log(R) / 2, 8);
    expect(await num(fig, 'bound')).toBeCloseTo(2 * Math.log(1 + Math.sqrt(R)) - 2 * Math.LN2, 8);
    await expect(fig.locator('[data-readout="limit"]')).toContainText('מתבדר');
    expect(logR(1, 1e4, 450)).toBeCloseTo(1000, 6);
  });

  test('gauss-squeeze: the bracket at n = 3, width < 0.035 first at n = 20 (ticks squeeze), no limit shown', async ({ page }) => {
    const fig = await open(page, 'compare-squeeze');
    await expect.poll(() => inked(fig.locator('canvas'))).toBeGreaterThan(50);
    await expect(fig.locator('[data-readout="limit"]')).toHaveAttribute('data-shown', 'false');
    expect(await num(fig, 'param')).toBe(3);
    // n = 3: √3·W₇ = √3·16/35 = 0.79180, √3·W₄ = √3·3π/16 = 1.02014 (sympy)
    const b = fig.locator('[data-readout="bracket"]');
    expect(Number(await b.getAttribute('data-lo'))).toBeCloseTo(Math.sqrt(3) * (16 / 35), 12);
    expect(Number(await b.getAttribute('data-hi'))).toBeCloseTo(Math.sqrt(3) * ((3 * Math.PI) / 16), 12);
    await sliders(fig).first().fill('19');
    await expect.poll(() => num(fig, 'bracket')).toBeCloseTo(0.0350091562, 8);
    expect(await tasks(page)).toEqual([]);
    await sliders(fig).first().fill('20');
    await expect.poll(() => tasks(page)).toContain('fig-dev-t-compare-squeeze:squeeze');
    expect(await num(fig, 'bracket')).toBeCloseTo(0.0332562411, 8);
  });
});

test('every preset draws at 390 px with no sideways scroll', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto('/dev/figures-ch3a/');
  const keys = [
    'ray-p', 'ray-p-nolimit', 'ray-exp', 'ray-spikes', 'ray-spikes-tall', 'ray-sinc', 'ray-abs-sinc', 'ray-dirichlet', 'ray-sin-x3',
    'point-p0', 'point-ln', 'both-gamma', 'both-gamma-proved', 'compare-gauss1', 'compare-below', 'compare-squeeze',
  ];
  for (const key of keys) {
    const canvas = page.locator(`#fig-dev-t-${key} canvas`);
    await canvas.scrollIntoViewIfNeeded();
    await hydrated(canvas);
    await expect.poll(() => inked(canvas), { message: key }).toBeGreaterThan(50);
  }
  const { sw, cw } = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
  expect(sw).toBeLessThanOrEqual(cw);
});
