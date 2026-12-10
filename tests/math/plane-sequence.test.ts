/**
 * src/math/plane-sequence.ts, filed by accuracy category. Each test is named after the claim it checks.
 * The closed forms are the ones lesson 7.1 states (convergence in ℝⁿ, the coordinate bound 7.1.4, the sup-distance
 * 7.1.11); direct evaluation of the terms cross-checks them. A scan is a probe, never a proof.
 */

import { describe, expect, it } from 'vitest';
import { relativeError } from '~/math/analysis';
import {
  K_MAX,
  PLANE_IDS,
  PLANE_PRESETS,
  SUP_IDS,
  SUP_PRESETS,
  dist,
  gap,
  insideCount,
  leastN,
  leastNSup,
  supScan,
} from '~/math/plane-sequence';

describe('exact identities: the closed forms of the plane presets', () => {
  it('spiral: ‖x^(k) − a‖ = 0.85^k exactly (k = 1 … 60)', () => {
    let worst = 0;
    for (let k = 1; k <= K_MAX; k++) worst = Math.max(worst, relativeError(dist('spiral', k), 0.85 ** k));
    expect(worst).toBeLessThan(1e-12);
  });

  it('zigzag: the coordinate gaps are 0.9/k and 0.9·0.7^k, and the first term is (−0.5, 0.43)', () => {
    let worst = 0;
    for (let k = 1; k <= K_MAX; k++) {
      worst = Math.max(worst, relativeError(gap('zigzag', k, 0), 0.9 / k), Math.abs(gap('zigzag', k, 1) - 0.9 * 0.7 ** k));
    }
    // the y gap is a difference of numbers near 0.2 (rounding 3e-17), against values down to 5e-10: absolute bound
    expect(worst).toBeLessThan(1e-12);
    const t = PLANE_PRESETS.zigzag.term(1);
    expect(Math.abs(t[0] - -0.5)).toBeLessThan(1e-12);
    expect(Math.abs(t[1] - 0.43)).toBeLessThan(1e-12);
  });

  it('bounded: the subsequence k = 4j is at distance exactly 0.4/k from c₀ = a, and every term is within 0.4 of its centre', () => {
    let worst = 0;
    for (let k = 4; k <= K_MAX; k += 4) worst = Math.max(worst, relativeError(dist('bounded', k), 0.4 / k));
    expect(worst).toBeLessThan(1e-12);
    expect(PLANE_PRESETS.bounded.inSub?.(8)).toBe(true);
    expect(PLANE_PRESETS.bounded.inSub?.(9)).toBe(false);
  });

  it('טענה 7.1.4 for n = 2: |x_i − a_i| ≤ ‖x − a‖ ≤ √2·max_i |x_i − a_i| for every term of every preset (one assertion on the worst case)', () => {
    let bad = 0;
    for (const id of PLANE_IDS)
      for (let k = 1; k <= K_MAX; k++) {
        const d = dist(id, k);
        const g0 = gap(id, k, 0);
        const g1 = gap(id, k, 1);
        if (!(Math.max(g0, g1) <= d * (1 + 1e-12) && d <= Math.SQRT2 * Math.max(g0, g1) * (1 + 1e-12))) bad++;
      }
    expect(bad).toBe(0);
  });
});

