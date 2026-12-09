/**
 * MODEL SPECIFICATION
 *
 * System:        a series of real functions sum f_n on a domain D, its partial sums S_N, its sum S where a closed form exists,
 *                the tail R_N = S - S_N, the M-test bounds M_n = sup_D |f_n| and the M-tail sum_{n>N} M_n. Four tail presets:
 *                cos(nx)/3^n, x e^(-nx), (-1)^(n+1) x e^(-nx) and x^n (with its termwise derivative). For the Dirichlet mode:
 *                the partial sums G_N of sum g_k (g_k = sin kx or cos kx), their pointwise envelope 1/|sin(x/2)|, the uniform
 *                bound 1/sin(delta/2) on [delta, 2 pi - delta], the series S_N(x) = sum_{k<=N} a_k g_k(x) for a_k = 1/sqrt(k)
 *                (sin) and a_k = 1/ln(k + 1) (cos), and the Cauchy block B_N(x) = sum_{k=N+1}^{2N} a_k g_k(x).
 * Dynamics:      none; the "time" is N.
 * Boundary:      N in [1, 1000] (tail preset geom: N in [0, 300]); a and delta in the preset's range.
 * Ignored:       uniform convergence is never inferred from the window. sup |R_N| is a closed form per preset where one exists
 *                (each is derived in the lesson); the alternating preset's supremum is the root of a strictly monotone equation
 *                found by bisection to 1e-15 and is labelled "בדיקה מספרית"; the largest |G_N| on [delta, 2 pi - delta] is a grid
 *                probe, also labelled.
 * Valid when:    every S, R_N, G_N, B_N shown is a closed form or a finite sum, evaluated stably.
 * Failure modes: x e^(-Nx)/(e^x - 1) at x -> 0 (computed with expm1; the value at x = 0 is 0 by definition and the limit 1 is
 *                returned as a hollow limit point); 1/(1 - x) and its derivative near x = a <= 0.95 (fine); sin(x/2) near 0 and
 *                2 pi (G is returned by its limit value there and the envelope is clipped by the figure at the panel edge);
 *                G_N for large N needs at least 8 samples per period of sin(Nx): dirSamples(N) gives them, capped at 8000;
 *                the finite sums of the Dirichlet mode rotate (cos kx, sin kx) through the angle x instead of calling sin and cos per
 *                term (error about k times the machine epsilon, below 1e-11 for k <= 2000); 3^(-N) underflows to 0 for N > 677, which is exact
 *                to the displayed precision.
 */

import { distText } from './uniformband';

export type TailId = 'cos3' | 'xexp' | 'alt-xexp' | 'geom';
export type DirId = 'sin-sqrt' | 'cos-log';

export const TAIL_IDS: TailId[] = ['cos3', 'xexp', 'alt-xexp', 'geom'];
export const DIR_IDS: DirId[] = ['sin-sqrt', 'cos-log'];

/** the figure's range of N */
export const N_MAX = 1000;

export interface Domain {
  lo: number;
  hi: number;
  loOpen: boolean;
  hiOpen: boolean;
}

export interface TailParam {
  key: 'a';
  min: number;
  max: number;
  step: number;
  def: number;
  /** the domain in plain text, e.g. "[0.2, 4]" */
  text: (a: number) => string;
}

export interface SupR {
  value: number;
  /** plain text: a number or an exact constant */
  text: string;
  /** the supremum is a maximum */
  attained: boolean;
  /** the point it is attained at (null when not attained) */
  at: number | null;
  /** when not attained: the end it is approached at */
  near: number | null;
  /** a closed form (true) or a numerical root / grid probe (false) */
  exact: boolean;
}

export interface LimitPoint {
  x: number;
  /** one-sided limits of the sum that are not its value (drawn hollow) */
  hollow: number[];
  /** the value of S at x (drawn filled) */
  filled: number;
}

export interface TailDeriv {
  /** n x^(n-1) */
  term: (n: number, x: number) => number;
  S: (x: number) => number;
  R: (N: number, x: number) => number;
  supR: (N: number, a?: number) => number;
  mTail: (N: number, a?: number) => number;
}

