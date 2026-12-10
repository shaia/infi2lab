/** Chapter 6's power-series figure (src/math/powerseries.ts), filed by accuracy category. */

import { describe, expect, it } from 'vitest';
import { N_MAX, PRESETS, PS_IDS, compareBound, firstN, partial, partialDeriv, ratio, reference, root, tail, termAbsLog, type PsId } from '~/math/powerseries';

/** least N in [1, max] with pred(N), -1 if none */
const least = (pred: (N: number) => boolean, max = N_MAX) => firstN(pred, max) ?? -1;

describe('exact identities: the sums f against long partial sums', () => {
  it('every closed-form f equals S_400 inside |x - x0| <= 0.9 R (the geometric remainder at 0.9 is below 1e-17)', () => {
    let worst = 0;
    let worstId = '';
    for (const id of PS_IDS) {
      const p = PRESETS[id];
      if (!p.f || !Number.isFinite(p.R)) continue;
      for (const k of [-0.9, -0.5, -0.1, 0, 0.3, 0.7, 0.9]) {
        const x = p.x0 + k * p.R;
        const err = Math.abs(p.f(x) - partial(p, 400, x)) / Math.max(1, Math.abs(p.f(x)));
        if (err > worst) {
          worst = err;
          worstId = id;
        }
      }
    }
    expect(worst, worstId).toBeLessThan(1e-9);
  });

  it('exp is the sum of inv-fact on [-8, 8]', () => {
    const p = PRESETS['inv-fact'];
    let worst = 0;
    for (const x of [-8, -3, 0, 1, 5, 8]) worst = Math.max(worst, Math.abs(p.f!(x) - partial(p, 120, x)) / Math.exp(Math.abs(x)));
    // the error is measured against the largest term e^|x|: for x = -8 the sum itself is 3e-4 and the terms cancel
    expect(worst).toBeLessThan(1e-14);
  });

  it('the derived sums 1/(1+x) and 1/(1+x^2) equal the termwise derivative sums', () => {
    let worst = 0;
    for (const id of ['log', 'arctan', 'geom'] as PsId[]) {
      const p = PRESETS[id];
      for (const x of [-0.8, -0.3, 0.2, 0.8]) worst = Math.max(worst, Math.abs(p.fd!(x) - partialDeriv(p, 400, x)));
    }
    expect(worst).toBeLessThan(1e-9);
  });

  it('pm: the closed form equals the series at 0.5 and 0.9, and is odd', () => {
    const p = PRESETS.pm;
    for (const x of [0.5, 0.9]) {
      expect(Math.abs(p.f!(x) - partial(p, 400, x))).toBeLessThan(1e-12);
      expect(p.f!(-x)).toBe(-p.f!(x));
    }
    expect(p.f!(0)).toBe(0);
    expect(p.f!(1)).toBeCloseTo(Math.PI / (2 * Math.SQRT2), 14);
  });

  it('the M-tail closed forms equal long finite sums (log, arctan, geom) and the closed form -ln(1-r) - sum_{n<=N} r^n/n', () => {
    let worst = 0;
    for (const [N, r] of [[1, 0.3], [5, 0.5], [29, 0.9], [10, 0.7], [40, 0.6]] as [number, number][]) {
      let s = 0;
      for (let n = 1; n <= N; n++) s += r ** n / n;
      const closed = -Math.log(1 - r) - s;
      worst = Math.max(worst, Math.abs(PRESETS.log.mTail!(N, r) - closed));
      let direct = 0;
      for (let n = N + 1; n < 5000; n++) direct += r ** n / n;
      worst = Math.max(worst, Math.abs(PRESETS.log.mTail!(N, r) - direct));
      let a = 0;
      for (let n = 1; n <= N; n += 2) a += r ** n / n;
      worst = Math.max(worst, Math.abs(PRESETS.arctan.mTail!(N, r) - (0.5 * Math.log((1 + r) / (1 - r)) - a)));
      let g = 0;
      for (let n = N + 1; n < 5000; n++) g += r ** n;
      worst = Math.max(worst, Math.abs(PRESETS.geom.mTail!(N, r) - g));
      let l = 0;
      for (let n = N + 1; n < 8000; n++) l += r ** n / Math.log(n + 1);
      worst = Math.max(worst, Math.abs(PRESETS['log-coef'].mTail!(N, r) - l));
    }
    expect(worst).toBeLessThan(1e-12);
  });

  it('mTailDeriv equals the sum of the absolute terms of the derived series', () => {
    let worst = 0;
    for (const [N, r] of [[3, 0.5], [20, 0.9], [66, 0.9]] as [number, number][]) {
      let s = 0;
      for (let n = N + 1; n < 3000; n++) s += r ** (n - 1);
      worst = Math.max(worst, Math.abs(PRESETS.log.mTailDeriv!(N, r) - s) / s);
      let t = 0;
      for (let n = N + 1; n < 3000; n++) if (n % 2 === 1) t += n * (1 / n) * r ** (n - 1);
      worst = Math.max(worst, Math.abs(PRESETS.arctan.mTailDeriv!(N, r) - t) / t);
    }
    expect(worst).toBeLessThan(1e-12);
  });

  it('the M-tail bounds the sup of the tail: |f - S_N| <= mTail on [-r, r] for log, arctan', () => {
    let worst = -Infinity;
    for (const id of ['log', 'arctan'] as PsId[]) {
      const p = PRESETS[id];
      for (const [N, r] of [[5, 0.5], [20, 0.9]] as [number, number][]) {
        for (let i = -20; i <= 20; i++) worst = Math.max(worst, Math.abs(tail(p, N, (r * i) / 20)) - p.mTail!(N, r));
      }
    }
    expect(worst).toBeLessThan(1e-12);
  });

  it('log-coef: the reference sum is within 1e-12 of a much longer sum', () => {
    const p = PRESETS['log-coef'];
    let worst = 0;
    for (const x of [-0.9, -0.5, 0.5, 0.9]) worst = Math.max(worst, Math.abs(reference(p, x).value - partial(p, 3000, x)));
    expect(worst).toBeLessThan(2e-12);
    expect(reference(p, 0.5).exact).toBe(false);
    expect(reference(PRESETS.log, 0.5).exact).toBe(true);
  });
});

