import { expect, test, type Locator, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/5-4/';
const FIG = 'fig-5-4a';

/** The exact number behind a read-out (Takagi puts it in [data-num]). */
const num = (fig: Locator, key: string) =>
  fig.locator(`[data-readout="${key}"] [data-num]`).first().getAttribute('data-num').then(Number);
const ro = (fig: Locator, key: string) => fig.locator(`[data-readout="${key}"]`);

/** The range inputs, in the order of the header of Takagi.tsx: N, m, x₀. */
const slider = (fig: Locator, i: number) => fig.locator('input[type=range]').nth(i);

const tasks = async (page: Page) => (await progress(page))?.tasks ?? {};

/** Bring the figure into view and wait for its island. */
async function figure(page: Page) {
  const f = page.locator(`#${FIG}`);
  await f.scrollIntoViewIfNeeded();
  await hydrated(f.locator('canvas').first());
  return f;
}

/** Click a text step by its id and wait until the figure shows the expected value of a read-out. */
async function step(page: Page, fig: Locator, id: string, key: string, value: number) {
  const s = page.locator(`#${id}`);
  await s.scrollIntoViewIfNeeded();
  await s.click();
  await expect.poll(() => num(fig, key)).toBe(value);
}

test.describe('lesson 5.4: the Takagi function', () => {
  test('the figure draws, in LTR math space, with the props state (x₀ = 1/5 exact: T = 8/15, D₄ = 0)', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await figure(page);
    await expect(fig.locator('.sim-stage').first()).toHaveCSS('direction', 'ltr');
    await expect.poll(() => inked(fig.locator('canvas').first())).toBeGreaterThan(50);
    await freezeSteps(page);
    await fig.getByRole('button', { name: 'איפוס' }).click();
    await expect.poll(() => num(fig, 'N')).toBe(0);
    expect(await num(fig, 'm')).toBe(4);
    expect(await num(fig, 'x0')).toBeCloseTo(0.2, 12);
    expect(await num(fig, 'T0')).toBeCloseTo(8 / 15, 12);
    await expect(ro(fig, 'T0')).toHaveAttribute('data-exact', 'true');
    // D_4(1/5) = ε₀ + ε₁ + ε₂ + ε₃ = 1 + 1 − 1 − 1
    expect(await num(fig, 'D')).toBe(0);
    expect(await num(fig, 'tail')).toBeCloseTo(0.5, 12);
  });

  test('the Explore step at N = 3 shows the tail bound 1/16 and ticks no task', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await figure(page);
    const s = page.locator(`.step[data-fig="${FIG}"]`).nth(1);
    await s.scrollIntoViewIfNeeded();
    await s.click();
    await expect.poll(() => num(fig, 'N')).toBe(3);
    expect(await num(fig, 'tail')).toBeCloseTo(1 / 16, 12);
    await page.waitForTimeout(300);
    const t = await tasks(page);
    for (const k of ['zoom', 'slopes', 'corner']) expect(t[`${FIG}:${k}`]).toBeFalsy();
  });

  test('the dyadic steps: [12/64, 13/64] with D₆ = 2, then m = 10 with k = 204 and D₁₀ = 2, then zoom 3', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await figure(page);
    await step(page, fig, 'chord-lemma', 'm', 6);
    expect(await num(fig, 'interval')).toBe(12);
    expect(await num(fig, 'D')).toBe(2);
    await step(page, fig, 'takagi-theorem', 'm', 10);
    expect(await num(fig, 'interval')).toBe(204);
    expect(await num(fig, 'D')).toBe(2);
    await step(page, fig, 'zoom-copy', 'zoom', 3);
    expect(await num(fig, 'm')).toBe(6);
    await page.waitForTimeout(300);
    const t = await tasks(page);
    for (const k of ['zoom', 'slopes', 'corner']) expect(t[`${FIG}:${k}`]).toBeFalsy();
  });

  test('only the learner raising N by 3 ticks the corner task, and m ≥ 10 ticks the slopes task', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await figure(page);
    await freezeSteps(page);
    await fig.getByRole('button', { name: 'איפוס' }).click();
    await expect.poll(() => num(fig, 'N')).toBe(0);
    await slider(fig, 0).fill('3');
    await expect.poll(() => num(fig, 'N')).toBe(3);
    await expect.poll(async () => (await tasks(page))[`${FIG}:corner`]).toBeTruthy();
    await slider(fig, 1).fill('10');
    await expect.poll(() => num(fig, 'm')).toBe(10);
    await expect.poll(async () => (await tasks(page))[`${FIG}:slopes`]).toBeTruthy();
  });

  test('the Check has its six bank questions, and worked solutions stay closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of [
      'Q-5.4-continuity',
      'Q-5.4-tail',
      'Q-5.4-dyadic-quotient',
      'Q-5.4-parity',
      'Q-5.4-lemma',
      'Q-5.4-proof',
    ]) {
      await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    }
    const examples = page.locator('[id^="ex-5-4-"]');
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
