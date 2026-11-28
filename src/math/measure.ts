/**
 * MODEL SPECIFICATION: the math behind the chapter-2 figures PartialFractions, HalfAngle and Measure (lessons 2.3-2.5).
 *
 * System      Independent families of closed forms: (1) rational functions with their exact partial-fraction
 *             decompositions; (2) the half-angle substitution t = tan(x/2) and the antiderivative of 1/(2 + cos x), naive
 *             and glued across the jumps of tan(x/2); (3) the area between two graphs, with Darboux-type totals of
 *             h = |f - g| over uniform partitions; (4) arc length of an inscribed polygon; (5) volume of a solid of
 *             revolution as a sum of discs.
 * Dynamics    None in time. Every function is evaluated at the argument it is given.
 * Boundary    Exact data (decomposition coefficients, areas, lengths, volumes) are closed forms recomputed with sympy
 *             (screens/tools/cas.py) and cited below. Everything computed by a sum (polygonLength, discSum) is a probe.
 *             The area totals are exact inf/sup sums, because h is monotone between the listed break points.
 * Ignored     Rounding of doubles (relative 1e-15 per operation); the polygon of `xsin` is evaluated with f(0) = 0.
 * Valid when  x is away from the poles of a rational preset (the preset's `f` and its terms are not defined there);
 *             x in (-pi, pi) for `halfAngle`; P is a strictly increasing list of abscissae inside the domain of the
 *             preset for `polygonLength`.
 * Failure     `fromT` at t = Infinity returns NaN (callers clamp x to +-(pi - 0.02)); a partition with a repeated point
 * modes       gives a zero-length segment, which is harmless; the exact length of `xsin` is Infinity by design.
 *
 * Sympy values (screens/tools/cas.py, 2026-11-28):
 *   apart(1/(x**2-1))                    = 1/(2(x-1)) - 1/(2(x+1))
 *   apart((x+2)/((x-1)**2*(x**2+1)))     = -1/(x-1) + 3/(2(x-1)**2) + (2x-1)/(2(x**2+1))     [A=-1, B=3/2, C=1, D=-1/2]
 *   apart(1/(x**3+1))                    = 1/(3(x+1)) - (x-2)/(3(x**2-x+1))
 *   apart(x**3/(x**2-1))                 = x + 1/(2(x+1)) + 1/(2(x-1))
 *   (x+1)/(x**2+1)**2                    is its own decomposition: x/(x**2+1)**2 + 1/(x**2+1)**2
 *   int |x-x**2| on [0,1] = 1/6;  int |sin x - cos x| on [0,pi] = 2*sqrt(2);  int |2-2x**2| on [-1,1] = 8/3
 *   (13*sqrt(13)-8)/27 = 1.43970987337;  sinh 1 = 1.17520119364;  asin(0.8) = 0.927295218002
 *   int pi(1-x**4) on [-1,1] = 8*pi/5;  int pi x**2 on [0,1] = pi/3;  int_1^b pi/x**2 = pi(1-1/b)
 *   2*pi/sqrt(3) = 3.62759872847
 */

import { relativeError } from './analysis';

export { relativeError };

const MINUS = '−';

// ---------------------------------------------------------------------------------------------------------------
// (1) rational functions
// ---------------------------------------------------------------------------------------------------------------

export type RationalId = 'x2m1' | 'rep' | 'cube1' | 'quadsq' | 'improper';
export const RATIONAL_IDS: RationalId[] = ['x2m1', 'rep', 'cube1', 'quadsq', 'improper'];

export type TermKind = 'poly' | 'linear' | 'linear-power' | 'quadratic' | 'quadratic-power';

export interface RationalTerm {
  /** plain text, e.g. "1/(2(x−1))" */
  label: string;
  g: (x: number) => number;
  kind: TermKind;
}

