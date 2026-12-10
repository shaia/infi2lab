/**
 * MODEL SPECIFICATION
 *
 * System:        (plane) a sequence x^(k) = (x₁^(k), x₂^(k)), k = 1 … K_MAX, in ℝ² with the Euclidean norm ‖·‖, a point
 *                a ∈ ℝ², and ε > 0. The ε-ball B(a, ε) = {x : ‖x − a‖ < ε}. For each k the figure reports ‖x^(k) − a‖
 *                and the coordinate gaps |x_i^(k) − a_i| (i = 1, 2), which satisfy |x_i − a_i| ≤ ‖x − a‖ ≤ √2·max_i |x_i − a_i|
 *                (טענה 7.1.4 for n = 2). Presets (PLANE_PRESETS):
 *                  spiral   a = (0.3, 0.2), x^(k) = a + r^k (cos kθ, sin kθ), r = 0.85, θ = 0.9.  ‖x^(k) − a‖ = r^k exactly.
 *                           Converges to a.
 *                  zigzag   a = (0.4, −0.2), x₁^(k) = a₁ + 0.9(−1)^k/k, x₂^(k) = a₂ + 0.9·0.7^k. The coordinates converge at
 *                           different rates (1/k against 0.7^k). Converges to a.
 *                  bounded  x^(k) = c_{k mod 4} + (0.4/k)(cos k, sin k) with c₀ = (0.7, 0.5), c₁ = (−0.6, 0.6),
 *                           c₂ = (−0.7, −0.5), c₃ = (0.5, −0.6). Bounded, not convergent (four accumulation points). The
 *                           subsequence k = 4j converges to c₀; here `a` = c₀ is the limit of that subsequence, not of x^(k).
 *                (sup) two functions on I = [0, 1] and d(f, g) = sup_{x ∈ I} |f(x) − g(x)| (טענה 7.1.11), for f_n against f
 *                (SUP_PRESETS):
 *                  sup-uniform  f_n(x) = x + sin(nx)/n, f(x) = x.  d_n = 1/n for n ≥ 2 at x = π/(2n); d_1 = sin 1 at x = 1.
 *                               d_n → 0: f_n ⇉ f on I.
 *                  sup-moving   f_n(x) = nx/(1 + n²x²), f = 0.  d_n = 1/2 at x = 1/n for every n. f_n → f pointwise, d_n ↛ 0.
 * Dynamics:      none. The figure evaluates closed forms (sup) or the terms (plane) and the least N with
 *                "every k > N has the quantity < ε" over the finite window k ≤ K_MAX (a probe: the window is all the
 *                figure ever sees; beyond it the lesson's proof decides).
 * Boundary:      N ∈ [0, K_MAX − 1]; ε ∈ [EPS_MIN, EPS_MAX]. Points with k ≤ N are drawn small and grey (the definition
 *                ignores them); the rest are filled when inside the ball and hollow when outside.
 * Ignored:       IEEE rounding (about 1e-16 on every quantity).
 * Valid when:    1 ≤ k ≤ K_MAX = 60; ε ≥ 0.02 so that the least N of every convergent preset lies inside the window
 *                (zigzag needs N = 45 at ε = 0.02; the 1/k tail is the slowest).
 * Failure modes: leastN returns null when the last term k = K_MAX still fails (no N in the window); for non-convergent
 *                presets this is the truth about the window, not a theorem about the sequence.
 *
 * A numerical probe never proves: the lessons prove convergence; tests/math/plane-sequence.test.ts checks the closed forms.
 */

import type { Vec2 } from './vec';
import { fmtNum } from './format-num';

export { fmtNum };

export const K_MAX = 60;
export const EPS_MIN = 0.02;
export const EPS_MAX = 1;

export type PlanePresetId = 'spiral' | 'zigzag' | 'bounded';
export type SupPresetId = 'sup-uniform' | 'sup-moving';
export type PresetId = PlanePresetId | SupPresetId;

