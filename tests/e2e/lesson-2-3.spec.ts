import { expect, test, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/2-3/';
const FIG = 'fig-2-3a';

const tasks = async (page: Page) => Object.keys((await progress(page))?.tasks ?? {});

/** Bring the figure into view, wait for its island, stop text steps from driving it, and reset it. */
async function ready(page: Page) {
  const f = page.locator(`#${FIG}`);
  await f.scrollIntoViewIfNeeded();
  await hydrated(f.locator('canvas'));
  await freezeSteps(page);
  await f.getByRole('button', { name: 'איפוס' }).click();
  return f;
}

test.describe('lesson 2.3: rational functions and partial fractions', () => {
  test('the figure draws, in LTR math space, with an LTR slider', async ({ page }) => {
    await page.goto(LESSON);
    const canvases = page.locator('.sim-stage canvas');
    await expect(canvases).toHaveCount(1);
    const c = canvases.first();
    await c.scrollIntoViewIfNeeded();
    await expect(c).toHaveCSS('direction', 'ltr');
    await expect.poll(() => inked(c)).toBeGreaterThan(200);
    await expect(page.locator(`#${FIG} input[type=range]`)).toHaveAttribute('dir', 'ltr');
  });

  test('on 1/(x²−1) checking both terms puts their sum on f and ticks all-terms', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page);
    // the reset returns to the props: preset x2m1, nothing checked
    await expect(fig.locator('[data-readout="sum"]')).toHaveAttribute('data-checked', '0');
    await expect(fig.locator('button[data-term]')).toHaveCount(2);
    await fig.locator('button[data-term="0"]').click();
    await fig.locator('button[data-term="1"]').click();
    await expect(fig.locator('[data-readout="sum"]')).toHaveAttribute('data-all', 'true');
    await expect.poll(() => tasks(page)).toContain(`${FIG}:all-terms`);
  });

  test('near the double pole of the rep preset the 1/(x−1)² term dominates, and pole-term ticks', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page);
    // presets offered in this order: x2m1, improper, rep, cube1, quadsq
    await fig.getByRole('group', { name: 'הפונקציה' }).getByRole('button').nth(2).click();
    await expect(fig.locator('button[data-term]')).toHaveCount(3);
    // window [-3, 4] with 300 steps: position 176 is x ≈ 1.107, within 0.15 of the pole x = 1
    await fig.locator('input[type=range]').fill('176');
    await expect(fig.locator('[data-readout="dominant"]')).toHaveAttribute('data-term', '1');
    await expect.poll(() => tasks(page)).toContain(`${FIG}:pole-term`);
  });

  test('a text step sets the figure, and never ticks a task', async ({ page }) => {
    await page.goto(LESSON);
    const fig = page.locator(`#${FIG}`);
    await fig.scrollIntoViewIfNeeded();
    await hydrated(fig.locator('canvas'));
    // the step at #pf-existence puts the rep preset on screen with all three terms checked
    const step = page.locator('#pf-existence');
    await step.scrollIntoViewIfNeeded();
    await step.click();
    await expect(fig.locator('[data-readout="sum"]')).toHaveAttribute('data-checked', '3');
    await expect(fig.locator('[data-readout="sum"]')).toHaveAttribute('data-all', 'true');
    // walk every step of the lesson, including the ones that check every term
    for (const s of await page.locator(`.step[data-fig="${FIG}"]`).all()) {
      await s.scrollIntoViewIfNeeded();
      await page.waitForTimeout(120);
    }
    await page.waitForTimeout(400);
    const ticked = await tasks(page);
    expect(ticked.filter((t) => t.startsWith(`${FIG}:`))).toEqual([]);
  });

  test('the Check has its six bank questions, and worked solutions stay closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of [
      'Q-2.3-quadratic-numerator',
      'Q-2.3-no-root-factor',
      'Q-2.3-complete-square',
      'Q-2.3-repeated-linear',
      'Q-2.3-steps',
      'Q-2.3-elementary',
    ]) {
      await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    }
    const examples = page.locator('[id^="ex-2-3-"]');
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
