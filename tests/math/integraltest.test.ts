/** Chapter 3's integral-test figure (src/math/integraltest.ts), filed by accuracy category. */

import { describe, expect, it } from 'vitest';
import { relativeError } from '~/math/analysis';
import {
  EULER_GAMMA,
  SERIES_IDS,
  SERIES_PRESETS,
  gapD,
  integral,
  leastN,
  partialSum,
  sandwich,
  tailBounds,
  type SeriesId,
} from '~/math/integraltest';

const DECREASING = SERIES_IDS.filter((id) => SERIES_PRESETS[id].decreasing);

describe('exact identities', () => {
  it('F′ = f at sample points, by a central difference (relative 1e-6)', () => {
    const h = 1e-5;
    let worst = 0;
    for (const id of SERIES_IDS) {
      const p = SERIES_PRESETS[id];
      for (const x of [p.n0 + 0.3, p.n0 + 1.7, p.n0 + 6.25, p.n0 + 40.5]) {
        const num = (p.F(x + h) - p.F(x - h)) / (2 * h);
        worst = Math.max(worst, relativeError(num, p.f(x)));
      }
    }
    expect(worst).toBeLessThan(1e-6);
  });

  it('abssin: F(k) − F(k − 1) = 2/π for every k, and F(2.5) = 2/π + 1/π', () => {
    const F = SERIES_PRESETS.abssin.F;
    let worst = 0;
    for (let k = 2; k <= 2000; k++) worst = Math.max(worst, relativeError(F(k) - F(k - 1), 2 / Math.PI));
    expect(worst).toBeLessThan(1e-10);
    // sympy: 2/pi + (1 - cos(pi/2))/pi = 0.954929658551372
    expect(F(2.5)).toBeCloseTo(0.954929658551372, 14);
  });

  it('partial sums: p32 S_10 = 1.99533649334560 and nlog2 S_5 = 1.52415995522657 (mpmath)', () => {
    expect(relativeError(partialSum('p32', 10), 1.9953364933456)).toBeLessThan(1e-12);
    expect(relativeError(partialSum('nlog2', 5), 1.52415995522657)).toBeLessThan(1e-12);
    expect(partialSum('p2', 0)).toBe(0);
  });

  it('the antiderivatives give the exact integrals: ∫_1^N 1/x² = 1 − 1/N, ∫_1^N 1/x = ln N', () => {
    expect(integral('p2', 1, 4)).toBeCloseTo(0.75, 15);
    expect(integral('harmonic', 1, 8)).toBeCloseTo(Math.log(8), 15);
  });
});

describe('the sandwich of 3.3.6 (א)', () => {
  it('lower ≤ S_N ≤ upper for every decreasing preset and N ≤ 10⁴ (worst margin asserted once)', () => {
    let worst = Infinity;
    for (const id of DECREASING) {
      for (let N = SERIES_PRESETS[id].n0; N <= 10_000; N++) {
        const s = sandwich(id, N);
        worst = Math.min(worst, s.S - s.lower, s.upper - s.S);
      }
    }
    // margin is exactly 0 at N = n0 (upper = f(n0) = S); elsewhere positive; 1e-13 absorbs rounding of the closed forms
    expect(worst).toBeGreaterThanOrEqual(-1e-13);
  });
});

describe('tails (3.3.7)', () => {
  // outside check only: sum 1/n² = π²/6 is lesson 5.3 and the figure never shows it
  const R = (N: number) => Math.PI ** 2 / 6 - partialSum('p2', N);

  it('p2: 1/(N + 1) < π²/6 − S_N < 1/N at N ∈ {1, 10, 999, 1000}, and tailBounds returns exactly those', () => {
    let ok = true;
    for (const N of [1, 10, 999, 1000]) ok = ok && 1 / (N + 1) < R(N) && R(N) < 1 / N;
    expect(ok).toBe(true);
    const [lo, hi] = tailBounds('p2', 1000)!;
    expect(lo).toBeCloseTo(1 / 1001, 15);
    expect(hi).toBeCloseTo(1 / 1000, 15);
    expect(SERIES_PRESETS.p2.tailText!(1000)).toBe('1/1001 < R_N < 1/1000');
  });

  it('p2: the least N with π²/6 − S_N < 0.001 is 1000 (sympy: R₉₉₉ = 0.00100050017, R₁₀₀₀ = 0.00099950017)', () => {
    expect(leastN((N) => R(N) < 0.001, 1, 5000)).toBe(1000);
    expect(R(999)).toBeCloseTo(0.00100050017, 11);
    expect(R(1000)).toBeCloseTo(0.00099950017, 11);
  });

  it('divergent presets have no tail bounds', () => {
    expect(tailBounds('harmonic', 10)).toBeNull();
    expect(tailBounds('abssin', 10)).toBeNull();
  });
});

