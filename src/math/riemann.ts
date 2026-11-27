/**
 * MODEL SPECIFICATION
 *
 * System:        chapter 1's Darboux sums. A bounded function f on [a, b] (ten presets, `PRESETS`), a partition
 *                P = {x₀ < x₁ < … < xₙ} of [a, b] (a strictly increasing array, first = a, last = b), the lower and
 *                upper Darboux sums L(f,P) = Σ mᵢΔxᵢ, U(f,P) = Σ MᵢΔxᵢ with mᵢ = inf, Mᵢ = sup of f on [xᵢ₋₁, xᵢ],
 *                the mesh λ(P) = max Δxᵢ, and the Riemann sum S(f,P,ξ) = Σ f(ξᵢ)Δxᵢ for tags ξᵢ ∈ [xᵢ₋₁, xᵢ].
 *                Per preset, the exact data of f: the infimum and supremum on any [c, d], the integral when f is
 *                integrable, and the accumulation function F(x) = ∫ₐˣ f when it has a closed form.
 * Dynamics:      none.
 * Boundary:      every `bounds(c, d)` is a closed form (never a maximum over a grid): monotone presets read the
 *                endpoints, `step`, `sgn` and `removable` look at which side of the jump [c, d] reaches, `sin` checks
 *                whether π/2 lies in [c, d], `sinrecip` uses the critical points 1/(π/2 + kπ) in [c, d] plus the
 *                endpoints, `dirichlet` is always [0, 1] on a nondegenerate interval, and `riemann` (Thomae) has
 *                inf 0 and sup 1/q for the least q such that some p/q lies in [c, d]. The sum of a rational preset on
 *                a rational partition is a rational number; `asFraction` recovers it from the double.
 * Ignored:       exact arithmetic: sums are doubles (the error is ~10⁻¹⁶ per term). The tag of a Dirichlet or Riemann
 *                function is judged rational iff it is within 10⁻¹² of a fraction with denominator ≤ 1000, which is
 *                how a double stands in for a rational; a random double is then "irrational" (f = 0).
 * Valid when:    P strictly increasing inside the preset's [a, b]; the intervals of `bounds` satisfy c ≤ d and lie in
 *                [a, b]; width ≥ 10⁻⁷ for `riemann` (the search for q runs up to 1/(d − c)).
 * Failure modes: a Riemann sum is a probe: it shows one tagging, never the integral. A Dirichlet or Riemann figure
 *                shows a finite sample of its points. For `sinrecip` the integral is not given (it has no closed
 *                form of the course's functions) and F is absent; for `dirichlet` there is no integral and no F.
 */

export type Partition = number[];

export type PresetId = 'x2' | 'sqrt' | 'step' | 'dirichlet' | 'riemann' | 'sinrecip' | 'sgn' | 'exp' | 'sin' | 'removable';

export const PRESET_IDS: PresetId[] = ['x2', 'sqrt', 'step', 'dirichlet', 'riemann', 'sinrecip', 'sgn', 'exp', 'sin', 'removable'];

/** A stretch of the graph where f is given by one formula `f` (it may be left or right open: the marks say so). */
export interface Piece {
  x0: number;
  x1: number;
  f: (x: number) => number;
}

/** A point of the graph drawn on its own: filled = f takes the value there, hollow = the graph only approaches it. */
export interface Mark {
  x: number;
  y: number;
  filled: boolean;
}

export interface Preset {
  /** Hebrew name of the function, for chips */
  label: string;
  /** plain-text formula (isolate it with LRI/PDI inside Hebrew) */
  formula: string;
  a: number;
  b: number;
  f: (x: number) => number;
  /** exact [inf, sup] of f on [c, d], a ≤ c ≤ d ≤ b */
  bounds: (c: number, d: number) => [number, number];
  /** ∫ₐᵇ f when f is integrable and the value is known */
  integral?: number;
  /** F(x) = ∫ₐˣ f, exact */
  F?: (x: number) => number;
  /** f is Riemann integrable */
  integrable: boolean;
  /** sums on rational partitions are rational: they can be shown as fractions */
  rational: boolean;
  /** how the graph is drawn: formula pieces and marks, or a finite sample of points */
  kind: 'curve' | 'dirichlet' | 'riemann';
  pieces: Piece[];
  marks: Mark[];
  /** points where f is not continuous (jumps and the removable point) */
  jumps: number[];
  /** the limits of f from the left and from the right at x (equal to f(x) where f is continuous) */
  oneSided: (x: number) => [number, number];
}

