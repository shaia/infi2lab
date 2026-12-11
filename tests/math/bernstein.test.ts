import { describe, expect, it } from 'vitest';
import {
  PRESETS,
  absAtHalf,
  bernstein,
  bernsteinData,
  exactErrAtHalf,
  expClosed,
  farBound,
  farMass,
  fracText,
  fracToNumber,
  lipBound,
  pnk,
  stepAtHalf,
  supError,
  weights,
} from '~/math/bernstein';
import { relativeError } from '~/math/analysis';

const X_SAMPLE = [0, 0.01, 0.1, 0.25, 0.3, 0.5, 0.77, 0.99, 1];

describe('exact identities of the weights and the operator', () => {
  it('the weights sum to 1 for every n up to 400 at every sampled x', () => {
    let worst = 0;
    for (const n of [1, 2, 7, 50, 200, 400]) for (const x of X_SAMPLE) worst = Math.max(worst, Math.abs(weights(n, x).reduce((a, b) => a + b, 0) - 1));
    expect(worst).toBeLessThan(1e-10);
  });

  it('B_n reproduces 1, x and gives x^2 + x(1-x)/n for x^2', () => {
    let worst = 0;
    for (const n of [1, 3, 10, 50, 400])
      for (const x of X_SAMPLE) {
        worst = Math.max(worst, Math.abs(bernstein(() => 1, n, x) - 1));
        worst = Math.max(worst, Math.abs(bernstein((t) => t, n, x) - x));
        worst = Math.max(worst, Math.abs(bernstein((t) => t * t, n, x) - (x * x + (x * (1 - x)) / n)));
      }
    expect(worst).toBeLessThan(1e-10);
  });

  it('pnk matches C(4,2) (1/3)^2 (2/3)^2 = 24/81 and the endpoint values f(0), f(1)', () => {
    expect(relativeError(pnk(4, 2, 1 / 3), 24 / 81)).toBeLessThan(1e-13);
    expect(bernstein((t) => t + 5, 7, 0)).toBe(5);
    expect(bernstein((t) => t + 5, 7, 1)).toBe(6);
  });

  it('B_n e^x equals the closed form (1 + x(e^(1/n) - 1))^n', () => {
    let worst = 0;
    for (const n of [1, 2, 5, 10, 100, 400]) for (const x of X_SAMPLE) worst = Math.max(worst, relativeError(bernstein(Math.exp, n, x), expClosed(n, x)));
    expect(worst).toBeLessThan(1e-10);
  });

  it('the exact sup for square is 1/(4n), and the grid probe agrees', () => {
    let worst = 0;
    for (const n of [1, 4, 10, 100]) worst = Math.max(worst, Math.abs(bernsteinData('square', n).sup - PRESETS.square.exactSup!(n)));
    expect(worst).toBeLessThan(1e-10);
  });

  it('the test point values of B_4 sqrt(1/2) and B_4 sin(2 pi x) at 1/4 (sympy)', () => {
    expect(bernstein(Math.sqrt, 4, 0.5)).toBeCloseTo(0.669171393891065, 12);
    expect(bernstein(PRESETS.sin.f, 4, 0.25)).toBeCloseTo(0.375, 12);
    expect(bernstein(PRESETS.sin.f, 10, 0.3)).toBeCloseTo(0.632978572753406, 12);
  });
});

describe('exact rationals at x = 1/2 (BigInt, sympy)', () => {
  it('B_n |x - 1/2| at 1/2 is 1/2, 1/4, 1/4, 3/16, 3/16, 5/32, 63/512, 6435/65536, 46189/524288', () => {
    const got = [1, 2, 3, 4, 5, 6, 10, 16, 20].map((n) => fracText(absAtHalf(n)));
    expect(got).toEqual(['1/2', '1/4', '1/4', '3/16', '3/16', '5/32', '63/512', '6435/65536', '46189/524288']);
  });

  it('the least n with the error at 1/2 below 0.1 is 16, and below 0.05 is 64', () => {
    const first = (bound: number) => {
      for (let n = 1; n <= 100; n++) if (fracToNumber(absAtHalf(n)) < bound) return n;
      return -1;
    };
    expect([first(0.1), first(0.05)]).toEqual([16, 64]);
  });

  it('the exact value agrees with the float sum and with the grid sup (n = 4, 10, 20)', () => {
    let worst = 0;
    for (const n of [4, 10, 20]) {
      const exact = fracToNumber(absAtHalf(n));
      worst = Math.max(worst, relativeError(bernstein(PRESETS.abs.f, n, 0.5), exact), relativeError(bernsteinData('abs', n).sup, exact));
    }
    expect(worst).toBeLessThan(1e-10);
  });

  it('B_n 1[1/2,1](1/2) is 1/2, 3/4, 1/2, 11/16, 1/2, 21/32, 319/512, 39203/65536 and tends to 1/2 from above', () => {
    const got = [1, 2, 3, 4, 5, 6, 10, 16].map((n) => fracText(stepAtHalf(n)));
    expect(got).toEqual(['1/2', '3/4', '1/2', '11/16', '1/2', '21/32', '319/512', '39203/65536']);
    expect(fracToNumber(stepAtHalf(100))).toBeCloseTo(0.5397946186935894, 12);
    expect(fracToNumber(stepAtHalf(64))).toBeCloseTo(0.5496733768739834, 12);
  });

  it('exact errors at 1/2: abs = the value, square = 1/(4n), step = 1 - the value', () => {
    expect(fracText(exactErrAtHalf('abs', 4)!)).toBe('3/16');
    expect(fracText(exactErrAtHalf('square', 4)!)).toBe('1/16');
    expect(fracText(exactErrAtHalf('step', 4)!)).toBe('5/16');
    expect(exactErrAtHalf('exp', 4)).toBeNull();
  });
});

