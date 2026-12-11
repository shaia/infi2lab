import { expect, test, type Locator, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/8-4/';
const FIG = 'fig-8-4a';

/** The number behind a read-out (Bernstein puts it in [data-num]). */
const num = (fig: Locator, key: string) =>
  fig.locator(`[data-readout="${key}"] [data-num]`).first().getAttribute('data-num').then(Number);
const ro = (fig: Locator, key: string) => fig.locator(`[data-readout="${key}"]`);

/** The logarithmic n slider (the first range input): position v gives n = round(10^(v/100)); 120 → 16, 260 → 400. */
const setN = (fig: Locator, v: number) => fig.locator('input[type=range]').first().fill(String(v));

const tasks = async (page: Page) => (await progress(page))?.tasks ?? {};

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

test.describe('lesson 8.4: the Weierstrass approximation theorem, the proof by Bernstein polynomials', () => {
  test('the figure draws, in LTR math space, with the props state (|x − 1/2|, n = 10: the error at 1/2 is exactly 63/512)', async ({ page }) => {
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
    expect(await num(fig, 'err-x')).toBeCloseTo(63 / 512, 12);
  });

  test('the first Explore step ticks no task; the learner moving n to 16 ticks abs-under (6435/65536 < 0.1)', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await figure(page);
    await exploreStep(page, fig, 0, 10);
    await page.waitForTimeout(300);
    expect((await tasks(page))[`${FIG}:abs-under`]).toBeFalsy();
    await freezeSteps(page);
    await setN(fig, 120);
    await expect.poll(() => num(fig, 'n')).toBe(16);
    await expect(ro(fig, 'err-x')).toHaveAttribute('data-frac', '6435/65536');
    await expect.poll(async () => (await tasks(page))[`${FIG}:abs-under`]).toBeTruthy();
  });

  test('the weights step shows the bound x(1 − x)/(nδ²) = 0.21/0.9, and only the learner pushing it below 0.05 ticks the task', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await figure(page);
    await exploreStep(page, fig, 1, 40);
    expect(await num(fig, 'x')).toBeCloseTo(0.3, 10);
    expect(await num(fig, 'far-bound')).toBeCloseTo(0.21 / (40 * 0.0225), 10);
    expect(await num(fig, 'far-mass')).toBeLessThan(await num(fig, 'far-bound'));
    await page.waitForTimeout(300);
    expect((await tasks(page))[`${FIG}:weights`]).toBeFalsy();
    await freezeSteps(page);
    await setN(fig, 260);
    await expect.poll(() => num(fig, 'n')).toBe(400);
    expect(await num(fig, 'far-bound')).toBeCloseTo(0.21 / (400 * 0.0225), 10);
    await expect.poll(async () => (await tasks(page))[`${FIG}:weights`]).toBeTruthy();
  });

  test('the text steps: x² has the exact sup 1/20 at n = 5, the step function sits at exactly 1/2 for n = 41, |x − 1/2| at n = 100', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await figure(page);
    await step(page, fig, 'identities', 5);
    await expect(ro(fig, 'sup-err')).toHaveAttribute('data-exact', 'true');
    expect(await num(fig, 'sup-err')).toBeCloseTo(1 / 20, 12);
    await step(page, fig, 'jump', 41);
    await expect(ro(fig, 'err-x')).toHaveAttribute('data-frac', '1/2');
    await step(page, fig, 'prediction-resolved', 100);
    expect(await num(fig, 'err-x')).toBeCloseTo(0.039794618693589384, 10);
    // the prediction note says the largest error sits at the corner: the read-out "מתקבל ב-…" shows x = 1/2
    await expect(ro(fig, 'sup-err')).toHaveAttribute('data-at', '0.5');
    expect(Number(await fig.locator('[data-readout="sup-err"] [data-sup-at]').getAttribute('data-num'))).toBeCloseTo(0.5, 12);
    await page.waitForTimeout(300);
    const t = await tasks(page);
    for (const k of ['abs-under', 'weights']) expect(t[`${FIG}:${k}`]).toBeFalsy();
  });

  test('the Check has its five bank questions, and worked solutions stay closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of ['Q-8.4-statement', 'Q-8.4-b2-square', 'Q-8.4-variance', 'Q-8.4-why-uc', 'Q-8.4-local-uniform']) {
      await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    }
    const examples = page.locator('[id^="ex-8-4-"]');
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
