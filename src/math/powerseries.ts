/**
 * MODEL SPECIFICATION
 *
 * System:        a power series sum a_n (x - x0)^n given by its coefficients a_n (exact, per preset) with centre x0, its radius R
 *                (exact, from the lesson's theorem for that preset, never estimated), the roots |a_n|^(1/n) and their lim sup
 *                L = 1/R, the terms |a_n (x - x0)^n| at a probe point x, the partial sums S_N, the sum f where a closed form
 *                exists, the tail r_N = f - S_N, the M-tail sum_{n>N} |a_n| r^n on [x0 - r, x0 + r], and at an endpoint the
 *                numerical series sum a_n R^n (its value when known in closed form, or "מתבדר").
 * Dynamics:      none; the "time" is N.
 * Boundary:      N in [1, 400]; r in (0, R) for finite R; x anywhere in the preset's window.
 * Ignored:       R, uniform convergence and endpoint behaviour are never inferred from the window; they are data of the preset,
 *                each proved in the lesson that uses it.
 * Valid when:    closed forms are used for f and for M-tails where they exist; otherwise a finite sum with a rigorous tail
 *                bound (log-coef: for n > K, 1/ln(n + 1) <= 1/ln(K + 2), so the remainder after K terms is at most
 *                r^(K+1) / ((1 - r) ln(K + 2)); the sum runs until that is below 1e-16 of the sum so far), labelled
 *                "בדיקה מספרית" by the figure. The M-tails of log and arctan are such finite sums as well (the closed form
 *                -ln(1 - r) - sum_{n<=N} r^n/n loses all digits to cancellation once the tail is below 1e-16).
 * Failure modes: |a_n x^n| overflows for n! x^n, n^n x^n and 2^n x^(n^2): the terms are computed from logs (ln|a_n| + n ln|x|) and
 *                plotted on a log axis, clipped with an arrow; |a_n|^(1/n) for a_n = 0 (gaps) is 0 and drawn hollow;
 *                ln(1 + x) and 1/(1 + x)^2 near x = -1 (the figure clips); the partial sums of alt-n1 at x = 1 are integers
 *                growing in size (the figure clips).
 */

export type PsId =
  | 'geom'
  | 'log-coef'
  | 'alt-log'
  | 'p32'
  | 'fact'
  | 'inv-fact'
  | 'two-rates'
  | 'squares'
  | 'central'
  | 'log'
  | 'arctan'
  | 'alt-n1'
  | 'pm'
  | 'period3';

export const PS_IDS: PsId[] = ['geom', 'log-coef', 'alt-log', 'p32', 'fact', 'inv-fact', 'two-rates', 'squares', 'central', 'log', 'arctan', 'alt-n1', 'pm', 'period3'];

/** the figure's range of N */
export const N_MAX = 400;

export type EndKind = 'abs' | 'cond' | 'div';

export interface EndValue {
  /** the sum of the numerical series at that endpoint when it converges; otherwise the limit of f there */
  value: number;
  /** plain text: 'ln 2', 'π/4', 'π/(2√2)', or 'מתבדר' */
  text: string;
  /** the numerical series converges at the endpoint */
  converges: boolean;
}

export interface PsPreset {
  id: PsId;
  /** plain-text formula, no Hebrew */
  label: string;
  x0: number;
  /** radius of convergence (exact, from the lesson's theorem); 0 or Infinity allowed */
  R: number;
  /** lim sup |a_n|^(1/n) = 1/R */
  L: number;
  Rtext: string;
  Ltext: string;
  /** exact coefficient of (x - x0)^n; 0 in gaps */
  a: (n: number) => number;
  /** ln|a_n| (-Infinity in gaps); finite where a(n) overflows */
  logAbsA: (n: number) => number;
  /** the sign of a_n (0 in gaps) */
  sign: (n: number) => number;
  /** first index with a term */
  start: number;
  /** the real-line window of the radius mode */
  window: [number, number];
  /** the default probe point of the radius mode */
  xDef: number;
  ends?: { left: EndKind; right: EndKind };
  /** closed-form sum on (x0 - R, x0 + R) */
  f?: (x: number) => number;
  /** closed-form sum of the termwise derivative */
  fd?: (x: number) => number;
  endValue?: { left?: EndValue; right?: EndValue };
  /** sum_{n>N} |a_n| r^n, exact (finite sum with a rigorous tail bound) */
  mTail?: (N: number, r: number) => number;
  /** sum_{n>N} |n a_n| r^(n-1) */
  mTailDeriv?: (N: number, r: number) => number;
  /** a uniform bound on [0, R] for |f - S_N| where the lesson proves one (Leibniz) */
  leibniz?: (N: number) => number;
}

