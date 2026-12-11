/**
 * MODEL SPECIFICATION (chapter 8, lesson 8.1: countable sets, the figure `Countable`).
 *
 * System: (1) the diagonal enumeration of ℕ×ℕ with ℕ = {1, 2, 3, …}: the cell (m, n) is visited at place
 *   place(m, n) = (m+n−2)(m+n−1)/2 + m, and pairAt(N) is the inverse; the walk goes along the diagonal m+n = const from
 *   (1, d) to (d, 1) and then to the next diagonal. (2) The same walk over the fractions p/q (p, q ∈ ℕ; p is the first
 *   coordinate, q the second), skipping the cells with gcd(p, q) > 1: the reduced cells, in the order of the walk, list
 *   the positive rationals, each once. (3) Finite tables of decimal digits (K ≤ 8 rows, 8 digits each) and Cantor's
 *   diagonal rule: the n-th digit of y is a function of the n-th digit of the n-th row, 'five-four' (5 unless the
 *   digit is 5, then 4) or 'nine-minus' (9 − d).
 * Dynamics: none (N, the number of listed items, is the "time").
 * Boundary: N ≤ 210 cells (20 diagonals; in the rationals the N-th rational is the last one inside the first 210
 *   cells, RATIONALS_MAX); digit tables K ≤ 8 rows × 8 digits.
 * Ignored: nothing infinite is computed: every function returns a finite prefix, and the figure says so. The
 *   collision test of the 'nine-minus' rule looks only at the digits shown.
 * Valid when: arguments are integers in the ranges above.
 * Failure modes: none numerical (integers only; gcd for reduction). An argument out of range throws RangeError.
 */

export type Rule = 'five-four' | 'nine-minus';

export const N_MAX = 210;
export const TABLE_ROWS = 8;
export const TABLE_COLS = 8;

const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));

/** the place of the cell (m, n) in the diagonal walk (m, n ≥ 1) */
export function place(m: number, n: number): number {
  if (!Number.isInteger(m) || !Number.isInteger(n) || m < 1 || n < 1) throw new RangeError(`place(${m}, ${n})`);
  return ((m + n - 2) * (m + n - 1)) / 2 + m;
}

/** the cell at the N-th place of the diagonal walk: the inverse of place (N ≥ 1) */
export function pairAt(N: number): [number, number] {
  if (!Number.isInteger(N) || N < 1) throw new RangeError(`pairAt(${N})`);
  let d = 1;
  while ((d * (d + 1)) / 2 < N) d++;
  const m = N - (d * (d - 1)) / 2;
  return [m, d + 1 - m];
}

export interface Cell {
  /** the first coordinate (the numerator in the rationals walk) */
  p: number;
  /** the second coordinate (the denominator) */
  q: number;
  /** the place of the cell in the walk of all cells */
  cell: number;
}

export interface RationalEntry extends Cell {
  /** the non-reduced cells passed between the previous rational and this one, in walk order */
  skipped: Cell[];
}

const isReduced = (p: number, q: number) => gcd(p, q) === 1;

/** how many rationals lie in the first N_MAX cells of the walk: the largest N of the rationals mode */
export const RATIONALS_MAX = (() => {
  let c = 0;
  for (let k = 1; k <= N_MAX; k++) {
    const [p, q] = pairAt(k);
    if (isReduced(p, q)) c++;
  }
  return c;
})();

/** the first N positive rationals in the walk, each with the non-reduced cells skipped just before it */
export function rationalsPrefix(N: number): RationalEntry[] {
  if (!Number.isInteger(N) || N < 0 || N > RATIONALS_MAX) throw new RangeError(`rationalsPrefix(${N})`);
  const out: RationalEntry[] = [];
  let skipped: Cell[] = [];
  for (let k = 1; out.length < N; k++) {
    const [p, q] = pairAt(k);
    if (isReduced(p, q)) {
      out.push({ p, q, cell: k, skipped });
      skipped = [];
    } else {
      skipped.push({ p, q, cell: k });
    }
  }
  return out;
}

/** how many non-reduced cells the walk passed before it reached the N-th rational */
export function skippedBefore(N: number): number {
  let n = 0;
  for (const e of rationalsPrefix(N)) n += e.skipped.length;
  return n;
}

/** the digit y_n gets from the diagonal digit d */
export function diagonalDigit(d: number, rule: Rule): number {
  if (!Number.isInteger(d) || d < 0 || d > 9) throw new RangeError(`diagonalDigit(${d})`);
  return rule === 'five-four' ? (d !== 5 ? 5 : 4) : 9 - d;
}

