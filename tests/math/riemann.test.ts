/** Chapter 1's Darboux sums (src/math/riemann.ts), filed by accuracy category. */

import { describe, expect, it } from 'vitest';
import {
  PRESETS,
  PRESET_IDS,
  asFraction,
  lowerSum,
  mesh,
  randomTags,
  refine,
  riemannSum,
  tagPoints,
  uniformPartition,
  upperSum,
  type PresetId,
} from '~/math/riemann';

/** a seeded generator, so a failing partition can be replayed */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** a random partition of [a, b] with k interior points on the grid of 1/64 of the width */
function randomPartition(a: number, b: number, k: number, r: () => number) {
  let P = uniformPartition(a, b, 1);
  for (let i = 0; i < k; i++) P = refine(P, a + ((b - a) * Math.ceil(r() * 63)) / 64);
  return P;
}

describe('exact identities', () => {
  it('x² on P_n: L = (n−1)(2n−1)/(6n²) and U = (n+1)(2n+1)/(6n²), for n = 1..64', () => {
    let worst = 0;
    for (let n = 1; n <= 64; n++) {
      const P = uniformPartition(0, 1, n);
      const L = ((n - 1) * (2 * n - 1)) / (6 * n * n);
      const U = ((n + 1) * (2 * n + 1)) / (6 * n * n);
      worst = Math.max(worst, Math.abs(lowerSum(PRESETS.x2, P) - L), Math.abs(upperSum(PRESETS.x2, P) - U));
    }
    expect(worst).toBeLessThan(1e-14);
  });

  it('step on P_n: even n gives L = 1/2 and U = 1/2 + 1/n (f(1/2) = 1 lifts the interval ending at 1/2), odd n gives L = 1/2 − 1/(2n) and U = 1/2 + 1/(2n)', () => {
    let worst = 0;
    for (let n = 1; n <= 64; n++) {
      const P = uniformPartition(0, 1, n);
      const L = n % 2 === 0 ? 0.5 : 0.5 - 1 / (2 * n);
      const U = n % 2 === 0 ? 0.5 + 1 / n : 0.5 + 1 / (2 * n);
      worst = Math.max(worst, Math.abs(lowerSum(PRESETS.step, P) - L), Math.abs(upperSum(PRESETS.step, P) - U));
    }
    expect(worst).toBeLessThan(1e-14);
  });

  it('exact data: F(a) = 0, F(b) = the integral, and a fine midpoint sum agrees with F at 0.3 of the way', () => {
    let worst = 0;
    for (const id of PRESET_IDS) {
      const p = PRESETS[id];
      if (!p.F) continue;
      worst = Math.max(worst, Math.abs(p.F(p.a)));
      if (p.integral !== undefined) worst = Math.max(worst, Math.abs(p.F(p.b) - p.integral));
      const x = p.a + 0.3 * (p.b - p.a);
      const mid = riemannSum(p, uniformPartition(p.a, x, 4000), 'mid');
      worst = Math.max(worst, Math.abs(mid - p.F(x)));
    }
    expect(worst).toBeLessThan(1e-4);
  });

  it('removable: the displaced value changes neither F nor the integral, but it raises the supremum to 3', () => {
    const p = PRESETS.removable;
    expect(p.f(1)).toBe(3);
    expect(p.F!(2)).toBe(2);
    expect(p.bounds(0.5, 1.5)).toEqual([0.5, 3]);
    expect(p.bounds(1, 1)).toEqual([3, 3]);
    expect(p.bounds(1.2, 1.5)).toEqual([1.2, 1.5]);
    expect(p.oneSided(1)).toEqual([1, 1]);
  });

  it('step and sgn: bounds by the side of the jump, one-sided limits at the jump', () => {
    expect(PRESETS.step.bounds(0.25, 0.5)).toEqual([0, 1]);
    expect(PRESETS.step.bounds(0.25, 0.49)).toEqual([0, 0]);
    expect(PRESETS.step.bounds(0.5, 0.75)).toEqual([1, 1]);
    expect(PRESETS.step.oneSided(0.5)).toEqual([0, 1]);
    expect(PRESETS.sgn.bounds(-1, 0)).toEqual([-1, 0]);
    expect(PRESETS.sgn.bounds(0, 1)).toEqual([0, 1]);
    expect(PRESETS.sgn.bounds(-0.5, 0.5)).toEqual([-1, 1]);
    expect(PRESETS.sgn.oneSided(0)).toEqual([-1, 1]);
  });

  it('sin on [0, π]: the supremum is 1 exactly when π/2 lies in [c, d]', () => {
    const p = PRESETS.sin;
    expect(p.bounds(0.5, 2)[1]).toBe(1);
    expect(p.bounds(0.5, 1.5)[1]).toBeCloseTo(Math.sin(1.5), 15);
    expect(p.bounds(2, 3)[1]).toBeCloseTo(Math.sin(2), 15);
    expect(p.bounds(0.5, 2)[0]).toBeCloseTo(Math.min(Math.sin(0.5), Math.sin(2)), 15);
  });

  it('asFraction recovers small fractions and refuses an irrational', () => {
    expect(asFraction(3 / 7)).toEqual({ p: 3, q: 7 });
    expect(asFraction(0.5)).toEqual({ p: 1, q: 2 });
    expect(asFraction(-0.25)).toEqual({ p: -1, q: 4 });
    expect(asFraction(0)).toEqual({ p: 0, q: 1 });
    expect(asFraction(Math.SQRT1_2)).toBeNull();
  });

  it('a rational preset on a rational partition gives a sum asFraction recovers: U(x², P_8) = 51/128', () => {
    // U(x², P_n) = (n+1)(2n+1)/(6n²); n = 8: 9·17/384 = 51/128
    const U = upperSum(PRESETS.x2, uniformPartition(0, 1, 8));
    expect(asFraction(U, 1000)).toEqual({ p: 51, q: 128 });
  });
});

