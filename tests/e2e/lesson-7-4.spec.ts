import { expect, test, type Locator, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/7-4/';
const FIG = 'fig-7-4a';

/** Set a range input as a student would: the value, then an input event. */
const slide = (s: Locator, v: number) =>
  s.evaluate((el: HTMLInputElement, value) => {
    el.value = String(value);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }, v);

/** Bring the figure into view, wait for its island, stop text steps from driving it, and reset it. */
async function ready(page: Page) {
  const f = page.locator(`#${FIG}`);
  await f.scrollIntoViewIfNeeded();
  await hydrated(f.locator('canvas'));
  await freezeSteps(page);
  await f.getByRole('button', { name: 'איפוס' }).click();
  return f;
}

// DirectionalSlice's range inputs, in order (src/sims/DirectionalSlice.tsx): the direction angle θ in degrees, and
// the secant step t on a log10 scale (from −3).
const sliders = (fig: Locator) => {
  const r = fig.locator('input[type=range]');
  return { deg: r.nth(0), logT: r.nth(1) };
};
const preset = (fig: Locator, formula: string) => fig.getByRole('button', { name: formula, exact: true }).click();
const task = async (page: Page, id: string) => (await progress(page))?.tasks?.[id];
const ro = (fig: Locator, key: string) => fig.locator(`[data-readout="${key}"]`);

test.describe('lesson 7.4: partial and directional derivatives', () => {
  test('the figure draws, in LTR math space, with the props state (x² + 3xy at (1,1) along the x-axis: ∂ₓf = 5)', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page);
    const c = fig.locator('.sim-stage canvas');
    await expect(page.locator('.sim-stage canvas')).toHaveCount(1);
    await expect(fig.locator('.sim-stage')).toHaveCSS('direction', 'ltr');
    await expect.poll(() => inked(c)).toBeGreaterThan(200);
    await expect(ro(fig, 'preset')).toContainText('x² + 3xy');
    await expect(ro(fig, 'direction')).toContainText('v = (1, 0)');
    await expect(ro(fig, 'dv')).toContainText('D_v f(a) = 5');
  });

  test('the second Explore step shows the direction (3/5, 4/5) with D_v f(a) = 27/5, and ticks no task', async ({ page }) => {
    await page.goto(LESSON);
    const fig = page.locator(`#${FIG}`);
    await fig.scrollIntoViewIfNeeded();
    await hydrated(fig.locator('canvas'));
    const step = page.locator(`.step[data-fig="${FIG}"]`).nth(1);
    await step.scrollIntoViewIfNeeded();
    await step.click();
    await expect(ro(fig, 'direction')).toContainText('v = (0.6, 0.8)');
    await expect(ro(fig, 'dv')).toContainText('D_v f(a) = 5.4');
    await page.waitForTimeout(300);
    expect(await task(page, `${FIG}:poly-secant`)).toBeFalsy();
  });

  test('x² + 3xy: t = 0.1 leaves the secants 0.1 away; shrinking t to 0.001 ticks poly-secant', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page);
    const s = sliders(fig);
    await slide(s.logT, -1);
    await page.waitForTimeout(200);
    expect(await task(page, `${FIG}:poly-secant`)).toBeFalsy();
    await slide(s.logT, -3);
    await expect(ro(fig, 'secants')).toContainText('t = 0.001');
    await expect.poll(() => task(page, `${FIG}:poly-secant`)).toBeTruthy();
  });

  test('the cone ‖x‖: no directional derivative, the secant slopes stay 1 and −1, and t = 0.001 ticks norm-sides', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page);
    const s = sliders(fig);
    await preset(fig, '‖x‖');
    await expect(ro(fig, 'dv')).toContainText('אינה קיימת');
    await slide(s.deg, 120);
    await expect(ro(fig, 'dv')).toContainText('אינה קיימת');
    await slide(s.logT, -3);
    await expect(ro(fig, 'secants')).toContainText('מימין 1');
    await expect.poll(() => task(page, `${FIG}:norm-sides`)).toBeTruthy();
  });

  test('a text step never ticks a task', async ({ page }) => {
    test.setTimeout(120_000);
    await page.goto(LESSON);
    for (const step of await page.locator(`.step[data-fig="${FIG}"]`).all()) {
      await step.scrollIntoViewIfNeeded();
      await page.waitForTimeout(120);
    }
    await page.waitForTimeout(400);
    const tasks = (await progress(page))?.tasks ?? {};
    for (const t of ['poly-secant', 'norm-sides']) expect(tasks[`${FIG}:${t}`]).toBeFalsy();
  });

  test('the Check has its six bank questions, and worked solutions stay closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of ['Q-7.4-def', 'Q-7.4-compute', 'Q-7.4-dir-compute', 'Q-7.4-l1', 'Q-7.4-mean-value', 'Q-7.4-split-segment']) {
      await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    }
    const examples = page.locator('[id^="ex-7-4-"]');
    await expect(examples).toHaveCount(6);
    await expect(examples.first().locator('details').first()).not.toHaveAttribute('open', '');
  });

  test('the anchors other pages link to exist, and the numbered statements appear in order', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of ['partial', 'directional', 'directional-rules', 'computations', 'mean-value', 'cone-step']) {
      await expect(page.locator(`[id="${id}"]`)).toHaveCount(1);
    }
    const labels = await page.locator('strong').allInnerTexts();
    const numbers = labels
      .map((t) => t.trim().match(/^(?:הגדרה|למה|טענה|משפט|מסקנה) 7\.4\.(\d+[א-ת]?)(?: \([^)]*\))?\.$/))
      .filter((m): m is RegExpMatchArray => m !== null)
      .map((m) => m[1]);
    expect(numbers).toEqual(['1', '2', '3', '4', '5']);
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
