/**
 * MODEL SPECIFICATION
 *
 * System:        a function f >= 0 on [n0, inf), its values f(n) at the integers, the partial sums S_N = sum_{n=n0}^{N} f(n),
 *                the integrals of f by an exact antiderivative F, the tail bounds of corollary 3.4.7
 *                (Finf - F(N+1) < R_N < Finf - F(N), for a convergent decreasing f) and the difference
 *                d_N = S_N - int_{n0}^{N} f of corollary 3.4.8. Six presets: 1/x^2, 1/x, x^(-3/2), 1/(x ln^2 x), 1/(x ln x)
 *                and |sin(pi x)| (the one preset that is not decreasing).
 * Dynamics:      none; the "time" is N in [n0, 10^6].
 * Boundary:      prefix sums are cached up to 10^6 with Kahan summation; N is an integer, clamped to [n0, 10^6] (partialSum
 *                of N < n0 is 0, the empty sum).
 * Ignored:       the value of a convergent series is never computed or displayed (sum 1/n^2 = pi^2/6 is lesson 5.3; the tests
 *                use it only as an outside check). Nothing beyond N = 10^6.
 * Valid when:    every integral is a closed form; sums are exact to rounding (Kahan, error about 1e-16 per term, not growing
 *                with N).
 * Failure modes: S_N - int_{n0}^{N} f is a difference of two large numbers for the divergent presets at N = 10^6 (both near
 *                14 and the answer near 0.6 for 1/x, but 10^4-fold cancellation for |sin|): d_N is therefore the cumulative
 *                sum of the per-interval gaps f(k) - int_k^{k+1} f plus f(N), each gap built from a per-interval closed form
 *                (log1p and friends, not F(k+1) - F(k)), never S_N minus an integral. For abssin f(n) is returned as exactly
 *                0 at integers: Math.sin(pi n) is about 1e-16 there and would break "f(n) = 0".
 */

export type SeriesId = 'p2' | 'harmonic' | 'p32' | 'nlog2' | 'nlogn' | 'abssin';

export const SERIES_IDS: SeriesId[] = ['p2', 'harmonic', 'p32', 'nlog2', 'nlogn', 'abssin'];

/** Euler's constant, the limit of d_N for 1/x (infilab lemma 3.7.4) */
export const EULER_GAMMA = 0.5772156649015329;

/** the largest N the prefix sums cover */
export const N_MAX = 1_000_000;

export interface SeriesPreset {
  /** plain-text formula for chips and labels */
  label: string;
  /** the first index */
  n0: number;
  f: (x: number) => number;
  /** an exact antiderivative on [n0, inf) */
  F: (x: number) => number;
  /** the integral of f over [k, k + 1] by a per-interval closed form (no cancellation) */
  unit: (k: number) => number;
  /** lim F at infinity, when it exists */
  Finf?: number;
  decreasing: boolean;
  converges: boolean;
  /** plain-text tail bounds for N, exact (convergent presets) */
  tailText?: (N: number) => string;
}

const TWO_OVER_PI = 2 / Math.PI;
const isInt = (x: number) => Number.isInteger(x);

export const SERIES_PRESETS: Record<SeriesId, SeriesPreset> = {
  p2: {
    label: '1/x²',
    n0: 1,
    f: (x) => 1 / (x * x),
    F: (x) => -1 / x,
    unit: (k) => 1 / (k * (k + 1)),
    Finf: 0,
    decreasing: true,
    converges: true,
    tailText: (N) => `1/${N + 1} < R_N < 1/${N}`,
  },
  harmonic: {
    label: '1/x',
    n0: 1,
    f: (x) => 1 / x,
    F: (x) => Math.log(x),
    unit: (k) => Math.log1p(1 / k),
    decreasing: true,
    converges: false,
  },
  p32: {
    label: 'x^(−3/2)',
    n0: 1,
    f: (x) => x ** -1.5,
    F: (x) => -2 / Math.sqrt(x),
    unit: (k) => 2 / (Math.sqrt(k) * Math.sqrt(k + 1) * (Math.sqrt(k) + Math.sqrt(k + 1))),
    Finf: 0,
    decreasing: true,
    converges: true,
    tailText: (N) => `2/√${N + 1} < R_N < 2/√${N}`,
  },
  nlog2: {
    label: '1/(x ln²x)',
    n0: 2,
    f: (x) => 1 / (x * Math.log(x) ** 2),
    F: (x) => -1 / Math.log(x),
    unit: (k) => Math.log1p(1 / k) / (Math.log(k) * Math.log(k + 1)),
    Finf: 0,
    decreasing: true,
    converges: true,
    tailText: (N) => `1/ln ${N + 1} < R_N < 1/ln ${N}`,
  },
  nlogn: {
    label: '1/(x ln x)',
    n0: 2,
    f: (x) => 1 / (x * Math.log(x)),
    F: (x) => Math.log(Math.log(x)),
    unit: (k) => Math.log1p(Math.log1p(1 / k) / Math.log(k)),
    decreasing: true,
    converges: false,
  },
  abssin: {
    label: '|sin πx|',
    n0: 1,
    f: (x) => (isInt(x) ? 0 : Math.abs(Math.sin(Math.PI * x))),
    // F(1) = 0; each unit interval contributes 2/pi, the part of an interval t in [0, 1] contributes (1 - cos(pi t))/pi
    F: (x) => {
      const k = Math.floor(x);
      return TWO_OVER_PI * (k - 1) + (1 - Math.cos(Math.PI * (x - k))) / Math.PI;
    },
    unit: () => TWO_OVER_PI,
    decreasing: false,
    converges: false,
  },
};