describe('analytic bounds', () => {
  it('Riemann function: sup on [c, d] is 1/q for the least q, against brute force over denominators ≤ 50', () => {
    // wherever a fraction with q ≤ 50 lies in [c, d] the brute-force maximum of 1/q is exactly the sup;
    // otherwise the least q exceeds 50 and the sup is below 1/50
    let bad = 0;
    const r = rng(7);
    for (let t = 0; t < 400; t++) {
      const c = r();
      const d = Math.min(1, c + r() * 0.12 + 1e-4);
      let brute = 0;
      for (let q = 1; q <= 50 && brute === 0; q++) {
        for (let p = Math.ceil(c * q); p <= Math.floor(d * q); p++) brute = Math.max(brute, 1 / q);
      }
      const [m, M] = PRESETS.riemann.bounds(c, d);
      const ok = brute > 0 ? M === brute : M < 1 / 50;
      if (m !== 0 || !ok) bad++;
    }
    expect(bad).toBe(0);
  });

  it('Riemann function: R(0) = 1, R(1) = 1, R(3/7) = 1/7, R(√2/2) = 0, and [0, 1] has sup 1', () => {
    const f = PRESETS.riemann.f;
    expect(f(0)).toBe(1);
    expect(f(1)).toBe(1);
    expect(f(3 / 7)).toBe(1 / 7);
    expect(f(Math.SQRT1_2)).toBe(0);
    expect(PRESETS.riemann.bounds(0, 1)).toEqual([0, 1]);
    expect(PRESETS.riemann.bounds(0.3, 0.4)).toEqual([0, 1 / 3]);
  });

  it('sin(1/x): bounds against a dense sample of the interval, within the sample spacing', () => {
    // the sample lies inside [lo, hi] and misses the ends by at most |f′|·spacing/2 ≤ (1/c²)·(0.4/20000)/2 ≤ 1e-3 for c ≥ 0.1
    let outside = 0;
    let miss = 0;
    const r = rng(3);
    for (let t = 0; t < 60; t++) {
      const c = 0.1 + r() * 0.5;
      const d = Math.min(1, c + 0.001 + r() * 0.4);
      const [lo, hi] = PRESETS.sinrecip.bounds(c, d);
      let sMin = Infinity;
      let sMax = -Infinity;
      for (let i = 0; i <= 20000; i++) {
        const v = Math.sin(1 / (c + ((d - c) * i) / 20000));
        sMin = Math.min(sMin, v);
        sMax = Math.max(sMax, v);
      }
      outside = Math.max(outside, lo - sMin, sMax - hi);
      miss = Math.max(miss, sMin - lo, hi - sMax);
    }
    expect(outside).toBeLessThan(1e-12);
    expect(miss).toBeLessThan(1e-3);
    expect(PRESETS.sinrecip.bounds(0, 0.5)).toEqual([-1, 1]);
  });
});

describe('refinement', () => {
  it('a refinement never lowers L and never raises U (all presets, random refinements)', () => {
    let worst = 0;
    const r = rng(11);
    for (const id of PRESET_IDS) {
      const p = PRESETS[id];
      for (let t = 0; t < 12; t++) {
        let P = randomPartition(p.a, p.b, 1 + Math.floor(r() * 5), r);
        for (let k = 0; k < 6; k++) {
          const Q = refine(P, p.a + ((p.b - p.a) * Math.ceil(r() * 63)) / 64);
          const dL = lowerSum(p, Q) - lowerSum(p, P);
          const dU = upperSum(p, P) - upperSum(p, Q);
          worst = Math.min(worst, dL, dU);
          expect(Q.length).toBeGreaterThanOrEqual(P.length);
          P = Q;
        }
      }
    }
    expect(worst).toBeGreaterThan(-1e-12);
  });

  it('refine keeps order, ignores duplicates and points outside (a, b), and does not mutate', () => {
    const P = [0, 0.5, 1];
    expect(refine(P, 0.25)).toEqual([0, 0.25, 0.5, 1]);
    expect(refine(P, 0.5)).toEqual(P);
    expect(refine(P, 0)).toEqual(P);
    expect(refine(P, 1)).toEqual(P);
    expect(refine(P, 2)).toEqual(P);
    expect(P).toEqual([0, 0.5, 1]);
  });

  it('mesh is the largest width; uniformPartition ends exactly at b and rejects n < 1', () => {
    expect(mesh([0, 0.1, 0.5, 1])).toBeCloseTo(0.5, 15);
    expect(uniformPartition(0, Math.PI, 7).at(-1)).toBe(Math.PI);
    expect(uniformPartition(-1, 1, 4)).toEqual([-1, -0.5, 0, 0.5, 1]);
    expect(() => uniformPartition(0, 1, 0)).toThrow(RangeError);
  });
});