// ----- tables

const LNF: number[] = [0];
for (let k = 1; k <= 2 * N_MAX + 2; k++) LNF.push(LNF[k - 1] + Math.log(k));
const FACT: number[] = [1];
for (let k = 1; k <= 170; k++) FACT.push(FACT[k - 1] * k);
const factorial = (n: number) => (n <= 170 ? FACT[n] : Infinity);
const lnFact = (n: number) => LNF[n];

const isSquare = (m: number) => m >= 1 && Number.isInteger(Math.sqrt(m));
const sqrtInt = (m: number) => Math.round(Math.sqrt(m));
const EPS_K = (k: number) => (k % 4 < 2 ? 1 : -1);
/** the largest k with 2k + 1 <= N (arctan, pm), -1 when N < 1 */
const lastK = (N: number) => Math.floor((N - 1) / 2);

/**
 * sum_{n>N} g(n) r^n for g >= 0 with g(m) <= max(g(n), g(n + 1)) for every m > n + 1 (1/n, 1/ln(n + 1), and 1/n on odd n only);
 * the remainder after n is at most max(g(n), g(n + 1)) r^(n+1) / (1 - r), and the sum stops when that is below 1e-16 of it.
 */
function tailSum(N: number, r: number, g: (n: number) => number): number {
  if (!(r > 0)) return 0;
  if (r >= 1) return Infinity;
  let sum = 0;
  let p = r ** (N + 1);
  for (let n = N + 1; n < N + 400000; n++) {
    sum += g(n) * p;
    p *= r;
    // the remainder after n is at most g(n) r^(n+1) / (1 - r) = g(n) p / (1 - r)
    if (Math.max(g(n), g(n + 1)) * p < 1e-16 * (1 - r) * sum) break;
    if (p === 0) break;
  }
  return sum;
}

// ----- presets

const pm = (x: number): number => {
  if (x === 0) return 0;
  if (x < 0) return -pm(-x);
  return Math.atan((x * x - 1) / (Math.SQRT2 * x)) / Math.SQRT2 + Math.PI / (2 * Math.SQRT2);
};

const evenZero = (n: number) => n % 2 === 0;