export interface TailPreset {
  /** plain-text formula, Hebrew-free */
  label: string;
  /** default window [x0, x1, y0, y1] of the top panel */
  window: [number, number, number, number];
  /** the window at the parameter a (the same as `window` when there is no parameter) */
  windowAt: (a?: number) => [number, number, number, number];
  domain: (a?: number) => Domain;
  param?: TailParam;
  /** the first index of the series */
  start: 0 | 1;
  nMin: number;
  nMax: number;
  term: (n: number, x: number) => number;
  /** the sum, where a closed form exists; null otherwise */
  S: ((x: number) => number) | null;
  /** the partial sum S_N by a closed form or a finite sum, N >= start - 1 */
  partial: (N: number, x: number) => number;
  limitPoints?: (a?: number) => LimitPoint[];
  /** the exact tail R_N = S - S_N */
  R: (N: number, x: number) => number;
  supR: (N: number, a?: number) => SupR;
  /** exact sup over D of |f_n| */
  M?: (n: number, a?: number) => number;
  /** exact sum_{n>N} M_n, or Infinity */
  mTail?: (N: number, a?: number) => number;
  /** the alternating-series bound |R_N| <= |f_{N+1}| sup */
  leibniz?: (N: number) => number;
  /** the tail of sum |f_n| */
  absTail?: (N: number, x: number) => number;
  /** sup of absTail (the same for every N) */
  absSup?: number;
  deriv?: TailDeriv;
}

const fmt = (v: number) => String(Number(v.toFixed(6)));
const MINUS = '−';
const neg = (s: string) => s.replace('-', MINUS);

/** a read of the parameter: rounded to its step grid, the default if missing */
const roundA = (a: number | undefined, def: number, step: number) =>
  a === undefined || !Number.isFinite(a) ? def : Math.round(Math.round(a / step) * step * 1e6) / 1e6;

/** 3^(-N) */
const pow3 = (N: number) => Math.exp(-N * Math.log(3));

/** x^N for integer N >= 0 and any real x (exact sign handling) */
const ipow = (x: number, N: number) => (N === 0 ? 1 : x === 0 ? 0 : Math.pow(x, N));

// ----- cos(nx)/3^n

const cos3S = (x: number) => (3 * Math.cos(x) - 1) / (10 - 6 * Math.cos(x));
/** R_N = Re(z^(N+1)/(1 - z)), z = e^(ix)/3 */
const cos3R = (N: number, x: number) => (9 * pow3(N + 1) * (Math.cos((N + 1) * x) - Math.cos(N * x) / 3)) / (10 - 6 * Math.cos(x));

// ----- x e^(-nx)

const xexpS = (x: number) => (x <= 0 ? 0 : x / Math.expm1(x));
const xexpR = (N: number, x: number) => (x <= 0 ? 0 : (x * Math.exp(-N * x)) / Math.expm1(x));
/** x e^(-x) + ... + x e^(-Nx) = x (1 - e^(-Nx))/(e^x - 1) */
const xexpPartial = (N: number, x: number) => (x <= 0 ? 0 : (-x * Math.expm1(-N * x)) / Math.expm1(x));

/** sum_{n>N} M_n for f_n = x e^(-nx) on [a, 4], a in (0, 1] */
function xexpMTail(N: number, a: number): number {
  if (a <= 0) return Infinity;
  const n0 = Math.floor(1 / a + 1e-9);
  let s = 0;
  for (let n = N + 1; n <= n0; n++) s += 1 / (Math.E * n);
  const m = Math.max(N, n0);
  return s + (a * Math.exp(-m * a)) / Math.expm1(a);
}

// ----- (-1)^(n+1) x e^(-nx)

const altS = (x: number) => x / (Math.exp(x) + 1);
const altSign = (N: number) => (N % 2 === 0 ? 1 : -1);
const altR = (N: number, x: number) => (altSign(N) * x * Math.exp(-N * x)) / (Math.exp(x) + 1);
const altPartial = (N: number, x: number) => (x * (1 - altSign(N) * Math.exp(-N * x))) / (Math.exp(x) + 1);

