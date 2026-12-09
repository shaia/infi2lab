/** Chapter 5's series-sum figure (src/math/seriessums.ts), filed by accuracy category. */

import { describe, expect, it } from 'vitest';
import {
  DIR_PRESETS,
  N_MAX,
  TAIL_PRESETS,
  block,
  envelope,
  G,
  maxG,
  S,
  tailBound,
  uniformBound,
  type DirId,
  type TailId,
} from '~/math/seriessums';

const grid = (lo: number, hi: number, m: number) => Array.from({ length: m + 1 }, (_, i) => lo + ((hi - lo) * i) / m);

/** the first N in [from, to] where pred holds (and -1 if none) */
function least(pred: (N: number) => boolean, from: number, to: number): number {
  for (let N = from; N <= to; N++) if (pred(N)) return N;
  return -1;
}

/** the finite sum of the terms n = start .. N */
const finiteSum = (id: TailId, N: number, x: number) => {
  const p = TAIL_PRESETS[id];
  let s = 0;
  for (let n = p.start; n <= N; n++) s += p.term(n, x);
  return s;
};

/** the direct (trigonometric, not recurrent) finite sum of a_k g_k over k = from .. to */
const directSum = (id: DirId, from: number, to: number, x: number) => {
  const p = DIR_PRESETS[id];
  let s = 0;
  for (let k = from; k <= to; k++) s += p.a(k) * (p.kind === 'sin' ? Math.sin(k * x) : Math.cos(k * x));
  return s;
};

describe('exact identities: the sum S against a long partial sum with a rigorous tail bound', () => {
  // N0 terms; the tail is bounded without using S or R: cos3 by sum 3^-n, xexp by the integral, alt by the next term, geom by a geometric sum
  const N0 = 2000;
  it('cos3: |S - S_2000| <= 3^-2000/2, so the closed form agrees to machine precision on [-pi, pi]', () => {
    const p = TAIL_PRESETS.cos3;
    let worst = 0;
    for (const x of grid(-Math.PI, Math.PI, 40)) worst = Math.max(worst, Math.abs(p.S!(x) - finiteSum('cos3', N0, x)));
    expect(worst).toBeLessThan(1e-14);
  });
  it('xexp at x >= 0.05: |S - S_2000| <= e^(-Nx) (integral bound)', () => {
    const p = TAIL_PRESETS.xexp;
    let worst = 0;
    for (const x of grid(0.05, 4, 60)) worst = Math.max(worst, Math.abs(p.S!(x) - finiteSum('xexp', N0, x)) - Math.exp(-N0 * x));
    expect(worst).toBeLessThan(1e-13);
    expect(p.S!(0)).toBe(0);
  });
  it('alt-xexp: |S - S_2000| <= the next term (Leibniz)', () => {
    const p = TAIL_PRESETS['alt-xexp'];
    let worst = 0;
    for (const x of grid(0, 4, 80)) worst = Math.max(worst, Math.abs(p.S!(x) - finiteSum('alt-xexp', N0, x)) - x * Math.exp(-(N0 + 1) * x));
    expect(worst).toBeLessThan(1e-13);
  });
  it('geom on [-0.95, 0.95]: |S - S_2000| <= 0.95^2001/0.05', () => {
    const p = TAIL_PRESETS.geom;
    let worst = 0;
    for (const x of grid(-0.95, 0.95, 80)) worst = Math.max(worst, Math.abs(p.S!(x) - finiteSum('geom', N0, x)));
    expect(worst).toBeLessThan(1e-13);
  });
});

