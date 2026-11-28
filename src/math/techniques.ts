/**
 * MODEL SPECIFICATION
 *
 * System:        chapter 2's techniques of integration, as the data behind four live figures.
 *                (1) Substitution: five presets x ↦ φ(x) on [a, b] with an outer function f and an exact antiderivative
 *                F of f on the u-range of φ, so that both integrals ∫ₐᵇ f(φ(x))φ′(x) dx and ∫_{φ(a)}^{φ(b)} f(u) du equal
 *                F(φ(b)) − F(φ(a)); the same holds on every slice [x, x + h] ⊂ [a, b].
 *                (2) Integration by parts: three curves (u(t), v(t)), both coordinates increasing in t, with the closed forms
 *                of ∫ v du and ∫ u dv from t₀ to t₁, whose sum is u(t₁)v(t₁) − u(t₀)v(t₀).
 *                (3) Wallis: Wₙ = ∫₀^{π/2} sinⁿ x dx as an exact rational times π (n even) or an exact rational (n odd),
 *                bigint numerator and denominator, from W₀ = π/2, W₁ = 1, Wₙ = ((n − 1)/n)·Wₙ₋₂; the partial products
 *                Pₙ = ∏ₖ₌₁ⁿ (2k)²/((2k − 1)(2k + 1)), as an exact rational and as a double.
 *                (4) Stirling: ln n!, dₙ = ln n! − (n + ½)ln n + n, the ratio n!/(√(2πn)(n/e)ⁿ), and the gap
 *                chordGap(k) = ∫ₖ^{k+1} ln x dx − (ln k + ln(k + 1))/2 = dₖ − dₖ₊₁.
 * Dynamics:      none.
 * Boundary:      every number a figure calls exact is a closed form or a bigint; Wₙ for n ≤ 1000 by the double recursion,
 *                Pₙ's double by the product of doubles (its bigint fraction is huge for n ≥ 150, so never divided as
 *                Number(p)/Number(q)); ln n! as a prefix sum of logs, accurate to about 10⁻¹² for n ≤ 1000.
 * Ignored:       the Simpson sums used in the tests are probes of the closed forms, not part of the model. dₙ's lower bound
 *                1 − C₀ (C₀ = 1.5 ln 1.5 − 0.5) is the line the figure draws; the true limit is ln√(2π) ≈ 0.9189.
 * Valid when:    substitution: a ≤ x ≤ x + h ≤ b; parts: t₀ ≤ t₁ ≤ t1Max (lnx: t ≥ 1; arcsin: t ≤ 0.95 so that
 *                √(1 − t²) > 0); Wallis: integer n ≥ 0 (Pₙ: n ≥ 0, P₀ = 1); Stirling: integer n ≥ 1.
 * Failure modes: a double cannot show the cancellation in chordGap(k) for k beyond about 10⁵ (it is ≈ 1/(12k²) from the
 *                difference of numbers near 1); the figures stay at k ≤ 60. The numbers of `leastN` are properties of these
 *                doubles on the stated range, not theorems.
 */

// ---------------------------------------------------------------------------------------------------------------------
// substitution

export type SubstId = 'xex2' | 'tan' | 'x2fold' | 'sqrtsub' | 'semicircle';

export const SUBST_IDS: SubstId[] = ['xex2', 'tan', 'x2fold', 'sqrtsub', 'semicircle'];

export interface SubstPreset {
  /** Hebrew name, for chips */
  label: string;
  /** the source interval [a, b] (the variable `sv`) */
  a: number;
  b: number;
  phi: (x: number) => number;
  dphi: (x: number) => number;
  /** the outer function of the target panel (variable `tv`) */
  f: (u: number) => number;
  /** an exact antiderivative of f on the u-range of φ */
  F: (u: number) => number;
  /** the source integrand f(φ(x))φ′(x): the same as `g` */
  g: (x: number) => number;
  /** plain-text formulas for the read-out */
  sourceLabel: string;
  targetLabel: string;
  phiLabel: string;
  /** names of the source and the target variable */
  sv: string;
  tv: string;
  /** [min φ, max φ] over [a, b], exact */
  uRange: [number, number];
}

function subst(p: Omit<SubstPreset, 'g'>): SubstPreset {
  return { ...p, g: (x) => p.f(p.phi(x)) * p.dphi(x) };
}

