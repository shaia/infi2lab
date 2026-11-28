import { expect, test, type Locator, type Page } from '@playwright/test';
import { hydrated, inked, progress } from './helpers';

/** SubstitutionMap, PartsArea, PowerSine and LogFactorial on the test-only page /dev/figures-ch2a/ (ids fig-dev-s-*, fig-dev-p-*, fig-dev-w-*, fig-dev-l). */

/** `steps`: wire the page's text steps to the figures (?steps); off by default, so scrolling cannot reset a figure */
const open = async (page: Page, id: string, steps = false) => {
  await page.goto(steps ? '/dev/figures-ch2a/?steps' : '/dev/figures-ch2a/');
  const fig = page.locator(`#${id}`);
  await fig.scrollIntoViewIfNeeded();
  await hydrated(fig.locator('canvas'));
  // a step the scroll brought to mid-screen has fired by now
  if (steps) await page.waitForTimeout(400);
  return fig;
};

const num = async (fig: Locator, name: string) => Number(await fig.locator(`[data-readout="${name}"] [data-num]`).first().getAttribute('data-num'));
const tasks = async (page: Page) => Object.keys((await progress(page))?.tasks ?? {});
const slider = (fig: Locator) => fig.locator('input[type=range]');

/** ln k! as a sum of logs */
const lnFact = (n: number) => {
  let s = 0;
  for (let k = 2; k <= n; k++) s += Math.log(k);
  return s;
};
const dOf = (n: number) => lnFact(n) - (n + 0.5) * Math.log(n) + n;

test.describe('SubstitutionMap', () => {
  test('draws in LTR math space; the slice integral above and below are the same exact number', async ({ page }) => {
    const fig = await open(page, 'fig-dev-s-xex2');
    await expect.poll(() => inked(fig.locator('canvas'))).toBeGreaterThan(50);
    await expect(fig.locator('.sim-stage')).toHaveCSS('direction', 'ltr');
    await expect(slider(fig)).toHaveAttribute('dir', 'ltr');
    // x = 0.4, h = 0.1, φ = x², F = e^u: e^0.25 − e^0.16
    const want = Math.exp(0.25) - Math.exp(0.16);
    expect(await num(fig, 'slice-src')).toBeCloseTo(want, 12);
    expect(await num(fig, 'slice-tgt')).toBeCloseTo(want, 12);
    expect(await num(fig, 'total-src')).toBeCloseTo(Math.E - 1, 12);
    expect(await num(fig, 'total-tgt')).toBeCloseTo(Math.E - 1, 12);
    expect(await num(fig, 'phi')).toBeCloseTo(0.16, 12);
  });

  test('the slider moves the slice and changes the read-outs; three positions tick slice-match', async ({ page }) => {
    const fig = await open(page, 'fig-dev-s-xex2');
    await slider(fig).fill('0');
    await expect.poll(() => num(fig, 'slice-src')).toBeCloseTo(Math.exp(0.01) - 1, 12);
    expect(await tasks(page)).toEqual([]);
    await slider(fig).fill('100');
    await slider(fig).fill('200');
    await expect.poll(() => tasks(page)).toContain('fig-dev-s-xex2:slice-match');
    // x = 200/240, x + h = 200/240 + 0.1
    const x = 200 / 240;
    await expect.poll(() => num(fig, 'slice-tgt')).toBeCloseTo(Math.exp((x + 0.1) ** 2) - Math.exp(x ** 2), 12);
  });

  test('x2fold: the image runs left while x < 0 and right while x > 0; fold-back ticks after both', async ({ page }) => {
    const fig = await open(page, 'fig-dev-s-x2fold');
    await expect(fig.locator('[data-readout="dir"]')).toHaveAttribute('data-dir', 'left');
    expect(await num(fig, 'total-src')).toBeCloseTo(Math.sin(4) - Math.sin(1), 12);
    // x = −1 + k/80: k = 40 gives the slice [−0.5, −0.2] inside [−1, 0); k = 96 gives [0.2, 0.5] inside (0, 1]
    await slider(fig).fill('40');
    await expect(fig.locator('[data-readout="dir"]')).toHaveAttribute('data-dir', 'left');
    expect(await tasks(page)).not.toContain('fig-dev-s-x2fold:fold-back');
    await slider(fig).fill('96');
    await expect(fig.locator('[data-readout="dir"]')).toHaveAttribute('data-dir', 'right');
    await expect.poll(() => tasks(page)).toContain('fig-dev-s-x2fold:fold-back');
    // the slice [0.2, 0.5] has image [0.04, 0.25]: sin 0.25 − sin 0.04
    expect(await num(fig, 'slice-src')).toBeCloseTo(Math.sin(0.25) - Math.sin(0.04), 12);
  });

  test('every preset has equal totals on both sides: tan (ln 2), sqrtsub (π/6), semicircle (π/4)', async ({ page }) => {
    for (const [id, want] of [['tan', Math.LN2], ['sqrtsub', Math.PI / 6], ['semicircle', Math.PI / 4]] as const) {
      const fig = await open(page, `fig-dev-s-${id}`);
      await expect.poll(() => inked(fig.locator('canvas')), { message: id }).toBeGreaterThan(50);
      expect(await num(fig, 'total-src')).toBeCloseTo(want, 12);
      expect(await num(fig, 'total-tgt')).toBeCloseTo(want, 12);
    }
  });

  test('a Step sets x and h and ticks no task; the learner then ticks fold-back', async ({ page }) => {
    const fig = await open(page, 'fig-dev-s-x2fold', true);
    await page.locator('.step[data-fig="fig-dev-s-x2fold"]').nth(0).evaluate((el) => (el as HTMLElement).click());
    // x = −1 + 0.6·3 = 0.8, h = 0.5: k = 144, the slice [0.8, 1.3]
    await expect(slider(fig)).toHaveValue('144');
    await expect.poll(() => num(fig, 'slice-src')).toBeCloseTo(Math.sin(1.69) - Math.sin(0.64), 12);
    expect(await tasks(page)).toEqual([]);
    // the learner's own moves: inside [−1, 0), then inside (0, 1]
    await slider(fig).fill('20');
    await slider(fig).fill('90');
    await expect.poll(() => tasks(page)).toContain('fig-dev-s-x2fold:fold-back');
  });
});

