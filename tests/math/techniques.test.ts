/** Chapter 2's techniques of integration (src/math/techniques.ts), filed by accuracy category. */

import { describe, expect, it } from 'vitest';
import { relativeError } from '~/math/analysis';
import {
  C0,
  D_LOWER,
  LN_SQRT_2PI,
  PARTS_IDS,
  PARTS_PRESETS,
  SUBST_IDS,
  SUBST_PRESETS,
  chordGap,
  leastN,
  lnFactorial,
  partsBracket,
  ratioNearOne,
  sliceValue,
  stirlingD,
  stirlingRatio,
  substTotal,
  wallis,
  wallisClose,
  wallisIdentityHolds,
  wallisProduct,
  wallisProducts,
  wallisText,
  wallisValue,
} from '~/math/techniques';

/** composite Simpson on [a, b] with 2m intervals: a probe of a closed form, never the value */
function simpson(f: (x: number) => number, a: number, b: number, m = 1000): number {
  const h = (b - a) / (2 * m);
  let s = f(a) + f(b);
  for (let i = 1; i < 2 * m; i++) s += (i % 2 === 1 ? 4 : 2) * f(a + i * h);
  return (s * h) / 3;
}

describe('exact identities: substitution', () => {
  it('the exact totals are e − 1, ln 2, sin 4 − sin 1, π/6, π/4 (values recomputed by sympy)', () => {
    const want = { xex2: Math.E - 1, tan: Math.LN2, x2fold: Math.sin(4) - Math.sin(1), sqrtsub: Math.PI / 6, semicircle: Math.PI / 4 };
    let worst = 0;
    for (const id of SUBST_IDS) worst = Math.max(worst, relativeError(substTotal(SUBST_PRESETS[id]), want[id]));
    expect(worst).toBeLessThan(1e-14);
  });

  it('the source integrand f(φ)φ′ on [a, b] integrates to F(φ(b)) − F(φ(a)) (Simpson probe, 2000 intervals)', () => {
    let worst = 0;
    for (const id of SUBST_IDS) {
      const p = SUBST_PRESETS[id];
      worst = Math.max(worst, relativeError(simpson(p.g, p.a, p.b), substTotal(p)));
    }
    expect(worst).toBeLessThan(1e-8);
  });

  it('the target f on [φ(a), φ(b)] integrates to the same value (Simpson probe, oriented; semicircle excluded: √(1 − x²) has a square-root edge at 1, where Simpson converges only like h^1.5)', () => {
    let worst = 0;
    for (const id of SUBST_IDS.filter((i) => i !== 'semicircle')) {
      const p = SUBST_PRESETS[id];
      worst = Math.max(worst, relativeError(simpson(p.f, p.phi(p.a), p.phi(p.b)), substTotal(p)));
    }
    expect(worst).toBeLessThan(1e-8);
  });

  it('F′ = f for every preset (central difference, step 1e-6, 40 interior points of the u-range)', () => {
    let worst = 0;
    for (const id of SUBST_IDS) {
      const p = SUBST_PRESETS[id];
      const [lo, hi] = p.uRange;
      for (let i = 1; i <= 40; i++) {
        const u = lo + ((hi - lo) * i) / 41;
        const d = (p.F(u + 1e-6) - p.F(u - 1e-6)) / 2e-6;
        worst = Math.max(worst, relativeError(d, p.f(u)));
      }
    }
    expect(worst).toBeLessThan(1e-6);
  });

  it('the slice values telescope: twelve slices of [a, b] add up to the total, and each equals the Simpson probe of its image', () => {
    let worstSum = 0;
    let worstSlice = 0;
    for (const id of SUBST_IDS) {
      const p = SUBST_PRESETS[id];
      const h = (p.b - p.a) / 12;
      let sum = 0;
      for (let k = 0; k < 12; k++) {
        const x = p.a + k * h;
        const v = sliceValue(p, x, h);
        sum += v;
        worstSlice = Math.max(worstSlice, Math.abs(simpson(p.g, x, x + h, 50) - v));
      }
      worstSum = Math.max(worstSum, relativeError(sum, substTotal(p)));
    }
    expect(worstSum).toBeLessThan(1e-13);
    // absolute bound: slice values can be 0 or tiny (x2fold near x = 0), the probe's error is ~1e-12 on the range of g ≤ 2.3
    expect(worstSlice).toBeLessThan(1e-9);
  });

  it('uRange is [min φ, max φ] over [a, b] (fine grid)', () => {
    let worst = 0;
    for (const id of SUBST_IDS) {
      const p = SUBST_PRESETS[id];
      let lo = Infinity;
      let hi = -Infinity;
      for (let i = 0; i <= 3000; i++) {
        const v = p.phi(p.a + ((p.b - p.a) * i) / 3000);
        lo = Math.min(lo, v);
        hi = Math.max(hi, v);
      }
      worst = Math.max(worst, Math.abs(lo - p.uRange[0]), Math.abs(hi - p.uRange[1]));
    }
    // grid spacing (b − a)/3000 ≤ 1e-3 and φ is at worst Lipschitz 4 at x = 2: the min/max sit within 4e-3·… of the grid's
    expect(worst).toBeLessThan(1e-5);
  });

  it('x2fold: φ is decreasing on [−1, 0) and increasing on (0, 2]: the slice image runs left, then right', () => {
    const p = SUBST_PRESETS.x2fold;
    expect(p.phi(-0.5) < p.phi(-0.75)).toBe(true);
    expect(p.phi(1.25) > p.phi(1)).toBe(true);
    expect(sliceValue(p, -1, 1)).toBeCloseTo(Math.sin(0) - Math.sin(1), 14);
  });
});

