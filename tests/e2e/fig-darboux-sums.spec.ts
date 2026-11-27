import { expect, test, type Locator, type Page } from '@playwright/test';
import { hydrated, inked, progress } from './helpers';

/** DarbouxSums on the test-only page /dev/figures/ (figure ids fig-dev-d-<preset>). */

/** `steps`: wire the page's text steps to the figures (?steps); off by default, so scrolling cannot reset a figure */
const open = async (page: Page, preset: string, steps = false) => {
  await page.goto(steps ? '/dev/figures/?steps' : '/dev/figures/');
  const fig = page.locator(`#fig-dev-d-${preset}`);
  await fig.scrollIntoViewIfNeeded();
  await hydrated(fig.locator('canvas'));
  // a step the scroll brought to mid-screen has fired by now
  if (steps) await page.waitForTimeout(400);
  return fig;
};

const num = async (fig: Locator, name: string) => Number(await fig.locator(`[data-readout="${name}"] [data-num]`).getAttribute('data-num'));

const tasks = async (page: Page) => Object.keys((await progress(page))?.tasks ?? {});

test.describe('DarbouxSums', () => {
  test('draws in LTR math space, with an LTR slider', async ({ page }) => {
    const fig = await open(page, 'x2');
    await expect.poll(() => inked(fig.locator('canvas'))).toBeGreaterThan(50);
    await expect(fig.locator('.sim-stage')).toHaveCSS('direction', 'ltr');
    await expect(fig.locator('input[type=range]')).toHaveAttribute('dir', 'ltr');
    // x² on four equal parts: L = 21/96, U = 45/96 = 15/32
    expect(await num(fig, 'L')).toBeCloseTo(21 / 96, 12);
    expect(await num(fig, 'U')).toBeCloseTo(45 / 96, 12);
    await expect(fig.locator('[data-readout="U"] [data-value]')).toContainText('15/32');
  });

  test('the n slider changes U − L (x²: 1/n)', async ({ page }) => {
    const fig = await open(page, 'x2');
    expect(await num(fig, 'gap')).toBeCloseTo(0.25, 12);
    await fig.locator('input[type=range]').fill('16');
    await expect.poll(() => num(fig, 'gap')).toBeCloseTo(1 / 16, 12);
    expect(await num(fig, 'mesh')).toBeCloseTo(1 / 16, 12);
  });

  test('a click on the plot adds a partition point: L rises, U falls, and the read-out says by how much', async ({ page }) => {
    const fig = await open(page, 'x2');
    const canvas = fig.locator('canvas');
    const L0 = await num(fig, 'L');
    const U0 = await num(fig, 'U');
    const box = (await canvas.boundingBox())!;
    // plot box: left margin 34 (canvas < 420 px) or 44, right margin 14; the x window is [−0.04, 1.04]
    const l = box.width < 420 ? 34 : 44;
    const sx = l + ((0.375 + 0.04) / 1.08) * (box.width - l - 14);
    await canvas.click({ position: { x: sx, y: box.height * 0.5 } });
    await expect(fig.locator('[data-readout="refine"]')).toBeVisible();
    expect(await num(fig, 'L')).toBeGreaterThan(L0);
    expect(await num(fig, 'U')).toBeLessThan(U0);
    expect(Number(await fig.locator('[data-dl]').getAttribute('data-dl'))).toBeGreaterThan(0);
    expect(Number(await fig.locator('[data-du]').getAttribute('data-du'))).toBeLessThan(0);
    await expect(fig.locator('[data-readout="refine"]')).toContainText('↑');
    await expect(fig.locator('[data-readout="refine"]')).toContainText('↓');
    expect(await tasks(page)).toContain('fig-dev-d-x2:refine-up');
  });

  test('a figure without allowRefine ignores clicks', async ({ page }) => {
    const fig = await open(page, 'sqrt');
    const before = await num(fig, 'U');
    await fig.locator('canvas').click({ position: { x: 200, y: 100 } });
    expect(await num(fig, 'U')).toBe(before);
    await expect(fig.locator('[data-readout="refine"]')).toHaveCount(0);
  });

  test('a Step sets the state and ticks no task; the learner then ticks gap-below', async ({ page }) => {
    const fig = await open(page, 'x2', true);
    const steps = page.locator('.step[data-fig="fig-dev-d-x2"]');
    await steps.nth(0).evaluate((el) => (el as HTMLElement).click());
    await expect(fig.locator('input[type=range]')).toHaveValue('8');
    await expect.poll(() => num(fig, 'gap')).toBeCloseTo(1 / 8, 12);
    await expect(fig.locator('[data-readout="legend"]')).not.toContainText('תחתון');
    // second step: n = 3 and the point 1/4 added: P = {0, 1/4, 1/3, 2/3, 1}; U − L = Σ (f(xᵢ) − f(xᵢ₋₁))·Δxᵢ for x²
    await steps.nth(1).evaluate((el) => (el as HTMLElement).click());
    await expect(fig.locator('input[type=range]')).toHaveValue('3');
    const P = [0, 0.25, 1 / 3, 2 / 3, 1];
    let gap = 0;
    for (let i = 1; i < P.length; i++) gap += (P[i] ** 2 - P[i - 1] ** 2) * (P[i] - P[i - 1]);
    await expect.poll(() => num(fig, 'gap')).toBeCloseTo(gap, 12);
    expect(await tasks(page)).toEqual([]);
    // the learner's own move to n = 16 brings the gap below the target 0.1
    await fig.locator('input[type=range]').fill('16');
    await expect.poll(() => tasks(page)).toContain('fig-dev-d-x2:gap-below');
  });

  test('Dirichlet: raising n to 20 leaves the gap at 1 and ticks dirichlet-gap', async ({ page }) => {
    const fig = await open(page, 'dirichlet');
    await expect(fig.locator('[data-readout="note"]')).toBeVisible();
    await fig.locator('input[type=range]').fill('20');
    await expect.poll(() => num(fig, 'gap')).toBeCloseTo(1, 12);
    await expect.poll(() => tasks(page)).toContain('fig-dev-d-dirichlet:dirichlet-gap');
  });

  test('Riemann sum mode: with n = 40 the three tag choices agree within 0.05, and tags-agree ticks', async ({ page }) => {
    const fig = await open(page, 'exp');
    await expect(fig.locator('[data-readout="S"]')).toBeVisible();
    await fig.locator('input[type=range]').fill('40');
    await fig.getByRole('button', { name: 'ימנית' }).click();
    // e^x on 40 equal parts, right tags: Σ e^(k/40)/40
    let right = 0;
    for (let k = 1; k <= 40; k++) right += Math.exp(k / 40) / 40;
    await expect.poll(() => num(fig, 'S')).toBeCloseTo(right, 10);
    await expect.poll(() => tasks(page)).toContain('fig-dev-d-exp:tags-agree');
  });

  test('a negative sum inside the Hebrew read-out is an LTR island (sgn: L = −1/3)', async ({ page }) => {
    const fig = await open(page, 'sgn');
    expect(await num(fig, 'L')).toBeCloseTo(-1 / 3, 12);
    const island = fig.locator('[data-readout="L"] bdi[dir="ltr"]', { hasText: '−1/3' });
    await expect(island).toBeVisible();
  });

  test('the gap task reads "הפער U − L קטן מ-0.1" with its formula and number as LTR islands', async ({ page }) => {
    const fig = await open(page, 'x2');
    const task = fig.locator('.sim-tasks li').nth(1);
    await expect(task).toHaveText(/הפער[\s⁦]+U\s+−\s+L[\s⁩]+קטן מ-⁦?0\.1/);
    await expect(task.locator('bdi[dir="ltr"]', { hasText: '0.1' })).toHaveCount(1);
  });

  test('every preset draws, and no figure widens the page at 390 px', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/dev/figures/');
    for (const id of ['x2', 'sqrt', 'step', 'dirichlet', 'riemann', 'sinrecip', 'sgn', 'exp', 'sin', 'removable']) {
      const canvas = page.locator(`#fig-dev-d-${id} canvas`);
      await canvas.scrollIntoViewIfNeeded();
      await hydrated(canvas);
      await expect.poll(() => inked(canvas), { message: id }).toBeGreaterThan(50);
    }
    const { sw, cw } = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
    expect(sw).toBeLessThanOrEqual(cw);
  });
});
