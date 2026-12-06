/**
 * MODEL SPECIFICATION
 *
 * System:        a sequence of real functions f_n on an interval I (n = 1 … nMax), its pointwise limit f, and three derived
 *                sequences of numbers: f_n(x₀) at one point, ∫_I f_n, and f_n′(x₀). Chapter 4's FunctionSequence figure
 *                (lessons 4.1, 4.5 and 4.6) draws them; chapter 5 adds presets as one entry each.
 * Dynamics:      none; the "time" is n.
 * Boundary:      n ∈ [1, nMax] (nMax per preset, 200 or 1000); x₀ in the preset's window; for the ray preset `tail-mass` the
 *                integral is over [0, ∞) by a closed form and the window shows [0, 60].
 * Ignored:       everything beyond nMax. Convergence is a theorem of the lesson, never inferred from the window: a number
 *                found by scanning n up to nMax (the N of a preset without `tailN`) is a probe and says so.
 * Valid when:    every value, integral and derivative shown as exact comes from a closed form, evaluated stably.
 * Failure modes: xⁿ and (n+1)(n+2)xⁿ(1 − x) overflow or underflow for large n: they are evaluated as exp(n·ln x), which
 *                underflows to 0 (never NaN) and cannot overflow on [0, 1]; |x|^{1+1/n} at x = 0 is 0 with derivative 0
 *                (the derivative of |x|^{1+1/n} at 0 is 0 since |x|^{1/n} → 0; the formula (1 + 1/n)·sign(x)·|x|^{1/n} is
 *                special-cased); sin(nx)/√n needs ≥ 8 samples per period when drawn (`sampleXs` gives at least
 *                16·n/(2π)·width points, capped at 20000); the bump's peak (n+2)(n/(n+1))ⁿ grows like n/e, so the y-axis
 *                rescales with n (`yWindow`, flagged by `rescalesY`) and the figure says so, never clipping silently;
 *                features narrower than a pixel (the bump's peak, the slope-one spike, xⁿ near 1) get dense extra samples
 *                around their centres, so a peak is always sampled at its top.
 *                (1 + x/n)ⁿ at n = 1 is 1 + x, which is negative at x = −2: the base is raised to the power directly there
 *                (the window's y range starts below 0).
 */

import { gaussLegendre } from '~/math/improper';

export type SeqId = 'xn' | 'exp' | 'bump' | 'n-log' | 'tail-mass' | 'abs-power' | 'sin-sqrt' | 'slope-one';

export const SEQ_IDS: SeqId[] = ['xn', 'exp', 'bump', 'n-log', 'tail-mass', 'abs-power', 'sin-sqrt', 'slope-one'];

/** the derivative of the limit at a point: a number, or 'none' where f is not differentiable */
export type DLimit = number | 'none';

export interface LimitPoint {
  x: number;
  /** the value of lim_{t→x} f(t): drawn as a hollow green point */
  hollow: number;
  /** the value f(x): drawn as a filled green point */
  filled: number;
}

export interface SeqPreset {
  id: SeqId;
  /** plain-text formula, Hebrew-free, as the chip and the aria label show it */
  label: string;
  /** [x0, x1, y0, y1]: the window; y is the range for n = 1 (see `yWindow`) */
  window: [number, number, number, number];
  /** the domain I; b may be Infinity (the ray preset) */
  domain: [number, number];
  nMax: number;
  /** default x₀ */
  x0: number;
  /** f_n(x) */
  f: (n: number, x: number) => number;
  /** f(x), the pointwise limit; null when there is none (no preset uses it) */
  limit: ((x: number) => number) | null;
  limitPoints?: LimitPoint[];
  /** f_n′(x), exact */
  df: (n: number, x: number) => number;
  /** f′(x), or 'none' */
  dlimit: (x: number) => DLimit;
  /** ∫ f_n over `intInterval`, exact */
  integral: (n: number) => number;
  /** ∫ f over `intInterval`, exact, and its text */
  limitIntegral: number;
  limitIntegralText: string;
  intInterval: [number, number];
  /** the least N with |f_n(x₀) − f(x₀)| < ε for every n > N, exact, when |f_n(x₀) − f(x₀)| decreases in n; else absent (probe scan) */
  tailN?: (x0: number, eps: number) => number;
  /** the y range depends on n and the figure says so */
  rescalesY?: boolean;
  /** x₀ snaps to this value when within `snapTol` of it */
  snap?: { to: number; tol: number };
  /** the slider step of x₀ */
  x0Step: number;
}