export const PRESETS: Record<PsId, PsPreset> = {
  geom: {
    id: 'geom',
    label: 'Σ x^n',
    x0: 0,
    R: 1,
    L: 1,
    Rtext: '1',
    Ltext: '1',
    a: () => 1,
    logAbsA: () => 0,
    sign: () => 1,
    start: 0,
    window: [-2, 2],
    xDef: 0.5,
    ends: { left: 'div', right: 'div' },
    f: (x) => 1 / (1 - x),
    fd: (x) => 1 / (1 - x) ** 2,
    mTail: (N, r) => r ** (N + 1) / (1 - r),
  },
  'log-coef': {
    id: 'log-coef',
    label: 'Σ x^n / ln(n+1)',
    x0: 0,
    R: 1,
    L: 1,
    Rtext: '1',
    Ltext: '1',
    a: (n) => 1 / Math.log(n + 1),
    logAbsA: (n) => -Math.log(Math.log(n + 1)),
    sign: () => 1,
    start: 1,
    window: [-2, 2],
    xDef: 0.5,
    ends: { left: 'cond', right: 'div' },
    mTail: (N, r) => tailSum(N, r, (n) => 1 / Math.log(n + 1)),
  },
  'alt-log': {
    id: 'alt-log',
    label: 'Σ (−1)^n x^n / ln(n+1)',
    x0: 0,
    R: 1,
    L: 1,
    Rtext: '1',
    Ltext: '1',
    a: (n) => (n % 2 === 0 ? 1 : -1) / Math.log(n + 1),
    logAbsA: (n) => -Math.log(Math.log(n + 1)),
    sign: (n) => (n % 2 === 0 ? 1 : -1),
    start: 1,
    window: [-2, 2],
    xDef: 0.5,
    ends: { left: 'div', right: 'cond' },
  },
  p32: {
    id: 'p32',
    label: 'Σ x^n / n^(3/2)',
    x0: 0,
    R: 1,
    L: 1,
    Rtext: '1',
    Ltext: '1',
    a: (n) => n ** -1.5,
    logAbsA: (n) => -1.5 * Math.log(n),
    sign: () => 1,
    start: 1,
    window: [-2, 2],
    xDef: 0.5,
    ends: { left: 'abs', right: 'abs' },
  },
  fact: {
    id: 'fact',
    label: 'Σ n! x^n',
    x0: 0,
    R: 0,
    L: Infinity,
    Rtext: '0',
    Ltext: '∞',
    a: (n) => factorial(n),
    logAbsA: (n) => lnFact(n),
    sign: () => 1,
    start: 0,
    window: [-1, 1],
    xDef: 0.3,
  },
  'inv-fact': {
    id: 'inv-fact',
    label: 'Σ x^n / n!',
    x0: 0,
    R: Infinity,
    L: 0,
    Rtext: '∞',
    Ltext: '0',
    a: (n) => 1 / factorial(n),
    logAbsA: (n) => -lnFact(n),
    sign: () => 1,
    start: 0,
    window: [-8, 8],
    xDef: 3,
    f: Math.exp,
  },
  'two-rates': {
    id: 'two-rates',
    label: 'Σ (2^n + 3^n) x^n / n',
    x0: 0,
    R: 1 / 3,
    L: 3,
    Rtext: '1/3',
    Ltext: '3',
    a: (n) => (2 ** n + 3 ** n) / n,
    logAbsA: (n) => n * Math.log(3) + Math.log1p((2 / 3) ** n) - Math.log(n),
    sign: () => 1,
    start: 1,
    window: [-0.7, 0.7],
    xDef: 0.15,
    ends: { left: 'cond', right: 'div' },
    f: (x) => -Math.log(1 - 2 * x) - Math.log(1 - 3 * x),
  },
  squares: {
    id: 'squares',
    label: 'Σ 2^k x^(k²)',
    x0: 0,
    R: 1,
    L: 1,
    Rtext: '1',
    Ltext: '1',
    a: (m) => (isSquare(m) ? 2 ** sqrtInt(m) : 0),
    logAbsA: (m) => (isSquare(m) ? sqrtInt(m) * Math.LN2 : -Infinity),
    sign: (m) => (isSquare(m) ? 1 : 0),
    start: 1,
    window: [-2, 2],
    xDef: 0.5,
    ends: { left: 'div', right: 'div' },
  },
  central: {
    id: 'central',
    label: 'Σ (n!)² / (2n)! · (x+2)^n',
    x0: -2,
    R: 4,
    L: 0.25,
    Rtext: '4',
    Ltext: '1/4',
    a: (n) => Math.exp(2 * lnFact(n) - lnFact(2 * n)),
    logAbsA: (n) => 2 * lnFact(n) - lnFact(2 * n),
    sign: () => 1,
    start: 1,
    window: [-8, 4],
    xDef: 0,
    ends: { left: 'div', right: 'div' },
  },
  log: {
    id: 'log',
    label: 'Σ (−1)^(n+1) x^n / n',
    x0: 0,
    R: 1,
    L: 1,
    Rtext: '1',
    Ltext: '1',
    a: (n) => (n % 2 === 1 ? 1 : -1) / n,
    logAbsA: (n) => -Math.log(n),
    sign: (n) => (n % 2 === 1 ? 1 : -1),
    start: 1,
    window: [-2, 2],
    xDef: 0.5,
    ends: { left: 'div', right: 'cond' },
    f: Math.log1p,
    fd: (x) => 1 / (1 + x),
    endValue: { right: { value: Math.LN2, text: 'ln 2', converges: true } },
    mTail: (N, r) => tailSum(N, r, (n) => 1 / n),
    mTailDeriv: (N, r) => r ** N / (1 - r),
    leibniz: (N) => 1 / (N + 1),
  },
  arctan: {
    id: 'arctan',
    label: 'Σ (−1)^k x^(2k+1) / (2k+1)',
    x0: 0,
    R: 1,
    L: 1,
    Rtext: '1',
    Ltext: '1',
    a: (n) => (evenZero(n) ? 0 : ((n - 1) / 2) % 2 === 0 ? 1 / n : -1 / n),
    logAbsA: (n) => (evenZero(n) ? -Infinity : -Math.log(n)),
    sign: (n) => (evenZero(n) ? 0 : ((n - 1) / 2) % 2 === 0 ? 1 : -1),
    start: 1,
    window: [-2, 2],
    xDef: 0.5,
    ends: { left: 'cond', right: 'cond' },
    f: Math.atan,
    fd: (x) => 1 / (1 + x * x),
    endValue: { right: { value: Math.PI / 4, text: 'π/4', converges: true }, left: { value: -Math.PI / 4, text: '−π/4', converges: true } },
    mTail: (N, r) => tailSum(N, r, (n) => (evenZero(n) ? 0 : 1 / n)),
    mTailDeriv: (N, r) => r ** (2 * lastK(N) + 2) / (1 - r * r),
    leibniz: (N) => 1 / (2 * lastK(N) + 3),
  },
  'alt-n1': {
    id: 'alt-n1',
    label: 'Σ (−1)^n (n+1) x^n',
    x0: 0,
    R: 1,
    L: 1,
    Rtext: '1',
    Ltext: '1',
    a: (n) => (n % 2 === 0 ? n + 1 : -(n + 1)),
    logAbsA: (n) => Math.log(n + 1),
    sign: (n) => (n % 2 === 0 ? 1 : -1),
    start: 0,
    window: [-2, 2],
    xDef: 0.5,
    ends: { left: 'div', right: 'div' },
    f: (x) => 1 / (1 + x) ** 2,
    endValue: { right: { value: 0.25, text: 'מתבדר', converges: false } },
  },
  pm: {
    id: 'pm',
    label: 'Σ ε_k x^(2k+1) / (2k+1)',
    x0: 0,
    R: 1,
    L: 1,
    Rtext: '1',
    Ltext: '1',
    a: (n) => (evenZero(n) ? 0 : EPS_K((n - 1) / 2) / n),
    logAbsA: (n) => (evenZero(n) ? -Infinity : -Math.log(n)),
    sign: (n) => (evenZero(n) ? 0 : EPS_K((n - 1) / 2)),
    start: 1,
    window: [-2, 2],
    xDef: 0.5,
    ends: { left: 'cond', right: 'cond' },
    f: pm,
    endValue: {
      right: { value: Math.PI / (2 * Math.SQRT2), text: 'π/(2√2)', converges: true },
      left: { value: -Math.PI / (2 * Math.SQRT2), text: '−π/(2√2)', converges: true },
    },
  },
  period3: {
    id: 'period3',
    label: 'Σ c_n x^n, c = 1, −1, 0, …',
    x0: 0,
    R: 1,
    L: 1,
    Rtext: '1',
    Ltext: '1',
    a: (n) => [1, -1, 0][n % 3],
    logAbsA: (n) => (n % 3 === 2 ? -Infinity : 0),
    sign: (n) => [1, -1, 0][n % 3],
    start: 0,
    window: [-2, 2],
    xDef: 0.5,
    ends: { left: 'div', right: 'div' },
    f: (x) => 1 / (1 + x + x * x),
    endValue: { right: { value: 1 / 3, text: 'מתבדר', converges: false } },
  },
};