export const SUBST_PRESETS: Record<SubstId, SubstPreset> = {
  // ∫₀¹ 2x e^{x²} dx = e − 1.   sympy: integrate(2*x*exp(x**2),(x,0,1)) = -1 + E
  xex2: subst({
    label: '2x·e^(x²)',
    a: 0,
    b: 1,
    phi: (x) => x * x,
    dphi: (x) => 2 * x,
    f: (u) => Math.exp(u),
    F: (u) => Math.exp(u),
    sourceLabel: '2x·e^(x²)',
    targetLabel: 'e^u',
    phiLabel: 'x²',
    sv: 'x',
    tv: 'u',
    uRange: [0, 1],
  }),
  // ∫₀^{π/3} tan x dx = ln 2, with u = cos x running from 1 down to 1/2.   sympy: integrate(tan(x),(x,0,pi/3)) = log(2)
  tan: subst({
    label: 'tan x',
    a: 0,
    b: Math.PI / 3,
    phi: (x) => Math.cos(x),
    dphi: (x) => -Math.sin(x),
    f: (u) => -1 / u,
    F: (u) => -Math.log(u),
    sourceLabel: 'tan x',
    targetLabel: '−1/u',
    phiLabel: 'cos x',
    sv: 'x',
    tv: 'u',
    uRange: [0.5, 1],
  }),
  // ∫₋₁² 2x cos(x²) dx = sin 4 − sin 1: φ(x) = x² is not injective, its image runs leftwards while x < 0.
  // sympy: integrate(2*x*cos(x**2),(x,-1,2)) = -sin(1) + sin(4)
  x2fold: subst({
    label: '2x·cos(x²)',
    a: -1,
    b: 2,
    phi: (x) => x * x,
    dphi: (x) => 2 * x,
    f: (u) => Math.cos(u),
    F: (u) => Math.sin(u),
    sourceLabel: '2x·cos(x²)',
    targetLabel: 'cos u',
    phiLabel: 'x²',
    sv: 'x',
    tv: 'u',
    uRange: [0, 4],
  }),
  // inverse substitution x = t²: ∫_1^{√3} 2/(1 + t²) dt = ∫_1^3 dx/(√x(1 + x)) = π/6, F(x) = 2 arctan √x.
  // sympy: integrate(1/(sqrt(x)*(1+x)),(x,1,3)) = -pi/2 + 2*atan(sqrt(3)) ... = pi/6
  sqrtsub: subst({
    label: '2/(1+t²)',
    a: 1,
    b: Math.sqrt(3),
    phi: (t) => t * t,
    dphi: (t) => 2 * t,
    f: (x) => 1 / (Math.sqrt(x) * (1 + x)),
    F: (x) => 2 * Math.atan(Math.sqrt(x)),
    sourceLabel: '2/(1+t²)',
    targetLabel: '1/(√x·(1+x))',
    phiLabel: 't²',
    sv: 't',
    tv: 'x',
    uRange: [1, 3],
  }),
  // x = sin θ: ∫₀^{π/2} cos²θ dθ = ∫₀¹ √(1 − x²) dx = π/4, F(x) = (x√(1 − x²) + arcsin x)/2.
  // sympy: integrate(sqrt(1-x**2),(x,0,1)) = pi/4
  semicircle: subst({
    label: 'cos²θ',
    a: 0,
    b: Math.PI / 2,
    phi: (t) => Math.sin(t),
    dphi: (t) => Math.cos(t),
    f: (x) => Math.sqrt(Math.max(0, 1 - x * x)),
    F: (x) => (x * Math.sqrt(Math.max(0, 1 - x * x)) + Math.asin(Math.min(1, Math.max(-1, x)))) / 2,
    sourceLabel: 'cos²θ',
    targetLabel: '√(1−x²)',
    phiLabel: 'sin θ',
    sv: 'θ',
    tv: 'x',
    uRange: [0, 1],
  }),
};

/** the exact value of ∫ over the slice [x, x + h]: F(φ(x + h)) − F(φ(x)), equal on the source and the target side */
export const sliceValue = (p: SubstPreset, x: number, h: number): number => p.F(p.phi(x + h)) - p.F(p.phi(x));

/** the exact value of the whole integral: F(φ(b)) − F(φ(a)) */
export const substTotal = (p: SubstPreset): number => sliceValue(p, p.a, p.b - p.a);

// ---------------------------------------------------------------------------------------------------------------------
// integration by parts

export type PartsId = 'xex' | 'lnx' | 'arcsin';

export const PARTS_IDS: PartsId[] = ['xex', 'lnx', 'arcsin'];