describe('exact identities: R_N = S - S_N and the partial sums', () => {
  it('R_N and partial(N, x) agree with S minus the finite sum, for every preset, at N in {1, 2, 7, 30} (geom also N = 0)', () => {
    let worst = 0;
    for (const id of ['cos3', 'xexp', 'alt-xexp', 'geom'] as TailId[]) {
      const p = TAIL_PRESETS[id];
      const D = p.domain(id === 'xexp' ? 0.05 : undefined);
      for (const N of id === 'geom' ? [0, 1, 2, 7, 30] : [1, 2, 7, 30]) {
        for (const x of grid(D.lo, D.hi, 24)) {
          if (id === 'xexp' && x === 0) continue;
          const fin = finiteSum(id, N, x);
          worst = Math.max(worst, Math.abs(p.R(N, x) - (p.S!(x) - fin)), Math.abs(p.partial(N, x) - fin));
        }
      }
    }
    expect(worst).toBeLessThan(1e-12);
  });
  it('xexp: R_N(0) = 0 and S_N(0) = 0; geom: R_N for the derivative equals S\' - S_N\'', () => {
    expect(TAIL_PRESETS.xexp.R(5, 0)).toBe(0);
    expect(TAIL_PRESETS.xexp.partial(5, 0)).toBe(0);
    const d = TAIL_PRESETS.geom.deriv!;
    let worst = 0;
    for (const N of [0, 1, 5, 20, 100]) {
      for (const x of grid(-0.9, 0.9, 36)) {
        let sN = 0;
        for (let n = 0; n <= N; n++) sN += d.term(n, x);
        worst = Math.max(worst, Math.abs(d.R(N, x) - (d.S(x) - sN)) / Math.max(1, Math.abs(d.S(x))));
      }
    }
    expect(worst).toBeLessThan(1e-11);
  });
});