describe('analytic limits: radii, roots and ratios', () => {
  it('R = 1 / L for every preset', () => {
    for (const id of PS_IDS) {
      const p = PRESETS[id];
      expect(p.R === 0 ? p.L === Infinity : p.L === 0 ? p.R === Infinity : Math.abs(p.R * p.L - 1) < 1e-15, id).toBe(true);
    }
  });

  it('two-rates: the roots are 2.38709 at n = 10, 2.77423 at 50, 2.86498 at 100, below L = 3', () => {
    const p = PRESETS['two-rates'];
    expect(root(p, 10)).toBeCloseTo(2.38709, 5);
    expect(root(p, 50)).toBeCloseTo(2.77423, 5);
    expect(root(p, 100)).toBeCloseTo(2.86498, 5);
    expect(root(p, 400)).toBeLessThan(3);
  });

  it('squares: a_m = 2^k on m = k^2, else 0; the root is 2^(1/k) there and 0 in the gaps', () => {
    const p = PRESETS.squares;
    expect(p.a(64)).toBe(256);
    expect(p.a(63)).toBe(0);
    expect(root(p, 64)).toBeCloseTo(2 ** (1 / 8), 12);
    expect(root(p, 63)).toBe(0);
    expect(root(p, 400)).toBeCloseTo(2 ** (1 / 20), 12);
  });

  it('central: the ratio (n+1)^2/((2n+1)(2n+2)) is 0.261905 at n = 10 and tends to 1/4', () => {
    const p = PRESETS.central;
    expect(ratio(p, 10)).toBeCloseTo(121 / (21 * 22), 12);
    expect(ratio(p, 10)).toBeCloseTo(0.261905, 6);
    expect(Math.abs(ratio(p, 399) - 0.25)).toBeLessThan(1e-3);
    expect(p.x0).toBe(-2);
    expect(p.R).toBe(4);
    expect(p.a(2)).toBeCloseTo(4 / 24, 14);
  });

  it('coefficient values: arctan, pm, period3, alt-n1, log', () => {
    expect([1, 2, 3, 4, 5, 6, 7].map(PRESETS.arctan.a)).toEqual([1, 0, -1 / 3, 0, 1 / 5, 0, -1 / 7]);
    expect([1, 3, 5, 7, 9].map(PRESETS.pm.a)).toEqual([1, 1 / 3, -1 / 5, -1 / 7, 1 / 9]);
    expect([0, 1, 2, 3, 4, 5].map(PRESETS.period3.a)).toEqual([1, -1, 0, 1, -1, 0]);
    expect([0, 1, 2, 3].map(PRESETS['alt-n1'].a)).toEqual([1, -2, 3, -4]);
    expect([1, 2, 3].map(PRESETS.log.a)).toEqual([1, -1 / 2, 1 / 3]);
  });

  it('the roots of the non-lacunary presets tend to L: geom 1, p32 near 1, alt-n1 near 1', () => {
    expect(root(PRESETS.geom, 100)).toBe(1);
    expect(Math.abs(root(PRESETS.p32, 400) - 1)).toBeLessThan(0.03);
    expect(Math.abs(root(PRESETS['alt-n1'], 400) - 1)).toBeLessThan(0.03);
  });

  it('the declared endpoint kinds', () => {
    const e = (id: PsId) => `${PRESETS[id].ends?.left}/${PRESETS[id].ends?.right}`;
    expect(e('geom')).toBe('div/div');
    expect(e('log-coef')).toBe('cond/div');
    expect(e('alt-log')).toBe('div/cond');
    expect(e('p32')).toBe('abs/abs');
    expect(e('two-rates')).toBe('cond/div');
    expect(e('squares')).toBe('div/div');
    expect(e('central')).toBe('div/div');
    expect(PRESETS.fact.R).toBe(0);
    expect(PRESETS['inv-fact'].R).toBe(Infinity);
    expect(PRESETS['two-rates'].R).toBeCloseTo(1 / 3, 15);
  });
});

