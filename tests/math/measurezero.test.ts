/** Lesson 8.2's measure-zero figure (src/math/measurezero.ts), filed by accuracy category. */

import { describe, expect, it } from 'vitest';
import {
  cantorStage,
  cantorTotal,
  coverIntervals,
  coverTotal,
  fracValue,
  intervalAttempt,
  jumpList,
  jumpsDEps,
  jumpsF,
  leastCantorStage,
  leastMiddleHalfStage,
  middleHalfStage,
  middleHalfTotal,
  rationalsByDenominator,
  riemannCount,
  riemannPoints,
  riemannQ,
} from '~/math/measurezero';

describe('exact identities of the covers', () => {
  it('the rationals come by denominator then numerator: 0/1, 1/1, 1/2, 1/3, 2/3, 1/4, 3/4, 1/5, ...', () => {
    const t = rationalsByDenominator(9).map(({ p, q }) => `${p}/${q}`);
    expect(t).toEqual(['0/1', '1/1', '1/2', '1/3', '2/3', '1/4', '3/4', '1/5', '2/5']);
  });

  it('the first 200 are distinct, reduced, in [0,1], q ascending; they end at 23/25 (the 201st is 24/25)', () => {
    const r = rationalsByDenominator(200);
    const vals = new Set(r.map(({ p, q }) => p / q));
    const ordered = r.every((x, i) => i === 0 || x.q > r[i - 1].q || (x.q === r[i - 1].q && x.p > r[i - 1].p));
    const last = r[199];
    expect([r.length, vals.size, ordered, last.p, last.q]).toEqual([200, 200, true, 23, 25]);
  });

  it('coverTotal is eps(1 - 2^-N)/2: 255/1024 at eps = 1/2, N = 8, and equals the sum of the interval lengths', () => {
    expect(coverTotal(8, 0.5)).toBe(255 / 1024);
    let worst = 0;
    for (const [N, eps] of [[1, 1], [8, 0.5], [50, 0.2], [200, 0.001]] as const) {
      const sum = coverIntervals(N, eps).reduce((s, c) => s + c.length, 0);
      worst = Math.max(worst, Math.abs(sum - coverTotal(N, eps)) / coverTotal(N, eps));
    }
    expect(worst).toBeLessThan(1e-12);
  });

  it('the total is below eps/2 (strictly while 2^-N is representable next to 1, N <= 50) and never above it', () => {
    let ok = true;
    for (let N = 1; N <= 200; N++) ok &&= coverTotal(N, 1) <= 0.5 && (N > 50 || coverTotal(N, 1) < 0.5);
    expect(ok).toBe(true);
  });

  it('the covering interval of the k-th rational is centred at it with length eps/2^(k+1)', () => {
    const c = coverIntervals(3, 0.5);
    expect(c.map((x) => x.centre)).toEqual([0, 1, 0.5]);
    expect(c.map((x) => x.length)).toEqual([0.5 / 4, 0.5 / 8, 0.5 / 16]);
  });
});

