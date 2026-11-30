/** Chapter 3's improper-integral figures (src/math/improper.ts), filed by accuracy category. Values recomputed by sympy / mpmath. */

import { describe, expect, it } from 'vitest';
import { relativeError } from '~/math/analysis';
import {
  COMPARE_PRESETS,
  TAIL_PRESETS,
  absSincLower,
  bracketWidth,
  cumulative,
  gammaLow,
  gammaHigh,
  gammaPartial,
  gammaValue,
  gaussBracket,
  gaussLegendre,
  lanczosGamma,
  powerPoint,
  powerRay,
  settleDone,
  sincTailBound,
  spikeList,
  squeezeDone,
  taskThresholds,
} from '~/math/improper';

const fact = (n: number) => {
  let f = 1;
  for (let k = 2; k <= n; k++) f *= k;
  return f;
};

describe('exact identities: quadrature', () => {
  it('8-point Gauss–Legendre is exact for degree 15 on one panel', () => {
    // ∫₀² x¹⁵ dx = 2¹⁶/16 = 4096
    expect(relativeError(gaussLegendre((x) => x ** 15, 0, 2, 1), 4096)).toBeLessThan(1e-13);
    expect(relativeError(gaussLegendre((x) => x ** 3, -1, 3, 1), 20)).toBeLessThan(1e-13);
  });
});

describe('exact identities: the power and logarithm closed forms', () => {
  it('p and p0 closed forms agree with Gauss–Legendre (worst relative error, asserted once)', () => {
    let worst = 0;
    for (const p of [0.5, 0.75, 1.5, 2, 2.5, 3]) {
      for (const R of [1.5, 10, 100]) {
        // composite panels on a log-spaced split keep x^(−p) smooth in every panel
        const f = (x: number) => x ** -p;
        const edges = [1, 1.5, 3, 10, 30, 100].filter((e) => e < R).concat(R);
        let q = 0;
        for (let i = 0; i + 1 < edges.length; i++) q += gaussLegendre(f, edges[i], edges[i + 1], 4);
        worst = Math.max(worst, relativeError(powerRay(R, p), q));
      }
    }
    for (const p of [0.1, 0.5, 0.75, 1.5, 2]) {
      for (const eps of [0.5, 0.1, 0.01]) {
        // ∫_ε¹ x^(−p): split geometrically toward ε
        const f = (x: number) => x ** -p;
        let q = 0;
        let hi = 1;
        while (hi > eps * 1.0000001) {
          const lo = Math.max(eps, hi / 2);
          q += gaussLegendre(f, lo, hi, 2);
          hi = lo;
        }
        worst = Math.max(worst, relativeError(powerPoint(eps, p), q));
      }
    }
    expect(worst).toBeLessThan(1e-10);
  });

  it('F_p is continuous in p at p = 1: F_{1±1e−9}(10⁴) is ln 10⁴ to 1e−6', () => {
    const err = Math.max(
      Math.abs(powerRay(1e4, 1 + 1e-9) - Math.log(1e4)),
      Math.abs(powerRay(1e4, 1 - 1e-9) - Math.log(1e4)),
      Math.abs(powerPoint(1e-6, 1 + 1e-9) + Math.log(1e-6)),
      Math.abs(powerPoint(1e-6, 1 - 1e-9) + Math.log(1e-6)),
    );
    expect(err).toBeLessThan(1e-6);
  });

  it('ln: F(ε) = −1 − ε ln ε + ε agrees with quadrature', () => {
    const P = TAIL_PRESETS.ln;
    let worst = 0;
    for (const eps of [0.5, 0.1, 0.01, 1e-4]) {
      let q = 0;
      let hi = 1;
      while (hi > eps * 1.0000001) {
        const lo = Math.max(eps, hi / 2);
        q += gaussLegendre(Math.log, lo, hi, 2);
        hi = lo;
      }
      worst = Math.max(worst, Math.abs(P.F!(eps, 0) - q));
    }
    expect(worst).toBeLessThan(1e-12);
    expect(P.limit(0)).toEqual({ value: -1, text: '−1' });
  });

  it('below: ½ ln R and 2 ln(1 + √R) − 2 ln 2 against quadrature; lower ≤ upper', () => {
    const P = COMPARE_PRESETS.below;
    let worst = 0;
    let ordered = true;
    for (const R of [2, 10, 100]) {
      const edges = [1, 1.5, 3, 10, 30, 100].filter((e) => e < R).concat(R);
      let ql = 0;
      let qu = 0;
      for (let i = 0; i + 1 < edges.length; i++) {
        ql += gaussLegendre(P.lower, edges[i], edges[i + 1], 4);
        qu += gaussLegendre(P.upper, edges[i], edges[i + 1], 4);
      }
      worst = Math.max(worst, relativeError(P.Lower!(R), ql), relativeError(P.Upper!(R), qu));
    }
    for (let x = 1; x <= 1e4; x *= 1.1) if (P.lower(x) > P.upper(x)) ordered = false;
    expect(worst).toBeLessThan(1e-10);
    expect(ordered).toBe(true);
    // sympy: ln(1000)/2 = 3.4538776, 2 ln(1 + √1000) − 2 ln 2 = 5.5840...; both exceed 3 at R = 1000
    expect(P.Lower!(1000)).toBeCloseTo(3.4538776394910684, 12);
    expect(P.Upper!(1000)).toBeGreaterThan(5.58);
    expect(P.Upper!(1000)).toBeLessThan(5.59);
  });

  it('gauss1: lower ≤ upper on [0, 5]; Upper = arctan R; the probe Lower tends to √π/2 within 1e-9 by R = 10', () => {
    const P = COMPARE_PRESETS.gauss1;
    let ordered = true;
    for (let x = 0; x <= 5; x += 0.01) if (P.lower(x) > P.upper(x)) ordered = false;
    expect(ordered).toBe(true);
    expect(P.Upper!(1)).toBeCloseTo(Math.PI / 4, 14);
    expect(Math.abs(P.Lower!(10) - Math.sqrt(Math.PI) / 2)).toBeLessThan(1e-9);
  });
});