describe('analytic limits: the least N over the window k ≤ 60', () => {
  it('spiral: N(ε) = ⌊ln ε / ln 0.85⌋ (4, 9, 14, 18, 21 for ε = 0.5, 0.2, 0.1, 0.05, 0.03)', () => {
    const got = [0.5, 0.2, 0.1, 0.05, 0.03].map((e) => leastN('spiral', e, 'ball'));
    expect(got).toEqual([4, 9, 14, 18, 21]);
    for (const e of [0.5, 0.2, 0.1, 0.05, 0.03]) expect(leastN('spiral', e, 'ball')).toBe(Math.floor(Math.log(e) / Math.log(0.85)));
  });

  it('zigzag: the coordinates have their own N, x slower (1/k) than y (0.7^k): (x, y, ball) = (9, 6, 9) at ε = 0.095, (31, 9, 31) at ε = 0.029', () => {
    expect([leastN('zigzag', 0.095, 'x'), leastN('zigzag', 0.095, 'y'), leastN('zigzag', 0.095, 'ball')]).toEqual([9, 6, 9]);
    expect([leastN('zigzag', 0.029, 'x'), leastN('zigzag', 0.029, 'y'), leastN('zigzag', 0.029, 'ball')]).toEqual([31, 9, 31]);
    // ties: the gap 0.9/k equals ε exactly at k = 18 (ε = 0.05) and k = 9 (ε = 0.1), and an equal gap is not < ε
    expect([leastN('zigzag', 0.05, 'x'), leastN('zigzag', 0.1, 'x')]).toEqual([18, 9]);
    // the ball needs at least the larger of the two coordinates' N (7.1.4)
    for (const e of [0.5, 0.2, 0.1, 0.05, 0.03]) {
      const nx = leastN('zigzag', e, 'x') as number;
      const ny = leastN('zigzag', e, 'y') as number;
      expect(leastN('zigzag', e, 'ball') as number).toBeGreaterThanOrEqual(Math.max(nx, ny));
    }
  });

  it('bounded: the whole sequence has no N in the window at ε = 0.3, while the subsequence k = 4j has N = 4 at ε = 0.09 and 8 at ε = 0.045', () => {
    expect(leastN('bounded', 0.3, 'ball')).toBeNull();
    expect(leastN('bounded', 0.09, 'sub')).toBe(4);
    expect(leastN('bounded', 0.045, 'sub')).toBe(8);
  });

  it('insideCount: spiral, ε = 0.1, N = 14 puts all 46 later terms inside; N = 5 leaves some out', () => {
    expect(insideCount('spiral', 14, 0.1)).toEqual({ inside: 46, total: 46 });
    const c = insideCount('spiral', 5, 0.1);
    expect(c.total).toBe(55);
    expect(c.inside).toBe(55 - 9);
  });
});

describe('exact identities: the sup presets (טענה 7.1.11)', () => {
  it('sup-uniform: d_n = 1/n at x = π/(2n) for n ≥ 2 and d_1 = sin 1; the grid scan never exceeds it and is within 1e-6', () => {
    const P = SUP_PRESETS['sup-uniform'];
    for (const n of [1, 2, 3, 7, 20, 60]) {
      const { d, at } = P.d(n);
      expect(relativeError(d, n === 1 ? Math.sin(1) : 1 / n)).toBeLessThan(1e-15);
      expect(relativeError(Math.abs(P.fn(n, at) - P.f(at)), d)).toBeLessThan(1e-12);
      const scan = supScan('sup-uniform', n);
      expect(scan).toBeLessThanOrEqual(d * (1 + 1e-12));
      expect(d - scan).toBeLessThan(1e-6);
    }
  });

  it('sup-moving: d_n = 1/2 at x = 1/n for every n, so d_n does not tend to 0 although f_n(x) → 0 at each x', () => {
    const P = SUP_PRESETS['sup-moving'];
    for (const n of [1, 5, 60]) {
      expect(P.d(n)).toEqual({ d: 0.5, at: 1 / n });
      expect(relativeError(P.fn(n, 1 / n), 0.5)).toBeLessThan(1e-15);
      expect(supScan('sup-moving', n)).toBeLessThanOrEqual(0.5 * (1 + 1e-12));
    }
    // pointwise: at x = 0.3 the values are 0.3n/(1 + 0.09n²) → 0; at n = 60 already below 0.06
    expect(P.fn(60, 0.3)).toBeLessThan(0.06);
  });

  it('least N for the sup distance: ⌊1/ε⌋ for sup-uniform (10 at ε = 0.095…), none for sup-moving at ε = 0.3', () => {
    expect([0.5, 0.25, 0.095, 0.03].map((e) => leastNSup('sup-uniform', e))).toEqual([2, 4, 10, 33]);
    expect(leastNSup('sup-moving', 0.3)).toBeNull();
    expect(SUP_IDS).toEqual(['sup-uniform', 'sup-moving']);
  });
});
