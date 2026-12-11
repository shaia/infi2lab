/**
 * MODEL SPECIFICATION: Bernstein polynomials (chapter 8, lessons 8.4 and 8.5).
 *
 * System: the Bernstein weights p_{n,k}(x) = C(n,k) x^k (1-x)^(n-k), k = 0..n, on [0, 1], and the Bernstein polynomial
 *   B_n f(x) = sum_{k=0}^{n} f(k/n) p_{n,k}(x) of a function f on [0, 1], for the presets of PRESETS (abs, square, exp, sin,
 *   sqrt, sqrtabs, step).
 * Dynamics: none (n is the "time").
 * Boundary: n in [1, N_MAX = 400]; x in [0, 1]; the window half-width delta in [0.01, 0.5].
 * Ignored: nothing infinite is computed. The sup error is a maximum over a grid of GRID + 1 = 801 points plus the known
 *   maximiser x = 1/2, so it is a numerical probe except for `square`, whose sup is exactly 1/(4n).
 * Valid when: the weights are evaluated one by one, in log space (running log-factorials), and summed with the values f(k/n).
 * Failure modes: the EXPANDED monomial form of B_n f, evaluated in floating point, is catastrophically wrong already at
 *   n = 50 (the sup error of |x - 1/2| comes out as about 1438 instead of 0.088): the binomial coefficients reach 10^14 and
 *   cancel. This module never expands: pnk uses lgamma-style log-factorials, and at x = 0 and x = 1 the polynomial is f(0) and
 *   f(1) exactly. Exact values (a rational) are computed with BigInt, never through floats. Weights near the ends can
 *   underflow to 0, which is harmless (they are below 1e-300 of a sum of 1).
 */

export const N_MAX = 400;
export const GRID = 800;
export const DELTA_MIN = 0.01;
export const DELTA_MAX = 0.5;
/** |k/n - x| < delta - NEAR_TOL counts as "near": avoids float noise when k/n - x equals delta */
const NEAR_TOL = 1e-12;

/** a running table of log(i!) */
const LOGFACT: number[] = [0];
for (let i = 1; i <= N_MAX; i++) LOGFACT.push(LOGFACT[i - 1] + Math.log(i));

/** p_{n,k}(x) = C(n,k) x^k (1-x)^(n-k), computed in log space; 0 <= k <= n <= N_MAX, 0 <= x <= 1 */
export function pnk(n: number, k: number, x: number): number {
  if (k < 0 || k > n) return 0;
  if (x <= 0) return k === 0 ? 1 : 0;
  if (x >= 1) return k === n ? 1 : 0;
  const lc = LOGFACT[n] - LOGFACT[k] - LOGFACT[n - k];
  return Math.exp(lc + k * Math.log(x) + (n - k) * Math.log1p(-x));
}

/** all the weights p_{n,0..n}(x) */
export function weights(n: number, x: number): number[] {
  const out: number[] = [];
  for (let k = 0; k <= n; k++) out.push(pnk(n, k, x));
  return out;
}

/** B_n f(x) = sum f(k/n) p_{n,k}(x); at x = 0 and x = 1 exactly f(0) and f(1) */
export function bernstein(f: (t: number) => number, n: number, x: number): number {
  if (x <= 0) return f(0);
  if (x >= 1) return f(1);
  let s = 0;
  for (let k = 0; k <= n; k++) s += f(k / n) * pnk(n, k, x);
  return s;
}

/** sum of p_{n,k}(x) over the k with |k/n - x| >= delta (the "far" weights) */
export function farMass(n: number, x: number, delta: number): number {
  let s = 0;
  for (let k = 0; k <= n; k++) if (Math.abs(k / n - x) >= delta - NEAR_TOL) s += pnk(n, k, x);
  return s;
}

/** the Chebyshev bound x(1-x)/(n delta^2) on the far mass */
export const farBound = (n: number, x: number, delta: number): number => (x * (1 - x)) / (n * delta * delta);

/** whether the node k/n is inside the window of half-width delta around x (the "near" weights) */
export const isNear = (k: number, n: number, x: number, delta: number): boolean => Math.abs(k / n - x) < delta - NEAR_TOL;

/** L / (2 sqrt n): the bound on sup |B_n f - f| for an L-Lipschitz f */
export const lipBound = (L: number, n: number): number => L / (2 * Math.sqrt(n));

// ----- exact rationals (BigInt)

export interface Fraction {
  num: bigint;
  den: bigint;
}

const gcd = (a: bigint, b: bigint): bigint => {
  while (b !== 0n) [a, b] = [b, a % b];
  return a;
};

export function frac(num: bigint, den: bigint): Fraction {
  const g = gcd(num < 0n ? -num : num, den);
  return g === 0n ? { num, den } : { num: num / g, den: den / g };
}

export const fracToNumber = (q: Fraction): number => Number(q.num) / Number(q.den);

export const fracText = (q: Fraction): string => (q.den === 1n ? String(q.num) : `${q.num}/${q.den}`);

/** the binomial coefficients C(n, 0..n) as BigInt */
function binomRow(n: number): bigint[] {
  const row: bigint[] = [1n];
  for (let k = 1; k <= n; k++) row.push((row[k - 1] * BigInt(n - k + 1)) / BigInt(k));
  return row;
}

/** B_n |x - 1/2| at x = 1/2: sum |2k - n| C(n,k) / (2 n 2^n), exact */
export function absAtHalf(n: number): Fraction {
  const row = binomRow(n);
  let s = 0n;
  for (let k = 0; k <= n; k++) s += BigInt(Math.abs(2 * k - n)) * row[k];
  return frac(s, 2n * BigInt(n) * 2n ** BigInt(n));
}