export interface PartsPreset {
  /** Hebrew name, for chips */
  label: string;
  t0: number;
  t1Max: number;
  u: (t: number) => number;
  v: (t: number) => number;
  du: (t: number) => number;
  dv: (t: number) => number;
  /** ∫_{t0}^{t1} v du, closed form */
  intVdU: (t1: number) => number;
  /** ∫_{t0}^{t1} u dv, closed form: the integral the lesson wants */
  intUdV: (t1: number) => number;
  /** plain-text integrals for the read-out */
  udvLabel: string;
  vduLabel: string;
  /** the curve v as a function of u, in words for the caption */
  curveLabel: string;
}

export const PARTS_PRESETS: Record<PartsId, PartsPreset> = {
  // u = t, v = eᵗ: ∫ v du = e^{t₁} − 1, ∫ u dv = (t₁ − 1)e^{t₁} + 1.  sympy: integrate(t*exp(t),(t,0,x))
  xex: {
    label: 't·e^t',
    t0: 0,
    t1Max: 1.5,
    u: (t) => t,
    v: (t) => Math.exp(t),
    du: () => 1,
    dv: (t) => Math.exp(t),
    intVdU: (t1) => Math.exp(t1) - 1,
    intUdV: (t1) => (t1 - 1) * Math.exp(t1) + 1,
    udvLabel: '∫ t·eᵗ dt',
    vduLabel: '∫ eᵗ dt',
    curveLabel: 'v = e^u',
  },
  // u = ln t, v = t: ∫ v du = t₁ − 1, ∫ u dv = t₁ ln t₁ − t₁ + 1.  sympy: integrate(log(t),(t,1,x))
  lnx: {
    label: 'ln t',
    t0: 1,
    t1Max: Math.E * Math.E,
    u: (t) => Math.log(t),
    v: (t) => t,
    du: (t) => 1 / t,
    dv: () => 1,
    intVdU: (t1) => t1 - 1,
    intUdV: (t1) => t1 * Math.log(t1) - t1 + 1,
    udvLabel: '∫ ln t dt',
    vduLabel: '∫ 1 dt',
    curveLabel: 'v = e^u',
  },
  // u = arcsin t, v = t: ∫ v du = 1 − √(1 − t₁²), ∫ u dv = t₁ arcsin t₁ + √(1 − t₁²) − 1.
  // sympy: integrate(asin(t),(t,0,x)) = x*asin(x) + sqrt(1 - x**2) - 1
  arcsin: {
    label: 'arcsin t',
    t0: 0,
    t1Max: 0.95,
    u: (t) => Math.asin(t),
    v: (t) => t,
    du: (t) => 1 / Math.sqrt(1 - t * t),
    dv: () => 1,
    intVdU: (t1) => 1 - Math.sqrt(1 - t1 * t1),
    intUdV: (t1) => t1 * Math.asin(t1) + Math.sqrt(1 - t1 * t1) - 1,
    udvLabel: '∫ arcsin t dt',
    vduLabel: '∫ t/√(1−t²) dt',
    curveLabel: 'v = sin u',
  },
};

/** [uv] from t₀ to t₁: u(t₁)v(t₁) − u(t₀)v(t₀) */
export const partsBracket = (p: PartsPreset, t1: number): number => p.u(t1) * p.v(t1) - p.u(p.t0) * p.v(p.t0);

// ---------------------------------------------------------------------------------------------------------------------
// Wallis

export type Rational = [bigint, bigint];

/** Wₙ = rational · π when `timesPi` (n even), else rational. Reduced, denominator positive. */
export interface WallisExact {
  rational: Rational;
  timesPi: boolean;
}

function gcdBig(a: bigint, b: bigint): bigint {
  let x = a < 0n ? -a : a;
  let y = b < 0n ? -b : b;
  while (y !== 0n) [x, y] = [y, x % y];
  return x;
}

function reduce(p: bigint, q: bigint): Rational {
  const g = gcdBig(p, q) || 1n;
  return [p / g, q / g];
}

const wallisCache: Rational[] = [
  [1n, 2n],
  [1n, 1n],
];

function checkN(n: number, max: number) {
  if (!Number.isInteger(n) || n < 0 || n > max) throw new RangeError(`n must be an integer in 0..${max}, got ${n}`);
}

/** Wₙ exactly: W₀ = π/2, W₁ = 1, Wₙ = ((n − 1)/n)Wₙ₋₂ (n ≤ 1000) */
export function wallis(n: number): WallisExact {
  checkN(n, 1000);
  for (let k = wallisCache.length; k <= n; k++) {
    const [p, q] = wallisCache[k - 2];
    wallisCache[k] = reduce(p * BigInt(k - 1), q * BigInt(k));
  }
  return { rational: wallisCache[n], timesPi: n % 2 === 0 };
}