const TWO_PI = 2 * Math.PI;

/** x^n for x ∈ [0, 1], as exp(n ln x): 0 at x = 0, 1 at x = 1, never NaN */
const powN = (n: number, x: number): number => (x <= 0 ? 0 : x >= 1 ? 1 : Math.exp(n * Math.log(x)));

/** (1 + x/n)^p; a base that is not positive is raised directly (only n = 1, 2 on [−2, 2]) */
function basePow(n: number, x: number, p: number): number {
  const base = 1 + x / n;
  return base > 0 ? Math.exp(p * Math.log1p(x / n)) : Math.pow(base, p);
}

const sign = (x: number) => (x > 0 ? 1 : x < 0 ? -1 : 0);

/** the least N ≥ 0 with x₀^{N+1} < ε, corrected against the exact powers so rounding cannot shift it */
export function xnTailN(x0: number, eps: number): number {
  if (!(x0 > 0) || x0 >= 1) return 0;
  let N = Math.max(0, Math.ceil(Math.log(eps) / Math.log(x0)) - 1);
  while (N > 0 && Math.pow(x0, N) < eps) N--;
  while (!(Math.pow(x0, N + 1) < eps)) N++;
  return N;
}

/** the height of the bump's peak, (n+2)(n/(n+1))ⁿ, at x = n/(n+1) */
export const bumpPeak = (n: number) => (n + 2) * Math.exp(n * Math.log(n / (n + 1)));

/** sup of x e^{−x/n}/n² over [0, ∞): 1/(e n), attained at x = n */
export const tailSup = (n: number) => 1 / (Math.E * n);

/** ∫₀^{60} x e^{−x/n}/n² dx = 1 − e^{−60/n}(1 + 60/n), written as e^{−t}(e^t − 1 − t) with t = 60/n */
export function tailVisible(n: number): number {
  const t = 60 / n;
  return Math.exp(-t) * (Math.expm1(t) - t);
}

/** the maximum of x e^{−x/n}/n² over [0, 60] */
const tailMax60 = (n: number) => (n <= 60 ? tailSup(n) : (60 * Math.exp(-60 / n)) / (n * n));