export const isPsId = (v: unknown): v is PsId => typeof v === 'string' && (PS_IDS as string[]).includes(v);

// ----- helpers

/** |a_n|^(1/n), n >= 1 (0 in a gap) */
export function root(p: PsPreset, n: number): number {
  return Math.exp(p.logAbsA(n) / n);
}

/** |a_{n+1} / a_n| (0 when a_{n+1} = 0, Infinity when a_n = 0) */
export function ratio(p: PsPreset, n: number): number {
  return Math.exp(p.logAbsA(n + 1) - p.logAbsA(n));
}

/** ln|a_n (x - x0)^n|, -Infinity for a zero term */
export function termAbsLog(p: PsPreset, n: number, x: number): number {
  if (n === 0) return p.logAbsA(0);
  const t = Math.abs(x - p.x0);
  if (t === 0) return -Infinity;
  const la = p.logAbsA(n);
  return la === -Infinity ? -Infinity : la + n * Math.log(t);
}

/** the term a_n (x - x0)^n, from the coefficient and the power when finite, else from the logs */
export function term(p: PsPreset, n: number, x: number): number {
  const t = x - p.x0;
  const sg = p.sign(n);
  if (sg === 0) return 0;
  if (n === 0) return sg * Math.exp(p.logAbsA(0));
  if (t === 0) return 0;
  const v = p.a(n) * t ** n;
  if (Number.isFinite(v)) return v;
  return sg * (t < 0 && n % 2 === 1 ? -1 : 1) * Math.exp(termAbsLog(p, n, x));
}

