import { expect, test, type Locator, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/3-2/';

/** The exact number behind a read-out (ImproperTail puts it in [data-num]). */
const num = (fig: Locator, key: string) =>
  fig.locator(`[data-readout="${key}"] [data-num]`).first().getAttribute('data-num').then(Number);

const slider = (fig: Locator) => fig.locator('input[type=range]').first();

/** R slider of the spikes and 'p' presets: logarithmic on [1, 10⁴], positions 0 … 600, so R = 10^(4k/600). */
const K = 600;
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

test.describe('lesson 3.2: substitution, the Cauchy criterion and convergence without f → 0', () => {
  test('both figures draw, in LTR math space', async ({ page }) => {
    await page.goto(LESSON);
    const canvases = page.locator('.sim-stage canvas');
    await expect(canvases).toHaveCount(2);
    for (let i = 0; i < 2; i++) {
      const c = canvases.nth(i);
      await c.scrollIntoViewIfNeeded();
      await expect(c).toHaveCSS('direction', 'ltr');
      await expect.poll(() => inked(c)).toBeGreaterThan(50);
    }
  });

  test('the spikes stay below the bound 1, and only the learner moving R past 20 ticks the spikes task', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-3-2a');
    await expect(fig.locator('[data-readout="bound"]')).toHaveCount(1);
    await expect.poll(() => num(fig, 'R')).toBeCloseTo(12, 6);
    expect(await num(fig, 'F')).toBeLessThan(1);
    await slider(fig).fill(String(posR(20) - 2));
    await expect.poll(() => num(fig, 'R')).toBeLessThan(20);
    expect((await progress(page))?.tasks?.['fig-3-2a:spikes']).toBeFalsy();
    await slider(fig).fill(String(posR(21)));
    await expect.poll(() => num(fig, 'R')).toBeGreaterThan(20);
    expect(await num(fig, 'F')).toBeLessThan(1);
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-3-2a:spikes']).toBeTruthy();
  });

  test('text steps set the figure (tall spikes; p = 1/2 at R = 100: F = 18), and the Explore steps tick no task', async ({ page }) => {
    await page.goto(LESSON);
    const figB = page.locator('#fig-3-2b');
    await figB.scrollIntoViewIfNeeded();
    await hydrated(figB.locator('canvas'));
    // the Cauchy step: p = 0.5, R = 100, F(R) = (√100 − 1)/(1/2) = 18
    const cauchy = page.locator('#cauchy-criterion');
    await cauchy.scrollIntoViewIfNeeded();
    await cauchy.click();
    await expect.poll(() => num(figB, 'param')).toBeCloseTo(0.5, 10);
    await expect.poll(() => num(figB, 'F')).toBeCloseTo(18, 10);
    // the tall spikes of 3.2.4: F stays below the bound 1
    const spikes = page.locator('#no-limit-needed');
    await spikes.scrollIntoViewIfNeeded();
    await spikes.click();
    await expect(figB.locator('[data-readout="bound"]')).toHaveCount(1);
    await expect.poll(() => num(figB, 'F')).toBeLessThan(1);
    // walk the Explore steps of 3.2א, which visit both spike presets and p = 1 at R = 100
    const figA = page.locator('#fig-3-2a');
    await figA.scrollIntoViewIfNeeded();
    await hydrated(figA.locator('canvas'));
    for (const s of await page.locator('.step[data-fig="fig-3-2a"]').all()) {
      await s.scrollIntoViewIfNeeded();
      await page.waitForTimeout(120);
    }
    await page.waitForTimeout(400);
    const tasks = (await progress(page))?.tasks ?? {};
    for (const t of ['spikes', 'p-one']) expect(tasks[`fig-3-2a:${t}`]).toBeFalsy();
  });

  test('the Check has its six bank questions, and worked solutions stay closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of [
      'Q-3.2-sub-ray',
      'Q-3.2-sub-together',
      'Q-3.2-cauchy-statement',
      'Q-3.2-nonneg',
      'Q-3.2-spikes',
      'Q-3.2-extra-hypothesis',
    ]) {
      await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    }
    const examples = page.locator('[id^="ex-3-2-"]');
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