/** sup over [0, 4] of x e^(-Nx)/(e^x + 1): the unique root of 1/x - N - 1 + 1/(e^x + 1), by bisection */
function altSup(N: number): { value: number; at: number } {
  const h = (x: number) => 1 / x - N - 1 + 1 / (Math.exp(x) + 1);
  let lo = 1e-12;
  let hi = 4;
  for (let i = 0; i < 80; i++) {
    const mid = (lo + hi) / 2;
    if (h(mid) > 0) lo = mid;
    else hi = mid;
  }
  const at = (lo + hi) / 2;
  return { value: (at * Math.exp(-N * at)) / (Math.exp(at) + 1), at };
}

// ----- x^n

const geomS = (x: number) => 1 / (1 - x);
const geomR = (N: number, x: number) => ipow(x, N + 1) / (1 - x);
const geomPartial = (N: number, x: number) => (1 - ipow(x, N + 1)) / (1 - x);
const geomDR = (N: number, x: number) => ((N + 1) * ipow(x, N) * (1 - x) + ipow(x, N + 1)) / ((1 - x) * (1 - x));

export const TAIL_PRESETS: Record<TailId, TailPreset> = {
  cos3: {
    label: 'cos(nx)/3ⁿ',
    window: [-3.5, 3.5, -0.5, 0.7],
    windowAt: () => [-3.5, 3.5, -0.5, 0.7],
    domain: () => ({ lo: -Math.PI, hi: Math.PI, loOpen: false, hiOpen: false }),
    start: 1,
    nMin: 1,
    nMax: N_MAX,
    term: (n, x) => Math.cos(n * x) * pow3(n),
    S: cos3S,
    partial: (N, x) => cos3S(x) - cos3R(N, x),
    R: cos3R,
    supR: (N) => {
      const v = pow3(N) / 2;
      return { value: v, text: distText(v), attained: true, at: 0, near: null, exact: true };
    },
    M: (n) => pow3(n),
    mTail: (N) => pow3(N) / 2,
  },
  xexp: {
    label: 'x·e^(−nx)',
    window: [-0.2, 4.2, -0.15, 1.25],
    windowAt: () => [-0.2, 4.2, -0.15, 1.25],
    domain: (a) => ({ lo: roundA(a, 0, 0.05), hi: 4, loOpen: false, hiOpen: false }),
    param: { key: 'a', min: 0, max: 1, step: 0.05, def: 0, text: (a) => `[${fmt(roundA(a, 0, 0.05))}, 4]` },
    start: 1,
    nMin: 1,
    nMax: N_MAX,
    term: (n, x) => x * Math.exp(-n * x),
    S: xexpS,
    partial: xexpPartial,
    limitPoints: (a) => (roundA(a, 0, 0.05) <= 0 ? [{ x: 0, hollow: [1], filled: 0 }] : []),
    R: xexpR,
    supR: (N, a) => {
      const aa = roundA(a, 0, 0.05);
      if (aa <= 0) return { value: 1, text: '1', attained: false, at: null, near: 0, exact: true };
      const v = xexpR(N, aa);
      return { value: v, text: distText(v), attained: true, at: aa, near: null, exact: true };
    },
    M: (n, a) => {
      const aa = roundA(a, 0, 0.05);
      return 1 / n >= aa ? 1 / (Math.E * n) : aa * Math.exp(-n * aa);
    },
    mTail: (N, a) => xexpMTail(N, roundA(a, 0, 0.05)),
  },
  'alt-xexp': {
    label: '(−1)ⁿ⁺¹·x·e^(−nx)',
    window: [-0.2, 4.2, -0.06, 0.42],
    windowAt: () => [-0.2, 4.2, -0.06, 0.42],
    domain: () => ({ lo: 0, hi: 4, loOpen: false, hiOpen: false }),
    start: 1,
    nMin: 1,
    nMax: N_MAX,
    term: (n, x) => (n % 2 === 0 ? -1 : 1) * x * Math.exp(-n * x),
    S: altS,
    partial: altPartial,
    R: altR,
    supR: (N) => {
      const { value, at } = altSup(N);
      return { value, text: distText(value), attained: true, at, near: null, exact: false };
    },
    M: (n) => 1 / (Math.E * n),
    mTail: () => Infinity,
    leibniz: (N) => 1 / (Math.E * (N + 1)),
    absTail: xexpR,
    absSup: 1,
  },
  geom: {
    label: 'xⁿ',
    window: [-1.05, 1.05, -0.2, 2.4],
    windowAt: (a) => {
      const aa = roundA(a, 0.9, 0.01);
      const top = Math.max(2.2, 1.15 / (1 - aa));
      return [-1.05, 1.05, -0.08 * top, top];
    },
    domain: (a) => {
      const aa = roundA(a, 0.9, 0.01);
      return { lo: -aa, hi: aa, loOpen: false, hiOpen: false };
    },
    param: { key: 'a', min: 0.5, max: 0.95, step: 0.01, def: 0.9, text: (a) => `[${neg(`-${fmt(roundA(a, 0.9, 0.01))}`)}, ${fmt(roundA(a, 0.9, 0.01))}]` },
    start: 0,
    nMin: 0,
    nMax: 300,
    term: (n, x) => ipow(x, n),
    S: geomS,
    partial: geomPartial,
    R: geomR,
    supR: (N, a) => {
      const aa = roundA(a, 0.9, 0.01);
      const v = ipow(aa, N + 1) / (1 - aa);
      return { value: v, text: distText(v), attained: true, at: aa, near: null, exact: true };
    },
    M: (n, a) => ipow(roundA(a, 0.9, 0.01), n),
    mTail: (N, a) => {
      const aa = roundA(a, 0.9, 0.01);
      return ipow(aa, N + 1) / (1 - aa);
    },
    deriv: {
      term: (n, x) => (n === 0 ? 0 : n * ipow(x, n - 1)),
      S: (x) => 1 / ((1 - x) * (1 - x)),
      R: geomDR,
      supR: (N, a) => geomDR(N, roundA(a, 0.9, 0.01)),
      mTail: (N, a) => geomDR(N, roundA(a, 0.9, 0.01)),
    },
  },
};