describe('exact identities: integration by parts', () => {
  it('∫v du + ∫u dv = u(t₁)v(t₁) − u(t₀)v(t₀) for every preset at 21 values of t₁ (worst case asserted)', () => {
    let worst = 0;
    for (const id of PARTS_IDS) {
      const p = PARTS_PRESETS[id];
      for (let i = 0; i <= 20; i++) {
        const t1 = p.t0 + ((p.t1Max - p.t0) * i) / 20;
        const sum = p.intVdU(t1) + p.intUdV(t1);
        const br = partsBracket(p, t1);
        worst = Math.max(worst, Math.abs(sum - br));
      }
    }
    // absolute: the bracket is 0 at t₁ = t₀; values reach 6.7 (lnx), the doubles agree to ~1e-14
    expect(worst).toBeLessThan(1e-13);
  });

  it('the closed forms agree with Simpson probes of ∫v u′ dt and ∫u v′ dt', () => {
    let worst = 0;
    for (const id of PARTS_IDS) {
      const p = PARTS_PRESETS[id];
      const t1 = p.t0 + 0.8 * (p.t1Max - p.t0);
      worst = Math.max(
        worst,
        relativeError(simpson((t) => p.v(t) * p.du(t), p.t0, t1, 400), p.intVdU(t1)),
        relativeError(simpson((t) => p.u(t) * p.dv(t), p.t0, t1, 400), p.intUdV(t1)),
      );
    }
    expect(worst).toBeLessThan(1e-7);
  });

  it('both coordinates increase along every curve, and the closed forms are non-negative', () => {
    let ok = true;
    for (const id of PARTS_IDS) {
      const p = PARTS_PRESETS[id];
      let prevU = -Infinity;
      let prevV = -Infinity;
      for (let i = 0; i <= 200; i++) {
        const t = p.t0 + ((p.t1Max - p.t0) * i) / 200;
        ok &&= p.u(t) >= prevU && p.v(t) >= prevV && p.intVdU(t) >= -1e-15 && p.intUdV(t) >= -1e-15;
        prevU = p.u(t);
        prevV = p.v(t);
      }
    }
    expect(ok).toBe(true);
  });
});