describe('exact identities: sup |R_N| closed forms against a fine grid', () => {
  it('cos3, xexp (a > 0) and geom: the grid maximum never exceeds the closed form and is within 1e-6 of it (relative)', () => {
    let over = 0;
    let under = 0;
    const cases: [TailId, number | undefined][] = [
      ['cos3', undefined],
      ['xexp', 0.1],
      ['xexp', 0.5],
      ['xexp', 1],
      ['geom', 0.5],
      ['geom', 0.9],
    ];
    for (const [id, a] of cases) {
      const p = TAIL_PRESETS[id];
      const D = p.domain(a);
      for (const N of id === 'geom' ? [0, 3, 40, 300] : [1, 2, 5, 20, 100]) {
        const sup = p.supR(N, a);
        let best = 0;
        for (const x of grid(D.lo, D.hi, 20000)) best = Math.max(best, Math.abs(p.R(N, x)));
        over = Math.max(over, best / sup.value - 1);
        under = Math.max(under, 1 - best / sup.value);
        expect(sup.attained).toBe(true);
      }
    }
    expect(over).toBeLessThan(1e-12);
    expect(under).toBeLessThan(1e-6);
  });
  it('xexp at a = 0: the supremum 1 is never attained, and the grid value stays below 1 and within 1e-3 of it', () => {
    const p = TAIL_PRESETS.xexp;
    let maxBest = 0;
    let minBest = 1;
    for (const N of [1, 5, 20, 100, 500]) {
      const sup = p.supR(N, 0);
      expect(sup.value).toBe(1);
      expect(sup.attained).toBe(false);
      expect(sup.at).toBeNull();
      expect(sup.near).toBe(0);
      let best = 0;
      for (let e = -8; e <= 0.6; e += 0.05) best = Math.max(best, p.R(N, 10 ** e));
      for (const x of grid(0.001, 4, 4000)) best = Math.max(best, p.R(N, x));
      maxBest = Math.max(maxBest, best);
      minBest = Math.min(minBest, best);
    }
    expect(maxBest).toBeLessThan(1);
    expect(minBest).toBeGreaterThan(1 - 1e-3);
  });
  it('alt-xexp: the bisection supremum agrees with a fine grid (relative 1e-6, N <= 100) and is below the Leibniz bound', () => {
    const p = TAIL_PRESETS['alt-xexp'];
    let worst = 0;
    let leib = Infinity;
    for (const N of [1, 2, 5, 20, 36, 100]) {
      const sup = p.supR(N);
      expect(sup.exact).toBe(false);
      let best = 0;
      for (const x of grid(0, 4, 200000)) best = Math.max(best, Math.abs(p.R(N, x)));
      worst = Math.max(worst, Math.abs(best - sup.value) / sup.value);
      leib = Math.min(leib, p.leibniz!(N) - sup.value);
    }
    expect(worst).toBeLessThan(1e-6);
    expect(leib).toBeGreaterThan(0);
  });
  it('M_n and the M-tail: xexp and geom against brute-force suprema and a long finite sum of the M_n', () => {
    let worstM = 0;
    let worstTail = 0;
    const px = TAIL_PRESETS.xexp;
    for (const a of [0.05, 0.1, 0.35, 0.5, 1]) {
      const D = px.domain(a);
      for (const n of [1, 2, 3, 10, 40]) {
        let best = 0;
        for (const x of grid(D.lo, D.hi, 40000)) best = Math.max(best, px.term(n, x));
        worstM = Math.max(worstM, Math.abs(best - px.M!(n, a)) / px.M!(n, a));
      }
      for (const N of [1, 5, 30]) {
        let s = 0;
        for (let n = N + 1; n <= 4000; n++) s += px.M!(n, a);
        worstTail = Math.max(worstTail, Math.abs(s - px.mTail!(N, a)) / px.mTail!(N, a));
      }
    }
    const pg = TAIL_PRESETS.geom;
    for (const a of [0.5, 0.9]) {
      for (const N of [0, 4, 50]) {
        let s = 0;
        for (let n = N + 1; n <= 3000; n++) s += pg.M!(n, a);
        worstTail = Math.max(worstTail, Math.abs(s - pg.mTail!(N, a)) / pg.mTail!(N, a));
      }
    }
    for (const N of [1, 4, 30]) {
      let s = 0;
      for (let n = N + 1; n <= 3000; n++) s += TAIL_PRESETS.cos3.M!(n);
      worstTail = Math.max(worstTail, Math.abs(s - TAIL_PRESETS.cos3.mTail!(N)) / TAIL_PRESETS.cos3.mTail!(N));
    }
    expect(worstM).toBeLessThan(1e-6);
    expect(worstTail).toBeLessThan(1e-12);
    expect(TAIL_PRESETS.xexp.mTail!(5, 0)).toBe(Infinity);
    expect(TAIL_PRESETS['alt-xexp'].mTail!(5)).toBe(Infinity);
  });
  it('the derivative series of geom: n a^(n-1) sums to supR\' and the closed form is the maximum of |R\'_N| on [-a, a]', () => {
    const d = TAIL_PRESETS.geom.deriv!;
    let worst = 0;
    let over = 0;
    for (const a of [0.5, 0.9]) {
      for (const N of [0, 3, 20, 100]) {
        let s = 0;
        for (let n = N + 1; n <= 3000; n++) s += n * a ** (n - 1);
        worst = Math.max(worst, Math.abs(s - d.mTail(N, a)) / d.mTail(N, a));
        expect(d.supR(N, a)).toBe(d.mTail(N, a));
        let best = 0;
        for (const x of grid(-a, a, 4000)) best = Math.max(best, Math.abs(d.R(N, x)));
        over = Math.max(over, best / d.supR(N, a) - 1);
      }
    }
    expect(worst).toBeLessThan(1e-11);
    expect(over).toBeLessThan(1e-12);
  });
});

