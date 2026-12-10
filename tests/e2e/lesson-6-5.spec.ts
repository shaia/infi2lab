import { expect, test, type Locator, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/6-5/';
const FIG = 'fig-6-5a';

/** The exact number behind a read-out (PowerSeriesDisk puts it in [data-num]). */
const num = (fig: Locator, key: string) =>
  fig.locator(`[data-readout="${key}"] [data-num]`).first().getAttribute('data-num').then(Number);
const ro = (fig: Locator, key: string) => fig.locator(`[data-readout="${key}"]`);

const tasks = async (page: Page) => (await progress(page))?.tasks ?? {};

/** Bring the figure into view and wait for its island. */
async function figure(page: Page) {
  const f = page.locator(`#${FIG}`);
  await f.scrollIntoViewIfNeeded();
  await hydrated(f.locator('canvas').first());
  return f;
}

/** Click a text step by its id and wait until the figure shows its N. */
async function step(page: Page, fig: Locator, id: string, N: number) {
  const s = page.locator(`#${id}`);
  await s.scrollIntoViewIfNeeded();
  await s.click();
  await expect.poll(() => num(fig, 'N')).toBe(N);
}

/** Press an arrow key on the figure's canvas k times (the canvas takes ← →, Shift ×10). */
async function press(page: Page, fig: Locator, key: string, k: number) {
  await fig.locator('canvas').first().focus();
  for (let i = 0; i < k; i++) await page.keyboard.press(key);
}

test.describe("lesson 6.5: Abel's theorem at the endpoint", () => {
  test('the figure draws in LTR math space with the props state (log, x = 0.5, N = 5: f = ln 1.5, end value ln 2)', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await figure(page);
    await expect(fig.locator('.sim-stage').first()).toHaveCSS('direction', 'ltr');
    await expect.poll(() => inked(fig.locator('canvas').first())).toBeGreaterThan(50);
    await freezeSteps(page);
    await fig.getByRole('button', { name: 'איפוס' }).click();
    await expect.poll(() => num(fig, 'N')).toBe(5);
    expect(await num(fig, 'x')).toBeCloseTo(0.5, 10);
    expect(await num(fig, 'fx')).toBeCloseTo(Math.log(1.5), 10);
    expect(await num(fig, 'endValue')).toBeCloseTo(Math.LN2, 10);
    // S_5(1) = 1 − 1/2 + 1/3 − 1/4 + 1/5 = 47/60, a finite sum
    expect(await num(fig, 'SN1')).toBeCloseTo(47 / 60, 10);
  });

  test('the ln 2 step (x = 0.99, N = 20) ticks nothing; the learner moving N to 100 ticks uniform-01 (1/(N+1) < 0.01)', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await figure(page);
    await step(page, fig, 'ln2', 20);
    expect(await num(fig, 'gap')).toBeCloseTo(Math.LN2 - Math.log(1.99), 10);
    expect(await num(fig, 'leibniz')).toBeCloseTo(1 / 21, 10);
    await page.waitForTimeout(300);
    const t0 = await tasks(page);
    for (const k of ['approach', 'uniform-01', 'converse']) expect(t0[`${FIG}:${k}`]).toBeFalsy();
    await freezeSteps(page);
    await press(page, fig, 'Shift+ArrowRight', 7);
    await expect.poll(() => num(fig, 'N')).toBe(90);
    expect((await tasks(page))[`${FIG}:uniform-01`]).toBeFalsy();
    await press(page, fig, 'Shift+ArrowRight', 1);
    await expect.poll(() => num(fig, 'N')).toBe(100);
    expect(await num(fig, 'leibniz')).toBeCloseTo(1 / 101, 10);
    await expect.poll(async () => (await tasks(page))[`${FIG}:uniform-01`]).toBeTruthy();
  });

  test("Euler's series: f(0.99) = 1/1.99², the series diverges at 1, S_20(1) = 11; only the learner's move ticks converse", async ({ page }) => {
    await page.goto(LESSON);
    const fig = await figure(page);
    await step(page, fig, 'converse', 20);
    expect(await num(fig, 'fx')).toBeCloseTo(1 / 1.99 ** 2, 10);
    expect(await num(fig, 'SN1')).toBe(11);
    await expect(ro(fig, 'endValue')).toHaveAttribute('data-converges', 'false');
    await page.waitForTimeout(300);
    expect((await tasks(page))[`${FIG}:converse`]).toBeFalsy();
    await freezeSteps(page);
    await press(page, fig, 'ArrowRight', 1);
    await expect.poll(() => num(fig, 'N')).toBe(21);
    await expect.poll(async () => (await tasks(page))[`${FIG}:converse`]).toBeTruthy();
  });

  test('the arctan step: end value π/4 and the Leibniz bound 1/21 at N = 20', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await figure(page);
    await step(page, fig, 'pi4', 20);
    expect(await num(fig, 'endValue')).toBeCloseTo(Math.PI / 4, 10);
    expect(await num(fig, 'fx')).toBeCloseTo(Math.atan(0.99), 10);
    expect(await num(fig, 'leibniz')).toBeCloseTo(1 / 21, 10);
  });

  test('the Check has its five bank questions, and worked solutions stay closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of ['Q-6.5-statement', 'Q-6.5-converse-limit', 'Q-6.5-why-abel', 'Q-6.5-converse-false', 'Q-6.5-cube']) {
      await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    }
    const examples = page.locator('[id^="ex-6-5-"]');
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
