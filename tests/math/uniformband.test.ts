/** Chapter 4's uniform-band figure (src/math/uniformband.ts), filed by accuracy category. */

import { describe, expect, it } from 'vitest';
import { relativeError } from '~/math/analysis';
import {
  BAND_IDS,
  BAND_PRESETS,
  badSet,
  badText,
  diniFor,
  insideBand,
  leastN,
  movingInDomain,
  type BandId,
  type Interval,
} from '~/math/uniformband';

/** the largest |f_n - f| over a grid of the domain (plus given extra points), refined by golden-section around the best node */
function gridSup(id: BandId, n: number, a: number | undefined, extra: number[] = [], inset = 0): number {
  const p = BAND_PRESETS[id];
  const D = p.domain(a);
  const lo = D.lo + inset;
  const hi = D.hi - inset;
  const g = (x: number) => Math.abs(p.f(n, x) - p.limit(x));
  const M = 20000;
  const h = (hi - lo) / M;
  let best = -1;
  let bx = lo;
  for (let i = 0; i <= M; i++) {
    const x = lo + i * h;
    const v = g(x);
    if (v > best) {
      best = v;
      bx = x;
    }
  }
  for (const x of extra) if (x >= lo && x <= hi && g(x) > best) best = g(x);
  let u = Math.max(lo, bx - h);
  let w = Math.min(hi, bx + h);
  const phi = (Math.sqrt(5) - 1) / 2;
  for (let k = 0; k < 60; k++) {
    const c = w - phi * (w - u);
    const d = u + phi * (w - u);
    if (g(c) > g(d)) w = d;
    else u = c;
  }
  return Math.max(best, g((u + w) / 2));
}

/** (preset, a) pairs whose supremum is attained, and those where it is not */
const ATTAINED: [BandId, number | undefined][] = [
  ['xn', 0.5],
  ['xn', 0.95],
  ['gauss', undefined],
  ['sqrt-shift', undefined],
  ['step', 0.05],
  ['step', 1],
  ['atan', 0.05],
  ['atan', 1],
  ['tent', undefined],
  ['tilt', undefined],
  ['nsin', undefined],
  ['abs-power', undefined],
];
const UNATTAINED: [BandId, number | undefined][] = [
  ['xn', 1],
  ['step', 0],
  ['atan', 0],
  ['open-end', undefined],
];
const NS = [1, 2, 5, 10, 50, 200];