describe('thresholds: least N in the lessons', () => {
  it('6.2 log at r = 0.9: least N with mTail < 0.01 is 30 (0.011368 at 29, 0.00995501 at 30)', () => {
    const f = PRESETS.log.mTail!;
    expect(f(29, 0.9)).toBeCloseTo(0.011368, 6);
    expect(f(30, 0.9)).toBeCloseTo(0.00995501, 7);
    expect(least((N) => f(N, 0.9) < 0.01)).toBe(30);
  });

  it('6.2 log derived at r = 0.9: least N with mTailDeriv < 0.01 is 66 (0.0106112 at 65, 0.00955005 at 66)', () => {
    const f = PRESETS.log.mTailDeriv!;
    expect(f(65, 0.9)).toBeCloseTo(0.0106112, 7);
    expect(f(66, 0.9)).toBeCloseTo(0.00955005, 8);
    expect(least((N) => f(N, 0.9) < 0.01)).toBe(66);
  });

  it('6.3 log: |f(x) - ln 2| is 0.0100503 at x = 0.98 and 0.00501254 at 0.99; leibniz < 0.01 first at N = 100', () => {
    const p = PRESETS.log;
    expect(Math.abs(p.f!(0.98) - Math.LN2)).toBeCloseTo(0.0100503, 7);
    expect(Math.abs(p.f!(0.99) - Math.LN2)).toBeCloseTo(0.00501254, 8);
    expect(least((N) => p.leibniz!(N) < 0.01)).toBe(100);
  });

  it('6.3 f(0.99): alt-n1 0.252519, period3 0.336689; arctan: pi/4 - arctan 0.99 = 0.00502508', () => {
    expect(PRESETS['alt-n1'].f!(0.99)).toBeCloseTo(0.252519, 6);
    expect(PRESETS.period3.f!(0.99)).toBeCloseTo(0.336689, 6);
    expect(Math.PI / 4 - PRESETS.arctan.f!(0.99)).toBeCloseTo(0.00502508, 8);
  });

  it('6.3 endpoint values: ln 2, pi/4, -pi/4, pi/(2 sqrt 2) = 1.11072, and the limits 1/4 and 1/3 of the divergent presets', () => {
    expect(PRESETS.log.endValue!.right!.value).toBe(Math.LN2);
    expect(PRESETS.arctan.endValue!.right!.value).toBeCloseTo(Math.PI / 4, 15);
    expect(PRESETS.arctan.endValue!.left!.value).toBeCloseTo(-Math.PI / 4, 15);
    expect(PRESETS.pm.endValue!.right!.value).toBeCloseTo(1.11072, 5);
    expect(PRESETS['alt-n1'].endValue!.right).toEqual({ value: 0.25, text: 'מתבדר', converges: false });
    expect(PRESETS.period3.endValue!.right).toEqual({ value: 1 / 3, text: 'מתבדר', converges: false });
  });

  it('6.3 the partial sums at 1: log and arctan approach their endpoint within the Leibniz bound; alt-n1 and period3 oscillate', () => {
    let worst = -Infinity;
    for (const id of ['log', 'arctan'] as PsId[]) {
      const p = PRESETS[id];
      for (let N = 1; N <= 400; N += 7) worst = Math.max(worst, Math.abs(partial(p, N, 1) - p.endValue!.right!.value) - p.leibniz!(N));
    }
    expect(worst).toBeLessThan(1e-12);
    const alt = [1, 2, 3, 4, 5, 6].map((N) => partial(PRESETS['alt-n1'], N, 1));
    expect(alt).toEqual([-1, 2, -2, 3, -3, 4]);
    expect([0, 1, 2, 3, 4, 5].map((N) => partial(PRESETS.period3, N, 1))).toEqual([1, 0, 0, 1, 0, 0]);
    expect(Math.abs(partial(PRESETS.pm, 400, 1) - PRESETS.pm.endValue!.right!.value)).toBeLessThan(0.01);
  });

  it('6.1 compare: x1 = (d + R)/2 and q = d/x1 < 1; log M is a finite max', () => {
    const c = compareBound(PRESETS['log-coef'], 0.6)!;
    expect(c.x1).toBeCloseTo(0.8, 14);
    expect(c.q).toBeCloseTo(0.75, 14);
    expect(Number.isFinite(c.logM)).toBe(true);
    expect(compareBound(PRESETS['log-coef'], 1.2)).toBeNull();
    expect(compareBound(PRESETS['inv-fact'], 1)).toBeNull();
  });
});