describe('d_N (3.3.8)', () => {
  it('decreasing, and f(N) ≤ d_N ≤ f(n₀) for N ≤ 10⁴, every decreasing preset (worst case asserted once)', () => {
    let increase = -Infinity;
    let belowF = Infinity;
    let aboveF0 = -Infinity;
    for (const id of DECREASING) {
      const p = SERIES_PRESETS[id];
      let prev = gapD(id, p.n0);
      for (let N = p.n0 + 1; N <= 10_000; N++) {
        const d = gapD(id, N);
        increase = Math.max(increase, d - prev);
        belowF = Math.min(belowF, d - p.f(N));
        aboveF0 = Math.max(aboveF0, d - p.f(p.n0));
        prev = d;
      }
    }
    expect(increase).toBeLessThan(0);
    expect(belowF).toBeGreaterThanOrEqual(-1e-12);
    expect(aboveF0).toBeLessThanOrEqual(1e-12);
  });

  it('d_N agrees with S_N − ∫ where that is well conditioned (harmonic N = 10: 0.626383160974208, mpmath)', () => {
    expect(relativeError(gapD('harmonic', 10), 0.626383160974208)).toBeLessThan(1e-13);
    expect(Math.abs(gapD('p2', 50) - (partialSum('p2', 50) - integral('p2', 1, 50)))).toBeLessThan(1e-14);
  });

  it('harmonic: d₁₀₀ − γ < 0.005 ≤ d₉₉ − γ (sympy 0.0049917, 0.0050420), and 100 is the least such N', () => {
    expect(gapD('harmonic', 100) - EULER_GAMMA).toBeCloseTo(0.0049917, 7);
    expect(gapD('harmonic', 99) - EULER_GAMMA).toBeCloseTo(0.005042, 7);
    expect(leastN((N) => gapD('harmonic', N) - EULER_GAMMA < 0.005, 1, 1000)).toBe(100);
  });

  it('harmonic: d_N − γ stays positive and about 1/(2N) up to N = 10⁶ (no cancellation loss)', () => {
    const e = gapD('harmonic', 1_000_000) - EULER_GAMMA;
    expect(relativeError(e, 1 / 2_000_000)).toBeLessThan(1e-3);
  });

  it('nlogn: S_N − ln ln N ∈ [−ln ln 2, f(2) − ln ln 2] = [0.3665, 1.0878] for 2 ≤ N ≤ 10⁶ (worst cases asserted once)', () => {
    const lo = -Math.log(Math.log(2));
    const hi = SERIES_PRESETS.nlogn.f(2) + lo;
    expect(lo).toBeCloseTo(0.3665129, 6);
    expect(hi).toBeCloseTo(1.0878604, 6);
    let min = Infinity;
    let max = -Infinity;
    for (let N = 2; N <= 1_000_000; N++) {
      const v = partialSum('nlogn', N) - Math.log(Math.log(N));
      if (v < min) min = v;
      if (v > max) max = v;
    }
    expect(min).toBeGreaterThanOrEqual(lo - 1e-12);
    expect(max).toBeLessThanOrEqual(hi + 1e-12);
  });
});

describe('abssin: f is not decreasing, and the series test does not apply', () => {
  it('f(n) = 0 for n ≤ 10⁴ (exactly), while ∫₁^{N+1} f = 2N/π', () => {
    const f = SERIES_PRESETS.abssin.f;
    let nonzero = 0;
    for (let n = 1; n <= 10_000; n++) if (f(n) !== 0) nonzero++;
    expect(nonzero).toBe(0);
    let worst = 0;
    for (const N of [1, 2, 7, 100, 9999, 10_000]) worst = Math.max(worst, relativeError(integral('abssin', 1, N + 1), (2 * N) / Math.PI));
    expect(worst).toBeLessThan(1e-12);
    expect(partialSum('abssin', 10_000)).toBe(0);
    expect(f(0.5)).toBeCloseTo(1, 15);
  });

  it('is flagged not decreasing; every other preset is', () => {
    const flagged = SERIES_IDS.filter((id: SeriesId) => !SERIES_PRESETS[id].decreasing);
    expect(flagged).toEqual(['abssin']);
  });
});
