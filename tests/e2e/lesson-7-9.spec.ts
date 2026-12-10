import { expect, test, type Locator, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/7-9/';
const FIG_A = 'fig-7-9a';
const FIG_B = 'fig-7-9b';

/** Set a range input as a student would: the value, then an input event. */
const slide = (s: Locator, v: number) =>
  s.evaluate((el: HTMLInputElement, value) => {
    el.value = String(value);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }, v);

/** Bring a figure into view, wait for its island, stop text steps from driving it, and reset it. */
async function ready(page: Page, fig: string) {
  const f = page.locator(`#${fig}`);
  await f.scrollIntoViewIfNeeded();
  await hydrated(f.locator('canvas'));
  await freezeSteps(page);
  await f.getByRole('button', { name: 'איפוס' }).click();
  return f;
}

// GradientField's range inputs, in order (src/sims/GradientField.tsx): the direction of v in whole degrees, then the
// point's coordinates a₁ and a₂ (step 0.1).
const sliders = (fig: Locator) => {
  const r = fig.locator('input[type=range]');
  return { deg: r.nth(0), a1: r.nth(1), a2: r.nth(2) };
};
const preset = (fig: Locator, formula: string) => fig.getByRole('button', { name: formula, exact: true }).click();
const task = async (page: Page, id: string) => (await progress(page))?.tasks?.[id];
const ro = (fig: Locator, key: string) => fig.locator(`[data-readout="${key}"]`);

test.describe('lesson 7.9: the gradient and tangent planes', () => {
  test('the first figure draws, in LTR math space, with the props state (x² + 4y² at (2,1): ∇f = (4, 8))', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, FIG_A);
    const c = fig.locator('.sim-stage canvas');
    await expect(page.locator('.sim-stage canvas')).toHaveCount(2);
    await expect(fig.locator('.sim-stage')).toHaveCSS('direction', 'ltr');
    await expect.poll(() => inked(c)).toBeGreaterThan(200);
    await expect(ro(fig, 'point')).toContainText('f = x² + 4y²');
    await expect(ro(fig, 'grad')).toContainText('∇f(a) = (4, 8)');
    await expect(ro(fig, 'grad')).toContainText('‖∇f(a)‖ = 8.944');
  });

  test('ellipse: v at 63° (the gradient, 63.43°) ticks steepest; at 153° (orthogonal) ticks level', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, FIG_A);
    const s = sliders(fig);
    await slide(s.deg, 30);
    await page.waitForTimeout(200);
    expect(await task(page, `${FIG_A}:steepest`)).toBeFalsy();
    await slide(s.deg, 63);
    await expect(ro(fig, 'verdict')).toContainText('העלייה המהירה ביותר');
    await expect.poll(() => task(page, `${FIG_A}:steepest`)).toBeTruthy();
    await slide(s.deg, 153);
    await expect(ro(fig, 'verdict')).toContainText('ניצב לגרדיאנט');
    await expect.poll(() => task(page, `${FIG_A}:level`)).toBeTruthy();
  });

  test('xy: moving a to (4,3) and v to 53° gives the rate 5 and ticks rate-5', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, FIG_A);
    const s = sliders(fig);
    await preset(fig, 'f = xy');
    await slide(s.a1, 4);
    await slide(s.a2, 3);
    await expect(ro(fig, 'grad')).toContainText('∇f(a) = (3, 4)');
    await expect(ro(fig, 'grad')).toContainText('‖∇f(a)‖ = 5');
    await slide(s.deg, 53);
    await expect.poll(() => task(page, `${FIG_A}:rate-5`)).toBeTruthy();
  });

  test('saddle: moving a to the origin makes the gradient vanish and ticks zero-grad', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, FIG_A);
    const s = sliders(fig);
    await preset(fig, 'f = x² − y²');
    await slide(s.a1, 0);
    await slide(s.a2, 0);
    await expect(ro(fig, 'verdict')).toContainText('הגרדיאנט מתאפס');
    await expect.poll(() => task(page, `${FIG_A}:zero-grad`)).toBeTruthy();
  });

  test('second figure: xy at (4,3), v at 233° ticks descent; the wave at (4,3) with v at 147° ticks wave-level', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, FIG_B);
    const s = sliders(fig);
    await expect(ro(fig, 'grad')).toContainText('∇f(a) = (3, 4)');
    await slide(s.deg, 233);
    await expect(ro(fig, 'verdict')).toContainText('הירידה המהירה ביותר');
    await expect.poll(() => task(page, `${FIG_B}:descent`)).toBeTruthy();
    await preset(fig, 'f = y − sin x');
    await slide(s.deg, 147);
    await expect.poll(() => task(page, `${FIG_B}:wave-level`)).toBeTruthy();
  });

  test('a text step never ticks a task', async ({ page }) => {
    test.setTimeout(120_000);
    await page.goto(LESSON);
    for (const fig of [FIG_A, FIG_B]) {
      for (const step of await page.locator(`.step[data-fig="${fig}"]`).all()) {
        await step.scrollIntoViewIfNeeded();
        await step.click();
        await page.waitForTimeout(120);
      }
    }
    await page.waitForTimeout(400);
    const tasks = (await progress(page))?.tasks ?? {};
    for (const t of ['steepest', 'level', 'rate-5', 'zero-grad']) expect(tasks[`${FIG_A}:${t}`]).toBeFalsy();
    for (const t of ['descent', 'wave-level']) expect(tasks[`${FIG_B}:${t}`]).toBeFalsy();
  });

  test('the Check has its six bank questions, and worked solutions stay closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of ['Q-7.9-descent', 'Q-7.9-cs', 'Q-7.9-orthogonal', 'Q-7.9-plane', 'Q-7.9-level-plane', 'Q-7.9-zero-grad-line']) {
      await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    }
    const examples = page.locator('[id^="ex-7-9-"]');
    await expect(examples).toHaveCount(6);
    await expect(examples.first().locator('details').first()).not.toHaveAttribute('open', '');
  });

  test('the anchors other pages link to exist, and the numbered statements appear in order', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of ['gradient', 'steepest', 'orthogonal', 'path-lemma', 'level-orthogonal', 'tangent-plane', 'level-plane', 'cone']) {
      await expect(page.locator(`[id="${id}"]`)).toHaveCount(1);
    }
    const labels = await page.locator('strong').allInnerTexts();
    const numbers = labels
      .map((t) => t.trim().match(/^(?:הגדרה|למה|טענה|משפט|מסקנה) 7\.9\.(\d+[א-ת]?)(?: \([^)]*\))?\.$/))
      .filter((m): m is RegExpMatchArray => m !== null)
      .map((m) => m[1]);
    expect(numbers).toEqual(['1', '2', '3', '4', '5', '5א', '6', '7']);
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
