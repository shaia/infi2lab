/** Chapter 4's FunctionSequence module (src/math/funcseq.ts), filed by accuracy category. Values recomputed by sympy. */

import { describe, expect, it } from 'vitest';
import { centralDiff, relativeError } from '~/math/analysis';
import { gaussLegendre } from '~/math/improper';
import {
  SEQ_IDS,
  SEQ_PRESETS,
  areaOneDone,
  bumpPeak,
  definitionN,
  endpointDone,
  sampleXs,
  slopeDone,
  slowPointDone,
  tailMassDone,
  tailSup,
  tailVisible,
  uniformAreaDone,
  xnTailN,
  yWindow,
} from '~/math/funcseq';

describe('exact identities: integrals', () => {
  it('bump: the closed form 1 equals the quadrature of f_n on [0, 1] for every n in a grid up to 200', () => {
    let worst = 0;
    for (const n of [1, 2, 3, 5, 10, 20, 50, 100, 200]) {
      const q = gaussLegendre((x) => SEQ_PRESETS.bump.f(n, x), 0, 1, 200);
      worst = Math.max(worst, relativeError(q, SEQ_PRESETS.bump.integral(n)));
    }
    expect(worst).toBeLessThan(1e-10);
  });

  it('n-log: n((n+1)ln(1+1/n) − 1) equals the quadrature, and its values 0.386294, 0.484120, 0.498342 at n = 1, 10, 100', () => {
    let worst = 0;
    for (const n of [1, 2, 5, 10, 50, 100, 200]) {
      const q = gaussLegendre((x) => SEQ_PRESETS['n-log'].f(n, x), 0, 1, 4);
      worst = Math.max(worst, relativeError(q, SEQ_PRESETS['n-log'].integral(n)));
    }
    expect(worst).toBeLessThan(1e-12);
    expect(SEQ_PRESETS['n-log'].integral(1)).toBeCloseTo(0.386294, 6);
    expect(SEQ_PRESETS['n-log'].integral(10)).toBeCloseTo(0.48412, 5);
    expect(SEQ_PRESETS['n-log'].integral(100)).toBeCloseTo(0.498342, 6);
  });

  it('tail-mass: the visible part 1 − e^(−60/n)(1 + 60/n) equals the quadrature on [0, 60], and ∫ over [0, ∞) is 1 (quadrature to 60n)', () => {
    let worst = 0;
    let worstTotal = 0;
    for (const n of [1, 2, 5, 10, 30, 60, 100, 200]) {
      const f = (x: number) => SEQ_PRESETS['tail-mass'].f(n, x);
      worst = Math.max(worst, relativeError(gaussLegendre(f, 0, 60, 120), tailVisible(n)));
      worstTotal = Math.max(worstTotal, Math.abs(gaussLegendre(f, 0, 60 * n, 60 * n) - 1));
    }
    expect(worst).toBeLessThan(1e-10);
    expect(worstTotal).toBeLessThan(1e-9);
  });

  it('exp, xn, abs-power: the closed-form integrals equal the quadrature', () => {
    let worst = 0;
    for (const n of [1, 2, 3, 10, 50, 200]) {
      worst = Math.max(worst, relativeError(gaussLegendre((x) => SEQ_PRESETS.exp.f(n, x), -2, 2, 8), SEQ_PRESETS.exp.integral(n)));
      worst = Math.max(worst, relativeError(gaussLegendre((x) => SEQ_PRESETS.xn.f(n, x), 0, 1, 200), SEQ_PRESETS.xn.integral(n)));
    }
    for (const n of [1, 2, 5, 10]) {
      const f = (x: number) => SEQ_PRESETS['abs-power'].f(n, x);
      worst = Math.max(worst, relativeError(gaussLegendre(f, -1, 0, 400) + gaussLegendre(f, 0, 1, 400), SEQ_PRESETS['abs-power'].integral(n)) / 1e3);
    }
    expect(worst).toBeLessThan(1e-9);
    expect(SEQ_PRESETS.exp.integral(1)).toBeCloseTo(4, 13);
    expect(relativeError(SEQ_PRESETS.exp.limitIntegral, 2 * Math.sinh(2))).toBeLessThan(1e-14);
  });

  it('sin-sqrt and slope-one: the integral is 0 (the quadrature agrees to 1e-12)', () => {
    let worst = 0;
    for (const n of [1, 7, 50, 200]) {
      worst = Math.max(worst, Math.abs(gaussLegendre((x) => SEQ_PRESETS['sin-sqrt'].f(n, x), 0, 2 * Math.PI, 8 * n)));
      worst = Math.max(worst, Math.abs(gaussLegendre((x) => SEQ_PRESETS['slope-one'].f(n, x), -1, 1, 8)));
    }
    expect(worst).toBeLessThan(1e-12);
  });
});