describe('exact identities', () => {
  it('every attained d(n) equals the grid supremum (relative 1e-6), at x* with |f_n − f| = d', () => {
    let worst = 0;
    let worstAt = 0;
    for (const [id, a] of ATTAINED) {
      const p = BAND_PRESETS[id];
      for (const n of NS) {
        const d = p.d(n, a);
        const extra = id === 'tent' ? [0, 1 / n, 2 / n, 1] : [];
        worst = Math.max(worst, relativeError(d.value, gridSup(id, n, a, extra)));
        worstAt = Math.max(worstAt, relativeError(Math.abs(p.f(n, d.at!) - p.limit(d.at!)), d.value));
      }
    }
    expect(worst).toBeLessThan(1e-6);
    expect(worstAt).toBeLessThan(1e-9);
  });

  it('every unattained d(n) is at least the supremum of the open part and within 1e-3 of it near the open end', () => {
    let above = -Infinity;
    let gap = 0;
    for (const [id, a] of UNATTAINED) {
      const p = BAND_PRESETS[id];
      for (const n of [1, 5, 50]) {
        const d = p.d(n, a);
        expect(d.attained).toBe(false);
        expect(d.at).toBeNull();
        const s = gridSup(id, n, a, [], 1e-9);
        above = Math.max(above, s - d.value);
        gap = Math.max(gap, d.value - s);
      }
    }
    // the refinement may reach the jump of arctan within rounding, where the value equals d in floating point
    expect(above).toBeLessThanOrEqual(0);
    expect(gap).toBeLessThan(1e-3);
  });

  it('the moving point is exact: |f_n(x_n) − f(x_n)| = 1/2 (xⁿ, step) or π/4 (arctan), to 1e-12', () => {
    let worst = 0;
    for (const id of ['xn', 'step', 'atan'] as BandId[]) {
      const p = BAND_PRESETS[id];
      for (const n of [1, 2, 3, 10, 20, 100, 1000]) {
        const m = p.moving!(n);
        worst = Math.max(worst, Math.abs(Math.abs(p.f(n, m.x) - p.limit(m.x)) - m.diff));
      }
    }
    expect(worst).toBeLessThan(1e-12);
    expect(Math.abs(BAND_PRESETS.xn.moving!(1000).diff - 0.5)).toBe(0);
    expect(BAND_PRESETS.atan.moving!(7).diff).toBe(Math.PI / 4);
    expect(BAND_PRESETS.xn.moving!(2).x).toBeCloseTo(Math.SQRT1_2, 15);
  });

  it('closed forms: tilt d = 0.25, 0.148148, 0.105469, 0.08192, 0.066980 at n = 1…5; nsin d_10 = 0.051423 (sympy)', () => {
    const t = [1, 2, 3, 4, 5].map((n) => BAND_PRESETS.tilt.d(n).value);
    const want = [0.25, 0.14814814814814814, 0.10546875, 0.08192, 0.06697959533607682];
    let worst = 0;
    t.forEach((v, i) => (worst = Math.max(worst, relativeError(v, want[i]))));
    expect(worst).toBeLessThan(1e-12);
    expect(relativeError(BAND_PRESETS.nsin.d(10).value, 0.05142270984031905)).toBeLessThan(1e-12);
    // at large n the cancellation in π − n sin(π/n) is avoided: d ≈ π³/(6n²)
    expect(relativeError(BAND_PRESETS.nsin.d(1e6).value, Math.PI ** 3 / (6 * 1e12))).toBeLessThan(1e-5);
  });

  it('every f_n and its limit are finite for n = 1000 across the whole window', () => {
    let bad = 0;
    for (const id of BAND_IDS) {
      const p = BAND_PRESETS[id];
      for (const n of [1, 1000]) {
        for (const a of p.param ? [p.param.min, p.param.def, p.param.max] : [undefined]) {
          const D = p.domain(a);
          for (let i = 0; i <= 400; i++) {
            const x = D.lo + ((D.hi - D.lo) * i) / 400;
            if (!Number.isFinite(p.f(n, x)) || !Number.isFinite(p.limit(x))) bad++;
          }
        }
      }
    }
    expect(bad).toBe(0);
  });

  it('exact bad sets agree with the definition |f_n − f| ≥ ε on a grid (away from the endpoints)', () => {
    let mismatches = 0;
    const cases: [BandId, number | undefined][] = [
      ['xn', 1],
      ['xn', 0.9],
      ['sqrt-shift', undefined],
      ['step', 0],
      ['step', 0.2],
      ['atan', 0],
      ['atan', 0.2],
      ['tent', undefined],
      ['open-end', undefined],
    ];
    for (const [id, a] of cases) {
      const p = BAND_PRESETS[id];
      const D = p.domain(a);
      for (const n of [1, 3, 10, 40]) {
        for (const eps of [0.01, 0.1, 0.4]) {
          const b = badSet(id, n, eps, a);
          expect(b.exact).toBe(true);
          const near = (x: number) => b.intervals.some((iv) => Math.abs(x - iv.lo) < 1e-7 || Math.abs(x - iv.hi) < 1e-7);
          for (let i = 0; i <= 600; i++) {
            const x = D.lo + ((D.hi - D.lo) * (i + 0.5)) / 601;
            if (near(x)) continue;
            const inSet = b.intervals.some((iv) => x > iv.lo && x < iv.hi);
            const bad = Math.abs(p.f(n, x) - p.limit(x)) >= eps;
            if (inSet !== bad) mismatches++;
          }
        }
      }
    }
    expect(mismatches).toBe(0);
  });
});