const near = (x: number, c: number) => Math.abs(x - c) < 1e-9;

/**
 * The least denominator q ≤ maxDen with |x − p/q| < tol, as {p, q} (lowest terms because q is least), else null.
 * A double stands in for a rational when it is within tol of a fraction with a small denominator.
 */
export function asFraction(x: number, maxDen = 1000, tol = 1e-12): { p: number; q: number } | null {
  if (!Number.isFinite(x)) return null;
  for (let q = 1; q <= maxDen; q++) {
    const p = Math.round(x * q);
    if (Math.abs(x - p / q) < tol * Math.max(1, Math.abs(x))) return { p, q };
  }
  return null;
}

/** Riemann's function at x: 1/q when x = p/q in lowest terms (q ≤ 1000), else 0 (x is taken as irrational). */
const thomae = (x: number): number => {
  const fr = asFraction(x);
  return fr ? 1 / fr.q : 0;
};

/** sup of Thomae's function on [c, d]: 1/q for the least q such that some p/q ∈ [c, d]; c < d. */
function thomaeSup(c: number, d: number): number {
  const qMax = Math.ceil(1 / (d - c)) + 1;
  for (let q = 1; q <= qMax; q++) {
    if (Math.ceil(c * q - 1e-9) <= Math.floor(d * q + 1e-9)) return 1 / q;
  }
  return 0;
}

const sinrecip = (x: number): number => (x === 0 ? 0 : Math.sin(1 / x));

/** exact range of sin(1/x) on [c, d] ⊂ [0, 1] */
function sinrecipBounds(c: number, d: number): [number, number] {
  if (c <= 0) return d > 0 ? [-1, 1] : [0, 0];
  let lo = Math.min(sinrecip(c), sinrecip(d));
  let hi = Math.max(sinrecip(c), sinrecip(d));
  // critical points x = 1/(π/2 + kπ), k ≥ 0, where sin(1/x) = (−1)ᵏ
  const kMin = Math.max(0, Math.ceil((1 / d - Math.PI / 2) / Math.PI));
  const kMax = Math.floor((1 / c - Math.PI / 2) / Math.PI);
  if (kMax >= kMin) {
    if (kMax > kMin) {
      lo = -1;
      hi = 1;
    } else if (kMin % 2 === 0) hi = 1;
    else lo = -1;
  }
  return [lo, hi];
}

const smooth = (a: number, b: number, f: (x: number) => number): Piece[] => [{ x0: a, x1: b, f }];