test.describe('PartsArea', () => {
  test('the four numbers are closed forms and A + B = [uv] (xex, t₁ = 1.5·133/200)', async ({ page }) => {
    const fig = await open(page, 'fig-dev-p-xex');
    await expect.poll(() => inked(fig.locator('canvas'))).toBeGreaterThan(50);
    await expect(fig.locator('.sim-stage')).toHaveCSS('direction', 'ltr');
    await expect(slider(fig)).toHaveAttribute('dir', 'ltr');
    const t = (1.5 * 133) / 200;
    expect(await num(fig, 'vdu')).toBeCloseTo(Math.exp(t) - 1, 12);
    expect(await num(fig, 'udv')).toBeCloseTo((t - 1) * Math.exp(t) + 1, 12);
    expect(await num(fig, 'sum')).toBeCloseTo(t * Math.exp(t), 12);
    expect(await num(fig, 'bracket')).toBeCloseTo(t * Math.exp(t), 12);
    await expect(fig.locator('[data-readout="udv"]')).toContainText('זה האינטגרל שרצינו');
    await expect(fig.locator('[data-readout="vdu"]')).toContainText('וזה האינטגרל שאנחנו יודעים לחשב');
  });

  test('the slider changes the read-outs and three positions tick drag-end', async ({ page }) => {
    const fig = await open(page, 'fig-dev-p-xex');
    await slider(fig).fill('200');
    await expect.poll(() => num(fig, 'vdu')).toBeCloseTo(Math.exp(1.5) - 1, 12);
    await slider(fig).fill('0');
    await expect.poll(() => num(fig, 'udv')).toBeCloseTo(0, 12);
    expect(await tasks(page)).toEqual([]);
    await slider(fig).fill('100');
    await expect.poll(() => tasks(page)).toContain('fig-dev-p-xex:drag-end');
  });

  test('lnx and arcsin: ∫ u dv in closed form', async ({ page }) => {
    const lnx = await open(page, 'fig-dev-p-lnx');
    // t₁ = 1 + (e² − 1)·k/200 with k = round(((2 − 1)/(e² − 1))·200)
    const k = Math.round(((2 - 1) / (Math.E ** 2 - 1)) * 200);
    const t = 1 + ((Math.E ** 2 - 1) * k) / 200;
    expect(await num(lnx, 'udv')).toBeCloseTo(t * Math.log(t) - t + 1, 12);
    const as = await open(page, 'fig-dev-p-arcsin');
    const ka = Math.round((0.8 / 0.95) * 200);
    const ta = (0.95 * ka) / 200;
    expect(await num(as, 'udv')).toBeCloseTo(ta * Math.asin(ta) + Math.sqrt(1 - ta * ta) - 1, 12);
  });

  test('a Step sets t₁ and ticks no task', async ({ page }) => {
    const fig = await open(page, 'fig-dev-p-xex', true);
    await page.locator('.step[data-fig="fig-dev-p-xex"]').nth(0).evaluate((el) => (el as HTMLElement).click());
    await expect(slider(fig)).toHaveValue('50');
    expect(await tasks(page)).toEqual([]);
  });
});

