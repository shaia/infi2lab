import { expect, test, type Locator, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/3-4/';

/** Set a range input as a student would: the value, then an input event. */
const slide = (s: Locator, v: number) =>
  s.evaluate((el: HTMLInputElement, value) => {
    el.value = String(value);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }, v);

/** The exact number behind a read-out (ImproperTail puts it in [data-num]). */
const num = (fig: Locator, key: string) =>
  fig.locator(`[data-readout="${key}"] [data-num]`).first().getAttribute('data-num').then(Number);

/** Γ(s) not shown: the read-out says "—" with no number behind it, and the limit is reported hidden. */
async function expectHidden(fig: Locator) {
  await expect(fig.locator('[data-readout="gamma"] [data-value]')).toContainText('—');
  await expect(fig.locator('[data-readout="gamma"] [data-num]')).toHaveCount(0);
  await expect(fig.locator('[data-readout="limit"]').first()).toHaveAttribute('data-shown', 'false');
}

/** Bring a figure into view, wait for its island, stop text steps from driving it, and reset it. */
async function ready(page: Page, fig: string) {
  const f = page.locator(`#${fig}`);
  await f.scrollIntoViewIfNeeded();
  await hydrated(f.locator('canvas'));
  await freezeSteps(page);
  await f.getByRole('button', { name: 'איפוס' }).click();
  return f;
}

// Γ(½) = √π = 1.7724538509… (sympy, 2026-11-30)
const SQRT_PI = 1.7724538509;
// width of the Wallis bracket √n·W₂ₙ₋₂ − √n·W₂ₙ₊₁: 0.0350092 at n = 19, 0.0332562 at n = 20 (sympy, 2026-11-30)
const WIDTH20 = 0.0332562;

test.describe('lesson 3.4: the Gamma function', () => {
  test('all three figures draw, in LTR math space', async ({ page }) => {
    await page.goto(LESSON);
    const canvases = page.locator('.sim-stage canvas');
    await expect(canvases).toHaveCount(3);
    for (let i = 0; i < 3; i++) {
      const c = canvases.nth(i);
      await c.scrollIntoViewIfNeeded();
      await expect(c).toHaveCSS('direction', 'ltr');
      await expect.poll(() => inked(c)).toBeGreaterThan(200);
    }
  });

  test('before any proof Γ(s) reads "—"; setting s = 0.5 ticks gamma-half and only the probe F moves', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-3-4a');
    // the sliders of mode "both": ε (main), R, s
    const sliders = fig.locator('input[type=range]');
    await expect(sliders).toHaveCount(3);
    const s = sliders.nth(2);
    await expectHidden(fig);
    // a whole s is not shown either: the Explore figure has showLimit false
    await slide(s, 1);
    await expect.poll(() => num(fig, 'param')).toBeCloseTo(1, 9);
    await expectHidden(fig);
    expect((await progress(page))?.tasks?.['fig-3-4a:gamma-half']).toBeFalsy();
    await slide(s, 0.5);
    await expect.poll(() => num(fig, 'param')).toBeCloseTo(0.5, 9);
    await expectHidden(fig);
    // the partial integral over [ε, R] is a probe below Γ(½)
    await expect.poll(() => num(fig, 'F')).toBeLessThan(SQRT_PI);
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-3-4a:gamma-half']).toBeTruthy();
  });

  test('at the step after משפט 3.4.3 a whole s shows Γ(s); the learner moving s to 0.5 hides it again', async ({ page }) => {
    await page.goto(LESSON);
    const a = page.locator('#fig-3-4a');
    await a.scrollIntoViewIfNeeded();
    await hydrated(a.locator('canvas'));
    const check = page.locator('#gamma-recursion-check');
    await check.scrollIntoViewIfNeeded();
    await check.click();
    await expect.poll(() => num(a, 'gamma')).toBeCloseTo(6, 9);
    await expect(a.locator('[data-readout="limit"]').first()).toHaveAttribute('data-shown', 'true');
    // stop text steps from driving the figure, then move s as a student would
    await freezeSteps(page);
    await slide(a.locator('input[type=range]').nth(2), 0.5);
    await expect.poll(() => num(a, 'param')).toBeCloseTo(0.5, 9);
    await expectHidden(a);
  });

  test('in the Gauss squeeze n = 20 is the first bracket narrower than 0.035, and the task ticks', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-3-4b');
    const n = fig.locator('input[type=range]').first();
    await slide(n, 19);
    await expect.poll(() => num(fig, 'bracket')).toBeGreaterThan(0.035);
    expect((await progress(page))?.tasks?.['fig-3-4b:squeeze']).toBeFalsy();
    await slide(n, 20);
    await expect.poll(() => num(fig, 'bracket')).toBeCloseTo(WIDTH20, 6);
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-3-4b:squeeze']).toBeTruthy();
  });

  test('text steps set the figures, show a value only after its proof, and never tick a task', async ({ page }) => {
    await page.goto(LESSON);
    const a = page.locator('#fig-3-4a');
    await a.scrollIntoViewIfNeeded();
    await hydrated(a.locator('canvas'));
    const step = async (id: string) => {
      const el = page.locator(`#${id}`);
      await el.scrollIntoViewIfNeeded();
      await el.click();
    };
    // the step at #gamma-converge sets s = 0.5, the state gamma-half asks for: the step itself must not tick it
    await step('gamma-converge');
    await expect.poll(() => num(a, 'param')).toBeCloseTo(0.5, 9);
    await expectHidden(a);
    // the step of משפט 3.4.3 itself: s = 4, Γ(4) not shown while it is being proved
    await step('gamma-recursion');
    await expect.poll(() => num(a, 'param')).toBe(4);
    await expectHidden(a);
    // the step after its proof: whole s only, Γ(4) = 6
    await step('gamma-recursion-check');
    await expect.poll(() => num(a, 'gamma')).toBeCloseTo(6, 9);
    await expect(a.locator('[data-readout="limit"]').first()).toHaveAttribute('data-shown', 'true');
    // טענה 3.4.4 at s = 2.5: not a whole number, so still "—"
    await step('gamma-scaling');
    await expect.poll(() => num(a, 'param')).toBeCloseTo(2.5, 9);
    await expectHidden(a);

    const b = page.locator('#fig-3-4b');
    await b.scrollIntoViewIfNeeded();
    await hydrated(b.locator('canvas'));
    // the lemma's step: n = 3, no limit line yet
    await step('gauss-bracket');
    await expect.poll(() => num(b, 'param')).toBe(3);
    await expect(b.locator('[data-readout="limit"]').first()).toHaveAttribute('data-shown', 'false');
    // the theorem's step: n = 20 (width below 0.035, the state squeeze asks for), the line still hidden during the proof
    await step('gauss-value');
    await expect.poll(() => num(b, 'bracket')).toBeLessThan(0.035);
    await expect(b.locator('[data-readout="limit"]').first()).toHaveAttribute('data-shown', 'false');
    // after the proof: the line √π/2
    await step('gauss-value-check');
    await expect(b.locator('[data-readout="limit"]').first()).toHaveAttribute('data-shown', 'true');
    await expect.poll(() => num(b, 'limit')).toBeCloseTo(SQRT_PI / 2, 9);
    // מסקנה 3.4.6 has its own spread (3.4ג): s = ½, hidden during the proof, √π after it
    const c = page.locator('#fig-3-4c');
    await c.scrollIntoViewIfNeeded();
    await hydrated(c.locator('canvas'));
    await step('gamma-half-values');
    await expect.poll(() => num(c, 'param')).toBeCloseTo(0.5, 9);
    await expectHidden(c);
    await step('gamma-half-check');
    await expect.poll(() => num(c, 'gamma')).toBeCloseTo(SQRT_PI, 8);
    await expect(c.locator('[data-readout="gamma"] [data-value]')).toContainText('√π');
    await expect(c.locator('[data-readout="limit"]').first()).toHaveAttribute('data-shown', 'true');
    await page.waitForTimeout(400);
    const tasks = (await progress(page))?.tasks ?? {};
    expect(tasks['fig-3-4a:gamma-half']).toBeFalsy();
    expect(tasks['fig-3-4b:squeeze']).toBeFalsy();
  });

  test('the Check has its six bank questions, and worked solutions stay closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of ['Q-3.4-def', 'Q-3.4-gamma5', 'Q-3.4-converge', 'Q-3.4-factorial', 'Q-3.4-x3e2x', 'Q-3.4-half-why']) {
      await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    }
    const examples = page.locator('[id^="ex-3-4-"]');
    await expect(examples).toHaveCount(6);
    await expect(examples.first().locator('details').first()).not.toHaveAttribute('open', '');
  });

  test('the lesson is marked as enrichment', async ({ page }) => {
    await page.goto(LESSON);
    await expect(page.locator('.chip', { hasText: 'העשרה' }).first()).toBeVisible();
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