describe('exact identities: the Dirichlet kernels', () => {
  it('G closed forms against the finite sums of g_k (absolute 1e-9, x away from 2 pi Z)', () => {
    let worst = 0;
    for (const kind of ['sin', 'cos'] as const) {
      for (const N of [1, 2, 10, 100, 1000]) {
        for (const x of grid(0.02, TWO_PI - 0.02, 400)) {
          let s = 0;
          for (let k = 1; k <= N; k++) s += kind === 'sin' ? Math.sin(k * x) : Math.cos(k * x);
          worst = Math.max(worst, Math.abs(G(kind, N, x) - s));
        }
      }
    }
    expect(worst).toBeLessThan(1e-9);
  });
  it('G at 2 pi Z: 0 for sin and N for cos; |G| stays under the envelope; the uniform bound is the envelope at delta', () => {
    expect(G('sin', 17, 0)).toBe(0);
    expect(G('cos', 17, 0)).toBe(17);
    expect(G('cos', 17, TWO_PI)).toBeCloseTo(17, 6);
    let over = -Infinity;
    for (const kind of ['sin', 'cos'] as const) {
      for (const N of [1, 5, 50, 300]) {
        for (const x of grid(0.01, TWO_PI - 0.01, 600)) over = Math.max(over, Math.abs(G(kind, N, x)) - envelope(x) - 1e-12);
      }
    }
    expect(over).toBeLessThanOrEqual(0);
    expect(uniformBound(Math.PI / 3)).toBeCloseTo(2, 12);
    expect(uniformBound(Math.PI / 2)).toBeCloseTo(Math.SQRT2, 12);
    expect(envelope(Math.PI / 3)).toBeCloseTo(2, 12);
  });
  it('S and the block (rotation recurrence) against the direct trigonometric finite sums (absolute 1e-9)', () => {
    let worst = 0;
    for (const id of ['sin-sqrt', 'cos-log'] as DirId[]) {
      for (const N of [1, 2, 10, 100, 1000]) {
        for (const x of [0.0007, 0.01, 0.3, 1, Math.PI, 4.5, 6.2]) {
          worst = Math.max(worst, Math.abs(S(id, N, x) - directSum(id, 1, N, x)), Math.abs(block(id, N, x) - directSum(id, N + 1, 2 * N, x)));
        }
      }
    }
    expect(worst).toBeLessThan(1e-9);
  });
  it('maxG is the probe of max |G_N| on [delta, 2 pi - delta] and never exceeds 1/sin(delta/2)', () => {
    let over = -Infinity;
    for (const kind of ['sin', 'cos'] as const) {
      for (const delta of [0.05, Math.PI / 6, Math.PI / 3, Math.PI / 2]) {
        for (const N of [1, 4, 25, 200]) over = Math.max(over, maxG(kind, N, delta) - uniformBound(delta));
      }
    }
    expect(over).toBeLessThanOrEqual(1e-12);
    // N = 1, sin: |sin x| on [pi/3, 5pi/3] has maximum 1
    expect(maxG('sin', 1, Math.PI / 3)).toBeCloseTo(1, 9);
  });
});