test.describe('PowerSine', () => {
  test('power: W₈ = 35π/256, the ratio and n·Wₙ·Wₙ₋₁ = π/2', async ({ page }) => {
    const fig = await open(page, 'fig-dev-w-power');
    await expect.poll(() => inked(fig.locator('canvas'))).toBeGreaterThan(50);
    await expect(slider(fig)).toHaveAttribute('dir', 'ltr');
    await expect(fig.locator('[data-readout="W"] [data-value]')).toContainText('35π/256');
    expect(await num(fig, 'W')).toBeCloseTo((35 * Math.PI) / 256, 12);
    // W₇ = 16/35
    expect(await num(fig, 'ratio')).toBeCloseTo(((35 * Math.PI) / 256) / (16 / 35), 12);
    await expect(fig.locator('[data-readout="identity"] [data-value]')).toContainText('π/2 ✓');
    expect(await num(fig, 'identity')).toBeCloseTo(Math.PI / 2, 12);
    await expect(fig.locator('[data-readout="legend"]')).toBeVisible();
  });

  test('power: raising n shrinks W; shrink ticks at n = 20 and ratio-near-one at n = 25, not before', async ({ page }) => {
    const fig = await open(page, 'fig-dev-w-power');
    const w8 = await num(fig, 'W');
    await slider(fig).fill('19');
    await expect.poll(() => num(fig, 'W')).toBeLessThan(w8);
    expect(await tasks(page)).toEqual([]);
    await slider(fig).fill('20');
    await expect.poll(() => tasks(page)).toContain('fig-dev-w-power:shrink');
    await slider(fig).fill('24');
    expect(await tasks(page)).not.toContain('fig-dev-w-power:ratio-near-one');
    await slider(fig).fill('25');
    await expect.poll(() => tasks(page)).toContain('fig-dev-w-power:ratio-near-one');
    expect(await num(fig, 'ratio')).toBeGreaterThan(0.98);
  });

  test('power: n = 0 has no ratio, W₀ = π/2', async ({ page }) => {
    const fig = await open(page, 'fig-dev-w-power');
    await slider(fig).fill('0');
    await expect(fig.locator('[data-readout="W"] [data-value]')).toContainText('π/2');
    await expect(fig.locator('[data-readout="ratio"] [data-num]')).toHaveCount(0);
  });

  test('wallis: Pₙ, the gap and the bracket ratio; wallis-close ticks at n = 39, not at 38', async ({ page }) => {
    const fig = await open(page, 'fig-dev-w-wallis');
    await expect.poll(() => inked(fig.locator('canvas'))).toBeGreaterThan(50);
    const P = (n: number) => {
      let v = 1;
      for (let k = 1; k <= n; k++) v *= ((2 * k) / (2 * k - 1)) * ((2 * k) / (2 * k + 1));
      return v;
    };
    expect(await num(fig, 'P')).toBeCloseTo(P(10), 12);
    expect(await num(fig, 'gap')).toBeCloseTo(Math.PI / 2 - P(10), 12);
    // 1 < W₂ₙ/W₂ₙ₊₁ < (2n + 1)/(2n), and it equals (π/2)/Pₙ
    const r = await num(fig, 'ratio');
    expect(r).toBeGreaterThan(1);
    expect(r).toBeLessThan(21 / 20);
    expect(r).toBeCloseTo(Math.PI / 2 / P(10), 10);
    await slider(fig).fill('38');
    await expect.poll(() => num(fig, 'P')).toBeCloseTo(P(38), 12);
    expect(await tasks(page)).toEqual([]);
    await slider(fig).fill('39');
    await expect.poll(() => tasks(page)).toContain('fig-dev-w-wallis:wallis-close');
  });

  test('a Step sets mode state and ticks no task', async ({ page }) => {
    const fig = await open(page, 'fig-dev-w-power', true);
    await page.locator('.step[data-fig="fig-dev-w-power"]').nth(0).evaluate((el) => (el as HTMLElement).click());
    await expect(slider(fig)).toHaveValue('5');
    await expect.poll(() => num(fig, 'W')).toBeCloseTo(8 / 15, 12);
    await expect(fig.locator('[data-readout="legend"]')).toHaveCount(0);
    expect(await tasks(page)).toEqual([]);
  });
});