describe('exact identities: the spikes', () => {
  it('spikes: F(n + ½) = Σ_{k=2}^n 1/k² exactly for n ≤ 200, and F(R) < 1 for R ≤ 10⁴', () => {
    const F = TAIL_PRESETS.spikes.F!;
    let worst = 0;
    let s = 0;
    for (let n = 1; n <= 200; n++) {
      if (n >= 2) s += 1 / (n * n);
      worst = Math.max(worst, Math.abs(F(n + 0.5, 0) - s));
    }
    expect(worst).toBeLessThan(1e-14);
    let top = 0;
    for (let R = 1; R <= 1e4; R *= 1.01) top = Math.max(top, F(R, 0));
    top = Math.max(top, F(1e4, 0));
    expect(top).toBeLessThan(1);
  });

  it('spikes: the partial area inside a spike matches quadrature over it; area of each spike is 1/n²', () => {
    const P = TAIL_PRESETS.spikes;
    // the spike at 5 has half-width 1/25: integrate over [5 − 1/25, R] for R inside it
    const w = 1 / 25;
    let worst = 0;
    for (const R of [5 - w / 2, 5, 5 + w / 2]) {
      const q = gaussLegendre((x) => P.f(x, 0), 5 - w, Math.min(R, 5), 4) + (R > 5 ? gaussLegendre((x) => P.f(x, 0), 5, R, 4) : 0);
      worst = Math.max(worst, Math.abs(P.F!(R, 0) - P.F!(5 - w, 0) - q));
    }
    expect(worst).toBeLessThan(1e-13);
    expect(P.F!(5 + w, 0) - P.F!(5 - w, 0)).toBeCloseTo(1 / 25, 14);
  });

  it('spikes-tall: f(n) = n, the area of each spike is still 1/n², and F(R) < 1', () => {
    const P = TAIL_PRESETS['spikes-tall'];
    let atN = true;
    for (let n = 2; n <= 200; n++) if (P.f(n, 0) !== n) atN = false;
    expect(atN).toBe(true);
    const w = 1 / 1000;
    expect(P.F!(10 + w, 0) - P.F!(10 - w, 0)).toBeCloseTo(1 / 100, 14);
    let top = 0;
    for (let R = 1; R <= 1e4; R *= 1.01) top = Math.max(top, P.F!(R, 0));
    expect(top).toBeLessThan(1);
    expect(spikeList(true, 1, 6).map((s) => s[0])).toEqual([2, 3, 4, 5, 6]);
  });
});

