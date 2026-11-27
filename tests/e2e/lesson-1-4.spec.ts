import { expect, test, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/1-4/';

/** Bring a figure into view, wait for its island, stop text steps from driving it, and reset it. */
async function ready(page: Page, fig: string) {
  const f = page.locator(`#${fig}`);
  await f.scrollIntoViewIfNeeded();
  await hydrated(f.locator('canvas').first());
  await freezeSteps(page);
  await f.getByRole('button', { name: 'איפוס' }).click();
  return f;
}

const tasks = async (page: Page) => Object.keys((await progress(page))?.tasks ?? {});

test.describe('lesson 1.4: properties of the integral', () => {
  test('both figures draw, in LTR math space', async ({ page }) => {
    await page.goto(LESSON);
    for (const fig of ['fig-1-4a', 'fig-1-4b']) {
      const f = page.locator(`#${fig}`);
      await f.scrollIntoViewIfNeeded();
      const c = f.locator('canvas').first();
      await hydrated(c);
      await expect(f.locator('.sim-stage')).toHaveCSS('direction', 'ltr');
      await expect(f.locator('input[type=range]')).toHaveAttribute('dir', 'ltr');
      await expect.poll(() => inked(c)).toBeGreaterThan(50);
    }
  });

  test('the mean rectangle of x² on [0, 1] has height 1/3 and c = 1/√3, and moving x twice ticks the task', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-1-4a');
    // the figure opens on x² with x = 1: F(1) = 1/3, the mean height 1/3, c = 1/√3 ≈ 0.577 (not the midpoint)
    expect(Number(await fig.locator('[data-readout="F"] [data-num]').getAttribute('data-num'))).toBeCloseTo(1 / 3, 12);
    await expect(fig.locator('[data-readout="mean"] [data-c]')).toContainText('0.577');
    // x = 0.6 (slider position 120 of 200): height 0.12, c = 0.6/√3 ≈ 0.346
    await fig.locator('input[type=range]').fill('120');
    await expect(fig.locator('[data-readout="mean"] [data-c]')).toContainText('0.346');
    // a third place: a scroll-driven step may have left its own state as one of these, and that one never counts
    await fig.locator('input[type=range]').fill('160');
    await fig.locator('input[type=range]').fill('180');
    await expect.poll(() => tasks(page)).toContain('fig-1-4a:mean-point');
  });

  test('a text step sets the step function, where the read-out promises no point c, and ticks no task', async ({ page }) => {
    await page.goto(LESSON);
    const fig = page.locator('#fig-1-4a');
    await fig.scrollIntoViewIfNeeded();
    await hydrated(fig.locator('canvas').first());
    const before = await fig.locator('canvas').first().evaluate((c: HTMLCanvasElement) => c.toDataURL());
    await page.locator('#explore-step').evaluate((el) => (el as HTMLElement).click());
    // the step function at x = 1: ∫₀¹ f = ½, mean height ½, and f takes only 0 and 1
    await expect.poll(() => fig.locator('[data-readout="F"] [data-num]').getAttribute('data-num')).toBe('0.5');
    await expect(fig.locator('[data-readout="mean"]')).toContainText('אין הבטחה');
    await expect.poll(() => fig.locator('canvas').first().evaluate((c: HTMLCanvasElement) => c.toDataURL())).not.toBe(before);
    expect(await tasks(page)).toEqual([]);
  });

  test('the Check has the six bank questions, and worked solutions stay closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of ['Q-1.4-additivity', 'Q-1.4-abs-value', 'Q-1.4-product', 'Q-1.4-mvt-point', 'Q-1.4-zero-integral', 'Q-1.4-mvt-continuity']) {
      await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    }
    const examples = page.locator('[id^="ex-1-4-"]');
    await expect(examples).toHaveCount(6);
    await expect(examples.first().locator('details').first()).not.toHaveAttribute('open', '');
  });

  test('nothing widens the page at 390 px, with every solution open', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(LESSON);
    await page.evaluate(async () => {
      for (let y = 0; y < document.body.scrollHeight; y += 600) {
        window.scrollTo(0, y);
        await new Promise((r) => setTimeout(r, 40));
      }
    });
    await page.evaluate(() => document.querySelectorAll('details').forEach((d) => d.setAttribute('open', '')));
    const { sw, cw } = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
    expect(sw).toBeLessThanOrEqual(cw);
  });
});