export interface PlanePreset {
  id: PlanePresetId;
  /** the sequence as the figure prints it (LTR) */
  formula: string;
  /** a: the limit (spiral, zigzag) or the limit of the highlighted subsequence (bounded) */
  a: Vec2;
  /** does the whole sequence converge to a? */
  converges: boolean;
  term: (k: number) => Vec2;
  /** the highlighted subsequence (Bolzano–Weierstrass), if any */
  inSub?: (k: number) => boolean;
  subText?: string;
}

const SPIRAL_R = 0.85;
const SPIRAL_THETA = 0.9;
const SPIRAL_A: Vec2 = [0.3, 0.2];
const ZIG_A: Vec2 = [0.4, -0.2];
const CENTRES: readonly Vec2[] = [
  [0.7, 0.5],
  [-0.6, 0.6],
  [-0.7, -0.5],
  [0.5, -0.6],
];

export const PLANE_PRESETS: Record<PlanePresetId, PlanePreset> = {
  spiral: {
    id: 'spiral',
    formula: 'a + 0.85ᵏ(cos 0.9k, sin 0.9k)',
    a: SPIRAL_A,
    converges: true,
    term: (k) => [SPIRAL_A[0] + SPIRAL_R ** k * Math.cos(SPIRAL_THETA * k), SPIRAL_A[1] + SPIRAL_R ** k * Math.sin(SPIRAL_THETA * k)],
  },
  zigzag: {
    id: 'zigzag',
    formula: '(0.4 + 0.9(−1)ᵏ/k, −0.2 + 0.9·0.7ᵏ)',
    a: ZIG_A,
    converges: true,
    term: (k) => [ZIG_A[0] + (0.9 * (k % 2 === 0 ? 1 : -1)) / k, ZIG_A[1] + 0.9 * 0.7 ** k],
  },
  bounded: {
    id: 'bounded',
    formula: 'c_{k mod 4} + (0.4/k)(cos k, sin k)',
    a: CENTRES[0],
    converges: false,
    term: (k) => {
      const c = CENTRES[k % 4];
      return [c[0] + (0.4 / k) * Math.cos(k), c[1] + (0.4 / k) * Math.sin(k)];
    },
    inSub: (k) => k % 4 === 0,
    subText: 'k = 4, 8, 12, …',
  },
};

export const PLANE_IDS = Object.keys(PLANE_PRESETS) as PlanePresetId[];

/** the Euclidean distance ‖x^(k) − a‖ */
export function dist(id: PlanePresetId, k: number): number {
  if (id === 'zigzag') return Math.hypot(gap(id, k, 0), gap(id, k, 1));
  const P = PLANE_PRESETS[id];
  const t = P.term(k);
  return Math.hypot(t[0] - P.a[0], t[1] - P.a[1]);
}

/** the coordinate gap |x_i^(k) − a_i|, i = 0 or 1 */
export function gap(id: PlanePresetId, k: number, i: 0 | 1): number {
  // zigzag's gaps in closed form: (a + 0.9/k) − a rounds 0.05 at k = 18 down to 0.0499…, and the least N comes out one
  // short of the exact one at ε = 0.05 and 0.1 (the lesson's numbers are exact)
  if (id === 'zigzag') return i === 0 ? 0.9 / k : 0.9 * 0.7 ** k;
  const P = PLANE_PRESETS[id];
  return Math.abs(P.term(k)[i] - P.a[i]);
}

export type Which = 'ball' | 'x' | 'y' | 'sub';

/** the quantity a `Which` asks about at the term k; Infinity for a term the subsequence does not contain */
function quantity(id: PlanePresetId, k: number, w: Which): number {
  if (w === 'ball') return dist(id, k);
  if (w === 'x') return gap(id, k, 0);
  if (w === 'y') return gap(id, k, 1);
  return PLANE_PRESETS[id].inSub?.(k) ? dist(id, k) : -Infinity;
}

/**
 * The least N ∈ [0, K_MAX − 1] with quantity(k) < ε for every k in (N, K_MAX]; null when even k = K_MAX fails.
 * 'sub' looks only at the highlighted subsequence's terms; a preset that does not converge has no 'ball', 'x' or 'y' N.
 */