describe('failure mode: no expansion in floating point', () => {
  it('n = 50 and n = 400 stay accurate: the sup error of |x - 1/2| is the exact value at 1/2, far below 1438', () => {
    const e50 = bernsteinData('abs', 50).sup;
    expect(relativeError(e50, fracToNumber(absAtHalf(50)))).toBeLessThan(1e-10);
    expect(e50).toBeLessThan(0.09);
    expect(relativeError(bernsteinData('abs', 400).sup, 0.0199346509818964638883674812873)).toBeLessThan(1e-10);
  });
});

describe('convergence evidence (numerical probes, the lesson proves the theorem)', () => {
  it('abs and the other Lipschitz presets stay under L/(2 sqrt n) on the grid (n = 4, 20, 100)', () => {
    let worst = -Infinity;
    for (const id of ['abs', 'square', 'exp', 'sin'] as const) {
      const L = PRESETS[id].lipschitz!;
      for (const n of [4, 20, 100]) worst = Math.max(worst, bernsteinData(id, n).sup - lipBound(L, n));
    }
    expect(worst).toBeLessThan(0);
  });

  it('the grid sup of e^x is 0.2119, 0.1080, 0.0436, 0.0219 at n = 1, 2, 5, 10 (mpmath)', () => {
    const got = [1, 2, 5, 10].map((n) => bernsteinData('exp', n).sup);
    const want = [0.211866827701737, 0.108048579428652, 0.0436008165578101, 0.0218524615301064];
    expect(Math.max(...got.map((g, i) => relativeError(g, want[i])))).toBeLessThan(1e-4);
  });

  it('sqrt (not Lipschitz) converges but is far above the Lipschitz rate, and the step does not converge uniformly', () => {
    const sq = bernsteinData('sqrt', 100).sup;
    expect(sq).toBeGreaterThan(0.02);
    const step = [10, 100, 400].map((n) => supError('step', n).value);
    expect(Math.min(...step)).toBeGreaterThan(0.4);
    expect(supError('step', 400).exact).toBe(false);
    expect(supError('square', 4)).toEqual({ value: 1 / 16, exact: true, at: 0.5 });
  });
});

describe('the weight panel: far mass and the Chebyshev bound', () => {
  it('n = 10, x = 1/2, delta = 0.15: far mass 0.34375 (sympy) is below x(1-x)/(n delta^2) = 1.1111', () => {
    expect(farMass(10, 0.5, 0.15)).toBeCloseTo(0.34375, 12);
    expect(farBound(10, 0.5, 0.15)).toBeCloseTo(1.1111111111, 9);
  });

  it('the bound x(1-x)/(n delta^2) dominates the far mass on a sample and falls below 0.05 at n = 400, delta = 0.15 (0.0278 exact mass-bound)', () => {
    let worst = -Infinity;
    for (const n of [5, 20, 100, 400]) for (const x of [0.1, 0.5, 0.9]) for (const d of [0.05, 0.15, 0.4]) worst = Math.max(worst, farMass(n, x, d) - farBound(n, x, d));
    expect(worst).toBeLessThanOrEqual(1e-12);
    expect(farBound(400, 0.5, 0.15)).toBeCloseTo(0.0277777777778, 12);
  });
});

describe('sqrtabs: sqrt|x - 1/2|, not Lipschitz, B_n f(1/2) a float probe (mpmath)', () => {
  it('B_n f(1/2) is 0.2379, 0.1730, 0.1292 at n = 30, 120, 400, and there is no exact rational', () => {
    const f = PRESETS.sqrtabs.f;
    const got = [30, 120, 400].map((n) => bernstein(f, n, 0.5));
    expect(got[0]).toBeCloseTo(0.2379, 3);
    expect(got[1]).toBeCloseTo(0.173, 3);
    expect(got[2]).toBeCloseTo(0.1292, 3);
    expect(PRESETS.sqrtabs.exactAtHalf).toBeUndefined();
    expect(PRESETS.sqrtabs.lipschitz).toBeUndefined();
    expect(exactErrAtHalf('sqrtabs', 30)).toBeNull();
  });

  it('the sup error is attained at 1/2 and reported with its location', () => {
    const s = supError('sqrtabs', 120);
    expect(s.exact).toBe(false);
    expect(s.at).toBe(0.5);
    expect(s.value).toBeCloseTo(0.173, 3);
  });
});

describe('lip-under: L/(2 sqrt n) <= 0.1 for |x - 1/2| (L = 1) first holds at n = 25', () => {
  it('least n is 25, and the true sup error there is far below the bound', () => {
    let first = -1;
    for (let n = 1; n <= 100 && first < 0; n++) if (lipBound(PRESETS.abs.lipschitz!, n) <= 0.1 + 1e-12) first = n;
    expect(first).toBe(25);
    expect(bernsteinData('abs', 25).sup).toBeLessThan(0.1);
  });
});
