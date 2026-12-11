import { expect, test, type Locator, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/8-1/';
const FIG = 'fig-8-1a';

/** Read-outs of Countable: the number in [data-num], the text in [data-value] (LRI/PDI stripped). */
const ro = (fig: Locator, key: string) => fig.locator(`[data-readout="${key}"]`);
const num = (fig: Locator, key: string) =>
  ro(fig, key).locator('[data-num]').first().getAttribute('data-num').then(Number);
const text = async (fig: Locator, key: string) =>
  ((await ro(fig, key).locator('[data-value]').first().textContent()) ?? '').replace(/[⁦⁩]/g, '');

/** The N slider is the first range input in the pairs and rationals modes. */
const setN = (fig: Locator, v: number) => fig.locator('input[type=range]').first().fill(String(v));

const tasks = async (page: Page) => (await progress(page))?.tasks ?? {};

/** Bring the figure into view and wait for its island. */
async function figure(page: Page) {
  const f = page.locator(`#${FIG}`);
  await f.scrollIntoViewIfNeeded();
  await hydrated(f.locator('canvas'));
  return f;
}

/** Click a text step by its id. */
async function step(page: Page, id: string) {
  const s = page.locator(`#${id}`);
  await s.scrollIntoViewIfNeeded();
  await s.click();
}

test.describe('lesson 8.1: countable sets', () => {
  test('the figure draws in LTR math space with the props state (pairs, N = 6: the 6th pair is (3, 1); target (4, 2) at place 14)', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await figure(page);
    await expect(fig.locator('.sim-stage')).toHaveCSS('direction', 'ltr');
    await expect.poll(() => inked(fig.locator('canvas'))).toBeGreaterThan(50);
    await freezeSteps(page);
    await fig.getByRole('button', { name: 'איפוס' }).click();
    await expect.poll(() => num(fig, 'N')).toBe(6);
    expect(await text(fig, 'pair')).toBe('(3, 1)');
    expect(await num(fig, 'place-of-target')).toBe(14);
    await expect(ro(fig, 'place-of-target')).toHaveAttribute('data-reached', 'false');
  });

  test('reach-pair ticks only when the learner moves N to the target (4, 2)', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await figure(page);
    await freezeSteps(page);
    await fig.getByRole('button', { name: 'איפוס' }).click();
    await setN(fig, 13);
    await expect.poll(() => num(fig, 'N')).toBe(13);
    expect((await tasks(page))[`${FIG}:reach-pair`]).toBeFalsy();
    await setN(fig, 14);
    await expect.poll(() => text(fig, 'pair')).toBe('(4, 2)');
    await expect(ro(fig, 'place-of-target')).toHaveAttribute('data-reached', 'true');
    await expect.poll(async () => (await tasks(page))[`${FIG}:reach-pair`]).toBeTruthy();
  });

  test('the step of Proposition 8.1.2 shows (5, 5) at place 41 and ticks no task', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await figure(page);
    await step(page, 'pairs-theorem');
    await expect.poll(() => num(fig, 'N')).toBe(41);
    expect(await text(fig, 'pair')).toBe('(5, 5)');
    await expect(ro(fig, 'place-of-target')).toHaveAttribute('data-reached', 'true');
    await page.waitForTimeout(300);
    expect((await tasks(page))[`${FIG}:reach-pair`]).toBeFalsy();
  });

  test('rationals: the Explore step lists 1, 1/2, 2, 1/3; passing 2/2 by hand ticks skip-seen', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await figure(page);
    const s = page.locator(`.step[data-fig="${FIG}"]`).nth(1);
    await s.scrollIntoViewIfNeeded();
    await s.click();
    await expect.poll(() => text(fig, 'rational')).toBe('1/3');
    expect(await num(fig, 'skipped')).toBe(0);
    await freezeSteps(page);
    await page.waitForTimeout(300);
    expect((await tasks(page))[`${FIG}:skip-seen`]).toBeFalsy();
    await setN(fig, 11);
    await expect.poll(() => text(fig, 'rational')).toBe('5/1');
    expect(await num(fig, 'skipped')).toBe(4);
    await expect.poll(async () => (await tasks(page))[`${FIG}:skip-seen`]).toBeTruthy();
  });

  test('the trap step: the proof\'s rule gives 0.455555, and only the learner\'s switch to 9 − d makes y = x₁ and ticks trap-rule', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await figure(page);
    await step(page, 'diagonal-digits');
    await expect.poll(() => num(fig, 'y')).toBeCloseTo(0.455555, 9);
    await expect(ro(fig, 'differs')).toHaveAttribute('data-collision', 'false');
    await freezeSteps(page);
    expect((await tasks(page))[`${FIG}:trap-rule`]).toBeFalsy();
    await fig.getByRole('button', { name: '9 − d' }).click();
    await expect.poll(() => num(fig, 'y')).toBeCloseTo(0.499999, 9);
    await expect(ro(fig, 'differs')).toHaveAttribute('data-collision', 'true');
    await expect(ro(fig, 'differs')).toHaveAttribute('data-collision-row', '1');
    await expect.poll(async () => (await tasks(page))[`${FIG}:trap-rule`]).toBeTruthy();
  });

  test('the preset chips are offered: from the proof\'s table the learner picks the trap, switches to 9 − d, and ticks trap-rule', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await figure(page);
    await step(page, 'cantor-theorem');
    await expect.poll(() => num(fig, 'y')).toBeCloseTo(0.554545, 9);
    await freezeSteps(page);
    expect((await tasks(page))[`${FIG}:trap-rule`]).toBeFalsy();
    for (const name of ['טבלה כלשהי', 'המלכודת', 'שברים פשוטים']) {
      await expect(fig.getByRole('button', { name })).toHaveCount(1);
    }
    await fig.getByRole('button', { name: 'המלכודת' }).click();
    await expect.poll(() => num(fig, 'y')).toBeCloseTo(0.455555, 9);
    await fig.getByRole('button', { name: '9 − d' }).click();
    await expect.poll(() => num(fig, 'y')).toBeCloseTo(0.499999, 9);
    await expect(ro(fig, 'differs')).toHaveAttribute('data-collision', 'true');
    await expect.poll(async () => (await tasks(page))[`${FIG}:trap-rule`]).toBeTruthy();
  });

  test('the Cantor step shows y = 0.554545 on the table; raising the 4th diagonal digit to 5 makes y\'s 4th digit 4 and ticks flip-digit', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await figure(page);
    await step(page, 'cantor-theorem');
    await expect.poll(() => num(fig, 'y')).toBeCloseTo(0.554545, 9);
    await freezeSteps(page);
    await page.waitForTimeout(300);
    expect((await tasks(page))[`${FIG}:flip-digit`]).toBeFalsy();
    await fig.getByRole('button', { name: 'ספרה 4' }).click();
    await expect.poll(() => num(fig, 'y')).toBeCloseTo(0.554445, 9);
    await expect.poll(async () => (await tasks(page))[`${FIG}:flip-digit`]).toBeTruthy();
  });

  test('the Check has its six bank questions, and there are six worked examples, closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of ['Q-8.1-def', 'Q-8.1-which', 'Q-8.1-pairing', 'Q-8.1-q-proof', 'Q-8.1-diag-digits', 'Q-8.1-jumps-count']) {
      await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    }
    const examples = page.locator('[id^="ex-8-1-"]');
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
