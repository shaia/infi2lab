/**
 * MODEL SPECIFICATION
 *
 * System:        covers of subsets of [0,1] by open intervals, and the oscillation sets D_eps, for lessons 8.2 (cover) and 8.3 (oscillation).
 *                (i) the first N rationals of [0,1], listed by denominator then numerator (0/1, 1/1, 1/2, 1/3, 2/3, 1/4, 3/4, ...);
 *                the k-th is covered by the open interval of centre q_k and length eps/2^(k+1), total exactly eps(1 - 2^-N)/2;
 *                (ii) the Cantor stages C_n (2^n closed intervals of length 3^-n, total (2/3)^n, exact fractions) and the middle-half
 *                stages C'_n (2^n of length 4^-n, total (1/2)^n);
 *                (iii) [0,1] itself: the best attempt is N equal intervals of total length eps spread evenly; the uncovered part has
 *                length 1 - eps > 0 for every eps < 1, so no cover of total < 1 exists (shown, not proved);
 *                (iv) oscillation of four functions on [0,1]: Riemann's function R (omega = 1/q at reduced p/q, 0 at irrationals),
 *                an increasing step function with jumps 2^-n at 1/(n+1), x*chi_Q (omega(x) = x) and 1_{C'} at stage n; and their sets
 *                D_eps = {omega >= eps}.
 * Dynamics:      none; the "time" is N, n or eps.
 * Boundary:      N <= 200 rationals; n <= 10 Cantor stages (1024 intervals; below a pixel at 390 px); eps in [0.001, 1] (log slider).
 * Ignored:       the infinite set itself is never drawn: a finite stage is, and the caption says so. Nothing here proves that a set
 *                has measure zero: the lesson does.
 * Valid when:    every count and every total is an exact finite computation (integers, fractions of integers) or a closed form
 *                evaluated once in floating point (eps(1 - 2^-N)/2); a "sum of the first N covering lengths" is checked against it.
 * Failure modes: interval widths below a pixel are drawn with a minimum width of 1 px by the figure, while read-outs use the exact
 *                length; 2^-N for N >= 1075 would underflow, but N <= 200; denominators 4^10 = 1048576 and 3^10 = 59049 are exact
 *                in a double; D_eps of Riemann's function is decided by q <= floor(1/eps + 1e-9), the tolerance absorbing 1/0.2.
 */

export interface Frac {
  num: number;
  den: number;
}

export interface Piece {
  lo: Frac;
  hi: Frac;
}

export interface Rational {
  p: number;
  q: number;
}

export const N_MAX = 200;
export const STAGE_MAX = 10;
export const EPS_MIN = 0.001;
export const EPS_MAX = 1;

const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
export const frac = (num: number, den: number): Frac => {
  const g = gcd(Math.abs(num), den) || 1;
  return { num: num / g, den: den / g };
};
export const fracValue = (f: Frac) => f.num / f.den;
export const fracText = (f: Frac) => (f.den === 1 ? String(f.num) : `${f.num}/${f.den}`);

/** the first N reduced fractions p/q of [0,1], q ascending then p ascending: 0/1, 1/1, 1/2, 1/3, 2/3, ... (N clamped to 1..N_MAX) */
export function rationalsByDenominator(N: number): Rational[] {
  const n = Math.max(0, Math.min(N_MAX, Math.floor(N)));
  const out: Rational[] = [];
  for (let q = 1; out.length < n; q++) {
    for (let p = 0; p <= q && out.length < n; p++) {
      if (gcd(p, q) === 1) out.push({ p, q });
    }
  }
  return out;
}

/** the total length of the first N covering intervals (lengths eps/2^(k+1), k = 1..N): eps(1 - 2^-N)/2 */
export const coverTotal = (N: number, eps: number) => (eps * (1 - 2 ** -N)) / 2;

export interface CoverInterval {
  centre: number;
  length: number;
  lo: number;
  hi: number;
}

/** the covering open intervals of the first N rationals: the k-th (k from 1) has centre q_k and length eps/2^(k+1) */
export function coverIntervals(N: number, eps: number): CoverInterval[] {
  return rationalsByDenominator(N).map(({ p, q }, i) => {
    const length = eps / 2 ** (i + 2);
    const centre = p / q;
    return { centre, length, lo: centre - length / 2, hi: centre + length / 2 };
  });
}

/** the 2^n closed intervals of the n-th Cantor stage, ends as exact fractions (lengths 3^-n) */
export function cantorStage(n: number): Piece[] {
  let cur: [number, number][] = [[0, 1]]; // numerators over 3^k
  for (let k = 0; k < n; k++) {
    const next: [number, number][] = [];
    for (const [a, b] of cur) {
      next.push([3 * a, 3 * a + (b - a)]);
      next.push([3 * b - (b - a), 3 * b]);
    }
    cur = next;
  }
  const den = 3 ** n;
  return cur.map(([a, b]) => ({ lo: frac(a, den), hi: frac(b, den) }));
}

/** the 2^n closed intervals of the n-th middle-half stage: each interval keeps its outer quarters (lengths 4^-n) */
export function middleHalfStage(n: number): Piece[] {
  let cur: [number, number][] = [[0, 1]]; // numerators over 4^k
  for (let k = 0; k < n; k++) {
    const next: [number, number][] = [];
    for (const [a, b] of cur) {
      // over 4^(k+1): the interval has length 4(b - a); its outer quarters have length (b - a)
      next.push([4 * a, 4 * a + (b - a)]);
      next.push([4 * b - (b - a), 4 * b]);
    }
    cur = next;
  }
  const den = 4 ** n;
  return cur.map(([a, b]) => ({ lo: frac(a, den), hi: frac(b, den) }));
}