/** the allowed range of N for a preset */
export const nRange = (id: TailId): [number, number] => [TAIL_PRESETS[id].nMin, TAIL_PRESETS[id].nMax];

// ===================================================================================================================
// Dirichlet mode

export interface DirPreset {
  /** plain-text formula, Hebrew-free */
  label: string;
  kind: 'sin' | 'cos';
  /** the coefficient a_k, k >= 1 (decreasing to 0) */
  a: (k: number) => number;
  /** the block point x_N where B_N is large */
  blockX: (N: number) => number;
  /** the lesson's lower bound B_N(x_N) >= blockBound(N) */
  blockBound: (N: number) => number;
  /** text of x_N, e.g. "π/(4N)" */
  blockXText: string;
  blockBoundText: string;
}

export const DIR_PRESETS: Record<DirId, DirPreset> = {
  'sin-sqrt': {
    label: 'Σ sin(kx)/√k',
    kind: 'sin',
    a: (k) => 1 / Math.sqrt(k),
    blockX: (N) => Math.PI / (4 * N),
    blockBound: (N) => Math.sqrt(N) / 2,
    blockXText: 'π/(4N)',
    blockBoundText: '√N/2',
  },
  'cos-log': {
    label: 'Σ cos(kx)/ln(k+1)',
    kind: 'cos',
    a: (k) => 1 / Math.log(k + 1),
    blockX: (N) => Math.PI / (6 * N),
    blockBound: (N) => N / (2 * Math.log(2 * N + 1)),
    blockXText: 'π/(6N)',
    blockBoundText: 'N/(2 ln(2N+1))',
  },
};