describe('overflow: every function finite (or clipped by design) for N <= 400 in the window', () => {
  it('terms from logs are never NaN, never +Infinity; partial sums are finite inside the radius', () => {
    const bad: string[] = [];
    for (const id of PS_IDS) {
      const p = PRESETS[id];
      const [lo, hi] = p.window;
      for (const x of [lo, p.xDef, hi, p.x0]) {
        for (let n = Math.max(1, p.start); n <= N_MAX; n += 3) {
          const t = termAbsLog(p, n, x);
          if (Number.isNaN(t) || t === Infinity) bad.push(`${id} term ${n} ${x}`);
          const r = root(p, n);
          if (!Number.isFinite(r)) bad.push(`${id} root ${n}`);
        }
        const inside = Math.abs(x - p.x0) < p.R;
        if (inside && !Number.isFinite(partial(p, N_MAX, x))) bad.push(`${id} partial ${x}`);
        if (inside && Number.isNaN(partial(p, N_MAX, x))) bad.push(`${id} partial NaN ${x}`);
      }
      if (p.mTail) for (const r of [0.05, 0.5, 0.995]) for (const N of [1, 200, 400]) if (!Number.isFinite(p.mTail(N, r * p.R))) bad.push(`${id} mTail ${N} ${r}`);
    }
    expect(bad).toEqual([]);
  });

  it('fact: n! x^n at x = 5 is huge but its log is finite; the coefficient overflows by design past 170!', () => {
    const p = PRESETS.fact;
    expect(Number.isFinite(termAbsLog(p, 400, 5))).toBe(true);
    expect(p.a(171)).toBe(Infinity);
    expect(p.logAbsA(171)).toBeCloseTo(Math.log(171) + p.logAbsA(170), 12);
  });
});