describe('analytic limits and thresholds', () => {
  it('gauss: d₇₃ = 0.050197 > 0.05 > d₇₄ = 0.049857, so leastN(0.05) = 73 and the band holds first at n = 74', () => {
    const d = BAND_PRESETS.gauss.d;
    expect(d(73).value).toBeCloseTo(0.050197, 6);
    expect(d(74).value).toBeCloseTo(0.049857, 6);
    expect(leastN('gauss', 0.05)).toBe(73);
    expect(insideBand('gauss', 73, 0.05)).toBe(false);
    expect(insideBand('gauss', 74, 0.05)).toBe(true);
  });

  it('sqrt-shift: d₄₀₀ = 0.05 exactly is not < 0.05 and d₄₀₁ < 0.05, so leastN(0.05) = 400', () => {
    expect(BAND_PRESETS['sqrt-shift'].d(400).value).toBe(0.05);
    expect(leastN('sqrt-shift', 0.05)).toBe(400);
    expect(insideBand('sqrt-shift', 400, 0.05)).toBe(false);
    expect(insideBand('sqrt-shift', 401, 0.05)).toBe(true);
  });

  it('xn at a = 0.95, ε = 0.01: leastN = 89 (0.95⁸⁹ ≥ 0.01 > 0.95⁹⁰); the shrink task needs n = 90', () => {
    expect(0.95 ** 89).toBeGreaterThanOrEqual(0.01);
    expect(0.95 ** 90).toBeLessThan(0.01);
    expect(leastN('xn', 0.01, 0.95)).toBe(89);
    expect(BAND_PRESETS.xn.d(89, 0.95).value).toBeGreaterThanOrEqual(0.01);
    expect(BAND_PRESETS.xn.d(90, 0.95).value).toBeLessThan(0.01);
  });

  it('tilt: d₁₇ = 0.021025 > 0.02 > d₁₈ = 0.019888, leastN(0.02) = 17; abs-power the same (corner: n = 18)', () => {
    const d = BAND_PRESETS.tilt.d;
    expect(d(17).value).toBeCloseTo(0.021025, 5);
    expect(d(18).value).toBeCloseTo(0.019888, 5);
    expect(leastN('tilt', 0.02)).toBe(17);
    expect(leastN('abs-power', 0.02)).toBe(17);
    expect(insideBand('abs-power', 17, 0.02)).toBe(false);
    expect(insideBand('abs-power', 18, 0.02)).toBe(true);
  });

  it('nsin: d₁₆ = 0.020148 > 0.02 > d₁₇ = 0.017851, so leastN(0.02) = 16', () => {
    const d = BAND_PRESETS.nsin.d;
    expect(d(16).value).toBeCloseTo(0.020148, 6);
    expect(d(17).value).toBeCloseTo(0.017851, 6);
    expect(leastN('nsin', 0.02)).toBe(16);
  });

  it('leastN is null where d_n ≥ ε for every n: xⁿ on [0,1), step on (0,4], arctan on [−3,3], 1/(1+nx), the tent', () => {
    for (const [id, a] of [['xn', 1], ['step', 0], ['atan', 0], ['open-end', undefined], ['tent', undefined]] as [BandId, number | undefined][]) {
      for (const eps of [0.001, 0.05, 0.5]) expect(leastN(id, eps, a)).toBeNull();
    }
  });

  it('leastN agrees with a direct scan of d_n for every preset (N + 1 is the first n with d_n < ε and d stays below)', () => {
    let bad = 0;
    const cases: [BandId, number | undefined][] = [
      ['xn', 0.5],
      ['xn', 0.99],
      ['gauss', undefined],
      ['sqrt-shift', undefined],
      ['step', 0.5],
      ['atan', 0.05],
      ['tilt', undefined],
      ['nsin', undefined],
      ['abs-power', undefined],
    ];
    for (const [id, a] of cases) {
      for (const eps of [0.001, 0.02, 0.1, 0.5]) {
        const N = leastN(id, eps, a)!;
        const d = BAND_PRESETS[id].d;
        let scan = 0;
        while (scan < 5000 && d(scan + 1, a).value >= eps) scan++;
        if (N <= 4000 && scan !== N) bad++;
        if (N > 4000 && d(4000, a).value < eps) bad++;
      }
    }
    expect(bad).toBe(0);
  });

  it('d_n never increases with n, for every preset and parameter, n ≤ 1000', () => {
    let worst = -Infinity;
    for (const id of BAND_IDS) {
      const p = BAND_PRESETS[id];
      const as = p.param ? [p.param.min, 0.5 * (p.param.min + p.param.max), p.param.max] : [undefined];
      for (const a of as) {
        let prev = p.d(1, a).value;
        for (let n = 2; n <= 1000; n++) {
          const v = p.d(n, a).value;
          worst = Math.max(worst, v - prev);
          prev = v;
        }
      }
    }
    expect(worst).toBeLessThanOrEqual(0);
  });

  it('Dini data: tilt, nsin, sqrt-shift, abs-power satisfy it; tent fails monotone, open-end fails closed, atan on [−3,3] fails f-continuous', () => {
    expect(diniFor('tilt').ok).toBe(true);
    expect(diniFor('nsin').ok).toBe(true);
    expect(diniFor('tent')).toEqual({ ok: false, fails: 'monotone' });
    expect(diniFor('open-end')).toEqual({ ok: false, fails: 'closed' });
    expect(diniFor('atan', 0)).toEqual({ ok: false, fails: 'f-continuous' });
    expect(diniFor('atan', 0.1).ok).toBe(true);
    expect(diniFor('xn', 1)).toEqual({ ok: false, fails: 'closed' });
    expect(diniFor('xn', 0.9).ok).toBe(true);
    expect(BAND_PRESETS.tent.monotoneInN).toBe('mixed');
    // the tent at x = 1/2: 1/2, 1, 1/2, 0 for n = 1…4
    const tent = [1, 2, 3, 4].map((n) => BAND_PRESETS.tent.f(n, 0.5));
    expect(tent).toEqual([0.5, 1, 0.5, 0]);
  });

  it('the domain of xⁿ is [0, a] with a closed end, and [0, 1) at the top stop; the moving point x_n leaves [0, a] once x_n > a, and leaves [a, 4] once 1/n < a', () => {
    expect(BAND_PRESETS.xn.domain(0.9)).toEqual({ lo: 0, hi: 0.9, loOpen: false, hiOpen: false });
    expect(BAND_PRESETS.xn.domain(1)).toEqual({ lo: 0, hi: 1, loOpen: false, hiOpen: true });
    expect(BAND_PRESETS.step.domain(0)).toEqual({ lo: 0, hi: 4, loOpen: true, hiOpen: false });
    expect(movingInDomain('xn', 13, 0.95)).toBe(true);
    expect(movingInDomain('xn', 14, 0.95)).toBe(false);
    expect(movingInDomain('step', 3, 0.5)).toBe(false);
    expect(movingInDomain('atan', 3, 0.2)).toBe(true);
  });
});

