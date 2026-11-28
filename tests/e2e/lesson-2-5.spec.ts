import { expect, test, type Locator, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/2-5/';

/** The exact number behind a read-out (Measure puts it in [data-num]). */
const num = (fig: Locator, key: string) =>
  fig.locator(`[data-readout="${key}"] [data-num]`).first().getAttribute('data-num').then(Number);
const tasks = async (page: Page) => Object.keys((await progress(page))?.tasks ?? {});

/** Bring a figure into view and wait for its island. */
async function view(page: Page, fig: string) {
  const f = page.locator(`#${fig}`);
  await f.scrollIntoViewIfNeeded();
  await hydrated(f.locator('canvas'));
  return f;
}

/** Let the k-th text step of fig-2-5a set the figure, then stop steps from driving it. */
async function fromStep(page: Page, k: number) {
  const fig = await view(page, 'fig-2-5a');
  await page.locator('.step[data-fig="fig-2-5a"]').nth(k).evaluate((el) => (el as HTMLElement).click());
  await page.waitForTimeout(300);
  await freezeSteps(page);
  return fig;
}

test.describe('lesson 2.5: area, arc length and volume', () => {
  test('both figures draw, in LTR math space', async ({ page }) => {
    await page.goto(LESSON);
    const canvases = page.locator('.sim-stage canvas');
    await expect(canvases).toHaveCount(2);
    for (let i = 0; i < 2; i++) {
      const c = canvases.nth(i);
      await c.scrollIntoViewIfNeeded();
      await expect(c).toHaveCSS('direction', 'ltr');
      await expect.poll(() => inked(c)).toBeGreaterThan(200);
    }
  });

  test('area between 2 − x² and x²: n = 40 squeezes the gap to 8/40 and ticks squeeze-area', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await view(page, 'fig-2-5a');
    await freezeSteps(page);
    await fig.getByRole('button', { name: 'איפוס' }).click();
    expect(await num(fig, 'exact')).toBeCloseTo(8 / 3, 12);
    // reset state: n = 4, inscribed 1.5, circumscribed 3.5 (the text of the first Explore step)
    expect(await num(fig, 'inscribed')).toBeCloseTo(1.5, 9);
    expect(await num(fig, 'circumscribed')).toBeCloseTo(3.5, 9);
    await fig.locator('input[type=range]').first().fill('40');
    await expect.poll(() => num(fig, 'gap')).toBeCloseTo(0.2, 9);
    await expect.poll(() => tasks(page)).toContain('fig-2-5a:squeeze-area');
  });

  test('a step puts the chord of x^(3/2); two doublings lengthen the polygon and tick polygon-grows', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await fromStep(page, 2);
    await expect.poll(() => num(fig, 'length')).toBeCloseTo(Math.SQRT2, 9);
    expect(await tasks(page)).not.toContain('fig-2-5a:polygon-grows');
    const l0 = await num(fig, 'length');
    await fig.locator('button[data-action="double"]').click();
    await expect.poll(() => num(fig, 'length')).toBeGreaterThan(l0);
    await fig.locator('button[data-action="double"]').click();
    await expect.poll(() => tasks(page)).toContain('fig-2-5a:polygon-grows');
    expect(await num(fig, 'length')).toBeLessThanOrEqual((13 * Math.sqrt(13) - 8) / 27);
  });

  test('Gabriel’s horn: b = 60 gives V = π(1 − 1/60) and area ln 60, and ticks horn', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await fromStep(page, 5);
    await expect.poll(() => num(fig, 'b')).toBe(10);
    expect(await tasks(page)).not.toContain('fig-2-5a:horn');
    await fig.locator('input[type=range]').nth(1).fill('60');
    await expect.poll(() => num(fig, 'exact')).toBeCloseTo(Math.PI * (1 - 1 / 60), 9);
    expect(await num(fig, 'area')).toBeCloseTo(Math.log(60), 9);
    await expect.poll(() => tasks(page)).toContain('fig-2-5a:horn');
  });

  test('text steps set the figures and never tick a task', async ({ page }) => {
    await page.goto(LESSON);
    await view(page, 'fig-2-5a');
    for (const s of await page.locator('.step[data-fig="fig-2-5a"]').all()) {
      await s.scrollIntoViewIfNeeded();
      await page.waitForTimeout(150);
    }
    // the step of Proposition 2.5.7 puts x sin(1/x) in the second figure: the exact length is infinite
    const fig = await view(page, 'fig-2-5b');
    await page.locator('#no-length').evaluate((el) => (el as HTMLElement).click());
    await expect(fig.locator('[data-readout="exact"] [data-num]').first()).toHaveAttribute('data-num', 'Infinity');
    await page.waitForTimeout(300);
    expect(await tasks(page)).toEqual([]);
  });

  test('the Check has its six bank questions, and worked solutions stay closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of [
      'Q-2.5-area-basic',
      'Q-2.5-darboux',
      'Q-2.5-staircase',
      'Q-2.5-length-formula',
      'Q-2.5-continuous-length',
      'Q-2.5-disc-formula',
    ]) {
      await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    }
    const examples = page.locator('[id^="ex-2-5-"]');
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
