/**
 * MODEL SPECIFICATION
 *
 * System:        a real function f on a half-line [a, ∞), on (0, 1], or on (0, ∞), and its partial integral F(R) = ∫ₐᴿ f
 *                (or ∫_ε¹ f, or ∫_ε^R f) as the endpoint moves toward the problem point. Also pairs of functions
 *                lower ≤ upper on [a, ∞) with both partial integrals (comparison), and the Gauss squeeze
 *                (1 − x²)ⁿ ≤ e^{−nx²} ≤ (1 + x²)^{−n} with the Wallis brackets of √n·∫ (lesson 3.5).
 * Dynamics:      none; the "time" is the endpoint R (or ε).
 * Boundary:      R ∈ [Rmin, Rmax] with Rmax per preset (10⁴ for the power and spike presets, 400π for the oscillating ones
 *                sinc, |sinc| and the Dirichlet counterexample, 5 for sin(x³), 12 for e^{−x}, 60 for Gamma), ε ∈ [10⁻⁶, 1].
 * Ignored:       everything beyond Rmax and below 10⁻⁶. The limit is a theorem of the lesson, never inferred from the
 *                window. Presets whose partial integral is a probe say so (`F` absent, `probe` present).
 * Valid when:    closed-form presets are exact to rounding; probe presets agree with the true integral to 1e-9 absolute on
 *                the window (composite 8-point Gauss–Legendre on cells no wider than π/4, see Failure modes).
 * Failure modes: cancellation in (R^{1−p} − 1)/(1 − p) near p = 1 (use `Math.expm1((1 − p)·ln R)/(1 − p)`, which → ln R);
 *                oscillatory integrands (sin x/x, sin x³) need cells no wider than a fraction of the local period: the
 *                cumulative integral is cached on a grid once per preset so a slider move is O(1); sin(x³) is probed only
 *                up to R = 5, where its period 2π/(3R²) is still 0.08 (beyond R ≈ 100 a double cannot resolve it at all).
 *                The Gamma integrand x^{s−1}e^{−x} is singular at 0 for s < 1: the piece ∫₀^t is evaluated as the series
 *                t^s·Σ (−t)^k/(k!(s + k)), which is the substitution x = u^{1/s} (טענה 3.2.1, a change of variable in an
 *                improper integral) integrated termwise: (1/s)∫₀^{t^s} e^{−u^{1/s}} du; the tests check it against
 *                quadrature after that substitution.
 */

import { wallisValue } from '~/math/techniques';

// ---------------------------------------------------------------------------------------------------------------------
// quadrature

const GL_X = [0.1834346424956498, 0.525532409916329, 0.7966664774136267, 0.9602898564975363];
const GL_W = [0.362683783378362, 0.3137066458778873, 0.2223810344533745, 0.1012285362903763];

/** composite 8-point Gauss–Legendre on [a, b] with `panels` equal panels; deterministic, exact for degree 15 per panel */
export function gaussLegendre(f: (x: number) => number, a: number, b: number, panels: number): number {
  const h = (b - a) / panels;
  const r = h / 2;
  let s = 0;
  for (let i = 0; i < panels; i++) {
    const c = a + (i + 0.5) * h;
    for (let j = 0; j < 4; j++) s += GL_W[j] * (f(c - r * GL_X[j]) + f(c + r * GL_X[j]));
  }
  return s * r;
}

/**
 * x ↦ ∫ₐ^x f for x ∈ [a, b]: a table of the integrals over the cells of width `step` (one Gauss–Legendre panel each, so
 * kinks of f must sit on the grid), plus one panel from the grid point to x. A slider move is O(1).
 */
export function cumulative(f: (x: number) => number, a: number, b: number, step: number): (x: number) => number {
  const cells = Math.max(1, Math.ceil((b - a) / step - 1e-9));
  const table = new Float64Array(cells + 1);
  for (let k = 0; k < cells; k++) table[k + 1] = table[k] + gaussLegendre(f, a + k * step, a + (k + 1) * step, 1);
  return (x) => {
    if (!(x > a)) return 0;
    const k = Math.min(cells, Math.floor((x - a) / step + 1e-12));
    const lo = a + k * step;
    return x > lo ? table[k] + gaussLegendre(f, lo, x, 1) : table[k];
  };
}

