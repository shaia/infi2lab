/**
 * MODEL SPECIFICATION
 *
 * System:        a sequence of functions f_n on a domain D (an interval, possibly with an open end, possibly restricted by a
 *                parameter a), its pointwise limit f, the supremum distance d_n = sup_D |f_n - f|, the point x_n* where it is
 *                attained (or, when it is not attained, the end the supremum is approached at), a moving point sequence x_n
 *                with |f_n(x_n) - f(x_n)| in closed form, and, for the Dini mode, the bad set
 *                E_n(eps) = {x in D : |f_n(x) - f(x)| >= eps}. Ten presets: x^n, x e^(-n x^2), sqrt(x + 1/n), nx/(1 + nx),
 *                arctan(nx), the tent, 1/(1 + nx), x^(1 + 1/n), n sin(x/n), |x|^(1 + 1/n).
 * Dynamics:      none; the "time" is n.
 * Boundary:      n in [1, 1000] on the figure (leastN searches beyond, to 10^9); eps in [0.001, 0.5]; a in the preset's range.
 * Ignored:       uniformity is never inferred from a window or a grid: d_n comes from a closed form per preset (each is derived
 *                in the lesson or follows from the sign of a derivative); a grid supremum is only a cross-check in the tests.
 * Valid when:    every d_n is exact; the bad set E_n(eps) is exact where the preset's endpoints are a closed form (x^n, the
 *                square root, nx/(1 + nx), arctan, the tent, 1/(1 + nx)), and otherwise a probe on a grid of at least 2000
 *                points per unit of D (plus the point x_n* itself, so that the set is empty exactly when d_n < eps), labelled
 *                "בדיקה מספרית".
 * Failure modes: x^n and x^(1+1/n) near 1 for large n (computed as exp(n ln x) and via log1p); pi - n sin(pi/n) is a difference
 *                of two numbers near pi for large n (computed as n (u - sin u) with a series for small u = pi/n); arctan(nx)
 *                near 0 for large n (the jump of the limit is returned as limitPoints, never as a steep segment); the tent's
 *                corners at 0, 1/n, 2/n (the bad set of the tent is a closed form, so the corners are never sampled).
 */

export type BandId = 'xn' | 'gauss' | 'sqrt-shift' | 'step' | 'atan' | 'tent' | 'open-end' | 'tilt' | 'nsin' | 'abs-power';

export const BAND_IDS: BandId[] = ['xn', 'gauss', 'sqrt-shift', 'step', 'atan', 'tent', 'open-end', 'tilt', 'nsin', 'abs-power'];

/** the figure's range of n */
export const N_MAX = 1000;
export const EPS_MIN = 0.001;
export const EPS_MAX = 0.5;

export interface Domain {
  lo: number;
  hi: number;
  loOpen: boolean;
  hiOpen: boolean;
}

export interface BandParam {
  key: 'a';
  min: number;
  max: number;
  step: number;
  def: number;
  /** the domain in plain text, e.g. "[0, 0.95]" and "[0, 1)" at the top stop */
  text: (a: number) => string;
}

/** the supremum distance d_n = sup_D |f_n - f| */
export interface Dist {
  value: number;
  /** plain text: a number, or an exact constant ("1", "π/2") */
  text: string;
  attained: boolean;
  /** x_n* when attained, otherwise null */
  at: number | null;
  /** when not attained: the point (or end) the supremum is approached at */
  near: number | null;
}

export interface MovingPoint {
  x: number;
  text: string;
  /** |f_n(x_n) - f(x_n)| in closed form */
  diff: number;
  diffText: string;
}

export type Fails = 'closed' | 'bounded' | 'fn-continuous' | 'f-continuous' | 'monotone';
export interface DiniInfo {
  ok: boolean;
  fails?: Fails;
}

export interface LimitPoint {
  x: number;
  /** the one-sided limits of the graph that are not the value of f (drawn hollow) */
  hollow: number[];
  /** the value of f at x (drawn filled) */
  filled: number;
}