/** the digits of y built from the first `rows.length` rows: y_i = diagonalDigit(rows[i][i]) */
export function buildY(rows: number[][], rule: Rule): number[] {
  return rows.map((r, i) => diagonalDigit(r[i], rule));
}

/** the first k decimal digits of p/q (0 < p < q), by long division: exact integers */
export function decimalDigits(p: number, q: number, k: number): number[] {
  const out: number[] = [];
  let r = p % q;
  for (let i = 0; i < k; i++) {
    r *= 10;
    out.push(Math.floor(r / q));
    r %= q;
  }
  return out;
}

export interface Collision {
  /** the index (0-based) of the row y equals */
  row: number;
  /** y written as 0.d1…dj999… */
  nines: string;
  /** the same number as a terminating decimal, "0.5" */
  terminating: string;
}

/**
 * y = 0.y_1…y_j 9 9 … 9 (the digits shown, j ≥ 1, y_j ≠ 9) equals the terminating decimal obtained by raising y_j by one and
 * cutting the nines. If a row's shown digits are that terminating decimal followed by zeros, y equals that row. Returns the
 * first such row, or null. Only the digits shown are compared; the figure labels this.
 */
export function collision(rows: number[][], y: number[]): Collision | null {
  let j = -1;
  for (let i = y.length - 1; i >= 0; i--) {
    if (y[i] !== 9) {
      j = i;
      break;
    }
  }
  if (j < 0 || j === y.length - 1) return null;
  const raised = [...y.slice(0, j), y[j] + 1, ...Array<number>(y.length - j - 1).fill(0)];
  const row = rows.findIndex((r) => raised.every((d, i) => r[i] === d));
  if (row < 0) return null;
  const head = y.slice(0, j + 1).join('');
  const term = raised.slice(0, j + 1).join('');
  return { row, nines: `0.${head}999…`, terminating: `0.${term}` };
}

export interface DigitPreset {
  label: string;
  rows: number[][];
}

export const PRESET_IDS = ['bank-free', 'trap', 'thirds'] as const;
export type PresetId = (typeof PRESET_IDS)[number];

export const PRESETS: Record<PresetId, DigitPreset> = {
  'bank-free': {
    label: 'טבלה כלשהי',
    rows: [
      [8, 2, 6, 0, 4, 7, 1, 9],
      [4, 7, 1, 9, 3, 0, 8, 2],
      [9, 0, 5, 3, 6, 1, 7, 4],
      [2, 6, 8, 4, 1, 9, 0, 5],
      [7, 3, 0, 8, 5, 2, 6, 1],
      [5, 1, 9, 6, 2, 4, 3, 8],
      [0, 8, 4, 7, 9, 5, 2, 6],
      [6, 4, 2, 1, 7, 3, 9, 0],
    ],
  },
  // x_1 = 0.5000…, and the n-th digit of x_n (n ≥ 2) is 0: nine-minus gives 0.4999… = x_1
  trap: {
    label: 'המלכודת',
    rows: [
      [5, 0, 0, 0, 0, 0, 0, 0],
      [3, 0, 7, 1, 8, 2, 4, 6],
      [6, 2, 0, 9, 1, 5, 3, 7],
      [1, 8, 4, 0, 7, 3, 9, 2],
      [7, 4, 2, 6, 0, 8, 1, 3],
      [2, 9, 6, 3, 5, 0, 4, 8],
      [8, 1, 3, 7, 2, 6, 0, 5],
      [4, 6, 9, 2, 8, 1, 5, 0],
    ],
  },
  // 1/3, 2/3, 1/7, 2/7, 3/7, 1/9, 1/6, 5/7
  thirds: {
    label: 'שברים פשוטים',
    rows: [
      [3, 3, 3, 3, 3, 3, 3, 3],
      [6, 6, 6, 6, 6, 6, 6, 6],
      [1, 4, 2, 8, 5, 7, 1, 4],
      [2, 8, 5, 7, 1, 4, 2, 8],
      [4, 2, 8, 5, 7, 1, 4, 2],
      [1, 1, 1, 1, 1, 1, 1, 1],
      [1, 6, 6, 6, 6, 6, 6, 6],
      [7, 1, 4, 2, 8, 5, 7, 1],
    ],
  },
};

/** a mutable copy of a preset's table */
export const tableOf = (id: PresetId): number[][] => PRESETS[id].rows.map((r) => [...r]);