export interface RationalPreset {
  label: string;
  f: (x: number) => number;
  /** the real zeros of the denominator */
  poles: number[];
  /** [x0, x1, y0, y1] */
  window: [number, number, number, number];
  terms: RationalTerm[];
}

export const RATIONAL_PRESETS: Record<RationalId, RationalPreset> = {
  // 1/(x²−1) = ½/(x−1) − ½/(x+1)
  x2m1: {
    label: '1/(x² − 1)',
    f: (x) => 1 / (x * x - 1),
    poles: [-1, 1],
    window: [-3, 3, -4, 4],
    terms: [
      { label: `1/(2(x${MINUS}1))`, g: (x) => 0.5 / (x - 1), kind: 'linear' },
      { label: `${MINUS}1/(2(x+1))`, g: (x) => -0.5 / (x + 1), kind: 'linear' },
    ],
  },
  // (x+2)/((x−1)²(x²+1)) = −1/(x−1) + (3/2)/(x−1)² + (x − ½)/(x²+1): A = −1, B = 3/2, C = 1, D = −1/2
  rep: {
    label: '(x + 2)/((x − 1)²(x² + 1))',
    f: (x) => (x + 2) / ((x - 1) ** 2 * (x * x + 1)),
    poles: [1],
    window: [-3, 4, -4, 8],
    terms: [
      { label: `${MINUS}1/(x${MINUS}1)`, g: (x) => -1 / (x - 1), kind: 'linear' },
      { label: `3/(2(x${MINUS}1)²)`, g: (x) => 1.5 / ((x - 1) * (x - 1)), kind: 'linear-power' },
      { label: `(2x${MINUS}1)/(2(x²+1))`, g: (x) => (2 * x - 1) / (2 * (x * x + 1)), kind: 'quadratic' },
    ],
  },
  // 1/(x³+1) = (1/3)/(x+1) + (−x/3 + 2/3)/(x²−x+1)
  cube1: {
    label: '1/(x³ + 1)',
    f: (x) => 1 / (x * x * x + 1),
    poles: [-1],
    window: [-3, 3, -3, 4],
    terms: [
      { label: '1/(3(x+1))', g: (x) => 1 / (3 * (x + 1)), kind: 'linear' },
      { label: `(2${MINUS}x)/(3(x²${MINUS}x+1))`, g: (x) => (2 - x) / (3 * (x * x - x + 1)), kind: 'quadratic' },
    ],
  },
  // (x+1)/(x²+1)² = x/(x²+1)² + 1/(x²+1)²
  quadsq: {
    label: '(x + 1)/(x² + 1)²',
    f: (x) => (x + 1) / (x * x + 1) ** 2,
    poles: [],
    window: [-4, 4, -0.6, 1.2],
    terms: [
      { label: 'x/(x²+1)²', g: (x) => x / (x * x + 1) ** 2, kind: 'quadratic-power' },
      { label: '1/(x²+1)²', g: (x) => 1 / (x * x + 1) ** 2, kind: 'quadratic-power' },
    ],
  },
  // x³/(x²−1) = x + ½/(x−1) + ½/(x+1)
  improper: {
    label: 'x³/(x² − 1)',
    f: (x) => x ** 3 / (x * x - 1),
    poles: [-1, 1],
    window: [-3, 3, -6, 6],
    terms: [
      { label: 'x', g: (x) => x, kind: 'poly' },
      { label: `1/(2(x${MINUS}1))`, g: (x) => 0.5 / (x - 1), kind: 'linear' },
      { label: '1/(2(x+1))', g: (x) => 0.5 / (x + 1), kind: 'linear' },
    ],
  },
};

/** the sum of the terms with the given indices at x */
export const termsSum = (p: RationalPreset, idx: readonly number[], x: number): number =>
  idx.reduce((s, i) => s + p.terms[i].g(x), 0);

/** the index of the term of largest |g(x)| (the dominant term at x) */
export function dominantTerm(p: RationalPreset, x: number): number {
  let best = 0;
  let bv = -1;
  p.terms.forEach((t, i) => {
    const v = Math.abs(t.g(x));
    if (v > bv) {
      bv = v;
      best = i;
    }
  });
  return best;
}