export const PRESETS: Record<PresetId, Preset> = {
  x2: {
    label: 'פרבולה',
    formula: 'x²',
    a: 0,
    b: 1,
    f: (x) => x * x,
    bounds: (c, d) => [c * c, d * d],
    integral: 1 / 3,
    F: (x) => (x * x * x) / 3,
    integrable: true,
    rational: true,
    kind: 'curve',
    pieces: smooth(0, 1, (x) => x * x),
    marks: [],
    jumps: [],
    oneSided: (x) => [x * x, x * x],
  },
  sqrt: {
    label: 'שורש',
    formula: '√x',
    a: 0,
    b: 1,
    f: (x) => Math.sqrt(x),
    bounds: (c, d) => [Math.sqrt(c), Math.sqrt(d)],
    integral: 2 / 3,
    F: (x) => (2 / 3) * x ** 1.5,
    integrable: true,
    rational: false,
    kind: 'curve',
    pieces: smooth(0, 1, Math.sqrt),
    marks: [],
    jumps: [],
    oneSided: (x) => [Math.sqrt(x), Math.sqrt(x)],
  },
  step: {
    label: 'פונקציית מדרגה',
    formula: '0 על [0, ½), 1 על [½, 1]',
    a: 0,
    b: 1,
    f: (x) => (x < 0.5 ? 0 : 1),
    // [c, d] meets the left side iff c < ½ and the right side iff d ≥ ½
    bounds: (c, d) => [c < 0.5 ? 0 : 1, d >= 0.5 ? 1 : 0],
    integral: 0.5,
    F: (x) => Math.max(0, x - 0.5),
    integrable: true,
    rational: true,
    kind: 'curve',
    pieces: [
      { x0: 0, x1: 0.5, f: () => 0 },
      { x0: 0.5, x1: 1, f: () => 1 },
    ],
    marks: [
      { x: 0.5, y: 0, filled: false },
      { x: 0.5, y: 1, filled: true },
    ],
    jumps: [0.5],
    oneSided: (x) => (near(x, 0.5) ? [0, 1] : x < 0.5 ? [0, 0] : [1, 1]),
  },
  dirichlet: {
    label: 'דיריכלה',
    formula: '1 ברציונליים, 0 באי-רציונליים',
    a: 0,
    b: 1,
    f: (x) => (asFraction(x) ? 1 : 0),
    bounds: (c, d) => (d > c ? [0, 1] : [asFraction(c) ? 1 : 0, asFraction(c) ? 1 : 0]),
    integrable: false,
    rational: true,
    kind: 'dirichlet',
    pieces: [],
    marks: [],
    jumps: [],
    oneSided: () => [NaN, NaN],
  },
  riemann: {
    label: 'פונקציית רימן',
    formula: 'R(p/q) = 1/q, R(אי-רציונלי) = 0',
    a: 0,
    b: 1,
    f: thomae,
    bounds: (c, d) => (d > c ? [0, thomaeSup(c, d)] : [thomae(c), thomae(c)]),
    integral: 0,
    integrable: true,
    rational: true,
    kind: 'riemann',
    pieces: [],
    marks: [],
    jumps: [],
    oneSided: () => [NaN, NaN],
  },
  sinrecip: {
    label: 'sin(1/x)',
    formula: 'sin(1/x), f(0) = 0',
    a: 0,
    b: 1,
    f: sinrecip,
    bounds: sinrecipBounds,
    integrable: true,
    rational: false,
    kind: 'curve',
    pieces: smooth(0, 1, sinrecip),
    marks: [{ x: 0, y: 0, filled: true }],
    jumps: [0],
    oneSided: () => [NaN, NaN],
  },
  sgn: {
    label: 'סימן',
    formula: 'sgn x',
    a: -1,
    b: 1,
    f: (x) => Math.sign(x),
    bounds: (c, d) => {
      const sup = d > 0 ? 1 : d === 0 ? 0 : -1;
      const inf = c < 0 ? -1 : c === 0 ? 0 : 1;
      return [inf, sup];
    },
    integral: 0,
    F: (x) => Math.abs(x) - 1,
    integrable: true,
    rational: true,
    kind: 'curve',
    pieces: [
      { x0: -1, x1: 0, f: () => -1 },
      { x0: 0, x1: 1, f: () => 1 },
    ],
    marks: [
      { x: 0, y: -1, filled: false },
      { x: 0, y: 1, filled: false },
      { x: 0, y: 0, filled: true },
    ],
    jumps: [0],
    oneSided: (x) => (near(x, 0) ? [-1, 1] : x < 0 ? [-1, -1] : [1, 1]),
  },
  exp: {
    label: 'מעריכית',
    formula: 'eˣ',
    a: 0,
    b: 1,
    f: Math.exp,
    bounds: (c, d) => [Math.exp(c), Math.exp(d)],
    integral: Math.E - 1,
    F: (x) => Math.exp(x) - 1,
    integrable: true,
    rational: false,
    kind: 'curve',
    pieces: smooth(0, 1, Math.exp),
    marks: [],
    jumps: [],
    oneSided: (x) => [Math.exp(x), Math.exp(x)],
  },
  sin: {
    label: 'סינוס',
    formula: 'sin x',
    a: 0,
    b: Math.PI,
    f: Math.sin,
    // sin is concave on [0, π]: the infimum is at an endpoint, the supremum at π/2 when it lies inside
    bounds: (c, d) => [Math.min(Math.sin(c), Math.sin(d)), c <= Math.PI / 2 && Math.PI / 2 <= d ? 1 : Math.max(Math.sin(c), Math.sin(d))],
    integral: 2,
    F: (x) => 1 - Math.cos(x),
    integrable: true,
    rational: false,
    kind: 'curve',
    pieces: smooth(0, Math.PI, Math.sin),
    marks: [],
    jumps: [],
    oneSided: (x) => [Math.sin(x), Math.sin(x)],
  },
  removable: {
    label: 'נקודה מוזזת',
    formula: 'x, ובנקודה 1 הערך 3',
    a: 0,
    b: 2,
    f: (x) => (near(x, 1) ? 3 : x),
    bounds: (c, d) => {
      if (c === d) return [near(c, 1) ? 3 : c, near(c, 1) ? 3 : c];
      // the graph of x on [c, d] approaches c from above; the one displaced point 3 only raises the supremum
      return [c, c <= 1 && 1 <= d ? 3 : d];
    },
    integral: 2,
    F: (x) => (x * x) / 2,
    integrable: true,
    rational: true,
    kind: 'curve',
    pieces: smooth(0, 2, (x) => x),
    marks: [
      { x: 1, y: 1, filled: false },
      { x: 1, y: 3, filled: true },
    ],
    jumps: [1],
    oneSided: (x) => [x, x],
  },
};