// ---------------------------------------------------------------------------------------------------------------------
// the power presets

/** ∫₁^R x^{−p} dx, exact; (R^{1−p} − 1)/(1 − p) written with expm1 so that it tends to ln R at p = 1 */
export function powerRay(R: number, p: number): number {
  if (p === 1) return Math.log(R);
  return Math.expm1((1 - p) * Math.log(R)) / (1 - p);
}

/** ∫_ε¹ x^{−p} dx, exact; (1 − ε^{1−p})/(1 − p), tends to −ln ε at p = 1 */
export function powerPoint(eps: number, p: number): number {
  if (p === 1) return -Math.log(eps);
  return -Math.expm1((1 - p) * Math.log(eps)) / (1 - p);
}

const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));

/** the fraction num/den in lowest terms as text ("1", "2", "2/3") */
function fracOf(num: number, den: number): string {
  const g = gcd(num, den);
  const n = num / g;
  const d = den / g;
  return d === 1 ? String(n) : `${n}/${d}`;
}

/** p on the 0.05 grid as the integer m = 20p */
const grid20 = (p: number) => Math.round(p * 20);

// ---------------------------------------------------------------------------------------------------------------------
// the spikes

/** the prefix sums Σ_{k=2}^{m} 1/k², m ≤ 10⁴ + 1 */
const INV_SQ: number[] = (() => {
  const t = [0, 0];
  for (let k = 2; k <= 10001; k++) t.push(t[k - 1] + 1 / (k * k));
  return t;
})();

interface SpikeShape {
  /** height hₙ and half-width wₙ of the spike centred at n (area hₙwₙ = 1/n²) */
  h: (n: number) => number;
  w: (n: number) => number;
}

const SPIKES: SpikeShape = { h: () => 1, w: (n) => 1 / (n * n) };
const SPIKES_TALL: SpikeShape = { h: (n) => n, w: (n) => 1 / (n * n * n) };

/** the integrand: a triangle at each integer n ≥ 2, zero elsewhere */
function spikeF(sh: SpikeShape, x: number): number {
  const n = Math.round(x);
  if (n < 2) return 0;
  const d = Math.abs(x - n);
  const w = sh.w(n);
  return d < w ? sh.h(n) * (1 - d / w) : 0;
}

/** ∫₁^R, exact: the whole spikes left of R plus the part of the spike containing R */
function spikeF_int(sh: SpikeShape, R: number): number {
  if (R <= 1) return 0;
  const n = Math.round(R);
  if (n < 2) return 0;
  const w = sh.w(n);
  const h = sh.h(n);
  const full = (m: number) => INV_SQ[Math.min(m, 10001)];
  if (R >= n + w) return full(n);
  if (R <= n - w) return full(n - 1);
  if (R <= n) return full(n - 1) + (h * (R - n + w) ** 2) / (2 * w);
  return full(n - 1) + h * w - (h * (n + w - R) ** 2) / (2 * w);
}

/** the spikes of the preset meeting [x0, x1], for drawing: [n, wₙ, hₙ] */
export function spikeList(tall: boolean, x0: number, x1: number): [number, number, number][] {
  const sh = tall ? SPIKES_TALL : SPIKES;
  const out: [number, number, number][] = [];
  for (let n = Math.max(2, Math.floor(x0)); n <= Math.ceil(x1); n++) out.push([n, sh.w(n), sh.h(n)]);
  return out;
}

// ---------------------------------------------------------------------------------------------------------------------
// sin x / x and its relatives

const sinc = (x: number) => (x === 0 ? 1 : Math.sin(x) / x);
const absSinc = (x: number) => (x === 0 ? 1 : Math.abs(Math.sin(x)) / x);
const dirichletF = (x: number) => Math.sin(x) * (x ** -0.75 + Math.sin(x) / x);
const sinX3 = (x: number) => Math.sin(x * x * x);

/** the Dirichlet tail bound of 3.5.3 (ב) with F = −cos, M = 1: |∫_R^∞ sin x/x| ≤ 2/R for R ≥ π/2 */
export const sincTailBound = (R: number): number => 2 / R;