export const SEQ_PRESETS: Record<SeqId, SeqPreset> = {
  xn: {
    id: 'xn',
    label: 'x^n',
    window: [0, 1, -0.1, 1.1],
    domain: [0, 1],
    nMax: 1000,
    x0: 0.5,
    f: (n, x) => powN(n, x),
    limit: (x) => (x >= 1 ? 1 : 0),
    limitPoints: [{ x: 1, hollow: 0, filled: 1 }],
    df: (n, x) => (x >= 1 ? n : x <= 0 ? (n === 1 ? 1 : 0) : n * Math.exp((n - 1) * Math.log(x))),
    dlimit: (x) => (x >= 1 ? 'none' : 0),
    integral: (n) => 1 / (n + 1),
    limitIntegral: 0,
    limitIntegralText: '0',
    intInterval: [0, 1],
    tailN: xnTailN,
    snap: { to: 1, tol: 0.005 },
    x0Step: 0.005,
  },
  exp: {
    id: 'exp',
    label: '(1 + x/n)^n',
    window: [-2, 2, -1.2, 8],
    domain: [-2, 2],
    nMax: 200,
    x0: 1,
    f: (n, x) => basePow(n, x, n),
    limit: (x) => Math.exp(x),
    df: (n, x) => basePow(n, x, n - 1),
    dlimit: (x) => Math.exp(x),
    integral: (n) => {
      const hi = basePow(n, 2, n + 1);
      const lo = basePow(n, -2, n + 1);
      return (n / (n + 1)) * (hi - lo);
    },
    limitIntegral: Math.exp(2) - Math.exp(-2),
    limitIntegralText: 'e² − e⁻²',
    intInterval: [-2, 2],
    x0Step: 0.01,
  },
  bump: {
    id: 'bump',
    label: '(n+1)(n+2) x^n (1 − x)',
    window: [0, 1, -0.1, 1.7],
    domain: [0, 1],
    nMax: 200,
    x0: 0.5,
    f: (n, x) => (n + 1) * (n + 2) * powN(n, x) * (1 - x),
    limit: () => 0,
    df: (n, x) => (x <= 0 ? ((n + 1) * (n + 2) * (n === 1 ? 1 : 0)) : x >= 1 ? -(n + 1) * (n + 2) : (n + 1) * (n + 2) * Math.exp((n - 1) * Math.log(x)) * (n - (n + 1) * x)),
    dlimit: () => 0,
    integral: () => 1,
    limitIntegral: 0,
    limitIntegralText: '0',
    intInterval: [0, 1],
    rescalesY: true,
    x0Step: 0.005,
  },
  'n-log': {
    id: 'n-log',
    label: 'n ln(1 + x/n)',
    window: [0, 1, -0.05, 1.05],
    domain: [0, 1],
    nMax: 200,
    x0: 0.5,
    f: (n, x) => n * Math.log1p(x / n),
    limit: (x) => x,
    df: (n, x) => 1 / (1 + x / n),
    dlimit: () => 1,
    integral: (n) => n * ((n + 1) * Math.log1p(1 / n) - 1),
    limitIntegral: 0.5,
    limitIntegralText: '1/2',
    intInterval: [0, 1],
    x0Step: 0.005,
  },
  'tail-mass': {
    id: 'tail-mass',
    label: 'x e^(−x/n) / n²',
    window: [0, 60, -0.02, 0.4],
    domain: [0, Infinity],
    nMax: 200,
    x0: 10,
    f: (n, x) => (x * Math.exp(-x / n)) / (n * n),
    limit: () => 0,
    df: (n, x) => (Math.exp(-x / n) * (1 - x / n)) / (n * n),
    dlimit: () => 0,
    integral: () => 1,
    limitIntegral: 0,
    limitIntegralText: '0',
    intInterval: [0, Infinity],
    rescalesY: true,
    x0Step: 0.1,
  },
  'abs-power': {
    id: 'abs-power',
    label: '|x|^(1 + 1/n)',
    window: [-1, 1, -0.1, 1.1],
    domain: [-1, 1],
    nMax: 200,
    x0: 0,
    f: (n, x) => (x === 0 ? 0 : Math.exp((1 + 1 / n) * Math.log(Math.abs(x)))),
    limit: (x) => Math.abs(x),
    df: (n, x) => (x === 0 ? 0 : (1 + 1 / n) * sign(x) * Math.exp(Math.log(Math.abs(x)) / n)),
    dlimit: (x) => (x === 0 ? 'none' : sign(x)),
    integral: (n) => (2 * n) / (2 * n + 1),
    limitIntegral: 1,
    limitIntegralText: '1',
    intInterval: [-1, 1],
    x0Step: 0.005,
  },
  'sin-sqrt': {
    id: 'sin-sqrt',
    label: 'sin(nx) / √n',
    window: [0, TWO_PI, -1.15, 1.15],
    domain: [0, TWO_PI],
    nMax: 200,
    x0: 0,
    f: (n, x) => Math.sin(n * x) / Math.sqrt(n),
    limit: () => 0,
    df: (n, x) => Math.sqrt(n) * Math.cos(n * x),
    dlimit: () => 0,
    // (1 − cos 2πn)/(n√n) = 0 for every whole n
    integral: () => 0,
    limitIntegral: 0,
    limitIntegralText: '0',
    intInterval: [0, TWO_PI],
    x0Step: 0.01,
  },
  'slope-one': {
    id: 'slope-one',
    label: 'x / (1 + n²x²)',
    window: [-1, 1, -0.6, 0.6],
    domain: [-1, 1],
    nMax: 200,
    x0: 0,
    f: (n, x) => x / (1 + n * n * x * x),
    limit: () => 0,
    df: (n, x) => (1 - n * n * x * x) / ((1 + n * n * x * x) ** 2),
    dlimit: () => 0,
    integral: () => 0,
    limitIntegral: 0,
    limitIntegralText: '0',
    intInterval: [-1, 1],
    x0Step: 0.005,
  },
};

/** the y range [y0, y1] of the top panel for this n (the preset's window, rescaled when `rescalesY`) */
export function yWindow(id: SeqId, n: number): [number, number] {
  const p = SEQ_PRESETS[id];
  if (id === 'bump') {
    const top = 1.12 * bumpPeak(n);
    return [-0.06 * top, top];
  }
  if (id === 'tail-mass') {
    const top = 1.15 * tailMax60(n);
    return [-0.06 * top, top];
  }
  return [p.window[2], p.window[3]];
}