/** B_n 1_[1/2,1] at x = 1/2: sum_{2k >= n} C(n,k) / 2^n, exact */
export function stepAtHalf(n: number): Fraction {
  const row = binomRow(n);
  let s = 0n;
  for (let k = 0; k <= n; k++) if (2 * k >= n) s += row[k];
  return frac(s, 2n ** BigInt(n));
}

/** B_n x^2 at x = 1/2: 1/4 + 1/(4n) = (n + 1)/(4n), exact */
export const squareAtHalf = (n: number): Fraction => frac(BigInt(n + 1), BigInt(4 * n));

// ----- presets

export type BernsteinId = 'abs' | 'square' | 'exp' | 'sin' | 'sqrt' | 'sqrtabs' | 'step';

export interface BernsteinPreset {
  id: BernsteinId;
  /** plain LTR text for a chip and a caption */
  label: string;
  f: (t: number) => number;
  /** the Lipschitz constant L on [0, 1], when f is Lipschitz */
  lipschitz?: number;
  /** B_n f(1/2) as an exact rational */
  exactAtHalf?: (n: number) => Fraction;
  /** the exact sup of |B_n f - f| on [0, 1] */
  exactSup?: (n: number) => number;
  /** the exact error |B_n f(x) - f(x)| at any x (square only) */
  exactErr?: (n: number, x: number) => number;
  /** f is not continuous */
  discontinuous?: boolean;
  /** the vertical range of the figure */
  yRange: [number, number];
}

export const PRESETS: Record<BernsteinId, BernsteinPreset> = {
  abs: { id: 'abs', label: '|x − 1/2|', f: (t) => Math.abs(t - 0.5), lipschitz: 1, exactAtHalf: absAtHalf, yRange: [0, 0.55] },
  square: {
    id: 'square',
    label: 'x²',
    f: (t) => t * t,
    lipschitz: 2,
    exactAtHalf: squareAtHalf,
    exactSup: (n) => 1 / (4 * n),
    exactErr: (n, x) => (x * (1 - x)) / n,
    yRange: [0, 1.05],
  },
  exp: { id: 'exp', label: 'eˣ', f: Math.exp, lipschitz: Math.E, yRange: [0.9, Math.E + 0.1] },
  sin: { id: 'sin', label: 'sin(2πx)', f: (t) => Math.sin(2 * Math.PI * t), lipschitz: 2 * Math.PI, yRange: [-1.1, 1.1] },
  sqrt: { id: 'sqrt', label: '√x', f: Math.sqrt, yRange: [0, 1.05] },
  /** not Lipschitz at 1/2; B_n f(1/2) is a sum of square roots, so it is a float probe (no exactAtHalf) */
  sqrtabs: { id: 'sqrtabs', label: '√|x − 1/2|', f: (t) => Math.sqrt(Math.abs(t - 0.5)), yRange: [0, 0.75] },
  step: { id: 'step', label: '1[1/2,1]', f: (t) => (t >= 0.5 ? 1 : 0), exactAtHalf: stepAtHalf, discontinuous: true, yRange: [-0.05, 1.1] },
};

export const isBernsteinId = (v: unknown): v is BernsteinId => typeof v === 'string' && v in PRESETS;

/** B_n exp(x) in closed form: (1 + x (e^(1/n) - 1))^n */
export const expClosed = (n: number, x: number): number => Math.pow(1 + x * Math.expm1(1 / n), n);

/** the exact error |B_n f(1/2) - f(1/2)| as a rational, for the presets that have an exact B_n f(1/2) */
export function exactErrAtHalf(id: BernsteinId, n: number): Fraction | null {
  const p = PRESETS[id];
  if (!p.exactAtHalf) return null;
  const b = p.exactAtHalf(n);
  if (id === 'abs') return b;
  if (id === 'square') return frac(b.num * 4n - b.den, 4n * b.den);
  if (id === 'step') return frac(b.den - b.num, b.den);
  return null;
}

// ----- grid data

/** the grid of the figure: 801 points on [0, 1], contains 1/2 */
export const GRID_XS: number[] = Array.from({ length: GRID + 1 }, (_, i) => i / GRID);

export interface BernsteinData {
  xs: number[];
  f: number[];
  B: number[];
  /** max |B_n f - f| over the grid (contains x = 1/2) */
  sup: number;
  supAt: number;
}

export function bernsteinData(id: BernsteinId, n: number): BernsteinData {
  const p = PRESETS[id];
  const xs = GRID_XS;
  const f = xs.map((x) => p.f(x));
  const B = xs.map((x) => bernstein(p.f, n, x));
  let sup = 0;
  let supAt = 0;
  xs.forEach((x, i) => {
    const e = Math.abs(B[i] - f[i]);
    if (e > sup) {
      sup = e;
      supAt = x;
    }
  });
  return { xs, f, B, sup, supAt };
}

/** the sup read-out: exact for square, else the grid maximum (a numerical probe) */
export function supError(id: BernsteinId, n: number, data?: BernsteinData): { value: number; exact: boolean; at: number } {
  const p = PRESETS[id];
  if (p.exactSup) return { value: p.exactSup(n), exact: true, at: 0.5 };
  const d = data ?? bernsteinData(id, n);
  return { value: d.sup, exact: false, at: d.supAt };
}
