import { expect, test, type Locator, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/8-5/';
const FIG = 'fig-8-5a';

/** The number behind a read-out (Bernstein puts it in [data-num]). */
const num = (fig: Locator, key: string) =>
  fig.locator(`[data-readout="${key}"] [data-num]`).first().getAttribute('data-num').then(Number);
const ro = (fig: Locator, key: string) => fig.locator(`[data-readout="${key}"]`);

/** The logarithmic n slider (the first range input): position v gives n = round(10^(v/100)); 120 → 16, 140 → 25, 260 → 400. */
const setN = (fig: Locator, v: number) => fig.locator('input[type=range]').first().fill(String(v));

const tasks = async (page: Page) => (await progress(page))?.tasks ?? {};

/** B_n|x − 1/2| at x = 1/2, exact (sympy, 2026-12-11): n = 100 and n = 400. */
const ERR_100 = 0.039794618693589384;
const ERR_400 = 0.019934650981896465;
/** e_64 = C(64,32)/2^65 (Claim 8.5.1a), and B_120 sqrt|x − 1/2| at 1/2 (log-space Python, 2026-12-11; a float probe). */
const ERR_64 = 0.049673376873983446;
const SQRTABS_120 = 0.17298;

/** Bring the figure into view and wait for its island. */
async function figure(page: Page) {
  const f = page.locator(`#${FIG}`);
  await f.scrollIntoViewIfNeeded();
  await hydrated(f.locator('canvas'));
  return f;
}

/** Click a text step by its id and wait until the figure shows its n. */
async function step(page: Page, fig: Locator, id: string, n: number) {
  const s = page.locator(`#${id}`);
  await s.scrollIntoViewIfNeeded();
  await s.click();
  await expect.poll(() => num(fig, 'n')).toBe(n);
}

/** Click the k-th Explore step (0-based) and wait until the figure shows its n. */
async function exploreStep(page: Page, fig: Locator, k: number, n: number) {
  const s = page.locator(`.step[data-fig="${FIG}"]`).nth(k);
  await s.scrollIntoViewIfNeeded();
  await s.click();
  await expect.poll(() => num(fig, 'n')).toBe(n);
}

test.describe('lesson 8.5: the rate of approximation, consequences and the limits of the theorem', () => {
  test('the figure draws, in LTR math space, with the props state (|x − 1/2|, n = 10: the corner error is exactly 63/512)', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await figure(page);
    await expect(page.locator('.sim-stage canvas')).toHaveCount(1);
    await expect(fig.locator('.sim-stage')).toHaveCSS('direction', 'ltr');
    await expect.poll(() => inked(fig.locator('canvas'))).toBeGreaterThan(50);
    await freezeSteps(page);
    await fig.getByRole('button', { name: 'איפוס' }).click();
    await expect.poll(() => num(fig, 'n')).toBe(10);
    await expect(ro(fig, 'err-x')).toHaveAttribute('data-exact', 'true');
    await expect(ro(fig, 'err-x')).toHaveAttribute('data-frac', '63/512');
    await expect(ro(fig, 'lip-bound')).toHaveAttribute('data-L', '1');
    expect(await num(fig, 'lip-bound')).toBeCloseTo(1 / (2 * Math.sqrt(10)), 12);
  });

  test('the first Explore step ticks no task; n = 16 (true error below 0.1) does not tick lip-under, n = 25 (bound 0.1) does', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await figure(page);
    await exploreStep(page, fig, 0, 10);
    await page.waitForTimeout(300);
    expect((await tasks(page))[`${FIG}:lip-under`]).toBeFalsy();
    await freezeSteps(page);
    await setN(fig, 120);
    await expect.poll(() => num(fig, 'n')).toBe(16);
    await expect(ro(fig, 'err-x')).toHaveAttribute('data-frac', '6435/65536');
    expect(await num(fig, 'lip-bound')).toBeGreaterThan(0.1);
    await page.waitForTimeout(300);
    expect((await tasks(page))[`${FIG}:lip-under`]).toBeFalsy();
    await setN(fig, 140);
    await expect.poll(() => num(fig, 'n')).toBe(25);
    await expect(ro(fig, 'err-x')).toHaveAttribute('data-frac', '676039/8388608');
    expect(await num(fig, 'lip-bound')).toBeCloseTo(0.1, 12);
    await expect.poll(async () => (await tasks(page))[`${FIG}:lip-under`]).toBeTruthy();
  });

  test('the second Explore step shows √|x − 1/2| without a Lipschitz bound, its error at 1/2 a probe', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await figure(page);
    await exploreStep(page, fig, 1, 30);
    await expect(ro(fig, 'lip-bound')).toHaveCount(0);
    await expect(ro(fig, 'err-x')).toHaveAttribute('data-exact', 'false');
    expect(await num(fig, 'err-x')).toBeCloseTo(0.23794, 3);
  });

  test('the text steps: n = 400 halves the corner error (the prediction), and the remarks drive the figure; no step ticks a task', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await figure(page);
    await step(page, fig, 'rate', 100);
    expect(await num(fig, 'err-x')).toBeCloseTo(ERR_100, 10);
    expect(await num(fig, 'lip-bound')).toBeCloseTo(0.05, 12);
    await step(page, fig, 'corner', 64);
    expect(await num(fig, 'err-x')).toBeCloseTo(ERR_64, 10);
    await step(page, fig, 'non-lipschitz', 120);
    await expect(ro(fig, 'lip-bound')).toHaveCount(0);
    expect(await num(fig, 'err-x')).toBeCloseTo(SQRTABS_120, 3);
    await step(page, fig, 'prediction-resolved', 400);
    expect(await num(fig, 'err-x')).toBeCloseTo(ERR_400, 10);
    expect(ERR_100 / ERR_400).toBeCloseTo(2, 1);
    expect(await num(fig, 'lip-bound')).toBeCloseTo(0.025, 12);
    await step(page, fig, 'moments', 100);
    await step(page, fig, 'on-r', 30);
    await step(page, fig, 'not-taylor', 100);
    await step(page, fig, 'limit-of-polynomials', 100);
    await expect(ro(fig, 'lip-bound')).toHaveCount(0);
    await page.waitForTimeout(300);
    expect((await tasks(page))[`${FIG}:lip-under`]).toBeFalsy();
  });

  test('the Check has its five bank questions, and worked solutions stay closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of ['Q-8.5-lip-bound', 'Q-8.5-n-needed', 'Q-8.5-moments', 'Q-8.5-consequences', 'Q-8.5-on-R']) {
      await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    }
    const examples = page.locator('[id^="ex-8-5-"]');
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
