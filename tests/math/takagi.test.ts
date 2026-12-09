/** Lesson 5.4's figure (src/math/takagi.ts), filed by accuracy category. */

import { describe, expect, it } from 'vitest';
import {
  GRID,
  binaryDigits,
  chordSlope,
  corners,
  dyadicInterval,
  s,
  slopes,
  snapX0,
  staircase,
  takagi,
  takagiDyadic,
  takagiFraction,
  takagiPartial,
  toNumber,
  x0Text,
  type X0,
} from '~/math/takagi';

const frac = (f: { num: number; den: number }) => `${f.num}/${f.den}`;

/** exact s(p/2^j) as [numerator, 2^j] */
const sExact = (p: bigint, j: number): [bigint, bigint] => {
  const Q = 1n << BigInt(j);
  const r = ((p % Q) + Q) % Q;
  return [r < Q - r ? r : Q - r, Q];
};

describe('exact identities: values of T at rationals', () => {
  it('T at dyadic points', () => {
    expect(frac(takagiDyadic(3, 3))).toBe('5/8');
    expect(frac(takagiDyadic(1, 1))).toBe('1/2');
    expect(frac(takagiDyadic(1, 2))).toBe('1/2');
    expect(frac(takagiDyadic(0, 5))).toBe('0/1');
    expect(takagiDyadic(0, 5)).toEqual({ num: 0, den: 1 });
    expect(takagiDyadic(16, 4)).toEqual({ num: 0, den: 1 });
  });

  it('T(1/5) = 8/15 and T(1/3) = 2/3 from the periodic expansions, in closed form', () => {
    expect(takagiFraction(1, 5)).toEqual({ num: 8, den: 15 });
    expect(takagiFraction(1, 3)).toEqual({ num: 2, den: 3 });
    expect(takagiFraction(2, 5)).toEqual({ num: 2, den: 3 });
    expect(takagiFraction(3, 8)).toEqual({ num: 5, den: 8 });
    expect(takagiFraction(1, 4)).toEqual({ num: 1, den: 2 });
    // independent closed form: the orbit of 1/3 has s = 1/3 forever, that of 1/5 has s = 1/5, 2/5, 1/5, 2/5 with period 4
    const third = (1 / 3) / (1 - 1 / 2);
    const fifth = (1 / 5 + 2 / 5 / 2 + 1 / 5 / 4 + 2 / 5 / 8) / (1 - 1 / 16);
    expect(third).toBeCloseTo(2 / 3, 14);
    expect(fifth).toBeCloseTo(8 / 15, 14);
  });

  it('takagiFraction agrees with takagiDyadic at dyadic points, and T_N within 2^-(N+1) of the exact value', () => {
    let bad = 0;
    for (let j = 1; j <= 8; j++) for (let p = 0; p < 2 ** j; p += 3) if (frac(takagiFraction(p, 2 ** j)) !== frac(takagiDyadic(p, j))) bad++;
    expect(bad).toBe(0);
    for (const [p, q] of [[1, 5], [1, 3], [3, 7], [5, 12]] as const) {
      const exact = toNumber(takagiFraction(p, q));
      expect(Math.abs(takagiPartial(30, p / q) - exact)).toBeLessThanOrEqual(2 ** -31 + 1e-15);
    }
  });

  it('T_N - T_{N-1} = s(2^N x)/2^N', () => {
    let worst = 0;
    for (let i = 0; i <= 2000; i++) {
      const x = i / 2000 + 0.000123;
      for (const N of [1, 2, 5, 12, 20]) worst = Math.max(worst, Math.abs(takagiPartial(N, x) - takagiPartial(N - 1, x) - s(2 ** N * x) / 2 ** N));
    }
    expect(worst).toBeLessThan(1e-12);
  });

  it('the functional equation T(x) = s(x) + T(2x)/2 at every dyadic point of level 10', () => {
    let bad = 0;
    const j = 10;
    for (let p = 0; p < 2 ** j; p++) {
      const lhs = takagiDyadic(p, j);
      const [sn, sd] = sExact(BigInt(p), j);
      const rhs = takagiDyadic(2 * p, j);
      // lhs = sn/sd + rhs/2
      if (BigInt(lhs.num) * sd * BigInt(rhs.den) * 2n !== (sn * BigInt(rhs.den) * 2n + BigInt(rhs.num) * sd) * BigInt(lhs.den)) bad++;
    }
    expect(bad).toBe(0);
  });
});

describe('convergence: the tail bound', () => {
  it('0 <= T - T_N <= 2^-(N+1) on a grid, for every N up to 20', () => {
    let worstRatio = 0;
    let minDiff = Infinity;
    for (let N = 0; N <= 20; N++) {
      for (let i = 0; i <= 512; i++) {
        const x = i / 512 + (i % 7) / 100003;
        const diff = takagiPartial(34, x) - takagiPartial(N, x);
        worstRatio = Math.max(worstRatio, diff / 2 ** -(N + 1));
        minDiff = Math.min(minDiff, diff);
      }
    }
    expect(worstRatio).toBeLessThanOrEqual(1);
    expect(minDiff).toBeGreaterThanOrEqual(-1e-15);
  });

  it('T_{N*} for N* = 22 .. 30 is within 2^-23 of T_34 (far below a pixel)', () => {
    let worst = 0;
    for (let i = 0; i <= 400; i++) {
      const x = i / 400;
      for (const Ns of [22, 26, 30]) worst = Math.max(worst, Math.abs(takagiPartial(34, x) - takagi(x, Ns)));
    }
    expect(worst).toBeLessThanOrEqual(2 ** -23);
  });
});

