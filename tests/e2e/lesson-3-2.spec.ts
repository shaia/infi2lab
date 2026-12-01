import { expect, test, type Locator, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/3-2/';

/** The exact number behind a read-out (ImproperTail puts it in [data-num]). */
const num = (fig: Locator, key: string) =>
  fig.locator(`[data-readout="${key}"] [data-num]`).first().getAttribute('data-num').then(Number);

const slider = (fig: Locator) => fig.locator('input[type=range]').first();

/** Slider positions 0 … 600. Point mode: ε = 10^(−6k/600), so ε ≤ 10⁻³ from k = 300 on.
 *  Ray mode, preset 'p': R logarithmic on [1, 10⁴], R = 10^(4k/600). */
const K = 600;
const posEps = (eps: number) => Math.round((-K * Math.log10(eps)) / 6);
const posR = (R: number) => Math.ceil((K * Math.log10(R)) / 4 - 1e-9);

/** Bring a figure into view, wait for its island, stop text steps from driving it, and reset it. */
async function ready(page: Page, fig: string) {
  const f = page.locator(`#${fig}`);
  await f.scrollIntoViewIfNeeded();
  await hydrated(f.locator('canvas'));
  await freezeSteps(page);
  await f.getByRole('button', { name: 'איפוס' }).click();
  return f;
}

test.describe('lesson 3.2: substitution in an improper integral', () => {
  test('the figure draws, in LTR math space', async ({ page }) => {
    await page.goto(LESSON);
    const canvases = page.locator('.sim-stage canvas');
    await expect(canvases).toHaveCount(1);
    const c = canvases.first();
    await c.scrollIntoViewIfNeeded();
    await expect(c).toHaveCSS('direction', 'ltr');
    await expect.poll(() => inked(c)).toBeGreaterThan(50);
  });

  test('only the learner moving ε to 10⁻³ ticks shrink-eps (x^(−1/2) on (0,1], F(ε) = 2 − 2√ε)', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-3-2a');
    await expect.poll(() => num(fig, 'eps')).toBeCloseTo(0.1, 10);
    await expect.poll(() => num(fig, 'F')).toBeCloseTo(2 - 2 * Math.sqrt(0.1), 9);
    await slider(fig).fill(String(posEps(1e-3) - 10));
    await expect.poll(() => num(fig, 'eps')).toBeGreaterThan(1e-3);
    expect((await progress(page))?.tasks?.['fig-3-2a:shrink-eps']).toBeFalsy();
    await slider(fig).fill(String(posEps(1e-3)));
    await expect.poll(() => num(fig, 'eps')).toBeLessThanOrEqual(1e-3 * (1 + 1e-9));
    await expect.poll(() => num(fig, 'F')).toBeCloseTo(2 - 2 * Math.sqrt(1e-3), 9);
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-3-2a:shrink-eps']).toBeTruthy();
  });

  test('settle ticks only after the learner moves R past 100 on the ray with p = 2 (the step itself ticks nothing)', async ({ page }) => {
    await page.goto(LESSON);
    const fig = page.locator('#fig-3-2a');
    await fig.scrollIntoViewIfNeeded();
    await hydrated(fig.locator('canvas'));
    // the last Explore step puts the figure on the ray, p = 2, R = 3
    const step = page.locator('.step[data-fig="fig-3-2a"]').nth(3);
    await step.scrollIntoViewIfNeeded();
    await step.click();
    await expect.poll(() => num(fig, 'param')).toBeCloseTo(2, 10);
    await expect.poll(() => num(fig, 'R')).toBeCloseTo(3, 10);
    await freezeSteps(page);
    expect((await progress(page))?.tasks?.['fig-3-2a:settle']).toBeFalsy();
    await fig.scrollIntoViewIfNeeded();
    await slider(fig).fill(String(posR(90)));
    await expect.poll(() => num(fig, 'R')).toBeLessThan(100);
    expect((await progress(page))?.tasks?.['fig-3-2a:settle']).toBeFalsy();
    await slider(fig).fill(String(posR(120)));
    await expect.poll(() => num(fig, 'R')).toBeGreaterThan(100);
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-3-2a:settle']).toBeTruthy();
  });

  test('text steps set the figure: ∫₁^100 x^(−3/2) and ∫_0.01^1 x^(−1/2) both read 1.8, and the Explore steps tick no task', async ({ page }) => {
    await page.goto(LESSON);
    const fig = page.locator('#fig-3-2a');
    await fig.scrollIntoViewIfNeeded();
    await hydrated(fig.locator('canvas'));
    // Corollary 3.2.2: the ray x^(−3/2) at R = 100, F(R) = 2 − 2/√100 = 1.8
    const recip = page.locator('#reciprocal-substitution');
    await recip.scrollIntoViewIfNeeded();
    await recip.click();
    await expect.poll(() => num(fig, 'param')).toBeCloseTo(1.5, 10);
    await expect.poll(() => num(fig, 'R')).toBeCloseTo(100, 8);
    await expect.poll(() => num(fig, 'F')).toBeCloseTo(1.8, 9);
    // Proposition 3.2.1: the point x^(−1/2) at ε = 1/100, F(ε) = 2 − 2√0.01 = 1.8, the same number
    const sub = page.locator('#substitution-improper');
    await sub.scrollIntoViewIfNeeded();
    await sub.click();
    await expect.poll(() => num(fig, 'param')).toBeCloseTo(0.5, 10);
    await expect.poll(() => num(fig, 'eps')).toBeCloseTo(0.01, 10);
    await expect.poll(() => num(fig, 'F')).toBeCloseTo(1.8, 9);
    // walk the Explore steps, which visit ε = 0.01 with p = 1 and the ray with p = 2
    for (const s of await page.locator('.step[data-fig="fig-3-2a"]').all()) {
      await s.scrollIntoViewIfNeeded();
      await page.waitForTimeout(120);
    }
    await page.waitForTimeout(400);
    const tasks = (await progress(page))?.tasks ?? {};
    for (const t of ['shrink-eps', 'settle']) expect(tasks[`fig-3-2a:${t}`]).toBeFalsy();
  });

  test('the Check has its six bank questions, and worked solutions stay closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of [
      'Q-3.2-sub-point-ray',
      'Q-3.2-sub-ray',
      'Q-3.2-sub-together',
      'Q-3.2-shift-divergent',
      'Q-3.2-which-sub',
      'Q-3.2-sub-sqrt',
    ]) {
      await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    }
    const examples = page.locator('[id^="ex-3-2-"]');
    await expect(examples).toHaveCount(6);
    for (let i = 0; i < 6; i++) await expect(examples.nth(i).locator('details').first()).not.toHaveAttribute('open', '');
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