test.describe('LogFactorial', () => {
  test('read-outs at n = 6: ln 6!, ∫₁ⁿ ln, dₙ and the Stirling ratio', async ({ page }) => {
    const fig = await open(page, 'fig-dev-l');
    await expect.poll(() => inked(fig.locator('canvas'))).toBeGreaterThan(50);
    await expect(fig.locator('.sim-stage')).toHaveCSS('direction', 'ltr');
    await expect(slider(fig)).toHaveAttribute('dir', 'ltr');
    expect(await num(fig, 'lnfact')).toBeCloseTo(Math.log(720), 12);
    expect(await num(fig, 'integral')).toBeCloseTo(6 * Math.log(6) - 6 + 1, 12);
    expect(await num(fig, 'd')).toBeCloseTo(dOf(6), 12);
    expect(await num(fig, 'ratio')).toBeCloseTo(720 / (Math.sqrt(12 * Math.PI) * (6 / Math.E) ** 6), 10);
  });

  test('the ratio falls below 1.01 first at n = 9: ratio-close ticks at 9, not at 8', async ({ page }) => {
    const fig = await open(page, 'fig-dev-l');
    await slider(fig).fill('8');
    await expect.poll(() => num(fig, 'ratio')).toBeGreaterThan(1.01);
    expect(await tasks(page)).toEqual([]);
    await slider(fig).fill('9');
    await expect.poll(() => num(fig, 'ratio')).toBeLessThan(1.01);
    await expect.poll(() => tasks(page)).toContain('fig-dev-l:ratio-close');
  });

  test('chord-gap ticks after the learner turns the tangents on and moves n', async ({ page }) => {
    const fig = await open(page, 'fig-dev-l');
    const toggle = fig.getByRole('button', { name: 'משיקים' });
    await expect(toggle).toHaveAttribute('aria-pressed', 'false');
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-pressed', 'true');
    expect(await tasks(page)).not.toContain('fig-dev-l:chord-gap');
    await slider(fig).fill('7');
    await expect.poll(() => tasks(page)).toContain('fig-dev-l:chord-gap');
  });

  test('a Step sets n and the tangents and ticks no task', async ({ page }) => {
    const fig = await open(page, 'fig-dev-l', true);
    await page.locator('.step[data-fig="fig-dev-l"]').nth(0).evaluate((el) => (el as HTMLElement).click());
    await expect(slider(fig)).toHaveValue('12');
    await expect(fig.getByRole('button', { name: 'משיקים' })).toHaveAttribute('aria-pressed', 'true');
    await expect.poll(() => num(fig, 'lnfact')).toBeCloseTo(lnFact(12), 12);
    expect(await tasks(page)).toEqual([]);
  });
});

test('every figure draws, and none widens the page at 390 px', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/dev/figures-ch2a/');
  const ids = [
    ...['xex2', 'tan', 'x2fold', 'sqrtsub', 'semicircle'].map((i) => `fig-dev-s-${i}`),
    ...['xex', 'lnx', 'arcsin'].map((i) => `fig-dev-p-${i}`),
    'fig-dev-w-power',
    'fig-dev-w-wallis',
    'fig-dev-l',
  ];
  for (const id of ids) {
    const canvas = page.locator(`#${id} canvas`);
    await canvas.scrollIntoViewIfNeeded();
    await hydrated(canvas);
    await expect.poll(() => inked(canvas), { message: id }).toBeGreaterThan(50);
  }
  const { sw, cw } = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
  expect(sw).toBeLessThanOrEqual(cw);
});