describe('exact identities: Wallis', () => {
  it('W₀ = π/2, W₁ = 1, W₅ = 8/15, W₈ = 35π/256 (sympy: integrate(sin(x)**8,(x,0,pi/2)) = 35*pi/256)', () => {
    expect(wallis(0)).toEqual({ rational: [1n, 2n], timesPi: true });
    expect(wallis(1)).toEqual({ rational: [1n, 1n], timesPi: false });
    expect(wallis(5)).toEqual({ rational: [8n, 15n], timesPi: false });
    expect(wallis(8)).toEqual({ rational: [35n, 256n], timesPi: true });
    expect(wallisText(8)).toBe('35π/256');
    expect(wallisText(5)).toBe('8/15');
    expect(wallisText(0)).toBe('π/2');
    expect(wallisText(1)).toBe('1');
  });

  it('the recursion Wₙ = ((n − 1)/n)Wₙ₋₂ holds exactly in bigints for n = 2..60', () => {
    let ok = true;
    for (let n = 2; n <= 60; n++) {
      const [p, q] = wallis(n).rational;
      const [p2, q2] = wallis(n - 2).rational;
      ok &&= p * BigInt(n) * q2 === BigInt(n - 1) * p2 * q;
    }
    expect(ok).toBe(true);
  });

  it('n·Wₙ·Wₙ₋₁ = π/2 exactly (bigints, n = 1..60) and to 1e-14 in doubles', () => {
    let exact = true;
    let worst = 0;
    for (let n = 1; n <= 60; n++) {
      exact &&= wallisIdentityHolds(n);
      worst = Math.max(worst, relativeError(n * wallisValue(n) * wallisValue(n - 1), Math.PI / 2));
    }
    expect(exact).toBe(true);
    expect(worst).toBeLessThan(1e-14);
  });

  it('the bigint fractions and the double recursion agree for n ≤ 60 (relativeError < 1e-14)', () => {
    let worst = 0;
    for (let n = 0; n <= 60; n++) {
      const { rational, timesPi } = wallis(n);
      const v = (Number(rational[0]) / Number(rational[1])) * (timesPi ? Math.PI : 1);
      worst = Math.max(worst, relativeError(v, wallisValue(n)));
    }
    expect(worst).toBeLessThan(1e-14);
  });

  it('Wₙ is strictly decreasing in n and Wₙ/Wₙ₋₁ increases to 1 (n = 1..400)', () => {
    let dec = true;
    let inc = true;
    let prevRatio = 0;
    for (let n = 1; n <= 400; n++) {
      dec &&= wallisValue(n) < wallisValue(n - 1);
      const r = wallisValue(n) / wallisValue(n - 1);
      if (n >= 2) inc &&= r > prevRatio;
      prevRatio = r;
    }
    expect(dec).toBe(true);
    expect(inc).toBe(true);
    expect(prevRatio).toBeGreaterThan(0.99);
  });

  it('a Simpson probe of ∫₀^{π/2} sinⁿ agrees with the closed form for n ≤ 12 (relativeError < 1e-9)', () => {
    let worst = 0;
    for (let n = 0; n <= 12; n++) worst = Math.max(worst, relativeError(simpson((x) => Math.sin(x) ** n, 0, Math.PI / 2, 1000), wallisValue(n)));
    expect(worst).toBeLessThan(1e-9);
  });

  it('Pₙ: P₁ = 4/3, P₂ = 64/45; Pₙ = (π/2)W₂ₙ₊₁/W₂ₙ; increasing, below π/2', () => {
    expect(wallisProduct(1).rational).toEqual([4n, 3n]);
    expect(wallisProduct(2).rational).toEqual([64n, 45n]);
    let worstId = 0;
    let mono = true;
    let prev = 0;
    for (let n = 1; n <= 200; n++) {
      const P = wallisProduct(n).value;
      worstId = Math.max(worstId, relativeError(P, (Math.PI / 2) * (wallisValue(2 * n + 1) / wallisValue(2 * n))));
      mono &&= P > prev && P < Math.PI / 2;
      prev = P;
    }
    expect(worstId).toBeLessThan(1e-12);
    expect(mono).toBe(true);
  });

  it('wallisProducts(200) is the table of wallisProduct(n).value (n = 0, 1, 7, 100, 200)', () => {
    const table = wallisProducts(200);
    let worst = 0;
    for (const n of [0, 1, 7, 100, 200]) worst = Math.max(worst, relativeError(table[n], wallisProduct(n).value));
    expect(worst).toBe(0);
  });

  it('π/2 − Pₙ is of order π/(8n): 8n(π/2 − Pₙ)/π lies in (0.6, 1) for n = 1..200 and exceeds 0.99 at n = 200', () => {
    let lo = Infinity;
    let hi = -Infinity;
    for (let n = 1; n <= 200; n++) {
      const q = (8 * n * (Math.PI / 2 - wallisProduct(n).value)) / Math.PI;
      lo = Math.min(lo, q);
      hi = Math.max(hi, q);
    }
    expect(lo).toBeGreaterThan(0.6);
    expect(hi).toBeGreaterThan(0.99);
    expect(hi).toBeLessThan(1);
  });

  it('the bracket 1 < W₂ₙ/W₂ₙ₊₁ < (2n + 1)/(2n) for n = 1..200 and equals (π/2)/Pₙ', () => {
    let ok = true;
    let worst = 0;
    for (let n = 1; n <= 200; n++) {
      const r = wallisValue(2 * n) / wallisValue(2 * n + 1);
      ok &&= r > 1 && r < (2 * n + 1) / (2 * n);
      worst = Math.max(worst, relativeError(r, Math.PI / 2 / wallisProduct(n).value));
    }
    expect(ok).toBe(true);
    expect(worst).toBeLessThan(1e-12);
  });
});