// ---------------------------------------------------------------------------------------------------------------------
// prefix sums (Kahan), grown on demand up to N_MAX and cached per preset

interface Prefix {
  /** sum[i] = sum of term(n0 + j) for j <= i, i.e. S_{n0 + i} (or the gap sum) */
  sum: Float64Array;
  /** how many entries are valid */
  len: number;
  acc: number;
  comp: number;
}

const sumCache = new Map<SeriesId, Prefix>();
const gapCache = new Map<SeriesId, Prefix>();

function grow(cache: Map<SeriesId, Prefix>, id: SeriesId, upto: number, term: (k: number) => number): Float64Array {
  const p = SERIES_PRESETS[id];
  const need = Math.min(N_MAX, upto) - p.n0 + 1;
  let c = cache.get(id);
  if (!c) {
    c = { sum: new Float64Array(0), len: 0, acc: 0, comp: 0 };
    cache.set(id, c);
  }
  if (c.len >= need) return c.sum;
  // allocate generously so that a slider sweep does not reallocate at every step
  const cap = Math.min(N_MAX - p.n0 + 1, Math.max(need, c.len * 4, 1024));
  const next = new Float64Array(cap);
  next.set(c.sum.subarray(0, c.len));
  let { acc, comp } = c;
  for (let i = c.len; i < cap; i++) {
    const y = term(p.n0 + i) - comp;
    const t = acc + y;
    comp = t - acc - y;
    acc = t;
    next[i] = acc;
  }
  c.sum = next;
  c.len = cap;
  c.acc = acc;
  c.comp = comp;
  return next;
}

const clampN = (p: SeriesPreset, N: number) => Math.max(p.n0 - 1, Math.min(N_MAX, Math.floor(N)));

/** S_N = sum_{n=n0}^{N} f(n); 0 for N < n0 */
export function partialSum(id: SeriesId, N: number): number {
  const p = SERIES_PRESETS[id];
  const n = clampN(p, N);
  if (n < p.n0) return 0;
  return grow(sumCache, id, n, p.f)[n - p.n0];
}

/** the integral of f over [u, v]: F(v) - F(u) */
export function integral(id: SeriesId, u: number, v: number): number {
  const p = SERIES_PRESETS[id];
  return p.F(v) - p.F(u);
}

export interface Sandwich {
  /** int_{n0}^{N+1} f */
  lower: number;
  /** S_N */
  S: number;
  /** f(n0) + int_{n0}^{N} f */
  upper: number;
}

/** 3.4.6 (a): int_{n0}^{N+1} f <= S_N <= f(n0) + int_{n0}^{N} f, for a decreasing f */
export function sandwich(id: SeriesId, N: number): Sandwich {
  const p = SERIES_PRESETS[id];
  const n = Math.max(p.n0, clampN(p, N));
  return { lower: integral(id, p.n0, n + 1), S: partialSum(id, n), upper: p.f(p.n0) + integral(id, p.n0, n) };
}

/** 3.4.7: [Finf - F(N+1), Finf - F(N)] bounds R_N = sum_{n>N} f(n); convergent presets only (else null) */
export function tailBounds(id: SeriesId, N: number): [number, number] | null {
  const p = SERIES_PRESETS[id];
  if (p.Finf === undefined) return null;
  const n = Math.max(p.n0, clampN(p, N));
  return [p.Finf - p.F(n + 1), p.Finf - p.F(n)];
}

/** d_N = S_N - int_{n0}^{N} f, as the cumulative sum of the gaps f(k) - int_k^{k+1} f (k < N) plus f(N) */
export function gapD(id: SeriesId, N: number): number {
  const p = SERIES_PRESETS[id];
  const n = Math.max(p.n0, clampN(p, N));
  const gaps = grow(gapCache, id, n, (k) => p.f(k) - p.unit(k));
  const before = n > p.n0 ? gaps[n - 1 - p.n0] : 0;
  return before + p.f(n);
}

/** the least N in [lo, hi] with pred(N), or -1 */
export function leastN(pred: (N: number) => boolean, lo: number, hi: number): number {
  for (let n = lo; n <= hi; n++) if (pred(n)) return n;
  return -1;
}