describe('Cantor and middle-half stages (exact fractions)', () => {
  it('C_2 is [0,1/9], [2/9,1/3], [2/3,7/9], [8/9,1]', () => {
    const t = cantorStage(2).map((p) => `${p.lo.num}/${p.lo.den}-${p.hi.num}/${p.hi.den}`);
    expect(t).toEqual(['0/1-1/9', '2/9-1/3', '2/3-7/9', '8/9-1/1']);
  });

  it('C_n has 2^n intervals of length 3^-n and total (2/3)^n for every n <= 10, as exact fractions', () => {
    let bad = 0;
    for (let n = 0; n <= 10; n++) {
      const st = cantorStage(n);
      let sumNum = 0;
      for (const p of st) {
        const len = fracValue(p.hi) - fracValue(p.lo);
        if (Math.abs(len - 3 ** -n) > 1e-15) bad++;
        sumNum += (p.hi.num * 3 ** n) / p.hi.den - (p.lo.num * 3 ** n) / p.lo.den; // numerator over 3^n
      }
      if (st.length !== 2 ** n || sumNum !== 2 ** n) bad++;
      const t = cantorTotal(n);
      if (t.num !== 2 ** n || t.den !== 3 ** n) bad++;
    }
    expect(bad).toBe(0);
  });

  it('(2/3)^6 = 64/729 and (2/3)^5 = 32/243, and the least stage under eps = 0.1 is 6', () => {
    expect(cantorTotal(6)).toEqual({ num: 64, den: 729 });
    expect(cantorTotal(5)).toEqual({ num: 32, den: 243 });
    expect(fracValue(cantorTotal(6))).toBeCloseTo(0.0878, 4);
    expect(fracValue(cantorTotal(5))).toBeCloseTo(0.1317, 4);
    expect(leastCantorStage(0.1)).toBe(6);
    expect(leastCantorStage(0.5)).toBe(2);
  });

  it("C'_n has 2^n intervals of length 4^-n, total (1/2)^n; C'_1 = [0,1/4] u [3/4,1]; the least stage under 0.1 is 4", () => {
    expect(middleHalfStage(1).map((p) => `${fracValue(p.lo)}-${fracValue(p.hi)}`)).toEqual(['0-0.25', '0.75-1']);
    let bad = 0;
    for (let n = 0; n <= 10; n++) {
      const st = middleHalfStage(n);
      const len = st.reduce((s, p) => s + fracValue(p.hi) - fracValue(p.lo), 0);
      if (st.length !== 2 ** n || Math.abs(len - 2 ** -n) > 1e-12) bad++;
      if (fracValue(middleHalfTotal(n)) !== 2 ** -n) bad++;
    }
    expect(bad).toBe(0);
    expect(leastMiddleHalfStage(0.1)).toBe(4);
  });
});

describe('the whole interval has no small cover', () => {
  it('N equal intervals of total eps leave exactly 1 - eps uncovered, in N + 1 gaps', () => {
    const a = intervalAttempt(5, 0.5);
    const gapSum = a.gaps.reduce((s, g) => s + g.hi - g.lo, 0);
    expect(a.gaps.length).toBe(6);
    expect(a.uncovered).toBe(0.5);
    expect(Math.abs(gapSum - 0.5)).toBeLessThan(1e-12);
    expect(Math.abs(a.cover.reduce((s, c) => s + c.length, 0) - 0.5)).toBeLessThan(1e-12);
  });
});

describe('oscillation sets D_eps (exact counts)', () => {
  it("Riemann's function: |D_eps| = 1 + sum phi(q): Q = 1 -> 2, 2 -> 3, 3 -> 5, 4 -> 7, 5 -> 11, 6 -> 13, 10 -> 33", () => {
    const got = [1, 2, 3, 4, 5, 6, 10].map((Q) => riemannPoints(Q).length);
    expect(got).toEqual([2, 3, 5, 7, 11, 13, 33]);
  });

  it('eps = 1/5 gives Q = 5 and 11 points; eps = 1/6 also Q = 6 -> 13; eps just above 1/5 gives 7', () => {
    expect([riemannQ(0.2), riemannCount(0.2), riemannCount(1 / 6), riemannCount(0.2 + 1e-6), riemannCount(1)]).toEqual([5, 11, 13, 7, 2]);
    expect(riemannCount(1 / 6 + 1e-6)).toBe(11);
  });

  it('the sieve count agrees with the list for every Q <= 60, and gives 304193 at eps = 0.001', () => {
    let bad = 0;
    for (let Q = 1; Q <= 60; Q++) if (riemannCount(1 / Q) !== riemannPoints(Q).length) bad++;
    expect(bad).toBe(0);
    expect(riemannCount(0.001)).toBe(304193);
  });

  it('the step function has 12 jumps 2^-n at 1/(n+1); D_eps counts those >= eps; the function is increasing from 0 to 1 - 2^-12', () => {
    expect(jumpList().length).toBe(12);
    expect([0.2, 0.25, 0.01, 0.001, 0.0001].map((e) => jumpsDEps(e).length)).toEqual([2, 2, 6, 9, 12]);
    const f1 = jumpsF(1);
    expect(f1).toBe(1 - 2 ** -12);
    expect([jumpsF(0.04), jumpsF(1 / 13), jumpsF(0.49), jumpsF(0.5)]).toEqual([0, 2 ** -12, 0.5 - 2 ** -12, 1 - 2 ** -12]);
  });
});
