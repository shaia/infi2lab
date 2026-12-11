/** Chapter 8's countability figure (src/math/countable.ts), filed by accuracy category. */

import { describe, expect, it } from 'vitest';
import {
  N_MAX,
  PRESETS,
  PRESET_IDS,
  RATIONALS_MAX,
  buildY,
  collision,
  decimalDigits,
  diagonalDigit,
  pairAt,
  place,
  rationalsPrefix,
  skippedBefore,
} from '~/math/countable';

const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));

describe('exact identities: the diagonal enumeration of N x N', () => {
  it('place takes the values computed by hand', () => {
    expect([place(1, 1), place(1, 2), place(2, 1), place(3, 4), place(5, 5)]).toEqual([1, 2, 3, 18, 41]);
  });

  it('pairAt inverts place on the first 210 places, and place is a bijection onto 1..210 on the first 20 diagonals', () => {
    let bad = 0;
    const seen = new Set<number>();
    for (let N = 1; N <= N_MAX; N++) {
      const [m, n] = pairAt(N);
      if (place(m, n) !== N || m < 1 || n < 1 || m + n - 1 > 20) bad++;
      seen.add(place(m, n));
    }
    expect(bad + (seen.size === N_MAX ? 0 : 1)).toBe(0);
  });

  it('the walk goes along the diagonal: (1,2), (2,1), then (1,3), (2,2), (3,1)', () => {
    expect([2, 3, 4, 5, 6].map(pairAt)).toEqual([
      [1, 2],
      [2, 1],
      [1, 3],
      [2, 2],
      [3, 1],
    ]);
  });
});

describe('exact identities: the rationals in the walk', () => {
  it('lists the reduced fractions in order, each once, with 2/2 skipped', () => {
    const r = rationalsPrefix(RATIONALS_MAX);
    const keys = r.map((e) => `${e.p}/${e.q}`);
    const allReduced = r.every((e) => gcd(e.p, e.q) === 1);
    const cellsIncrease = r.every((e, i) => i === 0 || e.cell > r[i - 1].cell);
    expect({ allReduced, cellsIncrease, unique: new Set(keys).size === keys.length, head: keys.slice(0, 6) }).toEqual({
      allReduced: true,
      cellsIncrease: true,
      unique: true,
      head: ['1/1', '1/2', '2/1', '1/3', '3/1', '1/4'],
    });
  });

  it('the cell 2/2 is skipped between 1/3 and 3/1 (place 5 in the walk of cells), and skippedBefore counts it', () => {
    const r = rationalsPrefix(5);
    expect({ skipped: r[4].skipped.map((c) => [c.p, c.q, c.cell]), before: [skippedBefore(4), skippedBefore(5)] }).toEqual({
      skipped: [[2, 2, 5]],
      before: [0, 1],
    });
  });

  it('RATIONALS_MAX is the number of reduced cells among the first 210 cells', () => {
    let c = 0;
    for (let k = 1; k <= N_MAX; k++) {
      const [p, q] = pairAt(k);
      if (gcd(p, q) === 1) c++;
    }
    expect(RATIONALS_MAX).toBe(c);
    expect(rationalsPrefix(RATIONALS_MAX).at(-1)!.cell).toBeLessThanOrEqual(N_MAX);
  });
});

describe('exact identities: digit tables and the diagonal rule', () => {
  it('the rules act on every digit as stated', () => {
    const five = Array.from({ length: 10 }, (_, d) => diagonalDigit(d, 'five-four'));
    const nine = Array.from({ length: 10 }, (_, d) => diagonalDigit(d, 'nine-minus'));
    expect({ five, nine }).toEqual({ five: [5, 5, 5, 5, 5, 4, 5, 5, 5, 5], nine: [9, 8, 7, 6, 5, 4, 3, 2, 1, 0] });
  });

  it('the preset tables are 8 x 8 digits, and bank-free avoids the bank rows', () => {
    const shape = PRESET_IDS.every((id) => PRESETS[id].rows.length === 8 && PRESETS[id].rows.every((r) => r.length === 8 && r.every((d) => Number.isInteger(d) && d >= 0 && d <= 9)));
    const starts = PRESETS['bank-free'].rows.map((r) => r.slice(0, 4).join(''));
    const banned = ['1234', '5555', '7071', '3333'];
    expect({ shape, clash: starts.filter((s) => banned.includes(s)) }).toEqual({ shape: true, clash: [] });
  });

  it('thirds are the long-division digits of 1/3, 2/3, 1/7, 2/7, 3/7, 1/9, 1/6, 5/7', () => {
    const fr: [number, number][] = [[1, 3], [2, 3], [1, 7], [2, 7], [3, 7], [1, 9], [1, 6], [5, 7]];
    expect(PRESETS.thirds.rows).toEqual(fr.map(([p, q]) => decimalDigits(p, q, 8)));
  });

  it('trap: nine-minus gives 0.4999... = row 1 (collision), five-four gives 0.4555... equal to no row', () => {
    const rows = PRESETS.trap.rows;
    const y9 = buildY(rows, 'nine-minus');
    const y5 = buildY(rows, 'five-four');
    const c = collision(rows, y9);
    const none = collision(rows, y5);
    const differs = (y: number[]) => rows.every((r, i) => r[i] !== y[i]);
    expect({ y9, y5, row: c?.row, nines: c?.nines, term: c?.terminating, none, d9: differs(y9), d5: differs(y5) }).toEqual({
      y9: [4, 9, 9, 9, 9, 9, 9, 9],
      y5: [4, 5, 5, 5, 5, 5, 5, 5],
      row: 0,
      nines: '0.4999…',
      term: '0.5',
      none: null,
      d9: true,
      d5: true,
    });
  });

  it('y differs from row n in digit n for every preset and both rules', () => {
    let bad = 0;
    for (const id of PRESET_IDS) {
      for (const rule of ['five-four', 'nine-minus'] as const) {
        const y = buildY(PRESETS[id].rows, rule);
        PRESETS[id].rows.forEach((r, i) => {
          if (r[i] === y[i]) bad++;
        });
      }
    }
    expect(bad).toBe(0);
  });

  it('bank-free: neither rule collides', () => {
    const rows = PRESETS['bank-free'].rows;
    expect([collision(rows, buildY(rows, 'five-four')), collision(rows, buildY(rows, 'nine-minus'))]).toEqual([null, null]);
  });
});
