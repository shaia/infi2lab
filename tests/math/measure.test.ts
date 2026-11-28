/** Chapter 2's figure mathematics (src/math/measure.ts), filed by accuracy category. */

import { describe, expect, it } from 'vitest';
import {
  AREA_IDS,
  AREA_PRESETS,
  LENGTH_IDS,
  LENGTH_PRESETS,
  RATIONAL_IDS,
  RATIONAL_PRESETS,
  VOLUME_PRESETS,
  areaTotals,
  discSum,
  dominantTerm,
  fromT,
  glueIntegrand,
  gluedG,
  halfAngle,
  hornArea,
  naiveG,
  polygonLength,
  relativeError,
  termsSum,
  uniformPoints,
  xsinSpikes,
} from '~/math/measure';

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

describe('exact identities: partial fractions', () => {
  it('the terms of every preset sum to f at 200 random points away from the poles (worst relative error < 1e-12)', () => {
    const r = rng(7);
    let worst = 0;
    let which = '';
    for (const id of RATIONAL_IDS) {
      const p = RATIONAL_PRESETS[id];
      const all = p.terms.map((_, i) => i);
      let done = 0;
      while (done < 200) {
        const x = -5 + 10 * r();
        if (p.poles.some((q) => Math.abs(x - q) < 0.05)) continue;
        done++;
        const e = relativeError(termsSum(p, all, x), p.f(x));
        if (e > worst) {
          worst = e;
          which = `${id} at ${x}`;
        }
      }
    }
    expect(worst, which).toBeLessThan(1e-12);
  });

  it('rep: A = -1, B = 3/2, C = 1, D = -1/2 (the exact coefficients of the preset)', () => {
    const p = RATIONAL_PRESETS.rep;
    expect(relativeError(p.terms[0].g(3), -0.5)).toBeLessThan(1e-14);
    expect(relativeError(p.terms[1].g(3), 1.5 / 4)).toBeLessThan(1e-14);
    expect(relativeError(p.terms[2].g(2), 3 / 10)).toBeLessThan(1e-14);
  });

  it('near the double pole of rep the term 3/(2(x-1)^2) dominates; near a simple pole of x2m1 the pole term does', () => {
    expect(dominantTerm(RATIONAL_PRESETS.rep, 1.1)).toBe(1);
    expect(dominantTerm(RATIONAL_PRESETS.rep, 0.9)).toBe(1);
    expect(dominantTerm(RATIONAL_PRESETS.x2m1, 1.1)).toBe(0);
    expect(dominantTerm(RATIONAL_PRESETS.x2m1, -0.9)).toBe(1);
  });
});

describe('exact identities: half-angle substitution', () => {
  it('sin x = 2t/(1+t^2) and cos x = (1-t^2)/(1+t^2) on (-pi, pi) (worst absolute error < 1e-12; the values are in [-1, 1])', () => {
    let worst = 0;
    for (let i = -300; i <= 300; i++) {
      const x = (i / 300) * 3.1;
      const { sin, cos } = fromT(halfAngle(x));
      worst = Math.max(worst, Math.abs(sin - Math.sin(x)), Math.abs(cos - Math.cos(x)));
    }
    expect(worst).toBeLessThan(1e-12);
  });

  it('gluedG is continuous across -3pi, -pi, pi, 3pi (|jump| < 1e-9) while naiveG jumps by 2pi/sqrt(3)', () => {
    const h = 1e-10;
    const jump = (c: number) => Math.abs(gluedG(c + h) - gluedG(c - h));
    expect(Math.max(...[-3, -1, 1, 3].map((k) => jump(k * Math.PI)))).toBeLessThan(1e-9);
    const naive = Math.abs(naiveG(Math.PI + 1e-9) - naiveG(Math.PI - 1e-9));
    expect(relativeError(naive, (2 * Math.PI) / Math.sqrt(3))).toBeLessThan(1e-6);
    expect(Math.abs(gluedG(Math.PI) - Math.PI / Math.sqrt(3))).toBeLessThan(1e-12);
  });

  it('gluedG(2pi) - gluedG(0) = 2pi/sqrt(3) and naiveG(2pi) - naiveG(0) = 0', () => {
    expect(relativeError(gluedG(2 * Math.PI) - gluedG(0), (2 * Math.PI) / Math.sqrt(3))).toBeLessThan(1e-12);
    expect(Math.abs(naiveG(2 * Math.PI) - naiveG(0))).toBeLessThan(1e-12);
  });
});

describe('convergence: derivative of the glued antiderivative (a probe)', () => {
  it('the central difference of gluedG matches 1/(2+cos x) on [-3pi, 3pi] (worst relative error < 1e-6, h = 1e-5)', () => {
    const h = 1e-5;
    let worst = 0;
    for (let i = -90; i <= 90; i++) {
      const x = (i / 90) * 3 * Math.PI + 0.0137;
      const d = (gluedG(x + h) - gluedG(x - h)) / (2 * h);
      worst = Math.max(worst, relativeError(d, glueIntegrand(x)));
    }
    expect(worst).toBeLessThan(1e-6);
  });
});

