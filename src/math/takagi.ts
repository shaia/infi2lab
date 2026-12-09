/**
 * MODEL SPECIFICATION
 *
 * System:        the sawtooth s(x) = distance from x to the nearest integer; the partial sums
 *                T_N(x) = sum_{n=0}^{N} s(2^n x) / 2^n; the Takagi function T = lim T_N; for a point x0 in [0, 1) and a level m,
 *                the dyadic interval [k/2^m, (k + 1)/2^m] containing x0 (k = floor(2^m x0)) and the slope of the chord of T over
 *                it, D_m = (T(v) - T(u)) / (v - u) = sum_{n<m} eps_n, with eps_n = +1 when the (n + 1)-th binary digit of x0
 *                is 0 and -1 when it is 1.
 * Dynamics:      none.
 * Boundary:      N in [0, 20]; m in [1, 24]; zoom level z in [0, 8] (the figure's window around x0 has width 2^(-z)); x0 a
 *                fraction p/q in [0, 1) (the figure stores it as p / 2^24, or as a preset fraction).
 * Ignored:       nothing is inferred from pixels. T is drawn as T_{N*} with N* = 22 + z, whose distance from T is at most
 *                2^(-(N*+1)) (the M-test tail of lesson 5.4.3), far below a pixel at every zoom.
 * Valid when:    T at a dyadic rational p/2^j is a finite sum (the terms n >= j vanish), computed in rational arithmetic with
 *                BigInt (takagiDyadic); T at any rational p/q is an eventually periodic sum, in closed form (takagiFraction);
 *                D_m is an integer from the binary digits, which are generated from the fraction p/q by long division, never
 *                from a float.
 * Failure modes: binary digits of a float are exact only for a short expansion, hence the fraction interface; a reduced
 *                numerator or denominator beyond 2^53 cannot be returned as a number (toNumber / takagiFraction throw a
 *                RangeError); the float T_N loses nothing for N <= 30 (2^n x is an exact scaling).
 */

/** a reduced fraction; num and den are safe integers */
export interface Frac {
  num: number;
  den: number;
}

/** x0 as an exact fraction p/q, 0 <= p < q */
export interface X0 {
  p: number;
  q: number;
}

/** x0 on the figure's grid is p / 2^24 */
export const GRID_BITS = 24;
export const GRID = 2 ** GRID_BITS;
export const N_MAX = 20;
export const M_MAX = 24;
export const Z_MAX = 8;

const big = (v: number) => BigInt(v);

function gcd(a: bigint, b: bigint): bigint {
  let x = a < 0n ? -a : a;
  let y = b < 0n ? -b : b;
  while (y !== 0n) [x, y] = [y, x % y];
  return x;
}

function toFrac(num: bigint, den: bigint): Frac {
  const g = gcd(num, den) || 1n;
  const n = num / g;
  const d = den / g;
  if (n > BigInt(Number.MAX_SAFE_INTEGER) || d > BigInt(Number.MAX_SAFE_INTEGER)) throw new RangeError('fraction too large for a number');
  return { num: Number(n), den: Number(d) };
}

/** the value of a fraction as a number */
export const toNumber = (f: Frac): number => f.num / f.den;

/** the distance from x to the nearest integer */
export function s(x: number): number {
  const r = x - Math.floor(x);
  return Math.min(r, 1 - r);
}

/** T_N(x) = sum_{n=0}^{N} s(2^n x)/2^n */
export function takagiPartial(N: number, x: number): number {
  let sum = 0;
  let w = 1;
  for (let n = 0; n <= N; n++) {
    sum += s(w * x) / w;
    w *= 2;
  }
  return sum;
}

/** T(x) drawn as T_{N*}: within 2^(-(N*+1)) of T */
export const takagi = (x: number, Nstar = 22): number => takagiPartial(Nstar, x);

/** T(p / 2^j), exact, as a reduced fraction (p any integer, 0 <= j <= 26) */
export function takagiDyadic(p: number, j: number): Frac {
  if (j <= 0) return { num: 0, den: 1 };
  const Q = 1n << big(j);
  const P = big(p);
  let numer = 0n;
  for (let n = 0; n < j; n++) {
    const r = (((P << big(n)) % Q) + Q) % Q;
    const m = r < Q - r ? r : Q - r;
    numer += m << big(j - 1 - n);
  }
  return toFrac(numer, 1n << big(2 * j - 1));
}