describe('analytic limits and thresholds', () => {
  it('cos3: supR = 3^-N/2 at x = 0 (0.0555556 at N = 2, 0.00205761 at 5, 0.000685871 at 6); least N with supR < 0.001 is 6', () => {
    const p = TAIL_PRESETS.cos3;
    expect(p.supR(2).value).toBeCloseTo(0.0555556, 6);
    expect(p.supR(5).value).toBeCloseTo(0.00205761, 8);
    expect(p.supR(6).value).toBeCloseTo(0.000685871, 9);
    expect(p.supR(6).at).toBe(0);
    expect(p.mTail!(6)).toBe(p.supR(6).value);
    expect(least((N) => p.supR(N).value < 0.001, 1, N_MAX)).toBe(6);
  });
  it('xexp: R_5(0.2) = 0.332317; least N with supR < 0.01 is 46 / 23 / 9 at a = 0.1 / 0.2 / 0.5 (0.0105628 at 45, 0.00955762 at 46)', () => {
    const p = TAIL_PRESETS.xexp;
    expect(p.R(5, 0.2)).toBeCloseTo(0.332317, 6);
    expect(p.supR(5, 0.2).value).toBeCloseTo(0.332317, 6);
    expect(p.supR(45, 0.1).value).toBeCloseTo(0.0105628, 7);
    expect(p.supR(46, 0.1).value).toBeCloseTo(0.00955762, 8);
    const found = [0.1, 0.2, 0.5].map((a) => least((N) => p.supR(N, a).value < 0.01, 1, N_MAX));
    expect(found).toEqual([46, 23, 9]);
    expect(p.supR(1000, 0).value).toBe(1);
  });
  it('xexp M_n: 1/(en) while 1/n >= a, else a e^(-na); the M-test does not apply at a = 0', () => {
    const p = TAIL_PRESETS.xexp;
    expect(p.M!(2, 0.5)).toBeCloseTo(1 / (2 * Math.E), 12);
    expect(p.M!(3, 0.5)).toBeCloseTo(0.5 * Math.exp(-1.5), 12);
    expect(p.mTail!(5, 0)).toBe(Infinity);
    expect(Number.isFinite(p.mTail!(5, 0.05))).toBe(true);
  });
  it('alt-xexp: the Leibniz bound is 1/(e(N+1)) (0.0102189 at N = 35, 0.00994269 at 36), least N below 0.01 is 36; the tail of the absolute series has supremum 1', () => {
    const p = TAIL_PRESETS['alt-xexp'];
    expect(p.leibniz!(35)).toBeCloseTo(0.0102189, 7);
    expect(p.leibniz!(36)).toBeCloseTo(0.00994269, 8);
    expect(least((N) => p.leibniz!(N) < 0.01, 1, N_MAX)).toBe(36);
    expect(p.absSup).toBe(1);
    expect(p.absTail!(5, 0.2)).toBeCloseTo(0.332317, 6);
    expect(p.R(4, 1)).toBeGreaterThan(0);
    expect(p.R(5, 1)).toBeLessThan(0);
  });
  it('geom: supR = a^(N+1)/(1-a); least N with supR < 0.01 at a = 0.9 is 65 (0.0106112 at 64, 0.00955005 at 65)', () => {
    const p = TAIL_PRESETS.geom;
    expect(p.supR(64, 0.9).value).toBeCloseTo(0.0106112, 7);
    expect(p.supR(65, 0.9).value).toBeCloseTo(0.00955005, 8);
    expect(least((N) => p.supR(N, 0.9).value < 0.01, 0, 300)).toBe(65);
    expect(p.mTail!(65, 0.9)).toBe(p.supR(65, 0.9).value);
  });
  it('geom derivative: least N with supR\' < 0.1 is 88 at a = 0.9 (0.101361 at 87, 0.0921652 at 88) and 8 at a = 0.5 (0.140625 at 7, 0.078125 at 8)', () => {
    const d = TAIL_PRESETS.geom.deriv!;
    expect(d.supR(87, 0.9)).toBeCloseTo(0.101361, 6);
    expect(d.supR(88, 0.9)).toBeCloseTo(0.0921652, 7);
    expect(d.supR(7, 0.5)).toBeCloseTo(0.140625, 9);
    expect(d.supR(8, 0.5)).toBeCloseTo(0.078125, 9);
    expect(least((N) => d.supR(N, 0.9) < 0.1, 0, 300)).toBe(88);
    expect(least((N) => d.supR(N, 0.5) < 0.1, 0, 300)).toBe(8);
  });
  it('sin-sqrt tailBound at delta = pi/3: 0.25 at N = 255 (to rounding), 0.249513 at 256; least N with tailBound < 0.25 is 256', () => {
    // sin(pi/6) is 0.49999999999999994 in floating point, so N = 255 gives 0.25 + 6e-17: the figure compares with a relative margin
    const t = (N: number) => tailBound('sin-sqrt', N, Math.PI / 3);
    expect(t(255)).toBeCloseTo(0.25, 12);
    expect(t(256)).toBeCloseTo(0.249513, 6);
    expect(least((N) => t(N) < 0.25 * (1 - 1e-12), 1, N_MAX)).toBe(256);
  });
  it('blocks: 2.33468 / 5.22265 / 7.38604 at N = 10 / 50 / 100 for sin-sqrt (bounds 1.58114 / 3.53553 / 5), 2.47642 / 8.12223 for cos-log (bounds 1.64229 / 5.41698)', () => {
    const s = DIR_PRESETS['sin-sqrt'];
    const c = DIR_PRESETS['cos-log'];
    expect(block('sin-sqrt', 10, s.blockX(10))).toBeCloseTo(2.33468, 5);
    expect(block('sin-sqrt', 50, s.blockX(50))).toBeCloseTo(5.22265, 5);
    expect(block('sin-sqrt', 100, s.blockX(100))).toBeCloseTo(7.38604, 5);
    expect(s.blockBound(10)).toBeCloseTo(1.58114, 5);
    expect(s.blockBound(50)).toBeCloseTo(3.53553, 5);
    expect(s.blockBound(100)).toBe(5);
    expect(block('cos-log', 10, c.blockX(10))).toBeCloseTo(2.47642, 5);
    expect(block('cos-log', 50, c.blockX(50))).toBeCloseTo(8.12223, 5);
    expect(c.blockBound(10)).toBeCloseTo(1.64229, 5);
    expect(c.blockBound(50)).toBeCloseTo(5.41698, 5);
  });
  it('the block at x_N is at least the lesson\'s lower bound for every N <= 1000 (the minimum ratio, asserted once)', () => {
    const minRatio = (id: DirId) => {
      const p = DIR_PRESETS[id];
      let m = Infinity;
      for (let N = 1; N <= N_MAX; N++) m = Math.min(m, block(id, N, p.blockX(N)) / p.blockBound(N));
      return m;
    };
    // cos-log at N = 1 meets its bound with equality (1/(2 ln 3)), so the margin is the rounding
    expect(Math.min(minRatio('sin-sqrt'), minRatio('cos-log'))).toBeGreaterThanOrEqual(1 - 1e-12);
  });
});