describe('analytic limits', () => {
  it('|1/(p − 1) − F_p(R)| = R^{1−p}/(p − 1) (identity) and the limit text of the 0.05 grid', () => {
    let worst = 0;
    for (const p of [1.05, 1.25, 1.5, 2, 2.5, 3]) {
      for (const R of [2, 50, 1e4]) {
        const lhs = Math.abs(1 / (p - 1) - powerRay(R, p));
        worst = Math.max(worst, relativeError(lhs, R ** (1 - p) / (p - 1)));
      }
    }
    expect(worst).toBeLessThan(1e-8);
    const L = TAIL_PRESETS.p.limit;
    expect(L(2)).toEqual({ value: 1, text: '1' });
    expect(L(1.5)).toMatchObject({ text: '2' });
    expect(L(2.5)).toMatchObject({ text: '2/3' });
    expect(L(1)).toBe('infinite');
    expect(L(0.5)).toBe('infinite');
    expect(TAIL_PRESETS.p0.limit(0.5)).toMatchObject({ text: '2' });
    expect(TAIL_PRESETS.p0.limit(0.25)).toMatchObject({ text: '4/3' });
    expect(TAIL_PRESETS.p0.limit(1)).toBe('infinite');
  });

  it('1 − F_exp(R) = e^{−R}', () => {
    let worst = 0;
    for (const R of [0.5, 1, 5, 12]) worst = Math.max(worst, Math.abs(1 - TAIL_PRESETS.exp.F!(R, 0) - Math.exp(-R)));
    expect(worst).toBeLessThan(1e-15);
  });

  it('the task thresholds: settle at p = 2 is R > 100, shrink-eps, abs-grows N = 30 (staircase 1.9067)', () => {
    expect(settleDone(2, 100)).toBe(false);
    expect(settleDone(2, 100.5)).toBe(true);
    expect(settleDone(1, 1e4)).toBe(false);
    expect(taskThresholds.absGrowsN).toBe(30);
    expect(taskThresholds.absGrowsR).toBeCloseTo(30 * Math.PI, 12);
    expect(taskThresholds.squeezeN).toBe(20);
    expect(taskThresholds.settleSinc).toBe(100);
    // 4/R ≤ 0.04 at R = 100
    expect(4 / taskThresholds.settleSinc).toBeLessThanOrEqual(0.04);
  });
});