export interface BandPreset {
  /** plain-text formula, Hebrew-free */
  label: string;
  /** [x0, x1, y0, y1] */
  window: [number, number, number, number];
  domain: (a?: number) => Domain;
  param?: BandParam;
  f: (n: number, x: number) => number;
  limit: (x: number) => number;
  limitPoints?: (a?: number) => LimitPoint[];
  d: (n: number, a?: number) => Dist;
  /** plain text of the closed form of d_n, for the lessons' read-out */
  dFormula: string;
  moving?: (n: number) => MovingPoint;
  monotoneInN: 'up' | 'down' | 'mixed' | 'none';
  /** Dini's hypotheses for the preset at its default parameter */
  dini: DiniInfo;
  /** Dini's hypotheses where they depend on the parameter a */
  diniAt?: (a?: number) => DiniInfo;
}

const HALF_PI = Math.PI / 2;

/** x^n by exp(n ln x), with 0^n = 0 */
const pow = (x: number, n: number) => (x <= 0 ? 0 : x >= 1 ? 1 : Math.exp(n * Math.log(x)));

/** u - sin u without cancellation for small u */
function uMinusSin(u: number): number {
  if (u > 0.5) return u - Math.sin(u);
  const u2 = u * u;
  // u^3/3! - u^5/5! + u^7/7! - u^9/9! + u^11/11! - u^13/13!
  return (u * u2) * (1 / 6 - u2 * (1 / 120 - u2 * (1 / 5040 - u2 * (1 / 362880 - u2 * (1 / 39916800 - u2 / 6227020800)))));
}

/** formats a distance for text: four significant figures, plain decimals down to 1e-4 */
export function distText(v: number): string {
  if (v === 0) return '0';
  const a = Math.abs(v);
  if (a >= 1e-4) return String(Number(v.toPrecision(4)));
  return v.toExponential(2);
}

const attainedAt = (value: number, at: number): Dist => ({ value, text: distText(value), attained: true, at, near: null });
const notAttained = (value: number, text: string, near: number): Dist => ({ value, text, attained: false, at: null, near });

/** a read from the param: a rounded to its step, the top stop (>= 0.995) meaning 1 */
const roundA = (a: number | undefined, def: number) => (a === undefined || !Number.isFinite(a) ? def : Math.round(a * 100) / 100);

const tiltQ = (n: number) => Math.exp(-n * Math.log1p(1 / n));
const tiltDist = (n: number): Dist => {
  const q = tiltQ(n);
  return attainedAt(q / (n + 1), q);
};