/** (2/π)·Σ_{k=2}^{N} 1/k: the exact lower bound for ∫_π^{Nπ} |sin x|/x dx (3.5.5 (ג)); 0 for N < 2 */
export function absSincLower(N: number): number {
  let s = 0;
  for (let k = 2; k <= N; k++) s += 1 / k;
  return (2 / Math.PI) * s;
}

const probes = new Map<string, (x: number) => number>();
/** a cached cumulative table per preset id */
function probe(id: string, f: (x: number) => number, a: number, b: number, step: number): (x: number) => number {
  let t = probes.get(id);
  if (!t) {
    t = cumulative(f, a, b, step);
    probes.set(id, t);
  }
  return t;
}

// ---------------------------------------------------------------------------------------------------------------------
// Gamma

const LANCZOS = [
  0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905,
  -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7,
];

/** Γ(x) for x > 0 by the Lanczos approximation (g = 7, 9 coefficients), relative error about 1e-15 */
export function lanczosGamma(x: number): number {
  if (x < 0.5) return Math.PI / (Math.sin(Math.PI * x) * lanczosGamma(1 - x));
  const z = x - 1;
  let a = LANCZOS[0];
  const t = z + 7.5;
  for (let i = 1; i < 9; i++) a += LANCZOS[i] / (z + i);
  return Math.sqrt(2 * Math.PI) * t ** (z + 0.5) * Math.exp(-t) * a;
}

export interface GammaValue {
  value: number;
  /** exact text for integers and half-integers, else "≈ 1.3293" */
  text: string;
  exact: boolean;
}

/** Γ(s): (s − 1)! for an integer s ≤ 20, (2n − 1)!!·√π/2ⁿ for s = n + ½ with n ≤ 20, otherwise Lanczos */
export function gammaValue(s: number): GammaValue {
  if (Number.isInteger(s) && s >= 1 && s <= 20) {
    let f = 1;
    for (let k = 2; k < s; k++) f *= k;
    return { value: f, text: String(f), exact: true };
  }
  const n = s - 0.5;
  if (Number.isInteger(n) && n >= 0 && n <= 20) {
    let df = 1;
    for (let k = 1; k <= n; k++) df *= 2 * k - 1;
    const value = (df * Math.sqrt(Math.PI)) / 2 ** n;
    const den = 2 ** n;
    return { value, text: `${df === 1 ? '' : df}√π${den === 1 ? '' : `/${den}`}`, exact: true };
  }
  const value = lanczosGamma(s);
  return { value, text: `≈ ${value.toFixed(4).replace(/\.?0+$/, '')}`, exact: false };
}

/** ∫₀^t x^{s−1}e^{−x} dx for 0 < t ≤ 1, as t^s Σ (−t)^k/(k!(s + k)): the substitution x = u^{1/s} integrated termwise */
function gammaNearZero(s: number, t: number): number {
  let term = 1;
  let sum = 1 / s;
  for (let k = 1; k < 40; k++) {
    term *= -t / k;
    sum += term / (s + k);
  }
  return t ** s * sum;
}

/** ∫_ε^1 x^{s−1}e^{−x} dx (ε ≤ 1) */
export function gammaLow(s: number, eps: number): number {
  return gammaNearZero(s, 1) - gammaNearZero(s, Math.min(eps, 1));
}

const gammaCache = new Map<number, (x: number) => number>();
/** ∫_1^R x^{s−1}e^{−x} dx for 1 ≤ R ≤ 60 (a cumulative table per s on a grid of 1/4) */
export function gammaHigh(s: number, R: number): number {
  const key = Math.round(s * 20);
  let t = gammaCache.get(key);
  if (!t) {
    t = cumulative((x) => x ** (s - 1) * Math.exp(-x), 1, 60, 0.25);
    gammaCache.set(key, t);
  }
  return t(R);
}

/** ∫_ε^R x^{s−1}e^{−x} dx, a probe (the sum of the two pieces) */
export const gammaPartial = (s: number, eps: number, R: number): number => gammaLow(s, eps) + gammaHigh(s, R);

// ---------------------------------------------------------------------------------------------------------------------
// the tail presets

export type TailId = 'p' | 'exp' | 'spikes' | 'spikes-tall' | 'sinc' | 'abs-sinc' | 'dirichlet-fail' | 'sin-x3' | 'p0' | 'ln' | 'gamma';