/** the pole nearest to x, with the distance; null when there is no real pole */
export function nearestPole(p: RationalPreset, x: number): { pole: number; dist: number } | null {
  let best: { pole: number; dist: number } | null = null;
  for (const q of p.poles) {
    const d = Math.abs(x - q);
    if (!best || d < best.dist) best = { pole: q, dist: d };
  }
  return best;
}

// ---------------------------------------------------------------------------------------------------------------
// (2) the half-angle substitution
// ---------------------------------------------------------------------------------------------------------------

/** t = tan(x/2), for x in (−π, π) */
export const halfAngle = (x: number): number => Math.tan(x / 2);

/** sin x = 2t/(1+t²), cos x = (1−t²)/(1+t²) */
export const fromT = (t: number): { sin: number; cos: number } => ({
  sin: (2 * t) / (1 + t * t),
  cos: (1 - t * t) / (1 + t * t),
});

const SQRT3 = Math.sqrt(3);

/** (2/√3)·arctan(tan(x/2)/√3): an antiderivative of 1/(2+cos x) on each interval ((2k−1)π, (2k+1)π), jumping at the ends */
export const naiveG = (x: number): number => (2 / SQRT3) * Math.atan(Math.tan(x / 2) / SQRT3);

/**
 * naiveG plus (2π/√3)·round(x/2π): continuous, with G′ = 1/(2+cos x) everywhere and G(x + 2π) = G(x) + 2π/√3.
 * At an odd multiple of π the value is the common one-sided limit, x/√3.
 */
export function gluedG(x: number): number {
  const r = x / (2 * Math.PI);
  if (Math.abs(r - Math.floor(r) - 0.5) < 1e-12) return x / SQRT3;
  return naiveG(x) + ((2 * Math.PI) / SQRT3) * Math.round(r);
}

/** the integrand of the glue figure */
export const glueIntegrand = (x: number): number => 1 / (2 + Math.cos(x));

// ---------------------------------------------------------------------------------------------------------------
// (3) area between two graphs
// ---------------------------------------------------------------------------------------------------------------

export type AreaId = 'x-x2' | 'sin-cos' | 'parab';
export const AREA_IDS: AreaId[] = ['x-x2', 'sin-cos', 'parab'];

export interface AreaPreset {
  label: string;
  fLabel: string;
  gLabel: string;
  f: (x: number) => number;
  g: (x: number) => number;
  a: number;
  b: number;
  /** the points of (a, b) where f = g */
  crossings: number[];
  /** the points of [a, b] where h = |f − g| changes direction (crossings and critical points): h is monotone between */
  breaks: number[];
  /** the exact ∫ₐᵇ |f − g| */
  exact: number;
  /** plain-text exact value, for the read-out */
  exactText: string;
  /** [y0, y1] of the main panel */
  yRange: [number, number];
}

export const AREA_PRESETS: Record<AreaId, AreaPreset> = {
  // ∫₀¹ (x − x²) = 1/6
  'x-x2': {
    label: 'x ו-x²',
    fLabel: 'x',
    gLabel: 'x²',
    f: (x) => x,
    g: (x) => x * x,
    a: 0,
    b: 1,
    crossings: [],
    breaks: [0.5],
    exact: 1 / 6,
    exactText: '1/6',
    yRange: [-0.1, 1.15],
  },
  // ∫₀^π |sin x − cos x| = 2√2, crossing at π/4
  'sin-cos': {
    label: 'sin x ו-cos x',
    fLabel: 'sin x',
    gLabel: 'cos x',
    f: Math.sin,
    g: Math.cos,
    a: 0,
    b: Math.PI,
    crossings: [Math.PI / 4],
    breaks: [Math.PI / 4, (3 * Math.PI) / 4],
    exact: 2 * Math.SQRT2,
    exactText: '2√2',
    yRange: [-1.25, 1.25],
  },
  // ∫₋₁¹ (2 − 2x²) = 8/3 (f = 2 − x² ≥ g = x² on [−1, 1])
  parab: {
    label: '2 − x² ו-x²',
    fLabel: '2 − x²',
    gLabel: 'x²',
    f: (x) => 2 - x * x,
    g: (x) => x * x,
    a: -1,
    b: 1,
    crossings: [],
    breaks: [0],
    exact: 8 / 3,
    exactText: '8/3',
    yRange: [-0.2, 2.3],
  },
};