const TWO_PI = 2 * Math.PI;
/** a_k for k = 0 .. 2 N_MAX + 1 per preset */
const A_TABLE: Partial<Record<DirId, Float64Array>> = {};
function aTable(id: DirId): Float64Array {
  let t = A_TABLE[id];
  if (!t) {
    t = new Float64Array(2 * N_MAX + 2);
    for (let k = 1; k < t.length; k++) t[k] = DIR_PRESETS[id].a(k);
    A_TABLE[id] = t;
  }
  return t;
}

/** the partial sum G_N(x) = sum_{k=1}^{N} g_k(x) by its closed form */
export function G(kind: 'sin' | 'cos', N: number, x: number): number {
  const s = Math.sin(x / 2);
  if (Math.abs(s) < 1e-12) return kind === 'sin' ? 0 : N;
  return kind === 'sin' ? (Math.sin((N * x) / 2) * Math.sin(((N + 1) * x) / 2)) / s : (Math.sin((N + 0.5) * x) - s) / (2 * s);
}

/** sum_{k=from}^{to} a_k g_k(x) by rotating (cos kx, sin kx) through the angle x (an empty sum is 0) */
function trigSum(id: DirId, from: number, to: number, x: number): number {
  if (to < from) return 0;
  const useSin = DIR_PRESETS[id].kind === 'sin';
  const a = aTable(id);
  const cx = Math.cos(x);
  const sx = Math.sin(x);
  let c = Math.cos(from * x);
  let s = Math.sin(from * x);
  let sum = a[from] * (useSin ? s : c);
  for (let k = from + 1; k <= to; k++) {
    const c2 = c * cx - s * sx;
    s = s * cx + c * sx;
    c = c2;
    sum += a[k] * (useSin ? s : c);
  }
  return sum;
}

/** S_N(x) = sum_{k=1}^{N} a_k g_k(x), a finite sum */
export const S = (id: DirId, N: number, x: number): number => trigSum(id, 1, N, x);

/** the Cauchy block B_N(x) = sum_{k=N+1}^{2N} a_k g_k(x), a finite sum */
export const block = (id: DirId, N: number, x: number): number => trigSum(id, N + 1, 2 * N, x);

/** the pointwise envelope 1/|sin(x/2)| of |G_N| */
export const envelope = (x: number): number => 1 / Math.abs(Math.sin(x / 2));

/** the uniform bound on [delta, 2 pi - delta]: |G_N(x)| <= 1/sin(delta/2) */
export const uniformBound = (delta: number): number => 1 / Math.sin(delta / 2);

/** Abel's bound on the tail of sum a_k g_k over [delta, 2 pi - delta]: |sum_{k>N} a_k g_k| <= 2 a_{N+1}/sin(delta/2) */
export const tailBound = (id: DirId, N: number, delta: number): number => (2 * DIR_PRESETS[id].a(N + 1)) / Math.sin(delta / 2);

/** the number of samples over [0, 2 pi] for a curve that oscillates like sin(N x): at least 8 per period, 200 at least, 8000 at most */
export const dirSamples = (N: number): number => Math.max(200, Math.min(8000, 8 * N));

/** a probe: the largest |G_N| over [delta, 2 pi - delta] on a grid of 16 samples per period, refined near the best node */
export function maxG(kind: 'sin' | 'cos', N: number, delta: number): number {
  const lo = delta;
  const hi = TWO_PI - delta;
  const M = Math.max(400, 16 * N);
  const h = (hi - lo) / M;
  let best = -1;
  let bx = lo;
  for (let i = 0; i <= M; i++) {
    const x = lo + i * h;
    const v = Math.abs(G(kind, N, x));
    if (v > best) {
      best = v;
      bx = x;
    }
  }
  let u = Math.max(lo, bx - h);
  let w = Math.min(hi, bx + h);
  const phi = (Math.sqrt(5) - 1) / 2;
  for (let k = 0; k < 50; k++) {
    const c = w - phi * (w - u);
    const d = u + phi * (w - u);
    if (Math.abs(G(kind, N, c)) > Math.abs(G(kind, N, d))) w = d;
    else u = c;
  }
  return Math.max(best, Math.abs(G(kind, N, (u + w) / 2)));
}