export type LimitInfo = { value: number; text: string } | 'infinite' | 'none';

export interface TailPreset {
  /** plain-text name of the integrand */
  label: string;
  kind: 'ray' | 'point' | 'both';
  /** the fixed end: the ray starts at a (ray), the interval is (0, 1] (point) */
  a: number;
  /** the integrand; q is the parameter p or s (ignored by presets without one) */
  f: (x: number, q: number) => number;
  /** the exact partial integral: ∫ₐ^x f (ray) or ∫_x^1 f (point); absent for probes and for Gamma */
  F?: (x: number, q: number) => number;
  /** a numerical partial integral (probe), where F is absent */
  probe?: (x: number, q: number) => number;
  limit: (q: number) => LimitInfo;
  /** the lesson that proves the limit */
  proved: '3.1' | '3.3' | '3.5' | '3.6';
  param?: { key: 'p' | 's'; min: number; max: number; step: number; def: number };
  /** [x0, x1, y0, y1] of the graph of f */
  window: [number, number, number, number];
  /** the moving endpoint ranges over [Rmin, Rmax] (R for rays, ε for points: [10⁻⁶, 1]) */
  Rmin: number;
  Rmax: number;
  /** the default R (rays) */
  R0: number;
  /** a sentence for the read-out where the limit is a theorem but not a value */
  limitNote?: string;
}

const PROBE_STEP = Math.PI / 4;

export const TAIL_PRESETS: Record<TailId, TailPreset> = {
  p: {
    label: 'x^(−p)',
    kind: 'ray',
    a: 1,
    f: (x, p) => x ** -p,
    F: (R, p) => powerRay(R, p),
    limit: (p) => {
      const m = grid20(p);
      return m > 20 ? { value: 1 / (p - 1), text: fracOf(20, m - 20) } : 'infinite';
    },
    proved: '3.1',
    param: { key: 'p', min: 0.5, max: 3, step: 0.05, def: 2 },
    window: [0.6, 10, -0.12, 1.15],
    Rmin: 1,
    Rmax: 1e4,
    R0: 3,
  },
  exp: {
    label: 'e^(−x)',
    kind: 'ray',
    a: 0,
    f: (x) => Math.exp(-x),
    F: (R) => -Math.expm1(-R),
    limit: () => ({ value: 1, text: '1' }),
    proved: '3.1',
    window: [-0.3, 8, -0.1, 1.15],
    Rmin: 0,
    Rmax: 12,
    R0: 1,
  },
  spikes: {
    label: 'משולשים בגובה 1',
    kind: 'ray',
    a: 1,
    f: (x) => spikeF(SPIKES, x),
    F: (R) => spikeF_int(SPIKES, R),
    limit: () => 'none',
    proved: '3.3',
    window: [0.7, 12.5, -0.1, 1.2],
    Rmin: 1,
    Rmax: 1e4,
    R0: 3,
  },
  'spikes-tall': {
    label: 'משולשים בגובה n',
    kind: 'ray',
    a: 1,
    f: (x) => spikeF(SPIKES_TALL, x),
    F: (R) => spikeF_int(SPIKES_TALL, R),
    limit: () => 'none',
    proved: '3.3',
    window: [0.7, 12.5, -0.6, 13],
    Rmin: 1,
    Rmax: 1e4,
    R0: 3,
  },
  sinc: {
    label: 'sin x / x',
    kind: 'ray',
    a: 0,
    f: (x) => sinc(x),
    probe: (R) => probe('sinc', sinc, 0, 400 * Math.PI, PROBE_STEP)(R),
    limit: () => ({ value: Math.PI / 2, text: 'π/2' }),
    proved: '3.5',
    window: [-1, 40, -0.4, 1.1],
    Rmin: 0.5,
    Rmax: 400 * Math.PI,
    R0: 5,
  },
  'abs-sinc': {
    label: '|sin x| / x',
    kind: 'ray',
    a: 0,
    f: (x) => absSinc(x),
    probe: (R) => probe('abs-sinc', absSinc, 0, 400 * Math.PI, PROBE_STEP)(R),
    limit: () => 'infinite',
    proved: '3.5',
    window: [-1, 40, -0.15, 1.1],
    Rmin: 0.5,
    Rmax: 400 * Math.PI,
    R0: 5,
  },
  'dirichlet-fail': {
    label: 'sin x · (x^(−3/4) + sin x / x)',
    kind: 'ray',
    a: 1,
    f: (x) => dirichletF(x),
    probe: (R) => probe('dirichlet-fail', dirichletF, 1, 400 * Math.PI, PROBE_STEP)(R),
    limit: () => 'infinite',
    proved: '3.5',
    window: [0.5, 40, -1.7, 1.7],
    Rmin: 1,
    Rmax: 400 * Math.PI,
    R0: 5,
  },
  'sin-x3': {
    label: 'sin(x³)',
    kind: 'ray',
    a: 0,
    f: (x) => sinX3(x),
    probe: (R) => probe('sin-x3', sinX3, 0, 5, 0.002)(R),
    limit: () => 'none',
    proved: '3.5',
    window: [-0.2, 5, -1.3, 1.3],
    Rmin: 0,
    Rmax: 5,
    R0: 1,
    limitNote: 'מתכנס (טענה 3.5.6); הערך אינו נדרש',
  },
  p0: {
    label: 'x^(−p)',
    kind: 'point',
    a: 0,
    f: (x, p) => x ** -p,
    F: (eps, p) => powerPoint(eps, p),
    limit: (p) => {
      const m = grid20(p);
      return m < 20 ? { value: 1 / (1 - p), text: fracOf(20, 20 - m) } : 'infinite';
    },
    proved: '3.1',
    param: { key: 'p', min: 0.1, max: 2, step: 0.05, def: 0.5 },
    window: [-0.05, 1.1, -0.4, 8],
    Rmin: 1e-6,
    Rmax: 1,
    R0: 1,
  },
  ln: {
    label: 'ln x',
    kind: 'point',
    a: 0,
    f: (x) => Math.log(x),
    F: (eps) => -1 - eps * Math.log(eps) + eps,
    limit: () => ({ value: -1, text: '−1' }),
    proved: '3.1',
    window: [-0.05, 1.1, -5, 1],
    Rmin: 1e-6,
    Rmax: 1,
    R0: 1,
  },
  gamma: {
    label: 'x^(s−1)·e^(−x)',
    kind: 'both',
    a: 0,
    f: (x, s) => x ** (s - 1) * Math.exp(-x),
    limit: (s) => {
      const g = gammaValue(s);
      return { value: g.value, text: g.text };
    },
    proved: '3.6',
    param: { key: 's', min: 0.1, max: 5, step: 0.05, def: 1.5 },
    window: [-0.3, 12, -0.3, 1.2],
    Rmin: 1,
    Rmax: 60,
    R0: 6,
  },
};

