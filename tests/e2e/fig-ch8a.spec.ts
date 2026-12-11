import { expect, test, type Locator, type Page } from '@playwright/test';
import { hydrated, inked, progress } from './helpers';

/** Countable on the test-only page /dev/figures-ch8a/ (ids fig-dev-ct-<key>). */

const KEYS = ['pairs', 'pairs-t', 'pairs-big', 'rat', 'rat-big', 'diag', 'trap', 'thirds'];

const open = async (page: Page, id: string, steps = false) => {
  await page.goto(steps ? '/dev/figures-ch8a/?steps' : '/dev/figures-ch8a/');
  const fig = page.locator(`#fig-dev-ct-${id}`);
  await fig.scrollIntoViewIfNeeded();
  await hydrated(fig.locator('canvas'));
  if (steps) await page.waitForTimeout(400);
  return fig;
};

const ro = (fig: Locator, name: string) => fig.locator(`[data-readout="${name}"]`);
const num = async (fig: Locator, name: string) => Number(await ro(fig, name).locator('[data-num]').first().getAttribute('data-num'));
const text = async (fig: Locator, name: string) => ((await ro(fig, name).locator('[data-value]').first().textContent()) ?? '').replace(/[⁦-⁩‎‏]/g, '').replace(/ /g, ' ');
const tasks = async (page: Page) => Object.keys((await progress(page))?.tasks ?? {});
const setN = (fig: Locator, v: number) => fig.locator('input[type=range]').first().fill(String(v));

test.describe('Countable', () => {
  test('pairs: LTR canvas, the N-th pair and the place of the target (3, 4) = 18; reach-pair ticks only when the learner gets there', async ({ page }) => {
    const fig = await open(page, 'pairs-t');
    await expect.poll(() => inked(fig.locator('canvas'))).toBeGreaterThan(50);
    await expect(fig.locator('.sim-stage')).toHaveCSS('direction', 'ltr');
    await expect(fig.locator('input[type=range]').first()).toHaveAttribute('dir', 'ltr');
    expect(await num(fig, 'N')).toBe(6);
    expect(await ro(fig, 'pair').getAttribute('data-m')).toBe('3');
    expect(await text(fig, 'pair')).toBe('(3, 1)');
    expect(await num(fig, 'place-of-target')).toBe(18);
    await setN(fig, 17);
    await expect.poll(() => num(fig, 'N')).toBe(17);
    expect(await tasks(page)).toEqual([]);
    await setN(fig, 18);
    await expect.poll(() => text(fig, 'pair')).toBe('(3, 4)');
    await expect(ro(fig, 'place-of-target')).toHaveAttribute('data-reached', 'true');
    await expect.poll(() => tasks(page)).toContain('fig-dev-ct-pairs-t:reach-pair');
  });

  test('the arrow keys move N by 1 and by 10 with Shift', async ({ page }) => {
    const fig = await open(page, 'pairs');
    await fig.locator('canvas').focus();
    await page.keyboard.press('ArrowRight');
    await expect.poll(() => num(fig, 'N')).toBe(7);
    await page.keyboard.press('Shift+ArrowRight');
    await expect.poll(() => num(fig, 'N')).toBe(17);
    await page.keyboard.press('ArrowLeft');
    await expect.poll(() => num(fig, 'N')).toBe(16);
  });

  test('rationals: 1/1, 1/2, 2/1, 1/3, 3/1; the 5th passes the cell 2/2 and skip-seen ticks only after the learner advances', async ({ page }) => {
    const fig = await open(page, 'rat');
    expect(await text(fig, 'rational')).toBe('2/1');
    expect(await num(fig, 'skipped')).toBe(0);
    await fig.locator('canvas').focus();
    await page.keyboard.press('ArrowRight');
    await expect.poll(() => text(fig, 'rational')).toBe('1/3');
    expect(await tasks(page)).toEqual([]);
    await page.keyboard.press('ArrowRight');
    await expect.poll(() => text(fig, 'rational')).toBe('3/1');
    expect(await num(fig, 'skipped')).toBe(1);
    await expect.poll(() => tasks(page)).toContain('fig-dev-ct-rat:skip-seen');
  });

  test('diagonal: the five-four rule gives y = 0.455555 on the trap, and nine-minus makes it 0.499999 = x1; trap-rule ticks from the learner', async ({ page }) => {
    const fig = await open(page, 'trap');
    expect(await num(fig, 'y')).toBeCloseTo(0.455555, 9);
    await expect(ro(fig, 'differs')).toHaveAttribute('data-collision', 'false');
    await fig.getByRole('button', { name: '9 − d' }).click();
    await expect.poll(() => num(fig, 'y')).toBeCloseTo(0.499999, 9);
    await expect(ro(fig, 'differs')).toHaveAttribute('data-collision', 'true');
    await expect(ro(fig, 'differs')).toHaveAttribute('data-collision-row', '1');
    expect(await text(fig, 'differs')).toContain('0.4999… = 0.5');
    await expect.poll(() => tasks(page)).toContain('fig-dev-ct-trap:trap-rule');
  });

  test('diagonal: raising a diagonal digit to 5 turns y\'s digit into 4, and flip-digit ticks', async ({ page }) => {
    const fig = await open(page, 'diag');
    expect(await num(fig, 'y')).toBeCloseTo(0.554545, 9);
    expect(await tasks(page)).toEqual([]);
    await fig.getByRole('button', { name: 'ספרה 4' }).click();
    await expect.poll(() => num(fig, 'y')).toBeCloseTo(0.554445, 9);
    await expect.poll(() => tasks(page)).toContain('fig-dev-ct-diag:flip-digit');
  });

  test('the rows slider changes how many digits y has', async ({ page }) => {
    const fig = await open(page, 'thirds');
    expect(await num(fig, 'differs')).toBe(8);
    await fig.locator('input[type=range]').first().fill('4');
    await expect.poll(() => num(fig, 'differs')).toBe(4);
    await expect(ro(fig, 'y')).toBeVisible();
  });

  test('a Step sets the rule and ticks nothing', async ({ page }) => {
    const fig = await open(page, 'trap', true);
    await page.locator('.step[data-fig="fig-dev-ct-trap"]').first().evaluate((el) => (el as HTMLElement).click());
    await expect(ro(fig, 'differs')).toHaveAttribute('data-collision', 'true');
    expect(await tasks(page)).toEqual([]);
  });

  test('every figure draws, and nothing widens the page at 390 px', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/dev/figures-ch8a/');
    for (const key of KEYS) {
      const canvas = page.locator(`#fig-dev-ct-${key} canvas`);
      await canvas.scrollIntoViewIfNeeded();
      await hydrated(canvas);
      await expect.poll(() => inked(canvas), { message: key }).toBeGreaterThan(50);
    }
    const { sw, cw } = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
    expect(sw).toBeLessThanOrEqual(cw);
  });
});