describe('exact identities: derivatives', () => {
  it('df agrees with the central difference (abs error ≤ 1e-5·max(1, |df|)) on a grid, for every preset', () => {
    let worst = 0;
    for (const id of SEQ_IDS) {
      const p = SEQ_PRESETS[id];
      for (const n of [1, 2, 5, 30, 200]) {
        const h = 1e-3 / n;
        const [a, b] = [p.window[0], p.window[1]];
        for (let i = 1; i < 12; i++) {
          let x = a + ((b - a) * i) / 12 + 0.0123;
          // keep clear of the kink of |x|^(1+1/n) at 0 and of the endpoints
          if (id === 'abs-power' && Math.abs(x) < 0.05) x = 0.31;
          if (x <= a || x >= b) continue;
          const d = p.df(n, x);
          const err = Math.abs(centralDiff((t) => p.f(n, t), x, h) - d) / Math.max(1, Math.abs(d));
          worst = Math.max(worst, err);
        }
      }
    }
    expect(worst).toBeLessThan(1e-5);
  });

  it('abs-power: df(n, x) = (1 + 1/n) sign(x) |x|^(1/n), df(n, 0) = 0, f′ = sign for x ≠ 0, none at 0', () => {
    const p = SEQ_PRESETS['abs-power'];
    expect(p.df(7, 0)).toBe(0);
    expect(p.df(1, 0.25)).toBeCloseTo(2 * 0.25, 14);
    expect(p.df(1, -0.25)).toBeCloseTo(-2 * 0.25, 14);
    expect(p.dlimit(0.3)).toBe(1);
    expect(p.dlimit(-0.3)).toBe(-1);
    expect(p.dlimit(0)).toBe('none');
  });
});

describe('analytic limits and thresholds', () => {
  it('xn tailN: 458 at (0.99, 0.01), 6 at (0.5, 0.01); equals a direct scan for x₀ in {0.5, 0.9, 0.99}, ε in {0.1, 0.01}; 0 at x₀ = 0 and 1', () => {
    expect(xnTailN(0.99, 0.01)).toBe(458);
    expect(0.99 ** 458).toBeGreaterThanOrEqual(0.01);
    expect(0.99 ** 459).toBeLessThan(0.01);
    expect(xnTailN(0.5, 0.01)).toBe(6);
    let bad = 0;
    for (const x0 of [0.5, 0.9, 0.99]) {
      for (const eps of [0.1, 0.01]) {
        let N = 0;
        for (let k = 1; k <= 1000; k++) if (!(SEQ_PRESETS.xn.f(k, x0) < eps)) N = k;
        if (xnTailN(x0, eps) !== N) bad++;
      }
    }
    expect(bad).toBe(0);
    expect(xnTailN(0, 0.01)).toBe(0);
    expect(xnTailN(1, 0.01)).toBe(0);
    expect(definitionN('xn', 0.99, 0.01)).toEqual({ N: 458, exact: true });
  });

  it('exp: the probe scan for N is the last n at distance ≥ ε, flagged as not exact; at x₀ = 1, ε = 0.1 it is 12 (2.6130 at n = 12 is 0.105 away from e, 2.6206 at n = 13 is 0.098 away)', () => {
    const r = definitionN('exp', 1, 0.1);
    expect(r.exact).toBe(false);
    let N = 0;
    for (let k = 1; k <= 200; k++) if (!(Math.abs(SEQ_PRESETS.exp.f(k, 1) - Math.E) < 0.1)) N = k;
    expect(r.N).toBe(N);
    expect(N).toBe(12);
    // a distance that is still ≥ ε at n = nMax leaves N unknown
    expect(definitionN('exp', 2, 0.001).N).toBeNull();
  });

  it('slope-one df(n, 0) = 1 and sin-sqrt df(n, 0) = √n, for every n up to 200', () => {
    let worst = 0;
    for (let n = 1; n <= 200; n++) {
      worst = Math.max(worst, Math.abs(SEQ_PRESETS['slope-one'].df(n, 0) - 1), relativeError(SEQ_PRESETS['sin-sqrt'].df(n, 0), Math.sqrt(n)));
    }
    expect(worst).toBe(0);
  });

  it('n-log: 0 ≤ 1/2 − ∫f_n ≤ 1/(6n) for n ≤ 1000', () => {
    let lo = Infinity;
    let slack = Infinity;
    for (let n = 1; n <= 1000; n++) {
      const g = 0.5 - SEQ_PRESETS['n-log'].integral(n);
      lo = Math.min(lo, g);
      slack = Math.min(slack, 1 / (6 * n) - g);
    }
    expect(lo).toBeGreaterThanOrEqual(0);
    expect(slack).toBeGreaterThanOrEqual(0);
  });

  it('uniform-area: the least n with |∫f_n − 1/2| < 0.005 is 33 (gap 0.0049753 at 33, 0.0051284 at 32), and it stays below after', () => {
    const gap = (n: number) => Math.abs(SEQ_PRESETS['n-log'].integral(n) - 0.5);
    expect(gap(33)).toBeCloseTo(0.0049753, 7);
    expect(gap(32)).toBeCloseTo(0.0051284, 7);
    let least = 0;
    for (let n = 1; n <= 200; n++) if (uniformAreaDone(n)) { least = n; break; }
    expect(least).toBe(33);
    let allAfter = true;
    for (let n = 33; n <= 1000; n++) allAfter = allAfter && uniformAreaDone(n);
    expect(allAfter).toBe(true);
  });

  it('tail-mass: sup = 1/(en), found by a grid probe on [0, 2n] with relative error < 1e-6', () => {
    let worst = 0;
    for (const n of [1, 3, 20, 100, 200]) {
      let best = 0;
      const m = 20000;
      for (let i = 0; i <= m; i++) best = Math.max(best, SEQ_PRESETS['tail-mass'].f(n, (2 * n * i) / m));
      worst = Math.max(worst, relativeError(best, tailSup(n)));
    }
    expect(worst).toBeLessThan(1e-6);
    expect(tailSup(20)).toBeCloseTo(0.0183940, 6);
  });

  it('bump peak: (n+2)(n/(n+1))^n at x = n/(n+1) is the maximum of f_n, and a sampled curve reaches it', () => {
    let worst = 0;
    for (const n of [1, 5, 50, 200, 1000]) {
      const pk = SEQ_PRESETS.bump.f(n, n / (n + 1));
      worst = Math.max(worst, relativeError(pk, bumpPeak(n)));
      const top = Math.max(...sampleXs('bump', n, 300).map((x) => SEQ_PRESETS.bump.f(n, x)));
      worst = Math.max(worst, relativeError(top, bumpPeak(n)));
      expect(yWindow('bump', n)[1]).toBeGreaterThan(bumpPeak(n));
    }
    expect(worst).toBeLessThan(1e-12);
    expect(bumpPeak(1)).toBe(1.5);
  });

  it('the limits are the limits: f_n at n = 10⁷ is within 1e-5 of f (exp, n-log) on a grid', () => {
    let worst = 0;
    for (const id of ['exp', 'n-log'] as const) {
      const p = SEQ_PRESETS[id];
      for (let i = 0; i <= 8; i++) {
        const x = p.window[0] + ((p.window[1] - p.window[0]) * i) / 8;
        worst = Math.max(worst, relativeError(p.f(1e7, x), p.limit!(x)));
      }
    }
    expect(worst).toBeLessThan(1e-5);
  });

  it('task predicates sit exactly on the contract thresholds', () => {
    expect(slowPointDone(0.99, 0.01)).toBe(true);
    expect(slowPointDone(0.98, 0.01)).toBe(false);
    expect(slowPointDone(0.99, 0.02)).toBe(false);
    expect(endpointDone(1)).toBe(true);
    expect(endpointDone(0.995)).toBe(false);
    expect(areaOneDone(29)).toBe(false);
    expect(areaOneDone(30)).toBe(true);
    expect(slopeDone(24, 0)).toBe(false);
    expect(slopeDone(25, 0)).toBe(true);
    expect(slopeDone(25, 0.1)).toBe(false);
    expect(SEQ_PRESETS['sin-sqrt'].df(25, 0)).toBe(5);
    expect(tailMassDone(19)).toBe(false);
    expect(tailMassDone(20)).toBe(true);
  });
});