describe('thresholds the PowerSine tasks document', () => {
  it('least n with Wₙ/Wₙ₋₁ > 0.98 is 25; least n with |Pₙ − π/2| < 0.01 is 39', () => {
    expect(leastN(ratioNearOne, 1, 60)).toBe(25);
    expect(leastN(wallisClose, 1, 200)).toBe(39);
  });
});

describe('convergence: Stirling', () => {
  it('dₙ is decreasing for n ≤ 1000, dₙ ≥ 1 − C₀ and |d₁₀₀₀ − ln√(2π)| < 1e-4', () => {
    let dec = true;
    let low = true;
    for (let n = 1; n < 1000; n++) {
      dec &&= stirlingD(n + 1) < stirlingD(n);
      low &&= stirlingD(n) >= D_LOWER;
    }
    expect(dec).toBe(true);
    expect(low).toBe(true);
    expect(C0).toBeCloseTo(0.10819766216, 10);
    expect(Math.abs(stirlingD(1000) - LN_SQRT_2PI)).toBeLessThan(1e-4);
    expect(stirlingD(1)).toBe(1);
  });

  it('Σₖ<ₙ chordGap(k) = d₁ − dₙ (exact identity; absolute bounds, since the right side is ≈ 0.08: 1e-12 for n ≤ 100, the range of the figures and of ln n! ≤ 364; 1e-10 for n ≤ 1000, where ln n! ≈ 5.9·10³ carries a rounding error of ≈ 7·10⁻¹³ per addition)', () => {
    let worst100 = 0;
    let worst = 0;
    let s = 0;
    for (let n = 2; n <= 1000; n++) {
      s += chordGap(n - 1);
      const err = Math.abs(s - (stirlingD(1) - stirlingD(n)));
      worst = Math.max(worst, err);
      if (n <= 100) worst100 = Math.max(worst100, err);
    }
    expect(worst100).toBeLessThan(1e-12);
    expect(worst).toBeLessThan(1e-10);
  });

  it('chordGap(k) is positive and decreasing, and equals the integral of ln minus the trapezoid (k = 1: 2 ln 2 − 1 − ln 2/2)', () => {
    expect(chordGap(1)).toBeCloseTo(1.5 * Math.LN2 - 1, 14);
    let ok = true;
    for (let k = 1; k < 200; k++) ok &&= chordGap(k) > 0 && chordGap(k + 1) < chordGap(k);
    expect(ok).toBe(true);
  });

  it('n!/(√(2πn)(n/e)ⁿ) decreases to 1; 1 + 1/(12n) is close; the least n with ratio < 1.01 is 9', () => {
    expect(relativeError(stirlingRatio(1000), 1 + 1 / 12000)).toBeLessThan(1e-8);
    expect(leastN((n) => stirlingRatio(n) < 1.01, 1, 60)).toBe(9);
    // 5! = 120 against √(10π)(5/e)⁵ = 118.0192…
    expect(relativeError(stirlingRatio(5), 120 / (Math.sqrt(10 * Math.PI) * (5 / Math.E) ** 5))).toBeLessThan(1e-12);
  });

  it('ln n! as a sum of logs: ln 10! = ln 3628800', () => {
    expect(relativeError(lnFactorial(10), Math.log(3628800))).toBeLessThan(1e-14);
  });
});