export const BAND_PRESETS: Record<BandId, BandPreset> = {
  xn: {
    label: 'xⁿ',
    window: [-0.08, 1.08, -0.12, 1.2],
    domain: (a) => {
      const aa = roundA(a, 1);
      return aa >= 0.995 ? { lo: 0, hi: 1, loOpen: false, hiOpen: true } : { lo: 0, hi: aa, loOpen: false, hiOpen: false };
    },
    param: { key: 'a', min: 0.5, max: 1, step: 0.01, def: 1, text: (a) => (roundA(a, 1) >= 0.995 ? '[0, 1)' : `[0, ${roundA(a, 1)}]`) },
    f: (n, x) => pow(x, n),
    limit: () => 0,
    d: (n, a) => {
      const aa = roundA(a, 1);
      return aa >= 0.995 ? notAttained(1, '1', 1) : attainedAt(pow(aa, n), aa);
    },
    dFormula: 'aⁿ',
    moving: (n) => ({ x: Math.exp(-Math.LN2 / n), text: 'x_n = 2^{−1/n}', diff: 0.5, diffText: '1/2' }),
    monotoneInN: 'down',
    dini: { ok: false, fails: 'closed' },
    diniAt: (a) => (roundA(a, 1) >= 0.995 ? { ok: false, fails: 'closed' } : { ok: true }),
  },
  gauss: {
    label: 'x·e^(−nx²)',
    window: [-2.2, 2.2, -0.6, 0.6],
    domain: () => ({ lo: -2, hi: 2, loOpen: false, hiOpen: false }),
    f: (n, x) => x * Math.exp(-n * x * x),
    limit: () => 0,
    d: (n) => attainedAt(Math.exp(-0.5) / Math.sqrt(2 * n), 1 / Math.sqrt(2 * n)),
    dFormula: 'e^(−1/2)/√(2n)',
    monotoneInN: 'none',
    // |f_n - f| = |x| e^(-n x^2) is decreasing in n at every x, and Dini applies to it
    dini: { ok: true },
  },
  'sqrt-shift': {
    label: '√(x + 1/n)',
    window: [-0.2, 4.2, -0.1, 2.35],
    domain: () => ({ lo: 0, hi: 4, loOpen: false, hiOpen: false }),
    f: (n, x) => Math.sqrt(x + 1 / n),
    limit: (x) => Math.sqrt(x),
    d: (n) => attainedAt(1 / Math.sqrt(n), 0),
    dFormula: '1/√n',
    monotoneInN: 'down',
    dini: { ok: true },
  },
  step: {
    label: 'nx/(1 + nx)',
    window: [-0.2, 4.2, -0.15, 1.6],
    domain: (a) => {
      const aa = roundA(a, 0);
      return aa <= 0.0001 ? { lo: 0, hi: 4, loOpen: true, hiOpen: false } : { lo: aa, hi: 4, loOpen: false, hiOpen: false };
    },
    param: { key: 'a', min: 0, max: 1, step: 0.05, def: 0, text: (a) => (roundA(a, 0) <= 0.0001 ? '(0, 4]' : `[${roundA(a, 0)}, 4]`) },
    f: (n, x) => (n * x) / (1 + n * x),
    limit: () => 1,
    d: (n, a) => {
      const aa = roundA(a, 0);
      return aa <= 0.0001 ? notAttained(1, '1', 0) : attainedAt(1 / (1 + n * aa), aa);
    },
    dFormula: '1/(1 + na)',
    moving: (n) => ({ x: 1 / n, text: 'x_n = 1/n', diff: 0.5, diffText: '1/2' }),
    monotoneInN: 'up',
    dini: { ok: false, fails: 'closed' },
    diniAt: (a) => (roundA(a, 0) <= 0.0001 ? { ok: false, fails: 'closed' } : { ok: true }),
  },
  atan: {
    label: 'arctan(nx)',
    window: [-3.3, 3.3, -2.2, 2.2],
    domain: (a) => {
      const aa = roundA(a, 0);
      return aa <= 0.0001 ? { lo: -3, hi: 3, loOpen: false, hiOpen: false } : { lo: aa, hi: 3, loOpen: false, hiOpen: false };
    },
    param: { key: 'a', min: 0, max: 1, step: 0.05, def: 0, text: (a) => (roundA(a, 0) <= 0.0001 ? '[−3, 3]' : `[${roundA(a, 0)}, 3]`) },
    f: (n, x) => Math.atan(n * x),
    limit: (x) => (x > 0 ? HALF_PI : x < 0 ? -HALF_PI : 0),
    limitPoints: (a) => (roundA(a, 0) <= 0.0001 ? [{ x: 0, hollow: [HALF_PI, -HALF_PI], filled: 0 }] : []),
    d: (n, a) => {
      const aa = roundA(a, 0);
      // pi/2 - arctan(y) = arctan(1/y) for y > 0
      return aa <= 0.0001 ? notAttained(HALF_PI, 'π/2', 0) : attainedAt(Math.atan(1 / (n * aa)), aa);
    },
    dFormula: 'π/2 − arctan(na)',
    moving: (n) => ({ x: 1 / n, text: 'x_n = 1/n', diff: Math.PI / 4, diffText: 'π/4' }),
    monotoneInN: 'up',
    dini: { ok: false, fails: 'f-continuous' },
    diniAt: (a) => (roundA(a, 0) <= 0.0001 ? { ok: false, fails: 'f-continuous' } : { ok: true }),
  },
  tent: {
    label: 'max(0, 1 − |nx − 1|)',
    window: [-0.05, 1.05, -0.15, 1.2],
    domain: () => ({ lo: 0, hi: 1, loOpen: false, hiOpen: false }),
    f: (n, x) => Math.max(0, 1 - Math.abs(n * x - 1)),
    limit: () => 0,
    d: (n) => attainedAt(1, 1 / n),
    dFormula: '1',
    monotoneInN: 'mixed',
    dini: { ok: false, fails: 'monotone' },
  },
  'open-end': {
    label: '1/(1 + nx)',
    window: [-0.05, 1.05, -0.15, 1.2],
    domain: () => ({ lo: 0, hi: 1, loOpen: true, hiOpen: false }),
    f: (n, x) => 1 / (1 + n * x),
    limit: () => 0,
    d: () => notAttained(1, '1', 0),
    dFormula: '1',
    monotoneInN: 'down',
    dini: { ok: false, fails: 'closed' },
  },
  tilt: {
    label: 'x^(1 + 1/n)',
    window: [-0.05, 1.05, -0.12, 1.3],
    domain: () => ({ lo: 0, hi: 1, loOpen: false, hiOpen: false }),
    f: (n, x) => (x <= 0 ? 0 : x >= 1 ? 1 : Math.exp((1 + 1 / n) * Math.log(x))),
    limit: (x) => x,
    d: (n) => tiltDist(n),
    dFormula: '(n/(n+1))ⁿ/(n+1)',
    monotoneInN: 'up',
    dini: { ok: true },
  },
  nsin: {
    label: 'n·sin(x/n)',
    window: [-0.15, 3.3, -0.4, 3.6],
    domain: () => ({ lo: 0, hi: Math.PI, loOpen: false, hiOpen: false }),
    f: (n, x) => n * Math.sin(x / n),
    limit: (x) => x,
    d: (n) => attainedAt(n * uMinusSin(Math.PI / n), Math.PI),
    dFormula: 'π − n·sin(π/n)',
    monotoneInN: 'up',
    dini: { ok: true },
  },
  'abs-power': {
    label: '|x|^(1 + 1/n)',
    window: [-1.1, 1.1, -0.12, 1.3],
    domain: () => ({ lo: -1, hi: 1, loOpen: false, hiOpen: false }),
    f: (n, x) => (x === 0 ? 0 : Math.exp((1 + 1 / n) * Math.log(Math.min(1, Math.abs(x))))),
    limit: (x) => Math.abs(x),
    d: (n) => tiltDist(n),
    dFormula: '(n/(n+1))ⁿ/(n+1)',
    monotoneInN: 'up',
    dini: { ok: true },
  },
};