export const areaH = (p: AreaPreset, x: number): number => Math.abs(p.f(x) - p.g(x));

/** the exact infimum and supremum of h over [u, v]: h is monotone between the break points, so only ends and breaks count */
export function areaInfSup(p: AreaPreset, u: number, v: number): { inf: number; sup: number } {
  const pts = [u, v, ...p.breaks.filter((c) => c > u && c < v)];
  let inf = Infinity;
  let sup = -Infinity;
  for (const x of pts) {
    const h = areaH(p, x);
    inf = Math.min(inf, h);
    sup = Math.max(sup, h);
  }
  return { inf, sup };
}

export interface AreaPart {
  x0: number;
  x1: number;
  inf: number;
  sup: number;
}

/** the inscribed and circumscribed totals of h = |f − g| over the uniform partition with n parts: exact bounds */
export function areaTotals(p: AreaPreset, n: number): { inscribed: number; circumscribed: number; parts: AreaPart[] } {
  const dx = (p.b - p.a) / n;
  let inscribed = 0;
  let circumscribed = 0;
  const parts: AreaPart[] = [];
  for (let i = 0; i < n; i++) {
    const x0 = p.a + i * dx;
    const x1 = i === n - 1 ? p.b : p.a + (i + 1) * dx;
    const { inf, sup } = areaInfSup(p, x0, x1);
    inscribed += inf * (x1 - x0);
    circumscribed += sup * (x1 - x0);
    parts.push({ x0, x1, inf, sup });
  }
  return { inscribed, circumscribed, parts };
}

// ---------------------------------------------------------------------------------------------------------------
// (4) arc length
// ---------------------------------------------------------------------------------------------------------------

export type LengthId = 'x32' | 'cosh' | 'circle' | 'xsin';
export const LENGTH_IDS: LengthId[] = ['x32', 'cosh', 'circle', 'xsin'];

export interface LengthPreset {
  label: string;
  f: (x: number) => number;
  a: number;
  b: number;
  /** the exact length; Infinity for `xsin` */
  exact: number;
  exactText: string;
  /** [x0, x1, y0, y1] */
  window: [number, number, number, number];
}

export const LENGTH_PRESETS: Record<LengthId, LengthPreset> = {
  // (13√13 − 8)/27 = 1.43970987337
  x32: { label: 'x^(3/2)', f: (x) => x * Math.sqrt(x), a: 0, b: 1, exact: (13 * Math.sqrt(13) - 8) / 27, exactText: '(13√13 − 8)/27', window: [-0.1, 1.1, -0.15, 1.15] },
  // sinh 1 = 1.17520119364
  cosh: { label: 'cosh x', f: Math.cosh, a: 0, b: 1, exact: Math.sinh(1), exactText: 'sinh 1', window: [-0.1, 1.1, 0.8, 1.7] },
  // arcsin 0.8 = 0.927295218002
  circle: { label: '√(1 − x²)', f: (x) => Math.sqrt(1 - x * x), a: 0, b: 0.8, exact: Math.asin(0.8), exactText: 'arcsin 0.8', window: [-0.1, 0.9, 0.5, 1.1] },
  // x sin(1/x), f(0) = 0: infinite length (the polygon through 0 and 1/(π/2 + kπ) exceeds Σ 1/(π/2 + kπ), which diverges)
  xsin: { label: 'x sin(1/x)', f: (x) => (x === 0 ? 0 : x * Math.sin(1 / x)), a: 0, b: 1, exact: Infinity, exactText: '∞', window: [-0.05, 1.05, -0.45, 0.95] },
};