export function leastN(id: PlanePresetId, eps: number, w: Which): number | null {
  // a sequence with no limit has no N for the ball or the coordinates, whatever its last terms do in the window
  if (!PLANE_PRESETS[id].converges && w !== 'sub') return null;
  let last = -1; // the last k with the quantity ≥ ε
  for (let k = 1; k <= K_MAX; k++) if (!(quantity(id, k, w) < eps)) last = k;
  if (last === K_MAX) return null;
  return Math.max(0, last);
}

/** How many of the terms k in (N, K_MAX] are in the ball B(a, ε) */
export function insideCount(id: PlanePresetId, N: number, eps: number): { inside: number; total: number } {
  let inside = 0;
  for (let k = N + 1; k <= K_MAX; k++) if (dist(id, k) < eps) inside++;
  return { inside, total: K_MAX - N };
}

/* ---------------------------------------------------------------- sup mode */

export interface SupPreset {
  id: SupPresetId;
  /** f_n as printed */
  formula: string;
  /** f as printed */
  limitFormula: string;
  fn: (n: number, x: number) => number;
  f: (x: number) => number;
  /** d_n = sup_{[0,1]} |f_n − f| and a point where it is attained, in closed form */
  d: (n: number) => { d: number; at: number };
  uniform: boolean;
}

export const SUP_PRESETS: Record<SupPresetId, SupPreset> = {
  'sup-uniform': {
    id: 'sup-uniform',
    formula: 'x + sin(nx)/n',
    limitFormula: 'x',
    fn: (n, x) => x + Math.sin(n * x) / n,
    f: (x) => x,
    d: (n) => (n === 1 ? { d: Math.sin(1), at: 1 } : { d: 1 / n, at: Math.PI / (2 * n) }),
    uniform: true,
  },
  'sup-moving': {
    id: 'sup-moving',
    formula: 'nx/(1 + n²x²)',
    limitFormula: '0',
    fn: (n, x) => (n * x) / (1 + n * n * x * x),
    f: () => 0,
    d: (n) => ({ d: 0.5, at: 1 / n }),
    uniform: false,
  },
};

export const SUP_IDS = Object.keys(SUP_PRESETS) as SupPresetId[];

export const isSupId = (id: string): id is SupPresetId => id in SUP_PRESETS;
export const isPlaneId = (id: string): id is PlanePresetId => id in PLANE_PRESETS;

/** d_n by direct evaluation on a grid of 20001 points: a probe, a lower estimate of the exact sup */
export function supScan(id: SupPresetId, n: number, N = 20000): number {
  const P = SUP_PRESETS[id];
  let m = 0;
  for (let i = 0; i <= N; i++) {
    const x = i / N;
    m = Math.max(m, Math.abs(P.fn(n, x) - P.f(x)));
  }
  return m;
}

/** the least N ∈ [0, K_MAX − 1] with d_k < ε for all k in (N, K_MAX]; null when d_{K_MAX} ≥ ε */
export function leastNSup(id: SupPresetId, eps: number): number | null {
  const P = SUP_PRESETS[id];
  let last = -1;
  for (let k = 1; k <= K_MAX; k++) if (!(P.d(k).d < eps)) last = k;
  if (last === K_MAX) return null;
  return Math.max(0, last);
}

/** A sentence for the screen-reader live region. */
export function describe(id: PresetId, N: number, eps: number): string {
  const e = fmtNum(Number(eps.toPrecision(3)));
  if (isSupId(id)) {
    const P = SUP_PRESETS[id];
    const d = P.d(Math.max(1, N)).d;
    return `הפונקציות ${P.formula} מול ${P.limitFormula} בקטע [0, 1]. n = ${Math.max(1, N)}, ε = ${e}. מרחק הסופרמום d_n = ${fmtNum(Number(d.toPrecision(3)))}, ${d < eps ? 'קטן מ-ε' : 'לפחות ε'}.`;
  }
  const P = PLANE_PRESETS[id];
  const { inside, total } = insideCount(id, N, eps);
  return `הסדרה ${P.formula} במישור. N = ${N}, ε = ${e}. מתוך ${total} האיברים אחרי N, ${inside} בכדור סביב הנקודה ${fmtNum(P.a[0])}, ${fmtNum(P.a[1])}.`;
}