/* ---------- partitions ---------- */

/** a = x₀ < … < xₙ = b, equally spaced; the last point is exactly b. */
export function uniformPartition(a: number, b: number, n: number): Partition {
  if (!Number.isInteger(n) || n < 1) throw new RangeError(`uniformPartition: n must be a positive integer, got ${n}`);
  const P: Partition = [];
  for (let k = 0; k < n; k++) P.push(a + ((b - a) * k) / n);
  P.push(b);
  return P;
}

/** P with the point x inserted (sorted). A point outside (a, b) or already in P (within 10⁻¹²) changes nothing. */
export function refine(P: Partition, x: number): Partition {
  const a = P[0];
  const b = P[P.length - 1];
  if (!(x > a + 1e-12 && x < b - 1e-12)) return P.slice();
  let i = 0;
  while (i < P.length && P[i] < x) i++;
  if (Math.abs(P[i] - x) < 1e-12 || Math.abs(P[i - 1] - x) < 1e-12) return P.slice();
  return [...P.slice(0, i), x, ...P.slice(i)];
}

/** λ(P) = the largest width. */
export function mesh(P: Partition): number {
  let m = 0;
  for (let i = 1; i < P.length; i++) m = Math.max(m, P[i] - P[i - 1]);
  return m;
}

/* ---------- sums ---------- */

export function lowerSum(p: Preset, P: Partition): number {
  let s = 0;
  for (let i = 1; i < P.length; i++) s += p.bounds(P[i - 1], P[i])[0] * (P[i] - P[i - 1]);
  return s;
}

export function upperSum(p: Preset, P: Partition): number {
  let s = 0;
  for (let i = 1; i < P.length; i++) s += p.bounds(P[i - 1], P[i])[1] * (P[i] - P[i - 1]);
  return s;
}

export type Tag = 'left' | 'right' | 'mid' | number[];

/** the tags ξᵢ: left ends, right ends, midpoints, or the given array (length n, ξᵢ ∈ [xᵢ₋₁, xᵢ]) */
export function tagPoints(P: Partition, tag: Tag): number[] {
  const n = P.length - 1;
  if (typeof tag !== 'string') {
    if (tag.length !== n) throw new RangeError(`tagPoints: ${tag.length} tags for ${n} intervals`);
    tag.forEach((t, i) => {
      if (!(t >= P[i] && t <= P[i + 1])) throw new RangeError(`tagPoints: tag ${i} = ${t} is outside [${P[i]}, ${P[i + 1]}]`);
    });
    return tag.slice();
  }
  const out: number[] = [];
  for (let i = 0; i < n; i++) out.push(tag === 'left' ? P[i] : tag === 'right' ? P[i + 1] : (P[i] + P[i + 1]) / 2);
  return out;
}

export function riemannSum(p: Preset, P: Partition, tag: Tag): number {
  const xi = tagPoints(P, tag);
  let s = 0;
  for (let i = 0; i < xi.length; i++) s += p.f(xi[i]) * (P[i + 1] - P[i]);
  return s;
}

/** deterministic pseudo-random tags, one in each interval (mulberry32 seeded by `seed`) */
export function randomTags(P: Partition, seed: number): number[] {
  let t = (seed + 0x6d2b79f5) >>> 0;
  const next = () => {
    t = (t + 0x6d2b79f5) >>> 0;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
  const out: number[] = [];
  for (let i = 1; i < P.length; i++) out.push(P[i - 1] + next() * (P[i] - P[i - 1]));
  return out;
}