/** Dini's hypotheses for a preset at a parameter value */
export function diniFor(id: BandId, a?: number): DiniInfo {
  const p = BAND_PRESETS[id];
  return p.diniAt ? p.diniAt(a) : p.dini;
}

/** whether the moving point x_n lies in the domain (for xn: x_n <= a; for step and atan: x_n >= a) */
export function movingInDomain(id: BandId, n: number, a?: number): boolean {
  const p = BAND_PRESETS[id];
  if (!p.moving) return false;
  const x = p.moving(n).x;
  const D = p.domain(a);
  return (x > D.lo || (x === D.lo && !D.loOpen)) && (x < D.hi || (x === D.hi && !D.hiOpen));
}

/**
 * The definition's N: the least N >= 0 with d_n < eps for every n > N (d_n is non-increasing in n for every preset, so this
 * is the least N with d_(N+1) < eps), or null when d_n >= eps for every n. The search runs to n = 10^9.
 */
export function leastN(id: BandId, eps: number, a?: number): number | null {
  const d = BAND_PRESETS[id].d;
  const CAP = 1e9;
  if (d(CAP, a).value >= eps) return null;
  if (d(1, a).value < eps) return 0;
  let lo = 1;
  let hi = CAP;
  while (hi - lo > 1) {
    const mid = Math.floor((lo + hi) / 2);
    if (d(mid, a).value < eps) hi = mid;
    else lo = mid;
  }
  return lo;
}

export interface Interval {
  lo: number;
  hi: number;
  loOpen: boolean;
  hiOpen: boolean;
}

export interface BadSet {
  intervals: Interval[];
  exact: boolean;
}

const closed = (lo: number, hi: number): Interval => ({ lo, hi, loOpen: false, hiOpen: false });

/** the points per unit of D that the grid probe uses */
export const PROBE_PER_UNIT = 2000;

/**
 * E_n(eps) = {x in D : |f_n(x) - f(x)| >= eps} as a list of intervals. Exact (a closed form) for xn, sqrt-shift, step, atan,
 * tent and open-end; a grid probe (>= 2000 points per unit, plus the point x_n*) for gauss, tilt, nsin and abs-power.
 */