/** the exact partial integral where there is one, else the probe */
export function partialIntegral(id: TailId, x: number, q: number): number {
  const p = TAIL_PRESETS[id];
  return p.F ? p.F(x, q) : p.probe!(x, q);
}

// ---------------------------------------------------------------------------------------------------------------------
// the comparison presets

export type CompareId = 'gauss1' | 'below' | 'gauss-squeeze';

export interface ComparePreset {
  label: string;
  a: number;
  lower: (x: number, n?: number) => number;
  upper: (x: number, n?: number) => number;
  middle?: (x: number, n?: number) => number;
  /** partial integrals ∫ₐ^R of lower and upper; `…Exact` says whether it is a closed form or a probe */
  Lower?: (R: number) => number;
  Upper?: (R: number) => number;
  lowerExact?: boolean;
  upperExact?: boolean;
  /** the limit of Upper(R), when the upper integral converges */
  upperLimit?: { value: number; text: string };
  param?: { key: 'n'; min: number; max: number; step: number; def: number };
  window: [number, number, number, number];
  Rmin: number;
  Rmax: number;
  R0: number;
}

export const COMPARE_PRESETS: Record<CompareId, ComparePreset> = {
  gauss1: {
    label: 'e^(−x²) ≤ 1/(1 + x²)',
    a: 0,
    lower: (x) => Math.exp(-x * x),
    upper: (x) => 1 / (1 + x * x),
    Lower: (R) => probe('gauss1-lower', (x) => Math.exp(-x * x), 0, 10, 0.02)(R),
    Upper: (R) => Math.atan(R),
    lowerExact: false,
    upperExact: true,
    upperLimit: { value: Math.PI / 2, text: 'π/2' },
    window: [-0.2, 5, -0.05, 1.1],
    Rmin: 0,
    Rmax: 10,
    R0: 2,
  },
  below: {
    label: '1/(2x) ≤ 1/(x + √x)',
    a: 1,
    lower: (x) => 1 / (2 * x),
    upper: (x) => 1 / (x + Math.sqrt(x)),
    Lower: (R) => Math.log(R) / 2,
    Upper: (R) => 2 * Math.log1p(Math.sqrt(R)) - 2 * Math.LN2,
    lowerExact: true,
    upperExact: true,
    window: [0.6, 12, -0.03, 0.6],
    Rmin: 1,
    Rmax: 1e4,
    R0: 3,
  },
  'gauss-squeeze': {
    label: '(1 − x²)ⁿ ≤ e^(−nx²) ≤ (1 + x²)^(−n)',
    a: 0,
    lower: (x, n = 1) => (x <= 1 ? (1 - x * x) ** n : 0),
    upper: (x, n = 1) => (1 + x * x) ** -n,
    middle: (x, n = 1) => Math.exp(-n * x * x),
    param: { key: 'n', min: 1, max: 60, step: 1, def: 3 },
    window: [-0.1, 3, -0.05, 1.1],
    Rmin: 0,
    Rmax: 3,
    R0: 3,
  },
};