/** whether every interval of `inner` lies in the union of the intervals of `outer`, up to tol */
const contained = (inner: Interval[], outer: Interval[], tol: number) =>
  inner.every((iv) => outer.some((ov) => iv.lo >= ov.lo - tol && iv.hi <= ov.hi + tol));

describe('Dini: the bad sets', () => {
  it('tilt and nsin at ε = 0.02: E_n is empty exactly when n > leastN (n ≤ 80)', () => {
    let mismatches = 0;
    for (const id of ['tilt', 'nsin'] as BandId[]) {
      const N = leastN(id, 0.02)!;
      for (let n = 1; n <= 80; n++) {
        const b = badSet(id, n, 0.02);
        expect(b.exact).toBe(false);
        if ((b.intervals.length === 0) !== n > N) mismatches++;
      }
    }
    expect(mismatches).toBe(0);
    expect(badText(badSet('tilt', 18, 0.02))).toBe('ריקה');
    expect(badText(badSet('nsin', 17, 0.02))).toBe('ריקה');
    expect(badSet('tilt', 17, 0.02).intervals.length).toBeGreaterThan(0);
  });

  it('E_{n+1} ⊆ E_n for the presets whose f_n is monotone in n (n ≤ 60)', () => {
    let failures = 0;
    const cases: [BandId, number | undefined][] = [
      ['xn', 0.9],
      ['xn', 1],
      ['sqrt-shift', undefined],
      ['step', 0.1],
      ['step', 0],
      ['atan', 0.1],
      ['open-end', undefined],
      ['tilt', undefined],
      ['nsin', undefined],
      ['abs-power', undefined],
    ];
    for (const [id, a] of cases) {
      for (const eps of [0.02, 0.2]) {
        for (let n = 1; n < 60; n++) {
          const next = badSet(id, n + 1, eps, a);
          const cur = badSet(id, n, eps, a);
          if (!contained(next.intervals, cur.intervals, next.exact && cur.exact ? 1e-12 : 1e-3)) failures++;
        }
      }
    }
    expect(failures).toBe(0);
  });

  it('open-end: E_n = (0, min(1, (1/ε − 1)/n)] is never empty', () => {
    let empty = 0;
    for (const eps of [0.001, 0.02, 0.5]) {
      for (let n = 1; n <= 1000; n += 7) {
        const b = badSet('open-end', n, eps);
        const hi = Math.min(1, (1 / eps - 1) / n);
        if (b.intervals.length !== 1 || b.intervals[0].lo !== 0 || !b.intervals[0].loOpen || b.intervals[0].hi !== hi) empty++;
        if (BAND_PRESETS['open-end'].f(n, hi) < eps - 1e-12) empty++;
      }
    }
    expect(empty).toBe(0);
  });

  it('tent at ε = 0.6: E₂ = [0.3, 0.7] and E₈ = [0.075, 0.175] are disjoint; E_n never empty for ε < 1', () => {
    const e2 = badSet('tent', 2, 0.6).intervals;
    const e8 = badSet('tent', 8, 0.6).intervals;
    expect(e2).toHaveLength(1);
    expect(e8).toHaveLength(1);
    expect(e2[0].lo).toBeCloseTo(0.3, 14);
    expect(e2[0].hi).toBeCloseTo(0.7, 14);
    expect(e8[0].lo).toBeCloseTo(0.075, 14);
    expect(e8[0].hi).toBeCloseTo(0.175, 14);
    expect(e8[0].hi).toBeLessThan(e2[0].lo);
    let empty = 0;
    for (let n = 1; n <= 1000; n += 3) if (badSet('tent', n, 0.5).intervals.length === 0) empty++;
    expect(empty).toBe(0);
  });

  it('atan on [−3, 3]: E_n = [−cot ε/n, 0) ∪ (0, cot ε/n] (the value at 0 is never bad)', () => {
    const b = badSet('atan', 10, 0.1).intervals;
    expect(b).toHaveLength(2);
    expect(b[0].hiOpen).toBe(true);
    expect(b[1].loOpen).toBe(true);
    expect(b[1].hi).toBeCloseTo(1 / (Math.tan(0.1) * 10), 12);
  });
});