describe('convergence: probes against theorems', () => {
  it('|Si(R) − π/2| ≤ 2/R for R in {10, 100, 1000, 100π}; Si(100π) − π/2 = −0.00318', () => {
    const Si = TAIL_PRESETS.sinc.probe!;
    let worst = -1;
    for (const R of [10, 100, 1000, 100 * Math.PI]) worst = Math.max(worst, Math.abs(Si(R, 0) - Math.PI / 2) - sincTailBound(R));
    expect(worst).toBeLessThan(0);
    expect(Si(100 * Math.PI, 0) - Math.PI / 2).toBeCloseTo(-0.003183034366609, 9);
    expect(sincTailBound(100 * Math.PI)).toBeCloseTo(0.006366197723676, 12);
    // Si(π) = 1.8519370519824662 (Gibbs maximum)
    expect(Si(Math.PI, 0)).toBeCloseTo(1.8519370519824662, 9);
  });

  it('abs-sinc: ∫_π^{Nπ} |sin x|/x ≥ absSincLower(N) for N ≤ 200; absSincLower(30) = 1.90667', () => {
    const G = TAIL_PRESETS['abs-sinc'].probe!;
    let worst = Infinity;
    for (let N = 2; N <= 200; N++) worst = Math.min(worst, G(N * Math.PI, 0) - G(Math.PI, 0) - absSincLower(N));
    expect(worst).toBeGreaterThanOrEqual(0);
    expect(absSincLower(30)).toBeCloseTo(1.9066680255303749, 12);
    expect(absSincLower(1)).toBe(0);
  });

  it('dirichlet-fail: F(R) − ½ ln R ∈ [0.5, 1.5] on [10, 10⁴]; mpmath 0.981, 0.824, 0.845, 0.850', () => {
    const F = cumulative(TAIL_PRESETS['dirichlet-fail'].f as (x: number) => number, 1, 1e4, Math.PI / 4);
    const at = (R: number) => F(R) - Math.log(R) / 2;
    expect(at(10)).toBeCloseTo(0.9808320824, 6);
    expect(at(100)).toBeCloseTo(0.8237169986, 6);
    expect(at(1000)).toBeCloseTo(0.8452745509, 6);
    expect(at(1e4)).toBeCloseTo(0.8496107094, 6);
    let lo = Infinity;
    let hi = -Infinity;
    for (let R = 10; R <= 1e4; R *= 1.037) {
      lo = Math.min(lo, at(R));
      hi = Math.max(hi, at(R));
    }
    expect(lo).toBeGreaterThanOrEqual(0.5);
    expect(hi).toBeLessThanOrEqual(1.5);
  });

  it('sin(x³): the probe on [0, 5] agrees with a 40-fold finer quadrature to 1e-9', () => {
    const P = TAIL_PRESETS['sin-x3'];
    const fine = gaussLegendre((x) => Math.sin(x * x * x), 0, 5, 4000);
    expect(Math.abs(P.probe!(5, 0) - fine)).toBeLessThan(1e-9);
  });
});