describe('convergence', () => {
  it('U − L → 0 for x², √x, step and the Riemann function: worst case over n = 2..256 against its bound', () => {
    // x², √x: U − L = (f(1) − f(0))/n exactly; step: 1/n or 0; Riemann: L = 0 and U(P_n) ≤ 3/√n (the points with
    // R ≥ 1/m number at most m², each lies in ≤ 2 intervals: U ≤ 1/m + 2m²/n, minimised near m = n^(1/3)); a bound
    // of 4/n^(1/3) is checked here
    const ids: PresetId[] = ['x2', 'sqrt', 'step', 'riemann'];
    let worstExcess = -Infinity;
    for (const id of ids) {
      const p = PRESETS[id];
      for (let n = 2; n <= 256; n++) {
        const P = uniformPartition(0, 1, n);
        const gap = upperSum(p, P) - lowerSum(p, P);
        const bound = id === 'riemann' ? 4 / n ** (1 / 3) : 1 / n;
        worstExcess = Math.max(worstExcess, gap - bound - 1e-12);
      }
    }
    expect(worstExcess).toBeLessThanOrEqual(0);
  });

  it('Riemann function: U(P_256) is small and decreasing in the sense that U(P_256) < U(P_16) < 1', () => {
    const p = PRESETS.riemann;
    const U16 = upperSum(p, uniformPartition(0, 1, 16));
    const U256 = upperSum(p, uniformPartition(0, 1, 256));
    expect(U256).toBeLessThan(U16);
    expect(U16).toBeLessThan(1);
    expect(U256).toBeLessThan(0.5);
  });

  it('sandwich: L ≤ ∫ ≤ U and L ≤ S ≤ U for every integrable preset with a known integral (n = 32, three tags)', () => {
    let worst = 0;
    for (const id of PRESET_IDS) {
      const p = PRESETS[id];
      const P = uniformPartition(p.a, p.b, 32);
      const L = lowerSum(p, P);
      const U = upperSum(p, P);
      if (p.integral !== undefined) worst = Math.min(worst, p.integral - L + 1e-12, U - p.integral + 1e-12);
      for (const tag of ['left', 'right', 'mid'] as const) {
        const S = riemannSum(p, P, tag);
        worst = Math.min(worst, S - L + 1e-12, U - S + 1e-12);
      }
      worst = Math.min(worst, U - L + 1e-12);
    }
    expect(worst).toBeGreaterThanOrEqual(0);
  });

  it('random tags: one in each interval, deterministic in the seed, and the sum stays in [L, U]', () => {
    const p = PRESETS.exp;
    const P = uniformPartition(0, 1, 20);
    const t1 = randomTags(P, 5);
    const t2 = randomTags(P, 5);
    expect(t1).toEqual(t2);
    expect(randomTags(P, 6)).not.toEqual(t1);
    expect(tagPoints(P, t1)).toHaveLength(20);
    const S = riemannSum(p, P, t1);
    expect(S).toBeGreaterThanOrEqual(lowerSum(p, P) - 1e-12);
    expect(S).toBeLessThanOrEqual(upperSum(p, P) + 1e-12);
    expect(() => tagPoints(P, [0.5])).toThrow(RangeError);
    expect(() => tagPoints([0, 1], [2])).toThrow(RangeError);
  });
});

describe('non-integrability', () => {
  it('Dirichlet: U − L = 1 for every partition (random partitions and uniform P_n, n = 1..64)', () => {
    const p = PRESETS.dirichlet;
    let worst = 0;
    const r = rng(5);
    for (let n = 1; n <= 64; n++) {
      const P = uniformPartition(0, 1, n);
      worst = Math.max(worst, Math.abs(upperSum(p, P) - lowerSum(p, P) - 1));
    }
    for (let t = 0; t < 60; t++) {
      const P = randomPartition(0, 1, 1 + Math.floor(r() * 20), r);
      worst = Math.max(worst, Math.abs(upperSum(p, P) - lowerSum(p, P) - 1));
    }
    expect(worst).toBeLessThan(1e-12);
    expect(p.integral).toBeUndefined();
    expect(p.integrable).toBe(false);
  });

  it('Dirichlet tags: midpoints of a uniform partition are rational (f = 1), a random tag is not (f = 0)', () => {
    const p = PRESETS.dirichlet;
    const P = uniformPartition(0, 1, 10);
    expect(riemannSum(p, P, 'mid')).toBeCloseTo(1, 12);
    expect(riemannSum(p, P, randomTags(P, 1))).toBe(0);
  });
});
