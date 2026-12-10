import { expect, test, type Locator, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/7-13/';
const FIG = 'fig-7-13a';
const FIG_B = 'fig-7-13b';

/** Set a range input as a student would: the value, then an input event. */
const slide = (s: Locator, v: number) =>
  s.evaluate((el: HTMLInputElement, value) => {
    el.value = String(value);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }, v);

/** Bring a figure into view, wait for its island, stop text steps from driving it, and reset it. */
async function ready(page: Page, fig = FIG) {
  const f = page.locator(`#${fig}`);
  await f.scrollIntoViewIfNeeded();
  await hydrated(f.locator('canvas').first());
  await freezeSteps(page);
  await f.getByRole('button', { name: 'איפוס' }).click();
  return f;
}

// SecondDifference's range inputs, in order (src/sims/SecondDifference.tsx): log10 r, then h/r and k/r.
const sliders = (fig: Locator) => {
  const r = fig.locator('input[type=range]');
  return { logR: r.nth(0), u: r.nth(1), v: r.nth(2) };
};
const task = async (page: Page, fig: string, id: string) => (await progress(page))?.tasks?.[`${fig}:${id}`];
const ro = (fig: Locator, key: string) => fig.locator(`[data-readout="${key}"]`);

/** Click a text step by its id (the figure is not frozen here: the step must drive it). */
async function step(page: Page, id: string) {
  const s = page.locator(`#${id}`);
  await s.scrollIntoViewIfNeeded();
  await s.click();
}

test.describe('lesson 7.13: higher-order derivatives and Schwarz', () => {
  test('the figure draws, in LTR math space, with the props state (x³y² at (1, 1), r = 1, mixed partial 6)', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page);
    await expect(fig.locator('.sim-stage')).toHaveCSS('direction', 'ltr');
    await expect.poll(() => inked(fig.locator('canvas').first())).toBeGreaterThan(200);
    await expect(ro(fig, 'fn')).toContainText('f = x³y²');
    await expect(ro(fig, 'fn')).toContainText('(1, 1)');
    await expect(ro(fig, 'iterated')).toContainText('= 6');
    await expect(ro(fig, 'square')).not.toContainText('בתוך הרצועה');
  });

  test('settle: r = 0.01 does not tick; r = 0.001 puts the whole square in the band and ticks', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page);
    const s = sliders(fig);
    await slide(s.logR, -2);
    await page.waitForTimeout(200);
    await expect(ro(fig, 'square')).not.toContainText('בתוך הרצועה');
    expect(await task(page, FIG, 'settle')).toBeFalsy();
    await slide(s.logR, -3);
    await expect(ro(fig, 'square')).toContainText('בתוך הרצועה');
    await expect.poll(() => task(page, FIG, 'settle')).toBeTruthy();
  });

  test('the three functions are offered, and sin(xy) reads its mixed partial cos 1 − sin 1', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page);
    await expect(fig.getByRole('button', { name: 'f = x³y²', exact: true })).toBeVisible();
    await expect(fig.getByRole('button', { name: 'f = eˣ cos y', exact: true })).toBeVisible();
    await expect(fig.getByRole('button', { name: 'f = xy(x² − y²)/(x² + y²)' })).toHaveCount(0);
    await fig.getByRole('button', { name: 'f = sin(xy)', exact: true }).click();
    await expect(ro(fig, 'fn')).toContainText('sin(xy)');
    await expect(ro(fig, 'iterated')).toContainText('−0.3012');
  });

  test('the text step of lemma 7.13.5 drives the second figure back to sin(xy) with r = 0.1', async ({ page }) => {
    await page.goto(LESSON);
    const fig = page.locator(`#${FIG_B}`);
    await fig.scrollIntoViewIfNeeded();
    await hydrated(fig.locator('canvas').first());
    await expect(ro(fig, 'fn')).toContainText('sin(xy)');
    await fig.getByRole('button', { name: 'f = x³y²', exact: true }).click();
    await expect(ro(fig, 'fn')).toContainText('x³y²');
    await step(page, 'second-difference-step');
    await expect(ro(fig, 'fn')).toContainText('sin(xy)');
    await expect(ro(fig, 'fn')).toContainText('r = 0.1');
  });

  test('a text step never ticks a task', async ({ page }) => {
    test.setTimeout(120_000);
    await page.goto(LESSON);
    for (const s of await page.locator(`.step[data-fig="${FIG}"], .step[data-fig="${FIG_B}"]`).all()) {
      await s.scrollIntoViewIfNeeded();
      await s.click();
      await page.waitForTimeout(120);
    }
    await page.waitForTimeout(400);
    expect(await task(page, FIG, 'settle')).toBeFalsy();
  });

  test('the Check has its six bank questions, and worked solutions stay closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of ['Q-7.13-compute', 'Q-7.13-count', 'Q-7.13-schwarz', 'Q-7.13-classes', 'Q-7.13-second-difference', 'Q-7.13-hypothesis-needed']) {
      await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    }
    const examples = page.locator('[id^="ex-7-13-"]');
    await expect(examples).toHaveCount(6);
    await expect(examples.first().locator('details').first()).not.toHaveAttribute('open', '');
    // the proof of 7.13.4 (b)-(c) is collapsed too
    await expect(page.locator('#classes details.solution')).toHaveCount(1);
    await expect(page.locator('#classes details.solution')).not.toHaveAttribute('open', '');
  });

  test('the anchors the misconceptions link to exist, and the numbered statements appear in order', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of ['notation', 'classes', 'second-difference', 'schwarz', 'schwarz-hypotheses', 'double-limit', 'several-variables']) {
      await expect(page.locator(`[id="${id}"]`)).toHaveCount(1);
    }
    const labels = await page.locator('strong').allInnerTexts();
    const numbers = labels
      .map((t) => t.trim().match(/^(?:הגדרה|למה|טענה|משפט|מסקנה) 7\.13\.(\d+[א-ת]?)(?: \([^)]*\))?\.$/))
      .filter((m): m is RegExpMatchArray => m !== null)
      .map((m) => m[1]);
    expect(numbers).toEqual(['1', '2', '3', '4', '5', '6', '7']);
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