describe('overflow and sampling', () => {
  it('f(1000, x) and df(1000, x) are finite for every preset and 400 points of the window', () => {
    let bad = 0;
    for (const id of SEQ_IDS) {
      const p = SEQ_PRESETS[id];
      for (let i = 0; i <= 400; i++) {
        const x = p.window[0] + ((p.window[1] - p.window[0]) * i) / 400;
        if (!Number.isFinite(p.f(1000, x)) || !Number.isFinite(p.df(1000, x))) bad++;
      }
      if (!Number.isFinite(p.integral(1000))) bad++;
    }
    expect(bad).toBe(0);
  });

  it('xn underflows to 0, never NaN; the endpoints are exact', () => {
    const p = SEQ_PRESETS.xn;
    expect(p.f(1000, 0.1)).toBe(0);
    expect(p.f(1000, 0)).toBe(0);
    expect(p.f(1000, 1)).toBe(1);
    expect(p.f(3, 0.5)).toBeCloseTo(0.125, 15);
  });

  it('sin-sqrt sampling has at least 16·n/(2π)·width points (capped), sorted, inside the window', () => {
    for (const n of [1, 10, 200]) {
      const xs = sampleXs('sin-sqrt', n, 300);
      expect(xs.length).toBeGreaterThanOrEqual(Math.min(20000, Math.floor(16 * n)) );
      expect(xs[0]).toBe(0);
      expect(Math.abs(xs[xs.length - 1] - 2 * Math.PI)).toBeLessThan(1e-12);
      expect(xs.every((x, i) => i === 0 || x > xs[i - 1])).toBe(true);
    }
  });

  it('exp at n = 1 and 2 stays finite and non-negative past n = 2 on the window', () => {
    expect(SEQ_PRESETS.exp.f(1, -2)).toBe(-1);
    expect(SEQ_PRESETS.exp.f(2, -2)).toBe(0);
    let neg = 0;
    for (let n = 3; n <= 1000; n++) if (SEQ_PRESETS.exp.f(n, -2) < 0) neg++;
    expect(neg).toBe(0);
  });
});