export function badSet(id: BandId, n: number, eps: number, a?: number): BadSet {
  const p = BAND_PRESETS[id];
  const D = p.domain(a);
  const ex = (intervals: Interval[]): BadSet => ({ intervals: intervals.filter((iv) => iv.lo < iv.hi || (iv.lo === iv.hi && !iv.loOpen && !iv.hiOpen)), exact: true });
  switch (id) {
    case 'xn': {
      // x^n >= eps  <=>  x >= eps^(1/n)
      const lo = Math.exp(Math.log(eps) / n);
      if (lo > D.hi || (lo === D.hi && D.hiOpen)) return ex([]);
      return ex([{ lo, hi: D.hi, loOpen: false, hiOpen: D.hiOpen }]);
    }
    case 'sqrt-shift': {
      // sqrt(x + h) - sqrt(x) is decreasing in x; it equals eps at sqrt(x) = (h - eps^2)/(2 eps)
      const h = 1 / n;
      if (h < eps * eps) return ex([]);
      const r = (h - eps * eps) / (2 * eps);
      return ex([closed(0, Math.min(D.hi, r * r))]);
    }
    case 'step': {
      // 1 - nx/(1 + nx) = 1/(1 + nx) >= eps  <=>  x <= (1/eps - 1)/n
      const hi = Math.min(D.hi, (1 / eps - 1) / n);
      if (hi < D.lo || (hi === D.lo && D.loOpen)) return ex([]);
      return ex([{ lo: D.lo, hi, loOpen: D.loOpen, hiOpen: false }]);
    }
    case 'atan': {
      // pi/2 - arctan(n|x|) >= eps  <=>  0 < |x| <= cot(eps)/n; the value at 0 is f(0) = 0, never bad
      const r = Math.min(D.hi, 1 / (Math.tan(eps) * n));
      if (D.lo > 0) return r < D.lo ? ex([]) : ex([closed(D.lo, r)]);
      return ex([
        { lo: -r, hi: 0, loOpen: false, hiOpen: true },
        { lo: 0, hi: r, loOpen: true, hiOpen: false },
      ]);
    }
    case 'tent': {
      // 1 - |nx - 1| >= eps  <=>  eps/n <= x <= (2 - eps)/n
      const lo = eps / n;
      const hi = Math.min(1, (2 - eps) / n);
      return ex(lo <= hi ? [closed(lo, hi)] : []);
    }
    case 'open-end': {
      // 1/(1 + nx) >= eps  <=>  x <= (1/eps - 1)/n, on (0, 1]
      return ex([{ lo: 0, hi: Math.min(1, (1 / eps - 1) / n), loOpen: true, hiOpen: false }]);
    }
    default: {
      // a grid probe: runs of grid points where |f_n - f| >= eps, joined; the point x_n* is always sampled
      const len = D.hi - D.lo;
      const m = Math.max(200, Math.ceil(len * PROBE_PER_UNIT));
      const h = len / m;
      const xs: number[] = [];
      for (let i = 0; i <= m; i++) xs.push(D.lo + i * h);
      const dist = p.d(n, a);
      if (dist.at !== null) xs.push(dist.at, ...(id === 'gauss' || id === 'abs-power' ? [-dist.at] : []));
      xs.sort((u, v) => u - v);
      const out: Interval[] = [];
      let run: [number, number] | null = null;
      let prev = NaN;
      for (const x of xs) {
        if (x < D.lo || x > D.hi) continue;
        const bad = Math.abs(p.f(n, x) - p.limit(x)) >= eps;
        if (bad) {
          if (run && x - prev <= h * 1.0000001) run[1] = x;
          else {
            if (run) out.push(closed(run[0], run[1]));
            run = [x, x];
          }
        } else if (run) {
          out.push(closed(run[0], run[1]));
          run = null;
        }
        prev = x;
      }
      if (run) out.push(closed(run[0], run[1]));
      return { intervals: out, exact: false };
    }
  }
}

/** the bad set in plain text, "ריקה" when empty */
export function badText(b: BadSet): string {
  if (b.intervals.length === 0) return 'ריקה';
  const num = (v: number) => String(Number(v.toPrecision(3)));
  return b.intervals.map((iv) => `${iv.loOpen ? '(' : '['}${num(iv.lo)}, ${num(iv.hi)}${iv.hiOpen ? ')' : ']'}`).join(' ∪ ');
}

/** every point of the graph of f_n lies inside the band f ± eps (all |f_n - f| < eps) */
export function insideBand(id: BandId, n: number, eps: number, a?: number): boolean {
  const d = BAND_PRESETS[id].d(n, a);
  return d.attained ? d.value < eps : d.value <= eps;
}