describe('exact identities: chord slopes and binary digits', () => {
  it('D_m(0) = m, D_m(1/5) = 1, 2, 1, 0, 1, 2, 1, 0, D_m(3/8) = 1, 2, 1, 0, 1, 2, ...', () => {
    const zero: X0 = { p: 0, q: 1 };
    expect([1, 2, 3, 10, 24].map((m) => chordSlope(zero, m))).toEqual([1, 2, 3, 10, 24]);
    expect(staircase({ p: 1, q: 5 }, 8)).toEqual([1, 2, 1, 0, 1, 2, 1, 0]);
    expect(binaryDigits({ p: 1, q: 5 }, 8)).toEqual([0, 0, 1, 1, 0, 0, 1, 1]);
    expect(binaryDigits({ p: 3, q: 8 }, 6)).toEqual([0, 1, 1, 0, 0, 0]);
    expect(staircase({ p: 3, q: 8 }, 6)).toEqual([1, 0, -1, 0, 1, 2]);
    expect(slopes({ p: 1, q: 5 }, 4)).toEqual([1, 1, -1, -1]);
  });

  it('the snapped 0.2 has the digits of 1/5 up to m = 24 and lies in [3/16, 4/16] at m = 4', () => {
    const x0 = snapX0(0.2);
    expect(x0.q).toBe(GRID);
    expect(binaryDigits(x0, 24)).toEqual(binaryDigits({ p: 1, q: 5 }, 24));
    expect(dyadicInterval(x0, 4)).toEqual({ k: 3, u: 3 / 16, v: 4 / 16 });
    expect(dyadicInterval({ p: 1, q: 5 }, 6)).toEqual({ k: 12, u: 12 / 64, v: 13 / 64 });
    expect(x0Text({ p: 3, q: 8 })).toBe('3/8');
    expect(x0Text(x0)).toBe('3355443/2^24');
    expect(x0Text({ p: 0, q: GRID })).toBe('0');
  });

  it('D_m equals the exact difference quotient of T over the dyadic interval, m <= 16 at 60 points', () => {
    const points: X0[] = [{ p: 0, q: 1 }, { p: 1, q: 5 }, { p: 3, q: 8 }, { p: 1, q: 3 }, snapX0(0.2), snapX0(0.7071), snapX0(0.999)];
    for (let i = 1; i <= 53; i++) points.push({ p: (i * 7919 * 211) % GRID, q: GRID });
    let bad = 0;
    for (const x0 of points) {
      for (let m = 1; m <= 16; m++) {
        const { k } = dyadicInterval(x0, m);
        const tu = takagiDyadic(k, m);
        const tv = takagiDyadic(k + 1, m);
        // (T(v) - T(u)) 2^m, exactly: (tv.num tu.den - tu.num tv.den) 2^m / (tu.den tv.den)
        const numer = (BigInt(tv.num) * BigInt(tu.den) - BigInt(tu.num) * BigInt(tv.den)) << BigInt(m);
        const denom = BigInt(tu.den) * BigInt(tv.den);
        if (numer !== BigInt(chordSlope(x0, m)) * denom) bad++;
      }
    }
    expect(bad).toBe(0);
  });

  it('|D_{m+1} - D_m| = 1 at 4000 points, every m', () => {
    let bad = 0;
    for (let i = 0; i < 4000; i++) {
      const x0: X0 = { p: (i * 4201 * 997) % GRID, q: GRID };
      const st = staircase(x0, 24);
      for (let m = 1; m < st.length; m++) if (Math.abs(st[m] - st[m - 1]) !== 1) bad++;
      if (Math.abs(st[0]) !== 1) bad++;
    }
    expect(bad).toBe(0);
  });
});

describe('exact identities: the corners of T_N', () => {
  it('corners(N) are exactly the points of [0, 1] where the slope of T_N changes (N <= 6)', () => {
    let bad = 0;
    for (let N = 0; N <= 6; N++) {
      const step = 2 ** -(N + 1);
      const slope = (a: number) => (takagiPartial(N, a + step) - takagiPartial(N, a)) / step;
      const found: number[] = [0];
      for (let k = 1; k < 2 ** (N + 1); k++) if (Math.abs(slope((k - 1) * step) - slope(k * step)) > 1e-9) found.push(k * step);
      found.push(1);
      if (JSON.stringify(found) !== JSON.stringify(corners(N))) bad++;
    }
    expect(bad).toBe(0);
    expect(corners(0)).toEqual([0, 0.5, 1]);
    expect(corners(1)).toEqual([0, 0.25, 0.75, 1]);
    expect(corners(2)).toEqual([0, 0.125, 0.375, 0.5, 0.625, 0.875, 1]);
  });
});
