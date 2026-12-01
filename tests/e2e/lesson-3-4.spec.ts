import { expect, test, type Locator, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/3-4/';

/** The exact number behind a read-out (ImproperTail and IntegralTest put it in [data-num]). */
const num = (fig: Locator, key: string) =>
  fig.locator(`[data-readout="${key}"] [data-num]`).first().getAttribute('data-num').then(Number);

const slider = (fig: Locator) => fig.locator('input[type=range]').first();
const task = async (page: Page, id: string) => (await progress(page))?.tasks?.[id];

/**
 * Slider positions (0 … 600). ImproperTail compare 'below': R logarithmic on [1, 10⁴], R = 10^(4k/600).
 * IntegralTest: N = round(10^(k/100)).
 */
const posBelow = (R: number) => Math.ceil((600 * Math.log10(R)) / 4 - 1e-9);

/** Bring a figure into view, wait for its island, stop text steps from driving it, and reset it. */
async function ready(page: Page, fig: string) {
  const f = page.locator(`#${fig}`);
  await f.scrollIntoViewIfNeeded();
  await hydrated(f.locator('canvas'));
  await freezeSteps(page);
  await f.getByRole('button', { name: 'איפוס' }).click();
  return f;
}

test.describe('lesson 3.4: comparison tests and the integral test', () => {
  test('both figures draw, in LTR math space', async ({ page }) => {
    await page.goto(LESSON);
    const canvases = page.locator('.sim-stage canvas');
    await expect(canvases).toHaveCount(2);
    for (let i = 0; i < 2; i++) {
      const c = canvases.nth(i);
      await c.scrollIntoViewIfNeeded();
      await expect(c).toHaveCSS('direction', 'ltr');
      await expect.poll(() => inked(c)).toBeGreaterThan(50);
    }
  });

  test('e^(−x²) under 1/(1 + x²): the upper integral is arctan R with the limit π/2, the lower one stays below', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-3-4a');
    // the props start at R = 3
    await expect.poll(() => num(fig, 'bound')).toBeCloseTo(Math.atan(3), 9);
    await expect(fig.locator('[data-readout="limit"]')).toHaveAttribute('data-shown', 'true');
    expect(await num(fig, 'limit')).toBeCloseTo(Math.PI / 2, 12);
    // the lower integral is a probe: ∫₀³ e^(−x²) dx = 0.886207… (sympy)
    const lower = await num(fig, 'lower');
    expect(lower).toBeCloseTo(0.886207, 5);
    expect(lower).toBeLessThan(await num(fig, 'bound'));
  });

  test('1/(2x) under 1/(x + √x): both partial integrals are exact, and pushing R to 1000 ticks squeeze-up', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-3-4a');
    await fig.getByRole('button', { name: '1/(2x) ≤ 1/(x + √x)' }).click();
    await slider(fig).fill(String(posBelow(1000) - 2));
    await expect.poll(() => num(fig, 'R')).toBeLessThan(1000);
    expect(await task(page, 'fig-3-4a:squeeze-up')).toBeFalsy();
    await slider(fig).fill(String(posBelow(1000) + 1));
    await expect.poll(() => num(fig, 'R')).toBeGreaterThan(1000);
    const R = await num(fig, 'R');
    expect(await num(fig, 'lower')).toBeCloseTo(Math.log(R) / 2, 9);
    expect(await num(fig, 'bound')).toBeCloseTo(2 * Math.log(1 + Math.sqrt(R)) - 2 * Math.log(2), 9);
    expect(await num(fig, 'lower')).toBeGreaterThan(3);
    await expect.poll(() => task(page, 'fig-3-4a:squeeze-up')).toBeTruthy();
  });

  test('the integral test: S_5 lies between 5/6 and 1.8; N = 1000 reads 1/1001 < R_N < 1/1000 and ticks tail-1000 and stairs', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-3-4b');
    await expect.poll(() => num(fig, 'N')).toBe(5);
    expect(await num(fig, 'S')).toBeCloseTo(5269 / 3600, 9);
    expect(await num(fig, 'lower')).toBeCloseTo(5 / 6, 9);
    expect(await num(fig, 'upper')).toBeCloseTo(1.8, 9);
    for (const k of [100, 200]) await slider(fig).fill(String(k));
    expect(await task(page, 'fig-3-4b:tail-1000')).toBeFalsy();
    await slider(fig).fill('300');
    await expect.poll(() => num(fig, 'N')).toBe(1000);
    await expect(fig.locator('[data-readout="tail"]')).toContainText('1/1001 < R_N < 1/1000');
    await expect.poll(() => task(page, 'fig-3-4b:tail-1000')).toBeTruthy();
    await expect.poll(() => task(page, 'fig-3-4b:stairs')).toBeTruthy();
  });

  test('a text step sets the figure, and never ticks a task; the learner then ticks euler at N = 100', async ({ page }) => {
    await page.goto(LESSON);
    const fig = page.locator('#fig-3-4b');
    await fig.scrollIntoViewIfNeeded();
    await hydrated(fig.locator('canvas'));
    // the step at #tail-estimate puts 1/x² in tail mode with N = 20
    const tail = page.locator('#tail-estimate');
    await tail.scrollIntoViewIfNeeded();
    await tail.click();
    await expect(fig.locator('[data-readout="tail"]')).toContainText('1/21 < R_N < 1/20');
    // walk the Explore steps of 3.4א, which visit R = 3, 10 and the preset 'below'
    for (const s of await page.locator('.step[data-fig="fig-3-4a"]').all()) {
      await s.scrollIntoViewIfNeeded();
      await page.waitForTimeout(120);
    }
    // the step at #sum-minus-integral puts the harmonic series with d shown, N = 10
    const d = page.locator('#sum-minus-integral');
    await d.scrollIntoViewIfNeeded();
    await d.click();
    await expect.poll(() => num(fig, 'N')).toBe(10);
    await expect(fig.locator('[data-readout="d"]')).toBeVisible();
    await page.waitForTimeout(400);
    const tasks = (await progress(page))?.tasks ?? {};
    for (const t of ['fig-3-4a:squeeze-up', 'fig-3-4b:stairs', 'fig-3-4b:tail-1000', 'fig-3-4b:euler', 'fig-3-4b:no-monotone']) {
      expect(tasks[t]).toBeFalsy();
    }
    // now the learner moves N to 100 (position 200): d_100 − γ = 0.0049917 < 0.005
    await freezeSteps(page);
    await fig.scrollIntoViewIfNeeded();
    await slider(fig).fill('200');
    await expect.poll(() => num(fig, 'N')).toBe(100);
    await expect.poll(() => num(fig, 'd')).toBeLessThan(0.5772156649015329 + 0.005);
    await expect.poll(() => task(page, 'fig-3-4b:euler')).toBeTruthy();
  });

  test('the Check has its six bank questions, and worked solutions stay closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of [
      'Q-3.4-compare-statement',
      'Q-3.4-limit-comp',
      'Q-3.4-test-statement',
      'Q-3.4-tail-upper',
      'Q-3.4-zero-ratio',
      'Q-3.4-two-ends',
    ]) {
      await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    }
    const examples = page.locator('[id^="ex-3-4-"]');
    await expect(examples).toHaveCount(6);
    await expect(examples.first().locator('details').first()).not.toHaveAttribute('open', '');
  });

  test('no sideways scroll at 390 px, with every solution open', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(LESSON);
    await page.evaluate(() => document.querySelectorAll('details').forEach((d) => d.setAttribute('open', '')));
    const { sw, cw } = await page.evaluate(() => ({
      sw: document.documentElement.scrollWidth,
      cw: document.documentElement.clientWidth,
    }));
    expect(sw).toBeLessThanOrEqual(cw);
  });
});