/** Wₙ as a double, by the recursion in doubles (independent of the bigints) */
export function wallisValue(n: number): number {
  checkN(n, 1000);
  let w = n % 2 === 0 ? Math.PI / 2 : 1;
  for (let k = 2 + (n % 2); k <= n; k += 2) w *= (k - 1) / k;
  return w;
}

/** Wₙ in plain text: "35π/256", "π/2", "8/15", "1"; the fraction only when both parts have at most 12 digits, else null */
export function wallisText(n: number): string | null {
  const { rational, timesPi } = wallis(n);
  const [p, q] = rational;
  if (p.toString().length > 12 || q.toString().length > 12) return null;
  if (!timesPi) return q === 1n ? p.toString() : `${p}/${q}`;
  return p === 1n ? `π/${q}` : `${p}π/${q}`;
}

/** n·Wₙ·Wₙ₋₁ = π/2 for n ≥ 1, checked exactly in bigints: 2n·p·p′ = q·q′ */
export function wallisIdentityHolds(n: number): boolean {
  if (n < 1) return false;
  const [p, q] = wallis(n).rational;
  const [p2, q2] = wallis(n - 1).rational;
  return 2n * BigInt(n) * p * p2 === q * q2;
}

/** Pₙ = ∏ₖ₌₁ⁿ (2k)²/((2k − 1)(2k + 1)): the exact fraction and the double (P₀ = 1) */
export function wallisProduct(n: number): { rational: Rational; value: number } {
  checkN(n, 1000);
  let p = 1n;
  let q = 1n;
  let value = 1;
  for (let k = 1; k <= n; k++) {
    const K = BigInt(k);
    [p, q] = reduce(p * 4n * K * K, q * (2n * K - 1n) * (2n * K + 1n));
    value *= ((2 * k) / (2 * k - 1)) * ((2 * k) / (2 * k + 1));
  }
  return { rational: [p, q], value };
}

/** P₀ … P_N as doubles (the same product as `wallisProduct(n).value`, computed once for a whole plot) */
export function wallisProducts(N: number): number[] {
  checkN(N, 1000);
  const out = [1];
  for (let k = 1; k <= N; k++) out.push(out[k - 1] * (((2 * k) / (2 * k - 1)) * ((2 * k) / (2 * k + 1))));
  return out;
}

/** the first n in [from, to] with pred(n), or null: the thresholds the figure's tasks document */
export function leastN(pred: (n: number) => boolean, from: number, to: number): number | null {
  for (let n = from; n <= to; n++) if (pred(n)) return n;
  return null;
}

/** the tasks of PowerSine: Wₙ/Wₙ₋₁ > 0.98, and |Pₙ − π/2| < 0.01 */
export const ratioNearOne = (n: number): boolean => n >= 1 && wallisValue(n) / wallisValue(n - 1) > 0.98;
export const wallisClose = (n: number): boolean => Math.abs(wallisProduct(n).value - Math.PI / 2) < 0.01;

// ---------------------------------------------------------------------------------------------------------------------
// Stirling

/** ln√(2π) */
export const LN_SQRT_2PI = 0.5 * Math.log(2 * Math.PI);

/** C₀ = 1.5 ln 1.5 − 0.5 and the line 1 − C₀ below every dₖ */
export const C0 = 1.5 * Math.log(1.5) - 0.5;
export const D_LOWER = 1 - C0;

const lnCum: number[] = [0, 0];

/** ln n! as a sum of logs (n ≥ 0) */
export function lnFactorial(n: number): number {
  checkN(n, 100000);
  for (let k = lnCum.length; k <= n; k++) lnCum[k] = lnCum[k - 1] + Math.log(k);
  return lnCum[n];
}

/** dₙ = ln n! − (n + ½)ln n + n (n ≥ 1; d₁ = 1) */
export const stirlingD = (n: number): number => lnFactorial(n) - (n + 0.5) * Math.log(n) + n;

/** n!/(√(2πn)(n/e)ⁿ), through the logs (n ≥ 1) */
export const stirlingRatio = (n: number): number => Math.exp(stirlingD(n) - LN_SQRT_2PI);

/** ∫ₖ^{k+1} ln x dx − (ln k + ln(k + 1))/2 = (k + ½)ln(1 + 1/k) − 1 = dₖ − dₖ₊₁ (k ≥ 1) */
export const chordGap = (k: number): number => (k + 0.5) * Math.log1p(1 / k) - 1;