/** the length of the polygon through (x, f(x)) for x in P */
export function polygonLength(p: LengthPreset, P: readonly number[]): number {
  let s = 0;
  for (let i = 1; i < P.length; i++) s += Math.hypot(P[i] - P[i - 1], p.f(P[i]) - p.f(P[i - 1]));
  return s;
}

/** the uniform partition of [a, b] into n parts */
export function uniformPoints(a: number, b: number, n: number): number[] {
  return Array.from({ length: n + 1 }, (_, i) => (i === n ? b : a + ((b - a) * i) / n));
}

/** the abscissae 0, 1/(π/2 + Nπ), …, 1/(π/2), 1: the polygon of `xsin` whose length exceeds Σₖ≤N 1/(π/2 + kπ) */
export function xsinSpikes(N: number): number[] {
  const out = [0];
  for (let k = N; k >= 0; k--) out.push(1 / (Math.PI / 2 + k * Math.PI));
  out.push(1);
  return out;
}

// ---------------------------------------------------------------------------------------------------------------
// (5) volumes of revolution
// ---------------------------------------------------------------------------------------------------------------

export type VolumeId = 'ball' | 'cone' | 'washer' | 'horn';
export const VOLUME_IDS: VolumeId[] = ['ball', 'cone', 'washer', 'horn'];

export interface VolumePreset {
  label: string;
  /** outer radius and inner radius (0 except for `washer`) */
  R: (x: number) => number;
  r: (x: number) => number;
  a: number;
  /** the right end; for `horn` the largest b, 100 */
  b: number;
  /** the exact volume of the part over [a, b] (horn: b is the argument) */
  exact: (b?: number) => number;
  exactText: (b?: number) => string;
  /** [x0, x1, y0, y1] */
  window: [number, number, number, number];
}

export const VOLUME_PRESETS: Record<VolumeId, VolumePreset> = {
  // 4π/3
  ball: { label: '√(1 − x²)', R: (x) => Math.sqrt(Math.max(0, 1 - x * x)), r: () => 0, a: -1, b: 1, exact: () => (4 * Math.PI) / 3, exactText: () => '4π/3', window: [-1.3, 1.3, -1.25, 1.25] },
  // π/3
  cone: { label: 'x', R: (x) => x, r: () => 0, a: 0, b: 1, exact: () => Math.PI / 3, exactText: () => 'π/3', window: [-0.15, 1.15, -1.2, 1.2] },
  // ∫₋₁¹ π(1 − x⁴) = 8π/5
  washer: { label: '1 ו-x²', R: () => 1, r: (x) => x * x, a: -1, b: 1, exact: () => (8 * Math.PI) / 5, exactText: () => '8π/5', window: [-1.3, 1.3, -1.25, 1.25] },
  // V(b) = π(1 − 1/b), area ln b
  horn: {
    label: '1/x',
    R: (x) => 1 / x,
    r: () => 0,
    a: 1,
    b: 100,
    exact: (b = 100) => Math.PI * (1 - 1 / b),
    exactText: () => 'π(1 − 1/b)',
    window: [0.7, 10.5, -1.3, 1.3],
  },
};

export const hornArea = (b: number): number => Math.log(b);

/** the sum of mid-point discs (washers): Σ π(R² − r²)Δx over n equal parts of [a, b]. A probe. */
export function discSum(p: VolumePreset, n: number, b: number = p.b): number {
  const dx = (b - p.a) / n;
  let s = 0;
  for (let i = 0; i < n; i++) {
    const x = p.a + (i + 0.5) * dx;
    s += Math.PI * (p.R(x) ** 2 - p.r(x) ** 2) * dx;
  }
  return s;
}