describe('exact identities: area between graphs', () => {
  it('the exact areas are 1/6, 2 sqrt 2, 8/3 (checked by a fine inscribed/circumscribed pair)', () => {
    for (const id of AREA_IDS) {
      const p = AREA_PRESETS[id];
      const { inscribed, circumscribed } = areaTotals(p, 4096);
      expect(inscribed, id).toBeLessThanOrEqual(p.exact + 1e-12);
      expect(circumscribed, id).toBeGreaterThanOrEqual(p.exact - 1e-12);
      expect(circumscribed - inscribed, id).toBeLessThan(0.01);
    }
    expect(AREA_PRESETS['x-x2'].exact).toBeCloseTo(1 / 6, 14);
    expect(AREA_PRESETS['sin-cos'].exact).toBeCloseTo(2.8284271247461903, 14);
    expect(AREA_PRESETS.parab.exact).toBeCloseTo(8 / 3, 14);
  });

  it('inscribed <= exact <= circumscribed for n = 1..64, inscribed rises and circumscribed falls along n -> 2n', () => {
    let bad = '';
    for (const id of AREA_IDS) {
      const p = AREA_PRESETS[id];
      for (let n = 1; n <= 64; n++) {
        const t = areaTotals(p, n);
        if (!(t.inscribed <= p.exact + 1e-12 && p.exact <= t.circumscribed + 1e-12)) bad ||= `${id} n=${n}`;
        if (n <= 32) {
          const t2 = areaTotals(p, 2 * n);
          if (!(t2.inscribed >= t.inscribed - 1e-12 && t2.circumscribed <= t.circumscribed + 1e-12)) bad ||= `${id} refine n=${n}`;
        }
      }
    }
    expect(bad).toBe('');
  });
});

describe('convergence: arc length of inscribed polygons', () => {
  it('the length does not decrease under random refinements and stays below the exact length', () => {
    const r = rng(11);
    let bad = '';
    for (const id of LENGTH_IDS) {
      const p = LENGTH_PRESETS[id];
      let P = uniformPoints(p.a, p.b, 2);
      let prev = polygonLength(p, P);
      for (let k = 0; k < 60; k++) {
        const i = Math.floor(r() * (P.length - 1));
        const m = P[i] + (P[i + 1] - P[i]) * (0.1 + 0.8 * r());
        P = [...P.slice(0, i + 1), m, ...P.slice(i + 1)];
        const L = polygonLength(p, P);
        if (L < prev - 1e-12) bad ||= `${id} k=${k}`;
        if (L > p.exact + 1e-12) bad ||= `${id} exceeds exact at k=${k}`;
        prev = L;
      }
    }
    expect(bad).toBe('');
  });

  it('n = 512 equal parts are within 1e-4 of the exact length for x32, cosh, circle', () => {
    for (const id of ['x32', 'cosh', 'circle'] as const) {
      const p = LENGTH_PRESETS[id];
      const L = polygonLength(p, uniformPoints(p.a, p.b, 512));
      expect(L, id).toBeLessThanOrEqual(p.exact);
      expect(p.exact - L, id).toBeLessThan(1e-4);
    }
  });

  it('xsin: the polygon through 0 and 1/(pi/2 + k pi) exceeds the divergent sum, at N = 100 and 1000', () => {
    const p = LENGTH_PRESETS.xsin;
    for (const N of [100, 1000]) {
      let s = 0;
      for (let k = 0; k <= N; k++) s += 1 / (Math.PI / 2 + k * Math.PI);
      expect(polygonLength(p, xsinSpikes(N))).toBeGreaterThan(s);
    }
    expect(p.exact).toBe(Infinity);
  });
});

describe('convergence: volumes by discs (a probe) against the closed forms', () => {
  it('ball 4pi/3, cone pi/3, washer 8pi/5, horn pi(1 - 1/b): relative error < 1e-5 at n = 2000', () => {
    let worst = 0;
    for (const id of ['ball', 'cone', 'washer'] as const) {
      const p = VOLUME_PRESETS[id];
      worst = Math.max(worst, relativeError(discSum(p, 2000), p.exact()));
    }
    const h = VOLUME_PRESETS.horn;
    // mid-point error of ∫ 1/x² is (Δx)²/24 · |f′(b) − f′(1)| ≈ (Δx)²/12: at b = 100, n = 2000 (Δx ≈ 0.05) that is
    // about 2e-4, so b = 100 is checked at n = 40000 (Δx ≈ 0.0025)
    for (const b of [2, 10]) worst = Math.max(worst, relativeError(discSum(h, 2000, b), h.exact(b)));
    worst = Math.max(worst, relativeError(discSum(h, 40000, 100), h.exact(100)));
    expect(worst).toBeLessThan(1e-5);
  });

  it('the horn: V(b) < pi for every b while the area ln b grows past 4 at b = 100', () => {
    const h = VOLUME_PRESETS.horn;
    expect(h.exact(100)).toBeLessThan(Math.PI);
    expect(hornArea(100)).toBeGreaterThan(4);
    expect(h.exact(1)).toBe(0);
  });
});