/** S_N(x) = sum_{n=start}^{N} a_n (x - x0)^n */
export function partial(p: PsPreset, N: number, x: number): number {
  let s = 0;
  for (let n = p.start; n <= N; n++) s += term(p, n, x);
  return s;
}

/** the termwise derivative's partial sum sum_{n=max(1,start)}^{N} n a_n (x - x0)^(n-1) */
export function partialDeriv(p: PsPreset, N: number, x: number): number {
  let s = 0;
  const t = x - p.x0;
  for (let n = Math.max(1, p.start); n <= N; n++) {
    const sg = p.sign(n);
    if (sg === 0) continue;
    s += n * p.a(n) * (n === 1 ? 1 : t ** (n - 1));
  }
  return s;
}

/** f(x) - S_N(x) where f exists, NaN where it does not */
export function tail(p: PsPreset, N: number, x: number): number {
  return p.f ? p.f(x) - partial(p, N, x) : NaN;
}

/** f'(x) - S'_N(x) where the derived series has a closed form */
export function tailDeriv(p: PsPreset, N: number, x: number): number {
  return p.fd ? p.fd(x) - partialDeriv(p, N, x) : NaN;
}

/**
 * The sum at x for the uniform mode: the closed form f where there is one, else (log-coef) a finite sum with the rigorous
 * remainder t^(K+1)/((1 - t) ln(K + 2)) < 1e-12 (t = |x - x0|/R < 1). Labelled "בדיקה מספרית" by the figure.
 */
export function reference(p: PsPreset, x: number): { value: number; exact: boolean } {
  if (p.f) return { value: p.f(x), exact: true };
  const t = Math.abs(x - p.x0) / p.R;
  if (t === 0) return { value: partial(p, p.start, x), exact: false };
  const K = Math.min(40000, Math.max(p.start, Math.ceil(Math.log(1e-12 * (1 - t)) / Math.log(t))));
  return { value: partial(p, K, x), exact: false };
}

/** the least N in [1, max] with pred(N), or null */
export function firstN(pred: (N: number) => boolean, max: number = N_MAX): number | null {
  for (let N = 1; N <= max; N++) if (pred(N)) return N;
  return null;
}

/** the tail-bound geometric comparison of lesson 6.1.2: x1 = (d + R)/2, q = d/x1, M = max_{n<=400} |a_n x1^n| (a finite max: a probe) */
export function compareBound(p: PsPreset, d: number): { x1: number; q: number; logM: number } | null {
  if (!(p.R > 0) || !Number.isFinite(p.R) || !(d > 0) || !(d < p.R)) return null;
  const x1 = (d + p.R) / 2;
  let logM = -Infinity;
  for (let n = p.start; n <= N_MAX; n++) logM = Math.max(logM, termAbsLog(p, n, p.x0 + x1));
  return { x1, q: d / x1, logM };
}

/** the endpoint (x0 + side R) of a preset with finite positive R, as the numerical series' partial sum S_N(end) */
export const endpointOf = (p: PsPreset, side: 'left' | 'right') => p.x0 + (side === 'right' ? p.R : -p.R);