/**
 * T(p/q) exact for any rational: the orbit r_n = 2^n p mod q is eventually periodic, s(2^n p/q) = min(r_n, q - r_n)/q, and
 * the sum is a finite part plus a geometric series over the period.
 */
export function takagiFraction(p: number, q: number): Frac {
  const Q = big(q);
  let r = ((big(p) % Q) + Q) % Q;
  const seen = new Map<bigint, number>();
  const m: bigint[] = [];
  let n0 = 0;
  let L = 0;
  for (let n = 0; ; n++) {
    const at = seen.get(r);
    if (at !== undefined) {
      n0 = at;
      L = n - at;
      break;
    }
    seen.set(r, n);
    m.push(r < Q - r ? r : Q - r);
    r = (2n * r) % Q;
  }
  let pre = 0n;
  for (let n = 0; n < n0; n++) pre += m[n] << big(n0 - n);
  let A = 0n;
  for (let i = 0; i < L; i++) A += m[n0 + i] << big(L - 1 - i);
  const per = (1n << big(L)) - 1n;
  return toFrac(pre * per + 2n * A, Q * (1n << big(n0)) * per);
}

/** x on the figure's grid: p = round(x 2^24), clamped to [0, 2^24 - 1] */
export function snapX0(x: number): X0 {
  const p = Math.max(0, Math.min(GRID - 1, Math.round(x * GRID)));
  return { p, q: GRID };
}

export const x0Value = (x0: X0): number => x0.p / x0.q;

/** the first m binary digits of x0 = p/q (long division: exact) */
export function binaryDigits(x0: X0, m: number): number[] {
  let r = ((x0.p % x0.q) + x0.q) % x0.q;
  const out: number[] = [];
  for (let i = 0; i < m; i++) {
    r *= 2;
    if (r >= x0.q) {
      out.push(1);
      r -= x0.q;
    } else out.push(0);
  }
  return out;
}

/** the dyadic interval [k/2^m, (k+1)/2^m] containing x0 */
export function dyadicInterval(x0: X0, m: number): { k: number; u: number; v: number } {
  const k = Number(((((big(x0.p) % big(x0.q)) + big(x0.q)) % big(x0.q)) << big(m)) / big(x0.q));
  return { k, u: k / 2 ** m, v: (k + 1) / 2 ** m };
}

/** eps_0 ... eps_{m-1}: +1 for the binary digit 0, -1 for the digit 1 */
export const slopes = (x0: X0, m: number): number[] => binaryDigits(x0, m).map((d) => (d === 0 ? 1 : -1));

/** D_m = sum_{n<m} eps_n, the slope of the chord of T over the dyadic interval of level m */
export const chordSlope = (x0: X0, m: number): number => slopes(x0, m).reduce((a, b) => a + b, 0);

/** the staircase D_1 ... D_m */
export function staircase(x0: X0, m: number): number[] {
  const out: number[] = [];
  let d = 0;
  for (const e of slopes(x0, m)) {
    d += e;
    out.push(d);
  }
  return out;
}

/**
 * The corner points of T_N in [0, 1], sorted. T_N is linear between consecutive multiples of 2^(-(N+1)); at k/2^(N+1) = odd/2^b
 * (0 < k < 2^(N+1)) the slope jumps by 2(N - b) (the term b - 1 has a peak, the terms n >= b a valley), so the odd multiples of
 * 2^(-N) are NOT corners (b = N: a flat piece). The ends 0 and 1 are corners (periodic extension).
 */
export function corners(N: number): number[] {
  const top = 2 ** (N + 1);
  const out: number[] = [0];
  for (let k = 1; k < top; k++) {
    let v = 0;
    let t = k;
    while (t % 2 === 0) {
      t /= 2;
      v++;
    }
    const b = N + 1 - v;
    if (b !== N) out.push(k / top);
  }
  out.push(1);
  return out;
}

/** the tail bound sup |T - T_N| <= 2^(-(N+1)) */
export const tailBound = (N: number): number => 2 ** -(N + 1);

/** x0 as exact text: "p/2^j" reduced, "0", or the fraction itself */
export function x0Text(x0: X0): string {
  if (x0.p === 0) return '0';
  const g = Number(gcd(big(x0.p), big(x0.q)));
  const p = x0.p / g;
  const q = x0.q / g;
  if (q === 1) return String(p);
  const j = Math.log2(q);
  return Number.isInteger(j) && j > 10 ? `${p}/2^${j}` : `${p}/${q}`;
}