/** the centres of features narrower than a pixel at large n, with the half-width scale of each */
function features(id: SeqId, n: number): { centers: number[]; w: number } | null {
  switch (id) {
    case 'xn':
      return { centers: [1], w: 8 / n };
    case 'bump':
      return { centers: [n / (n + 1)], w: 8 / n };
    case 'slope-one':
      return { centers: [-1 / n, 0, 1 / n], w: 6 / n };
    case 'tail-mass':
      return { centers: [n], w: n };
    default:
      return null;
  }
}

const DENSE = 40;
const SAMPLE_CAP = 20000;

/**
 * The x values at which to sample f_n for drawing: `count` uniform points over [a, b] (the window's x range, cut to the
 * domain), plus dense points around the preset's features (so a narrow peak is sampled at its top), and for sin(nx)/√n at
 * least 16·n/(2π)·(b − a) points (≥ 8 per period with room to spare), capped at 20000. Sorted, without duplicates.
 */
export function sampleXs(id: SeqId, n: number, count: number, range?: [number, number]): number[] {
  const p = SEQ_PRESETS[id];
  const a = range ? range[0] : p.window[0];
  const b = range ? range[1] : p.window[1];
  let m = Math.max(2, Math.round(count));
  if (id === 'sin-sqrt') m = Math.max(m, Math.ceil(((16 * n) / TWO_PI) * (b - a)));
  m = Math.min(m, SAMPLE_CAP);
  const xs: number[] = [];
  for (let i = 0; i <= m; i++) xs.push(a + ((b - a) * i) / m);
  const ft = features(id, n);
  if (ft) {
    for (const c of ft.centers) {
      xs.push(c);
      for (let j = 1; j <= DENSE; j++) {
        const d = (ft.w * j) / DENSE;
        xs.push(c - d, c + d);
      }
    }
  }
  const lo = Math.min(a, b);
  const hi = Math.max(a, b);
  const kept = xs.filter((x) => x >= lo && x <= hi).sort((u, v) => u - v);
  const out: number[] = [];
  for (const x of kept) if (out.length === 0 || x - out[out.length - 1] > 1e-15) out.push(x);
  return out;
}

export interface DefinitionN {
  /** the least N such that the condition holds for every n > N, or null when it still fails at n = nMax (probe only) */
  N: number | null;
  /** true when N comes from a closed form (`tailN`), false when it is a scan up to nMax */
  exact: boolean;
}

/**
 * The N of the definition for |f_n(x₀) − f(x₀)| < ε: exact where the preset has `tailN`; otherwise a scan of n = 1 … nMax
 * (the last n whose distance is ≥ ε is N), which is evidence, not a proof.
 */
export function definitionN(id: SeqId, x0: number, eps: number): DefinitionN {
  const p = SEQ_PRESETS[id];
  if (p.tailN) return { N: p.tailN(x0, eps), exact: true };
  const L = p.limit!(x0);
  for (let k = p.nMax; k >= 1; k--) {
    if (!(Math.abs(p.f(k, x0) - L) < eps)) return { N: k >= p.nMax ? null : k, exact: false };
  }
  return { N: 0, exact: false };
}

/** the task thresholds of FunctionSequence, exported for the figure and the tests */
export const taskThresholds = {
  slowPointX0: 0.99,
  slowPointEps: 0.01,
  endpointX0: 1,
  areaOneN: 30,
  slopeN: 25,
  tailMassN: 20,
  uniformAreaGap: 0.005,
} as const;

const REL = 1e-9;
export const slowPointDone = (x0: number, eps: number) => eps <= taskThresholds.slowPointEps * (1 + REL) && x0 >= taskThresholds.slowPointX0 * (1 - REL);
export const endpointDone = (x0: number) => x0 === taskThresholds.endpointX0;
export const areaOneDone = (n: number) => n >= taskThresholds.areaOneN;
export const slopeDone = (n: number, x0: number) => x0 === 0 && n >= taskThresholds.slopeN;
export const tailMassDone = (n: number) => n >= taskThresholds.tailMassN;
export const uniformAreaDone = (n: number) => Math.abs(SEQ_PRESETS['n-log'].integral(n) - 0.5) < taskThresholds.uniformAreaGap;

/** ∫ f_n over [a, b] by Gauss–Legendre; the tests' independent check */
export const quadrature = (id: SeqId, n: number, a: number, b: number, panels: number) =>
  gaussLegendre((x) => SEQ_PRESETS[id].f(n, x), a, b, panels);