/** the exact total length (2/3)^n of C_n, as the fraction 2^n/3^n */
export const cantorTotal = (n: number): Frac => ({ num: 2 ** n, den: 3 ** n });
/** the exact total length (1/2)^n of C'_n */
export const middleHalfTotal = (n: number): Frac => ({ num: 1, den: 2 ** n });

/** the least n with (2/3)^n < eps (exact integer comparison 2^n < eps 3^n); eps = 0.1 gives 6 */
export function leastCantorStage(eps: number): number {
  for (let n = 0; n < 200; n++) if (2 ** n < eps * 3 ** n) return n;
  return 200;
}

/** the least n with (1/2)^n < eps */
export function leastMiddleHalfStage(eps: number): number {
  for (let n = 0; n < 200; n++) if (1 < eps * 2 ** n) return n;
  return 200;
}

export interface Gap {
  lo: number;
  hi: number;
}

/** the best attempt to cover [0,1] with N equal open intervals of total length eps (each eps/N, centres (j - 1/2)/N) and its gaps */
export function intervalAttempt(N: number, eps: number): { cover: CoverInterval[]; gaps: Gap[]; uncovered: number } {
  const n = Math.max(1, Math.min(N_MAX, Math.floor(N)));
  const length = Math.min(1, eps) / n;
  const cover: CoverInterval[] = [];
  const gaps: Gap[] = [];
  let at = 0;
  for (let j = 1; j <= n; j++) {
    const centre = (j - 0.5) / n;
    const lo = centre - length / 2;
    const hi = centre + length / 2;
    cover.push({ centre, length, lo, hi });
    if (lo > at + 1e-12) gaps.push({ lo: at, hi: lo });
    at = hi;
  }
  if (at < 1 - 1e-12) gaps.push({ lo: at, hi: 1 });
  return { cover, gaps, uncovered: 1 - Math.min(1, eps) };
}

// ---------------------------------------------------------------- oscillation

export type OscId = 'riemann' | 'jumps' | 'xchi' | 'cantor-ind';
export const OSC_IDS: OscId[] = ['riemann', 'jumps', 'xchi', 'cantor-ind'];
export type CoverId = 'rationals' | 'cantor' | 'middle-half' | 'interval';
export const COVER_IDS: CoverId[] = ['rationals', 'cantor', 'middle-half', 'interval'];

export const JUMPS_MAX = 12;
/** the plot of Riemann's function shows the points with q <= this */
export const RIEMANN_PLOT_Q = 40;

/** the largest denominator q of a point of D_eps for Riemann's function: 1/q >= eps */
export const riemannQ = (eps: number) => Math.floor(1 / eps + 1e-9);

/** the reduced p/q of [0,1] with q <= Q, q ascending then p ascending (0/1 and 1/1 included) */
export function riemannPoints(Q: number): Rational[] {
  const out: Rational[] = [];
  for (let q = 1; q <= Q; q++) for (let p = 0; p <= q; p++) if (gcd(p, q) === 1) out.push({ p, q });
  return out;
}

/** |D_eps| for Riemann's function: 1 + sum_{q <= Q} phi(q), Q = floor(1/eps) */
export function riemannCount(eps: number): number {
  const Q = riemannQ(eps);
  const phi = Array.from({ length: Q + 1 }, (_, i) => i);
  for (let i = 2; i <= Q; i++) if (phi[i] === i) for (let j = i; j <= Q; j += i) phi[j] -= phi[j] / i;
  let s = 1;
  for (let q = 1; q <= Q; q++) s += phi[q];
  return s;
}

/** the jump points 1/(n+1) with their sizes 2^-n, n = 1..JUMPS_MAX */
export const jumpList = (): { x: number; size: number; n: number }[] =>
  Array.from({ length: JUMPS_MAX }, (_, i) => ({ n: i + 1, x: 1 / (i + 2), size: 2 ** -(i + 1) }));

/** the jumps of size >= eps (exact count by integers: 2^-n >= eps) */
export const jumpsDEps = (eps: number) => jumpList().filter((j) => j.size >= eps * (1 - 1e-12));

/** the increasing step function: the sum of the jumps 2^-n at the points 1/(n+1) that are <= x (right-continuous) */
export function jumpsF(x: number): number {
  let s = 0;
  for (const j of jumpList()) if (x >= j.x - 1e-15) s += j.size;
  return s;
}

/** D_eps of x*chi_Q: the closed interval [eps, 1] (omega(x) = x); its length */
export const xchiDEpsLength = (eps: number) => 1 - eps;

export interface OscPreset {
  id: OscId;
  label: string;
}

export const OSC_PRESETS: Record<OscId, OscPreset> = {
  riemann: { id: 'riemann', label: 'פונקציית רימן' },
  jumps: { id: 'jumps', label: 'פונקציית מדרגות' },
  xchi: { id: 'xchi', label: 'x·χ_ℚ' },
  'cantor-ind': { id: 'cantor-ind', label: '1_{C′}' },
};

export const COVER_LABEL: Record<CoverId, string> = {
  rationals: 'הרציונליים',
  cantor: 'קבוצת קנטור',
  'middle-half': 'חצי אמצעי',
  interval: 'הקטע [0,1]',
};