describe('Gamma', () => {
  it('gammaValue is (n − 1)! for integers and (2n − 1)!!√π/2ⁿ for half-integers; Lanczos agrees to 1e-12', () => {
    let worst = 0;
    for (let n = 1; n <= 15; n++) {
      worst = Math.max(worst, relativeError(gammaValue(n).value, fact(n - 1)), relativeError(lanczosGamma(n), fact(n - 1)));
    }
    let dfact = 1;
    for (let n = 0; n <= 10; n++) {
      if (n > 0) dfact *= 2 * n - 1;
      const want = (dfact * Math.sqrt(Math.PI)) / 2 ** n;
      worst = Math.max(worst, relativeError(gammaValue(n + 0.5).value, want), relativeError(lanczosGamma(n + 0.5), want));
    }
    expect(worst).toBeLessThan(1e-12);
    expect(gammaValue(5)).toEqual({ value: 24, text: '24', exact: true });
    expect(gammaValue(3.5).text).toBe('15√π/8');
    expect(gammaValue(0.5).text).toBe('√π');
    expect(gammaValue(1.5).text).toBe('√π/2');
    expect(gammaValue(2.4).exact).toBe(false);
    expect(gammaValue(2.4).text.startsWith('≈ ')).toBe(true);
    expect(gammaValue(0.5).value).toBeCloseTo(1.7724538509055159, 12);
  });

  it('Γ(s + 1) = sΓ(s) on a grid', () => {
    let worst = 0;
    for (let m = 2; m <= 99; m += 7) {
      const s = m / 20;
      worst = Math.max(worst, relativeError(gammaValue(s + 1).value, s * gammaValue(s).value));
    }
    expect(worst).toBeLessThan(1e-12);
  });

  it('quadrature of x^{s−1}e^{−x} over (0, 60] (after x = u^k) agrees with Γ(s) and with the series pieces to 1e-8', () => {
    // x = u^k turns ∫₀¹ x^{s−1}e^{−x} dx into k∫₀¹ u^{ks−1} e^{−u^k} du, smooth when ks − 1 is a nonnegative integer power
    const cases: [number, number][] = [
      [0.3, 10 / 3],
      [0.5, 2],
      [1.5, 2],
      [3.2, 5],
    ];
    let worst = 0;
    let worstPieces = 0;
    for (const [s, k] of cases) {
      const low = gaussLegendre((u) => k * u ** (k * s - 1) * Math.exp(-(u ** k)), 0, 1, 40);
      const high = gaussLegendre((x) => x ** (s - 1) * Math.exp(-x), 1, 60, 120);
      worst = Math.max(worst, relativeError(low + high, gammaValue(s).value));
      worstPieces = Math.max(worstPieces, relativeError(gammaLow(s, 0), low), relativeError(gammaHigh(s, 60), high));
    }
    expect(worst).toBeLessThan(1e-8);
    expect(worstPieces).toBeLessThan(1e-8);
    // mpmath: Γ(0.3) = 2.99156898768759, Γ(3.2) = 2.42396547993537
    expect(gammaValue(0.3).value).toBeCloseTo(2.9915689876875907, 12);
    expect(gammaValue(3.2).value).toBeCloseTo(2.4239654799353683, 12);
    // the pieces add up and the partial integral is below Γ(s)
    expect(gammaPartial(1.5, 1e-6, 60)).toBeLessThan(gammaValue(1.5).value);
    expect(gammaValue(1.5).value - gammaPartial(1.5, 1e-6, 60)).toBeLessThan(1e-3);
  });
});

describe('Gauss squeeze', () => {
  it('lo ≤ √π/2 ≤ hi for n = 1 … 60, the width decreases, and the least n with width < 0.035 is 20', () => {
    const G = Math.sqrt(Math.PI) / 2;
    let inside = true;
    let decreasing = true;
    let prev = Infinity;
    for (let n = 1; n <= 60; n++) {
      const { lo, hi } = gaussBracket(n);
      if (!(lo <= G && G <= hi)) inside = false;
      if (!(hi - lo < prev)) decreasing = false;
      prev = hi - lo;
    }
    expect(inside).toBe(true);
    expect(decreasing).toBe(true);
    // mpmath: width 0.0350092 at n = 19, 0.0332562 at n = 20, 0.0110787 at n = 60
    expect(bracketWidth(19)).toBeCloseTo(0.03500915625, 8);
    expect(bracketWidth(20)).toBeCloseTo(0.03325624111, 8);
    expect(bracketWidth(60)).toBeCloseTo(0.01107867804, 8);
    expect(squeezeDone(19)).toBe(false);
    expect(squeezeDone(20)).toBe(true);
    expect(taskThresholds.squeezeN).toBe(20);
  });

  it('the bracket at n = 1 is [2/3, π/2]; lower ≤ middle ≤ upper pointwise', () => {
    const b = gaussBracket(1);
    expect(b.lo).toBeCloseTo(2 / 3, 14);
    expect(b.hi).toBeCloseTo(Math.PI / 2, 14);
    const P = COMPARE_PRESETS['gauss-squeeze'];
    let ok = true;
    for (const n of [1, 3, 20, 60]) {
      for (let x = 0; x <= 3; x += 0.01) {
        const l = P.lower(x, n);
        const m = P.middle!(x, n);
        const u = P.upper(x, n);
        if (!(l <= m + 1e-15 && m <= u + 1e-15)) ok = false;
      }
    }
    expect(ok).toBe(true);
  });
});