describe('overflow: every function is finite for N <= 1000 and x in the window', () => {
  it('tail presets: term, partial, R, supR, M, mTail, leibniz, absTail are finite (derivative of geom: N <= 300)', () => {
    let bad = 0;
    const check = (v: number, allowInf = false) => {
      if (!Number.isFinite(v) && !(allowInf && v === Infinity)) bad++;
    };
    for (const id of ['cos3', 'xexp', 'alt-xexp', 'geom'] as TailId[]) {
      const p = TAIL_PRESETS[id];
      for (const a of p.param ? [p.param.min, p.param.def, p.param.max] : [undefined]) {
        const D = p.domain(a);
        for (const N of [p.nMin, 1, 10, 300, p.nMax]) {
          for (const x of grid(D.lo, D.hi, 40)) {
            check(p.term(N, x));
            check(p.partial(N, x));
            check(p.R(N, x));
            if (p.absTail) check(p.absTail(N, x));
            if (p.deriv) {
              check(p.deriv.term(N, x));
              check(p.deriv.R(N, x));
            }
          }
          check(p.supR(N, a).value);
          if (p.M) check(p.M(Math.max(N, 1), a));
          if (p.mTail) check(p.mTail(N, a), true);
          if (p.leibniz) check(p.leibniz(N));
          if (p.deriv) {
            check(p.deriv.supR(N, a));
            check(p.deriv.mTail(N, a));
          }
        }
      }
    }
    expect(bad).toBe(0);
  });
  it('Dirichlet mode: G, S, block, tailBound are finite at N = 1000 (also at x = 0 and 2 pi)', () => {
    let bad = 0;
    for (const id of ['sin-sqrt', 'cos-log'] as DirId[]) {
      const p = DIR_PRESETS[id];
      for (const N of [1, 500, 1000]) {
        for (const x of [0, 1e-9, 0.001, 1, Math.PI, 6.28, TWO_PI]) {
          for (const v of [G(p.kind, N, x), S(id, N, x), block(id, N, x)]) if (!Number.isFinite(v)) bad++;
        }
        if (!Number.isFinite(tailBound(id, N, 0.05))) bad++;
        if (!Number.isFinite(maxG(p.kind, N, 0.05))) bad++;
      }
    }
    expect(bad).toBe(0);
  });
});

const TWO_PI = 2 * Math.PI;