/**
 * The Wallis bracket of √n·∫₀^∞ e^{−nx²} dx: √n·W_{2n+1} = √n∫₀¹(1 − x²)ⁿ dx ≤ · ≤ √n∫₀^∞(1 + x²)^{−n} dx = √n·W_{2n−2}
 * (x = cos t and x = tan t). The Wₖ are `wallisValue` of src/math/techniques.ts (the exact rationals of `wallis`, as doubles).
 */
export function gaussBracket(n: number): { lo: number; hi: number } {
  const r = Math.sqrt(n);
  return { lo: r * wallisValue(2 * n + 1), hi: r * wallisValue(2 * n - 2) };
}

export const bracketWidth = (n: number): number => {
  const b = gaussBracket(n);
  return b.hi - b.lo;
};

// ---------------------------------------------------------------------------------------------------------------------
// the tasks

/** the least N in [from, to] with pred(N), or null */
function least(pred: (n: number) => boolean, from: number, to: number): number | null {
  for (let n = from; n <= to; n++) if (pred(n)) return n;
  return null;
}

/** `settle`: ray p > 1 and |1/(p − 1) − F_p(R)| = R^{1−p}/(p − 1) < 0.01 */
export const settleDone = (p: number, R: number): boolean => p > 1 && R ** (1 - p) / (p - 1) < 0.01;

/** `squeeze`: the width of the bracket is below 0.035 */
export const squeezeDone = (n: number): boolean => bracketWidth(n) < 0.035;

/** `abs-grows`: the staircase passes 1.9, at R = Nπ with N ≥ this */
const ABS_GROWS_N = least((N) => absSincLower(N) > 1.9, 2, 1000)!;

export const taskThresholds = {
  /** settle, p = 2: R > this (|1 − F(R)| = 1/R < 0.01) */
  settleP2: 100,
  /** p-one: R ≥ this (F = ln R ≥ 6.9) */
  pOne: 1000,
  /** spikes: R ≥ this */
  spikes: 20,
  /** shrink-eps: ε ≤ this */
  shrinkEps: 1e-3,
  /** squeeze-up: R ≥ this (Lower ≈ 3.454 and Upper ≈ 5.584, both > 3) */
  squeezeUp: 1000,
  /** abs-grows: the least N with the staircase above 1.9 is 30 (value 1.9067), so R ≥ 30π */
  absGrowsN: ABS_GROWS_N,
  absGrowsR: ABS_GROWS_N * Math.PI,
  /** settle-sinc: R ≥ this (band half-width 2/R ≤ 0.02) */
  settleSinc: 100,
  /** no-monotone: R ≥ this */
  noMonotone: 1000,
  /** gamma-half: s = this */
  gammaHalf: 0.5,
  /** squeeze: the least n with width < 0.035 */
  squeezeN: least(squeezeDone, 1, 60)!,
};
