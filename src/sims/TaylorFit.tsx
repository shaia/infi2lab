/**
 * TaylorFit: the shared figure of lesson 2.2 and of lessons 6.6–6.8 (mode 'series').
 *   approx     the graph of f (--curve, solid) and of its Taylor polynomial Tₙ around a (--curve-2, dashed, with hollow
 *              squares along it: shape as well as colour), the centre (a, f(a)) marked; an n slider 0…12 and a zoom
 *              slider (the window [a − zoom, a + zoom]); the readout writes Tₙ with exact coefficients and the largest
 *              |f − Tₙ| on the window (a grid of 2001 points: evidence). With showRatio, a lower panel draws
 *              (f − Tₙ)(x)/(x − a)ⁿ near a, which tends to 0 (משפט 7.1.4 באינפי 1, Peano), with a hollow ring at (a, 0).
 *   remainder  the graph with an evaluation point x₁ (slider, or a click on the graph); at x₁ the true error
 *              |f(x₁) − Tₙ(x₁)| and the Lagrange bound M·|x₁ − a|^{n+1}/(n + 1)! side by side (מסקנה 7.2.2 באינפי 1, M per
 *              preset, documented in src/math/taylor.ts); with showBound, the band Tₙ ± bound between a and x₁
 *              (--eps-band) and an error bar at x₁. A lower panel plots, on a log scale, the true error (filled dot)
 *              and the bound (hollow triangle) for n = 0…12, the tolerance as a dashed --limit line, and marks the
 *              smallest n whose bound is below the tolerance (the bank's n = 7 for e and for ln 1.5).
 *   series     (lessons 6.6–6.8) the Taylor SERIES about 0. Top: f on the window (--limit, green; absent where undefined),
 *              the partial sum S_N = T_N (--curve, bold), the previous S_{N−1} faint, the interval (−R, R) as a cool band
 *              (--delta-band) in a strip under the axis, with its endpoints in the strip (filled square: converges
 *              absolutely, filled disc: conditionally, hollow ring: diverges), the point x₁ (draggable; its marker in the
 *              strip is a filled disc inside, a hollow ring outside, the endpoint's shape on the edge) and a vertical
 *              error bar between f(x₁) (green disc) and S_N(x₁) (hollow square) in --eps. The vertical range is fixed per
 *              preset: a growing S_N leaves it with arrows. Bottom: for n ≤ N, |f(x₁) − S_n(x₁)| on a log axis (filled ink
 *              dots) and the bound (--eps hollow triangles) where the preset has one, the tolerance 0.01 as a dashed
 *              --limit line. Mathematics: src/math/taylor.ts, "mode 'series'". Every number is a finite sum in doubles
 *              against a closed form: evidence at one point; the theorems are the lessons'.
 * Mathematics: src/math/taylor.ts (closed-form coefficients, never numerical derivatives). The graph is computed from
 * the exact coefficients; the ratio panel, the grid maximum and the error readout are evidence, the theorems are
 * infilab 7.1.4 and 7.2.1. Each lesson's caption says so.
 *
 * Use:   <Spread figure={TaylorFit} figureProps={{ preset: 'sin', mode: 'approx', n: 3,
 *                                                  tasks: ['match-sin', 'move-centre', 'flat-trap'] }}>
 *        <Step fig="fig-2-2a" set={{ preset: 'sqrt-at-4', a: 4, n: 1, zoom: 4, showRatio: false }}>
 *        <Spread figure={TaylorFit} figureProps={{ preset: 'exp', mode: 'remainder', n: 3, x1: 1, tol: 1e-4,
 *                                                  tasks: ['reach-tol', 'bound-vs-true'] }}>
 *        <Spread figure={TaylorFit} figureProps={{ mode: 'series', preset: 'sin', presets: ['sin', 'exp', 'flat'],
 *                                                  N: 5, x1: 3, tasks: ['far'] }}>
 *        <Step fig="fig-6-6a" set={{ preset: 'exp', N: 16, x1: 5 }}>
 *
 * PROPS (all optional except `id`, which the .astro wrapper takes from the Spread; series mode: `mode` and `preset`)
 *   preset     approx / remainder: 'exp' | 'sin' | 'cos' | 'ln1p' | 'binom-half' | 'sqrt-at-4' | 'cos-plus-x4' | 'flat'. Default 'exp'.
 *              series: 'sin' | 'cos' | 'exp' | 'ln1p' | 'arctan' | 'binom' | 'flat' | 'flat-right'. Default 'sin'.
 *              A preset is read for both: 'exp' with mode 'series' is the series preset exp.
 *   presets    the presets offered as chips (of the mode shown). Default: all of the mode. One or none listed: no chips.
 *   mode       'approx' | 'remainder' | 'series'. Default 'approx'.     modes: the modes offered as chips (default none).
 *   n          the order, an integer 0…12 (approx, remainder only). Default 3.
 *   N          (series) the number of the last power: an integer 0…120. Default 5. Slider logarithmic, ← → ±1, Shift ±10.
 *   a          the centre, snapped to the preset's centres: exp 0, 1, −1; sin 0, π/2, π; cos 0, π/2; ln1p 0, 1;
 *              sqrt-at-4 4, 1; binom-half, cos-plus-x4, flat 0 only. Default: the first listed.
 *   x1         the evaluation point. approx/remainder: snapped to 0.05 inside the preset's range, default per preset.
 *              series: snapped to 0.05 inside the window; default sin, cos 3; exp 1; ln1p, arctan, binom, flat, flat-right 0.5.
 *   window     (series) [lo, hi], the window of the upper graph and the range of x₁. Default per preset: sin, cos, exp
 *              [−12, 12] (exp's vertical range [−30, 160] clips above); ln1p [−1.5, 2]; arctan [−2, 2]; binom [−1.5, 3];
 *              flat, flat-right [−2, 2]. A step that changes the preset restores the new preset's own window.
 *   alpha      (series, binom) the exponent α of (1 + x)^α, a multiple of ½ in [−2, 4]. Default ½.
 *   tol        the target accuracy (remainder), snapped to a power of ten 10⁻¹…10⁻¹². Default 10⁻⁴.
 *   zoom       the half-width of the window around a, snapped to 0.1, 0.2, 0.5, 1, 1.5, 2, 3, π, 4, 5, 6, 8.
 *              Default per preset (sin, cos: π).
 *   showRatio  the Peano ratio panel (approx). Default false.     showBound: the bound band (remainder). Default true.
 *   tasks      task ids below. Default: the tasks of the initial mode (series: none).
 * STEP KEYS   preset, mode, n, N, a, x1, alpha, tol, zoom, showRatio, showBound (as the props). `mode` is applied first. A
 *             step that sets `preset` resets that mode's own state (approx / remainder: a, x1, zoom; series: x1 and the
 *             window) to the preset's defaults before applying the other keys; a preset that exists only in the other
 *             mode switches the mode when the step gives none. `x1` is the series x₁ in series mode. A step never ticks a task.
 * TASKS (each ticks only on the student's own change, and never in the exact state the last text step produced)
 *   match-sin      approx, preset sin, a = 0: the student set n to 9, the smallest n with max |sin − Tₙ| < 0.01 on
 *                  [−π, π] (n = 9 gives 0.006925 at ±π; n = 7 = 8 gives 0.0752).
 *   move-centre    approx, preset sqrt-at-4, a = 4: the student changed n to 2 or more, so the readout shows the
 *                  coefficient −1/64 of (x − 4)².
 *   flat-trap      approx, preset flat: the student raised n to 6 or more; the readout says every Tₙ is 0.
 *   reach-tol      remainder, preset exp, a = 0, x₁ = 1, tol 10⁻⁴: the student set n to 7.
 *   bound-vs-true  remainder, preset ln1p, a = 0, x₁ = 0.5: the student set n (or x₁, or the preset) so that n = 6,
 *                  where the readout shows the bound 1.116·10⁻³ beside the true error 7.78·10⁻⁴.
 *   (series; "ticks when the student's own change of N, x₁, α or the preset leaves the state below")
 *   far            sin, x₁ ≥ 10: |sin x₁ − S_N(x₁)| < 0.01 (least N = 29 at x₁ = 10).
 *   flat-zero      flat: N ≥ 20.
 *   exp-far        exp, x₁ = 5: error < 0.01 (least N = 16).
 *   ln-edge        ln1p: x₁ ≥ 1.2 and N ≥ 30.
 *   arctan-one     arctan, x₁ = 1: the first omitted term < 0.01 (least N = 99).
 *   binom-int      binom: the student set α to an integer 0…4.
 * CONTROLS    preset chips; centre chips; sliders n (or N, series), zoom, x₁ and the tolerance, α (binom) (dir="ltr"); the
 *             ratio / band toggle. Keyboard on the canvas: ← → change n (series: N, Shift ×10). In remainder and series mode a
 *             click or drag on the upper graph moves x₁. Reset ↺ "איפוס" returns to the props' state.
 *             Readouts: data-readout="poly" | "maxerr" | "ratio" | "point" | "error" | "bound" | "tol"; series: the number
 *             in [data-value] with its double in [data-num]:
 *               N, x1, S (S_N(x₁)), f (f(x₁), or "לא מוגדרת": no data-num), err (|f(x₁) − S_N(x₁)|; "לא מוגדרת" if f is not),
 *               bound (data-kind "lagrange" | "leibniz" | "none"; "אין חסם" has no data-num), R (data-num may be Infinity;
 *               data-ends "left,right" with abs | cond | div, or "none"), where (data-where "in" | "edge" | "out": "בפנים" |
 *               "בקצה" | "בחוץ", outside adds "הטור מתבדר כאן", from R and not from the numbers), alpha (binom only).
 * Nothing moves by itself, so there is no animation for motionAllowed() to gate; the canvas loop honours it.
 * Colours: f --curve; Tₙ --curve-2 (dashed + squares); the bound band --eps-band with --eps edges; the bound marks
 * --eps hollow triangles; the true error --curve filled dots; the tolerance line and the limit 0 of the ratio --limit.
 * Series: f --limit, S_N --curve, errors --eps, interval --delta / --delta-band, x₁ in the strip --point-in / --point-out.
 */

import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { factorial } from '~/math/analysis';
import {
  ALPHA_DEFAULT,
  ALPHA_MAX,
  ALPHA_MIN,
  IDS,
  MATCH_SIN_N,
  N_SERIES_MAX,
  PRESETS,
  SERIES_IDS,
  SERIES_PRESETS,
  boundM,
  centreLabel,
  coefText,
  horner,
  inDomain,
  isSeriesId,
  isTaylorId,
  lagrangeBound,
  maxErrorOn,
  peanoRatio,
  seriesBound,
  seriesBoundKind,
  seriesCoeffs,
  seriesEnds,
  seriesError,
  seriesF,
  seriesRadius,
  seriesWhere,
  smallestN,
  snapAlpha,
  snapCentre,
  taylorAt,
  trueError,
  type EndKind,
  type SeriesId,
  type TaylorId,
} from '~/math/taylor';
import { markTask } from '~/progress/store';
import { subscribeSteps } from '~/ui/steps';
import { useFigureCanvas, type FrameInfo, type Palette } from './core/canvas';
import { sci, superscript } from './core/format';
import { withAlpha } from './core/ink';
import { drawAxes, insetBox, makePlot, niceTicks, type Box, type Plot } from './core/plot';
import SimShell, { Slider, Toggle, WideSlider, type TaskDef } from './core/SimShell';

type Mode = 'approx' | 'remainder' | 'series';
const MODES: Mode[] = ['approx', 'remainder', 'series'];
const MODE_NAME: Record<Mode, string> = { approx: 'הקירוב', remainder: 'השארית והחסם', series: 'הטור' };
const MODE_TASKS: Record<Mode, string[]> = { approx: ['match-sin', 'move-centre', 'flat-trap'], remainder: ['reach-tol', 'bound-vs-true'], series: [] };

const N_MAX = 12;
const ZOOMS = [0.1, 0.2, 0.5, 1, 1.5, 2, 3, Math.PI, 4, 5, 6, 8];
const X1_STEP = 0.05;
const TOL_MIN = 1;
const TOL_MAX = 12;
/** series mode: N is logarithmic (N + 1 = 10^(position/500)), 500 positions per decade so that every N is reachable */
const SN_SCALE = 500;
const SN_DEFAULT = 5;
const SERIES_TOL = 0.01;
const posOfN = (N: number) => Math.round(SN_SCALE * Math.log10(N + 1));
const nOfPos = (v: number) => Math.max(0, Math.min(N_SERIES_MAX, Math.round(10 ** (v / SN_SCALE)) - 1));

/** LTR isolate (LRI … PDI) for math inside Hebrew text; no-break spaces keep the formula on one line */
const L = (s: string) => `⁦${s.replace(/ /g, ' ')}⁩`;

const SUB: Record<string, string> = { '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄', '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉' };
const subscript = (n: number) =>
  String(n)
    .split('')
    .map((c) => SUB[c] ?? c)
    .join('');
const Tn = (n: number) => `T${subscript(n)}`;

const TASK_LABEL: Record<string, string> = {
  'match-sin': `בפונקציה ${L('sin x')} סביב 0, מצאו את ה-n הקטן ביותר שעבורו ${L('|sin x − Tₙ(x)| < 0.01')} בכל הקטע ${L('[−π, π]')}.`,
  'move-centre': `בפונקציה ${L('√x')} סביב 4, הגדילו את n ל-2 לפחות, וקראו את המקדם של ${L('(x − 4)²')}.`,
  'flat-trap': `בפונקציה ${L('e^(−1/x²)')} הגדילו את n ל-6 לפחות. מה קורה לפולינום?`,
  'reach-tol': `בפונקציה ${L('eˣ')} סביב 0, עם ${L('x₁ = 1')} ודיוק ${L('10⁻⁴')}, בחרו את ה-n הקטן ביותר שהחסם של לגרנז' מבטיח.`,
  'bound-vs-true': `בפונקציה ${L('ln(1 + x)')} סביב 0, עם ${L('x₁ = 0.5')}, קבעו ${L('n = 6')} והשוו את החסם לשגיאה האמיתית.`,
  far: `בפונקציה ${L('sin x')} קבעו ${L('x₁ ≥ 10')} והגדילו את ${L('N')} עד שהשגיאה ${L('|sin x₁ − S_N(x₁)|')} קטנה מ-${L('0.01')}.`,
  'flat-zero': `בפונקציה ${L('e^(−1/x²)')} הגדילו את ${L('N')} ל-20 לפחות, וראו מה קורה לסכום החלקי ולשגיאה.`,
  'exp-far': `בפונקציה ${L('eˣ')} קבעו ${L('x₁ = 5')} והגדילו את ${L('N')} עד שהשגיאה קטנה מ-${L('0.01')}.`,
  'ln-edge': `בפונקציה ${L('ln(1 + x)')} קבעו ${L('x₁ ≥ 1.2')} והגדילו את ${L('N')} ל-30 לפחות, וראו מה קורה לסכום החלקי.`,
  'arctan-one': `בפונקציה ${L('arctan x')} קבעו ${L('x₁ = 1')} והגדילו את ${L('N')} עד שהאיבר הראשון שהושמט קטן מ-${L('0.01')}.`,
  'binom-int': `בפונקציה ${L('(1 + x)^α')} קבעו את ${L('α')} למספר שלם בין ${L('0')} ל-${L('4')}, וראו מה קורה לטור.`,
};

interface State {
  preset: TaylorId;
  mode: Mode;
  n: number;
  a: number;
  x1: number;
  /** the tolerance is 10^(−tolExp) */
  tolExp: number;
  /** index into ZOOMS */
  zoomI: number;
  showRatio: boolean;
  showBound: boolean;
  /** series mode: the preset, N, x₁, the window (null: the preset's own) and α */
  sPreset: SeriesId;
  N: number;
  sx1: number;
  winLo: number | null;
  winHi: number | null;
  alpha: number;
}

export interface TaylorFitProps {
  id: string;
  preset?: TaylorId | SeriesId;
  presets?: (TaylorId | SeriesId)[];
  mode?: Mode;
  modes?: Mode[];
  n?: number;
  N?: number;
  window?: [number, number];
  alpha?: number;
  a?: number;
  x1?: number;
  tol?: number;
  zoom?: number;
  showRatio?: boolean;
  showBound?: boolean;
  tasks?: string[];
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const fin = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

const snapN = (n: number) => clamp(Math.round(n), 0, N_MAX);
function snapX1(id: TaylorId, x: number): number {
  const r = PRESETS[id].x1;
  return Number(clamp(Math.round(x / X1_STEP) * X1_STEP, r.min, r.max).toFixed(2));
}
const tolExpOf = (tol: number) => clamp(Math.round(-Math.log10(tol)), TOL_MIN, TOL_MAX);
function zoomIndex(z: number): number {
  let best = 0;
  for (let i = 0; i < ZOOMS.length; i++) if (Math.abs(Math.log(ZOOMS[i] / z)) < Math.abs(Math.log(ZOOMS[best] / z))) best = i;
  return best;
}
const zoomText = (z: number) => (z === Math.PI ? 'π' : String(z));

function withPreset(s: State, id: TaylorId): State {
  const P = PRESETS[id];
  return { ...s, preset: id, a: P.centres[0].value, x1: P.x1.def, zoomI: zoomIndex(P.zoom) };
}

const snapN2 = (n: number) => clamp(Math.round(n), 0, N_SERIES_MAX);
/** the window of the upper graph in series mode */
const winOf = (s: State): [number, number] => [s.winLo ?? SERIES_PRESETS[s.sPreset].window[0], s.winHi ?? SERIES_PRESETS[s.sPreset].window[1]];
function snapSx1(s: State, x: number): number {
  const [lo, hi] = winOf(s);
  return Number(clamp(Math.round(x / X1_STEP) * X1_STEP, lo, hi).toFixed(2));
}
function withSeriesPreset(s: State, id: SeriesId): State {
  const next = { ...s, sPreset: id, winLo: null, winHi: null };
  return { ...next, sx1: snapSx1(next, SERIES_PRESETS[id].x1) };
}

function fresh(p: TaylorFitProps): State {
  const preset: TaylorId = isTaylorId(p.preset) ? p.preset : 'exp';
  const P = PRESETS[preset];
  const sPreset: SeriesId = isSeriesId(p.preset) ? p.preset : 'sin';
  const w = p.window;
  const hasWin = Array.isArray(w) && w.length === 2 && fin(w[0]) && fin(w[1]) && w[0] < w[1];
  const base = {
    sPreset,
    N: snapN2(fin(p.N) ? p.N : SN_DEFAULT),
    sx1: 0,
    winLo: hasWin ? w[0] : null,
    winHi: hasWin ? w[1] : null,
    alpha: snapAlpha(fin(p.alpha) ? p.alpha : ALPHA_DEFAULT),
  };
  const sx1 = snapSx1({ ...base } as State, fin(p.x1) ? p.x1 : SERIES_PRESETS[sPreset].x1);
  return {
    ...base,
    sx1,
    preset,
    mode: p.mode && MODES.includes(p.mode) ? p.mode : 'approx',
    n: snapN(fin(p.n) ? p.n : 3),
    a: snapCentre(preset, fin(p.a) ? p.a : P.centres[0].value),
    x1: snapX1(preset, fin(p.x1) ? p.x1 : P.x1.def),
    tolExp: tolExpOf(fin(p.tol) && p.tol > 0 ? p.tol : 1e-4),
    zoomI: zoomIndex(fin(p.zoom) && p.zoom > 0 ? p.zoom : P.zoom),
    showRatio: p.showRatio ?? false,
    showBound: p.showBound ?? true,
  };
}

function applyStep(prev: State, st: Record<string, unknown>): State {
  let next = { ...prev };
  const modeGiven = typeof st.mode === 'string' && MODES.includes(st.mode as Mode);
  if (modeGiven) next.mode = st.mode as Mode;
  if (typeof st.preset === 'string') {
    const old = isTaylorId(st.preset);
    const ser = isSeriesId(st.preset);
    // a preset that exists only in the other mode switches the mode when the step names none
    if (!modeGiven && next.mode === 'series' && !ser && old) next.mode = 'approx';
    if (!modeGiven && next.mode !== 'series' && !old && ser) next.mode = 'series';
    if (next.mode === 'series' ? ser : old) {
      if (next.mode === 'series') next = withSeriesPreset(next, st.preset as SeriesId);
      else next = withPreset(next, st.preset as TaylorId);
    }
  }
  if (fin(st.n)) next.n = snapN(st.n);
  if (fin(st.N)) next.N = snapN2(st.N);
  if (fin(st.alpha)) next.alpha = snapAlpha(st.alpha);
  if (fin(st.a)) next.a = snapCentre(next.preset, st.a);
  if (fin(st.x1)) {
    if (next.mode === 'series') next.sx1 = snapSx1(next, st.x1);
    else next.x1 = snapX1(next.preset, st.x1);
  }
  if (fin(st.tol) && st.tol > 0) next.tolExp = tolExpOf(st.tol);
  if (fin(st.zoom) && st.zoom > 0) next.zoomI = zoomIndex(st.zoom);
  if (typeof st.showRatio === 'boolean') next.showRatio = st.showRatio;
  if (typeof st.showBound === 'boolean') next.showBound = st.showBound;
  return next;
}

const sameState = (s: State | null, t: State) => !!s && (Object.keys(t) as (keyof State)[]).every((k) => s[k] === t[k]);

/** a number for a readout: typographic minus; small or huge numbers as a·10ⁿ */
function num(v: number, d = 6): string {
  if (!Number.isFinite(v)) return v > 0 ? '∞' : v < 0 ? '−∞' : '—';
  if (v === 0) return '0';
  if (Math.abs(v) < 1e-3 || Math.abs(v) >= 1e6) return sci(v, 3).replace(/^-/, '−');
  const t = Number(v.toFixed(d)).toString();
  return t === '-0' ? '0' : t.replace(/^-/, '−');
}
const tolText = (k: number) => `10${superscript(-k)}`;

/** the power (x − a)ᵏ as the readout writes it: x³, (x − 4)², (x + 1), (x − π/2) */
function powerText(id: TaylorId, a: number, k: number): string {
  const base = a === 0 ? 'x' : `(x ${a < 0 ? '+' : '−'} ${centreLabel(id, a).replace(/^−/, '')})`;
  return k === 1 ? base : `${base}${superscript(k)}`;
}

/** Tₙ written out with exact coefficients, term by term (each term a separate unbreakable run) */
function polyTerms(id: TaylorId, a: number, n: number): string[] {
  const out: string[] = [];
  for (let k = 0; k <= n; k++) {
    const t = coefText(id, a, k);
    if (t === '0') continue;
    const neg = t.startsWith('−');
    const abs = neg ? t.slice(1) : t;
    let body: string;
    if (k === 0) body = abs;
    else {
      const slash = abs.indexOf('/');
      const top = slash < 0 ? abs : abs.slice(0, slash);
      const bottom = slash < 0 ? '' : abs.slice(slash);
      const p = powerText(id, a, k);
      const lead = top === '1' ? '' : top;
      body = `${lead}${p}${bottom}`;
    }
    out.push(out.length === 0 ? (neg ? `−${body}` : body) : `${neg ? '−' : '+'} ${body}`);
  }
  return out.length ? out : ['0'];
}

/** the window [a − zoom, a + zoom], cut at the open end of the domain */
function windowOf(s: State): [number, number] {
  const P = PRESETS[s.preset];
  const z = ZOOMS[s.zoomI];
  let lo = s.a - z;
  let hi = s.a + z;
  if (s.mode === 'remainder') {
    lo = Math.min(lo, s.x1 - 0.1 * z);
    hi = Math.max(hi, s.x1 + 0.1 * z);
  }
  if (Number.isFinite(P.domainLo)) lo = Math.max(lo, P.domainLo);
  return [lo, hi];
}

/** math in a DOM readout: an LTR island that never wraps */
const M = (p: { children: ComponentChildren }) => (
  <bdi dir="ltr" style={{ whiteSpace: 'nowrap' }}>
    {p.children}
  </bdi>
);

/* ------------------------------------------------------------------------------------------------ drawing */

function dot(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 2 * Math.PI);
  ctx.fill();
}
function ring(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, stroke: string, paper: string) {
  ctx.fillStyle = paper;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 2 * Math.PI);
  ctx.fill();
  ctx.stroke();
}
function square(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, stroke: string, paper: string) {
  ctx.fillStyle = paper;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 1.8;
  ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
  ctx.strokeRect(x - r, y - r, 2 * r, 2 * r);
}
function triangleDown(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, stroke: string, paper: string) {
  ctx.fillStyle = paper;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(x - r, y - r * 0.8);
  ctx.lineTo(x + r, y - r * 0.8);
  ctx.lineTo(x, y + r);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}
function text(ctx: CanvasRenderingContext2D, p: Palette, t: string, x: number, y: number, color: string, align: CanvasTextAlign = 'left', size = 12) {
  ctx.save();
  ctx.font = `600 ${size}px ${p.fontUi}`;
  ctx.direction = 'ltr';
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = color;
  ctx.fillText(t, x, y);
  ctx.restore();
}
function clip(ctx: CanvasRenderingContext2D, box: Box) {
  ctx.beginPath();
  ctx.rect(box.x, box.y, box.w, box.h);
  ctx.clip();
}
/** a screen y kept within a few box-heights of the plot, so that huge values do not reach the canvas as ±1e30 */
const sy = (plot: Plot, y: number) => clamp(plot.py(y), plot.box.y - 2 * plot.box.h, plot.box.y + 3 * plot.box.h);

/** y = g(x) on [lo, hi], breaking at points outside the domain or not finite */
function curve(ctx: CanvasRenderingContext2D, plot: Plot, g: (x: number) => number, lo: number, hi: number, samples: number, ok: (x: number) => boolean) {
  ctx.beginPath();
  let started = false;
  for (let i = 0; i <= samples; i++) {
    const x = lo + ((hi - lo) * i) / samples;
    const y = ok(x) ? g(x) : NaN;
    if (!Number.isFinite(y)) {
      started = false;
      continue;
    }
    if (started) ctx.lineTo(plot.px(x), sy(plot, y));
    else ctx.moveTo(plot.px(x), sy(plot, y));
    started = true;
  }
  ctx.stroke();
}

/** the y-range of f on the window, padded and cut to the preset's clip */
function yRange(s: State, lo: number, hi: number): [number, number] {
  const P = PRESETS[s.preset];
  let ymin = Infinity;
  let ymax = -Infinity;
  for (let i = 0; i <= 400; i++) {
    const x = lo + ((hi - lo) * i) / 400;
    if (!inDomain(s.preset, x)) continue;
    const y = P.f(x);
    if (!Number.isFinite(y)) continue;
    ymin = Math.min(ymin, y);
    ymax = Math.max(ymax, y);
  }
  ymin = Math.max(ymin, P.yClip[0]);
  ymax = Math.min(ymax, P.yClip[1]);
  if (!(ymax > ymin)) [ymin, ymax] = [ymin - 0.5, ymin + 0.5];
  if (ymax - ymin < 0.4) {
    const m = (ymax + ymin) / 2;
    [ymin, ymax] = [m - 0.2, m + 0.2];
  }
  const pad = 0.14 * (ymax - ymin);
  return [ymin - pad, ymax + pad];
}

/** the upper graph: f, Tₙ, the centre; in remainder mode also x₁, the band and the error bar */
function drawGraph(ctx: CanvasRenderingContext2D, box: Box, p: Palette, s: State): Plot {
  const P = PRESETS[s.preset];
  const [lo, hi] = windowOf(s);
  const [ymin, ymax] = yRange(s, lo, hi);
  const plot = makePlot(box, { min: lo, max: hi }, { min: ymin, max: ymax });
  drawAxes(ctx, plot, p);
  const ok = (x: number) => inDomain(s.preset, x);
  ctx.save();
  clip(ctx, box);
  // the x-axis through 0, faint
  if (ymin < 0 && ymax > 0) {
    ctx.strokeStyle = p.ink3;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(box.x, plot.py(0));
    ctx.lineTo(box.x + box.w, plot.py(0));
    ctx.stroke();
  }
  // the open end of the domain: a dashed vertical line
  if (Number.isFinite(P.domainLo) && P.domainLo >= lo && P.domainLo <= hi) {
    ctx.strokeStyle = p.ink3;
    ctx.lineWidth = 1.2;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(plot.px(P.domainLo), box.y);
    ctx.lineTo(plot.px(P.domainLo), box.y + box.h);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  // the centre a: a dotted vertical guide
  ctx.strokeStyle = p.ink3;
  ctx.lineWidth = 1;
  ctx.setLineDash([2, 4]);
  ctx.beginPath();
  ctx.moveTo(plot.px(s.a), box.y);
  ctx.lineTo(plot.px(s.a), box.y + box.h);
  ctx.stroke();
  ctx.setLineDash([]);

  const T = (x: number) => taylorAt(s.preset, s.a, s.n, x);
  const bound = s.mode === 'remainder' && s.showBound && P.M && s.x1 !== s.a;
  if (bound) {
    // the band Tₙ ± M·|x − a|^{n+1}/(n + 1)! between a and x₁ (M for the interval [a, x])
    const N = 160;
    const xs = Array.from({ length: N + 1 }, (_, i) => s.a + ((s.x1 - s.a) * i) / N);
    const B = xs.map((x) => lagrangeBound(s.preset, s.a, s.n, x) ?? 0);
    ctx.fillStyle = p.epsBand;
    ctx.beginPath();
    xs.forEach((x, i) => (i ? ctx.lineTo(plot.px(x), sy(plot, T(x) + B[i])) : ctx.moveTo(plot.px(x), sy(plot, T(x) + B[i]))));
    for (let i = N; i >= 0; i--) ctx.lineTo(plot.px(xs[i]), sy(plot, T(xs[i]) - B[i]));
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = p.eps;
    ctx.lineWidth = 1.2;
    ctx.setLineDash([3, 3]);
    for (const sgn of [1, -1]) {
      ctx.beginPath();
      xs.forEach((x, i) => (i ? ctx.lineTo(plot.px(x), sy(plot, T(x) + sgn * B[i])) : ctx.moveTo(plot.px(x), sy(plot, T(x) + sgn * B[i]))));
      ctx.stroke();
    }
    ctx.setLineDash([]);
  }

  // f: solid ink
  ctx.strokeStyle = p.curve;
  ctx.lineWidth = 2.6;
  ctx.lineJoin = 'round';
  const left = Number.isFinite(P.domainLo) ? Math.max(lo, P.domainLo + 1e-6 * (hi - lo)) : lo;
  curve(ctx, plot, P.f, left, hi, 700, ok);
  // Tₙ: dashed, in the second ink, with hollow squares along it
  ctx.strokeStyle = p.curve2;
  ctx.lineWidth = 2.2;
  ctx.setLineDash([9, 5]);
  curve(ctx, plot, T, left, hi, 700, ok);
  ctx.setLineDash([]);
  for (let i = 1; i < 12; i++) {
    const x = left + ((hi - left) * i) / 12;
    const y = T(x);
    if (y >= ymin && y <= ymax) square(ctx, plot.px(x), plot.py(y), 3.6, p.curve2, p.paper);
  }
  ctx.restore();

  // the centre (a, f(a)): a filled disc with a ring of paper, labelled a under the axis
  const fa = P.f(s.a);
  if (fa >= ymin && fa <= ymax) {
    dot(ctx, plot.px(s.a), plot.py(fa), 7, p.paper);
    dot(ctx, plot.px(s.a), plot.py(fa), 5.5, p.curve);
  }
  text(ctx, p, 'a', plot.px(s.a) + 5, box.y + box.h - 5, p.ink2);

  if (s.mode === 'remainder') {
    const x1 = s.x1;
    const sx = plot.px(x1);
    ctx.save();
    clip(ctx, box);
    ctx.strokeStyle = p.ink2;
    ctx.lineWidth = 1.2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(sx, box.y);
    ctx.lineTo(sx, box.y + box.h);
    ctx.stroke();
    ctx.setLineDash([]);
    if (bound) {
      const B = lagrangeBound(s.preset, s.a, s.n, x1)!;
      const t = T(x1);
      ctx.strokeStyle = p.eps;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(sx, sy(plot, t - B));
      ctx.lineTo(sx, sy(plot, t + B));
      for (const y of [t - B, t + B]) {
        ctx.moveTo(sx - 6, sy(plot, y));
        ctx.lineTo(sx + 6, sy(plot, y));
      }
      ctx.stroke();
    }
    const fx = P.f(x1);
    const tx = T(x1);
    if (tx >= ymin && tx <= ymax) square(ctx, sx, plot.py(tx), 5, p.curve2, p.paper);
    if (fx >= ymin && fx <= ymax) dot(ctx, sx, plot.py(fx), 5, p.curve);
    ctx.restore();
    text(ctx, p, 'x₁', sx + 5, box.y + box.h - 5, p.ink2);
  }
  return plot;
}

/** the legend above the upper graph, at the left (the top-right corner holds the reset and fullscreen buttons) */
function drawLegend(ctx: CanvasRenderingContext2D, p: Palette, s: State, x: number, y: number) {
  const P = PRESETS[s.preset];
  ctx.save();
  ctx.strokeStyle = p.curve;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(x, y - 4);
  ctx.lineTo(x + 22, y - 4);
  ctx.stroke();
  ctx.restore();
  const w1 = 28;
  ctx.save();
  ctx.font = `600 12px ${p.fontUi}`;
  const fText = `f(x) = ${P.name}`;
  const fw = ctx.measureText(fText).width;
  ctx.restore();
  text(ctx, p, fText, x + w1, y, p.curve);
  const x2 = x + w1 + fw + 16;
  ctx.save();
  ctx.strokeStyle = p.curve2;
  ctx.lineWidth = 2.2;
  ctx.setLineDash([6, 4]);
  ctx.beginPath();
  ctx.moveTo(x2, y - 4);
  ctx.lineTo(x2 + 24, y - 4);
  ctx.stroke();
  ctx.setLineDash([]);
  square(ctx, x2 + 12, y - 4, 3.6, p.curve2, p.paper);
  ctx.restore();
  text(ctx, p, `${Tn(s.n)}(x)`, x2 + 30, y, p.curve2);
}

/** approx, showRatio: (f − Tₙ)(x)/(x − a)ⁿ near a, tending to 0 (Peano) */
function drawRatio(ctx: CanvasRenderingContext2D, box: Box, p: Palette, s: State) {
  const P = PRESETS[s.preset];
  const R = P.radius(s.a);
  const rho = Math.min(ZOOMS[s.zoomI], 1, R > 0 && Number.isFinite(R) ? 0.9 * R : 1);
  let lo = s.a - rho;
  const hi = s.a + rho;
  if (Number.isFinite(P.domainLo)) lo = Math.max(lo, P.domainLo + 0.02 * rho);
  const N = 400;
  const pts: [number, number][] = [];
  let m = 0;
  for (let i = 0; i <= N; i++) {
    const x = lo + ((hi - lo) * i) / N;
    if (Math.abs(x - s.a) < 1e-9 * rho) continue;
    const r = peanoRatio(s.preset, s.a, s.n, x);
    if (!Number.isFinite(r)) continue;
    pts.push([x, r]);
    m = Math.max(m, Math.abs(r));
  }
  const top = m > 0 ? m * 1.15 : 1;
  const plot = makePlot(box, { min: lo, max: hi }, { min: -top, max: top });
  drawAxes(ctx, plot, p);
  ctx.save();
  clip(ctx, box);
  ctx.strokeStyle = p.limit;
  ctx.lineWidth = 1.6;
  ctx.setLineDash([6, 4]);
  ctx.beginPath();
  ctx.moveTo(box.x, plot.py(0));
  ctx.lineTo(box.x + box.w, plot.py(0));
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = p.curve;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  let started = false;
  let prevX = -Infinity;
  for (const [x, r] of pts) {
    // the curve is not defined at a: break it there
    if (started && prevX < s.a && x > s.a) started = false;
    if (started) ctx.lineTo(plot.px(x), plot.py(r));
    else ctx.moveTo(plot.px(x), plot.py(r));
    started = true;
    prevX = x;
  }
  ctx.stroke();
  ctx.restore();
  ring(ctx, plot.px(s.a), plot.py(0), 5, p.limit, p.paper);
  text(ctx, p, `(f − ${Tn(s.n)})(x) / (x − a)${superscript(s.n)}`, box.x + 6, box.y + 14, p.ink, 'left', 11);
}

/** remainder: the true error (filled dots) and the bound (hollow triangles) for n = 0…12 on a log scale */
function drawErrors(ctx: CanvasRenderingContext2D, box: Box, p: Palette, s: State) {
  const tol = 10 ** -s.tolExp;
  const ns = Array.from({ length: N_MAX + 1 }, (_, n) => n);
  const errs = ns.map((n) => trueError(s.preset, s.a, n, s.x1));
  const bounds = ns.map((n) => lagrangeBound(s.preset, s.a, n, s.x1));
  const vals = [tol, ...errs, ...bounds.filter((b): b is number => b !== null)].filter((v) => v > 0 && Number.isFinite(v));
  const vmin = Math.max(1e-18, Math.min(...vals));
  const vmax = Math.max(...vals);
  let lo = 10 ** Math.floor(Math.log10(vmin) - 0.3);
  let hi = 10 ** Math.ceil(Math.log10(vmax) + 0.3);
  if (hi / lo < 100) [lo, hi] = [lo / 10, hi * 10];
  const plot = makePlot(
    box,
    { min: -0.6, max: N_MAX + 0.6, ticks: ns.filter((n) => n % 2 === 0 || box.w > 360), format: (v) => String(v) },
    { min: lo, max: hi, scale: 'log' },
  );
  drawAxes(ctx, plot, p);
  ctx.save();
  clip(ctx, { x: box.x, y: box.y - 6, w: box.w, h: box.h + 12 });
  // the current n: a light column
  ctx.fillStyle = withAlpha(p.ink3, 0.16);
  ctx.fillRect(plot.px(s.n - 0.45), box.y, plot.px(0.9) - plot.px(0), box.h);
  // the tolerance
  ctx.strokeStyle = p.limit;
  ctx.lineWidth = 1.8;
  ctx.setLineDash([7, 5]);
  ctx.beginPath();
  ctx.moveTo(box.x, plot.py(tol));
  ctx.lineTo(box.x + box.w, plot.py(tol));
  ctx.stroke();
  ctx.setLineDash([]);
  const yOf = (v: number) => plot.py(clamp(v, lo, hi));
  ns.forEach((n) => {
    const x = plot.px(n);
    const b = bounds[n];
    if (b !== null && b > 0) triangleDown(ctx, x, yOf(b), 5, p.eps, p.paper);
    const e = errs[n];
    if (e > 0) dot(ctx, x, yOf(e), 4, p.curve);
  });
  ctx.restore();
  text(ctx, p, tolText(s.tolExp), box.x + 6, plot.py(tol) - 4, p.limit, 'left', 11);
  // the smallest n whose bound is below the tolerance: a caret under the axis
  const star = smallestN(s.preset, s.a, s.x1, tol);
  if (star !== null && star <= N_MAX) {
    const x = plot.px(star);
    const y = box.y + box.h + 26;
    ctx.save();
    ctx.fillStyle = p.limit;
    ctx.beginPath();
    ctx.moveTo(x, y - 6);
    ctx.lineTo(x - 5, y + 2);
    ctx.lineTo(x + 5, y + 2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}


/* ------------------------------------------------------------------------------------------------ series mode */

const Sn = (n: number) => `S${subscript(n)}`;
const END_WORD: Record<EndKind, string> = { abs: 'מתכנס בהחלט (ריבוע מלא)', cond: 'מתכנס בתנאי (עיגול מלא)', div: 'מתבדר (טבעת ריקה)' };

/** an endpoint of the interval of convergence: filled square (absolute), filled disc (conditional), hollow ring (divergent) */
function endMark(ctx: CanvasRenderingContext2D, x: number, y: number, kind: EndKind, color: string, paper: string) {
  if (kind === 'abs') {
    ctx.fillStyle = color;
    ctx.fillRect(x - 4.5, y - 4.5, 9, 9);
  } else if (kind === 'cond') dot(ctx, x, y, 5, color);
  else ring(ctx, x, y, 4.5, color, paper);
}

/** an arrow at the panel's edge: the value is beyond it (up: above, down: below) */
function edgeArrow(ctx: CanvasRenderingContext2D, x: number, y: number, up: boolean, color: string) {
  const d = up ? -1 : 1;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y + 6 * d);
  ctx.lineTo(x - 5, y - 3 * d);
  ctx.lineTo(x + 5, y - 3 * d);
  ctx.closePath();
  ctx.fill();
}

const STRIP = 10;

/** the upper graph of series mode: f, S_N, S_{N−1}, the interval (−R, R) in a strip, x₁ and the error bar */
function drawSeriesGraph(ctx: CanvasRenderingContext2D, box: Box, p: Palette, s: State): Plot {
  const id = s.sPreset;
  const alpha = s.alpha;
  const [lo, hi] = winOf(s);
  const [ylo, yhi] = SERIES_PRESETS[id].yRange;
  const plot = makePlot(box, { min: lo, max: hi }, { min: ylo, max: yhi });
  drawAxes(ctx, plot, p);
  const R = seriesRadius(id, alpha);
  const N = s.N;
  const c = seriesCoeffs(id, N, alpha);
  const S = (x: number) => horner(c, N, x);
  const stripY = box.y + box.h - STRIP;
  const top = box.y + 3;
  const bot = stripY - 3;
  const f = (x: number) => seriesF(id, x, alpha);
  const ends = seriesEnds(id, alpha);

  ctx.save();
  clip(ctx, box);
  if (ylo < 0 && yhi > 0) {
    ctx.strokeStyle = p.ink3;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(box.x, plot.py(0));
    ctx.lineTo(box.x + box.w, plot.py(0));
    ctx.stroke();
  }
  // the interval (−R, R): a band in the strip under the axis, the endpoints dashed above it
  const a = Math.max(lo, -R);
  const b = Math.min(hi, R);
  ctx.fillStyle = p.deltaBand;
  ctx.fillRect(plot.px(a), stripY, plot.px(b) - plot.px(a), STRIP);
  ctx.strokeStyle = p.delta;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(plot.px(a), stripY);
  ctx.lineTo(plot.px(b), stripY);
  ctx.stroke();
  if (Number.isFinite(R)) {
    ctx.lineWidth = 1.2;
    ctx.setLineDash([4, 4]);
    for (const e of [-R, R]) {
      if (e < lo || e > hi) continue;
      ctx.beginPath();
      ctx.moveTo(plot.px(e), box.y);
      ctx.lineTo(plot.px(e), stripY);
      ctx.stroke();
    }
    ctx.setLineDash([]);
  }
  // f: green, solid, absent where it is not defined
  ctx.strokeStyle = p.limit;
  ctx.lineWidth = 2.6;
  ctx.lineJoin = 'round';
  curve(ctx, plot, f, lo, hi, 700, () => true);
  // S_{N−1} faint, S_N bold
  if (N >= 1) {
    ctx.strokeStyle = withAlpha(p.curve, 0.3);
    ctx.lineWidth = 1.6;
    curve(ctx, plot, (x) => horner(c, N - 1, x), lo, hi, 500, () => true);
  }
  ctx.strokeStyle = p.curve;
  ctx.lineWidth = 2.8;
  curve(ctx, plot, S, lo, hi, 700, () => true);
  // S_N leaves the fixed vertical range: an arrow where it does
  let side = 0;
  let arrows = 0;
  for (let i = 0; i <= 400 && arrows < 12; i++) {
    const x = lo + ((hi - lo) * i) / 400;
    const y = S(x);
    const sd = y > yhi ? 1 : y < ylo ? -1 : 0;
    if (sd !== 0 && sd !== side) {
      edgeArrow(ctx, plot.px(x), sd > 0 ? top + 4 : bot - 4, sd > 0, p.curve);
      arrows++;
    }
    side = sd;
  }
  // the endpoints ±R on the strip
  if (ends)
    for (const [e, kind] of [[-R, ends.left], [R, ends.right]] as [number, EndKind][]) if (e >= lo && e <= hi) endMark(ctx, plot.px(e), stripY + STRIP / 2, kind, p.delta, p.paper);

  // x₁: the guide, the error bar, f(x₁) and S_N(x₁)
  const x1 = s.sx1;
  const sx = plot.px(x1);
  ctx.strokeStyle = p.ink2;
  ctx.lineWidth = 1.2;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(sx, box.y);
  ctx.lineTo(sx, stripY);
  ctx.stroke();
  ctx.setLineDash([]);
  const f1 = f(x1);
  const S1 = S(x1);
  const yOf = (v: number) => clamp(plot.py(v), top, bot);
  const inRange = (v: number) => v >= ylo && v <= yhi;
  if (Number.isFinite(f1)) {
    ctx.strokeStyle = p.eps;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(sx, yOf(f1));
    ctx.lineTo(sx, yOf(S1));
    for (const v of [f1, S1]) {
      ctx.moveTo(sx - 6, yOf(v));
      ctx.lineTo(sx + 6, yOf(v));
    }
    ctx.stroke();
    if (inRange(f1)) dot(ctx, sx, plot.py(f1), 5, p.limit);
    else edgeArrow(ctx, sx, f1 > yhi ? top + 4 : bot - 4, f1 > yhi, p.limit);
  }
  if (inRange(S1)) square(ctx, sx, plot.py(S1), 5, p.curve, p.paper);
  else edgeArrow(ctx, sx, S1 > yhi ? top + 4 : bot - 4, S1 > yhi, p.curve);
  // where x₁ stands: filled disc inside, hollow ring outside, the endpoint's shape on the edge
  const w = seriesWhere(id, x1, alpha);
  const my = stripY + STRIP / 2;
  if (w === 'in') dot(ctx, sx, my, 4.5, p.pointIn);
  else if (w === 'out') ring(ctx, sx, my, 4.5, p.pointOut, p.paper);
  else if (ends) {
    const kind = x1 > 0 ? ends.right : ends.left;
    endMark(ctx, sx, my, kind, kind === 'div' ? p.pointOut : p.pointIn, p.paper);
  }
  ctx.restore();
  text(ctx, p, 'x₁', sx + 5, stripY - 5, p.ink2);
  return plot;
}

/** the legend of series mode: f (green), S_N (ink) */
function drawSeriesLegend(ctx: CanvasRenderingContext2D, p: Palette, s: State, x: number, y: number) {
  ctx.save();
  ctx.strokeStyle = p.limit;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(x, y - 4);
  ctx.lineTo(x + 22, y - 4);
  ctx.stroke();
  ctx.font = `600 12px ${p.fontUi}`;
  const name = s.sPreset === 'binom' ? `(1 + x)^${num(s.alpha, 1)}` : SERIES_PRESETS[s.sPreset].name;
  const fText = `f(x) = ${name}`;
  const fw = ctx.measureText(fText).width;
  ctx.restore();
  text(ctx, p, fText, x + 28, y, p.limit);
  const x2 = x + 28 + fw + 16;
  ctx.save();
  ctx.strokeStyle = p.curve;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(x2, y - 4);
  ctx.lineTo(x2 + 22, y - 4);
  ctx.stroke();
  ctx.restore();
  text(ctx, p, `${Sn(s.N)}(x)`, x2 + 28, y, p.curve);
}

/** the lower panel of series mode: |f(x₁) − S_n(x₁)| for n ≤ N (filled dots), the bound (hollow triangles), the tolerance */
function drawSeriesErrors(ctx: CanvasRenderingContext2D, box: Box, p: Palette, s: State) {
  const id = s.sPreset;
  const N = s.N;
  const x1 = s.sx1;
  const f1 = seriesF(id, x1, s.alpha);
  const nmax = Math.max(N, 10);
  const c = seriesCoeffs(id, N, s.alpha);
  const errs = Array.from({ length: N + 1 }, (_, n) => Math.abs(f1 - horner(c, n, x1)));
  const bounds = Array.from({ length: N + 1 }, (_, n) => seriesBound(id, n, x1));
  const vals = [SERIES_TOL, ...errs, ...bounds.filter((v): v is number => v !== null)].filter((v) => v > 0 && Number.isFinite(v));
  const vmin = Math.max(1e-16, Math.min(...vals));
  const vmax = Math.max(...vals);
  let lo = 10 ** Math.floor(Math.log10(vmin) - 0.3);
  let hi = 10 ** Math.ceil(Math.log10(vmax) + 0.3);
  if (hi / lo < 100) [lo, hi] = [lo / 10, hi * 10];
  const plot = makePlot(
    box,
    { min: -0.5, max: nmax + 0.5, ticks: niceTicks(0, nmax, box.w > 360 ? 8 : 5), format: (v) => String(v) },
    { min: lo, max: hi, scale: 'log' },
  );
  drawAxes(ctx, plot, p);
  ctx.save();
  clip(ctx, { x: box.x, y: box.y - 6, w: box.w, h: box.h + 12 });
  ctx.strokeStyle = p.limit;
  ctx.lineWidth = 1.8;
  ctx.setLineDash([7, 5]);
  ctx.beginPath();
  ctx.moveTo(box.x, plot.py(SERIES_TOL));
  ctx.lineTo(box.x + box.w, plot.py(SERIES_TOL));
  ctx.stroke();
  ctx.setLineDash([]);
  if (Number.isFinite(f1)) {
    const yv = (v: number) => plot.py(clamp(v, lo, hi));
    const r = N > 60 ? 2.2 : N > 25 ? 3 : 4;
    for (let n = 0; n <= N; n++) {
      const x = plot.px(n);
      const bd = bounds[n];
      if (bd !== null && bd > 0) triangleDown(ctx, x, yv(bd), r + 1, p.eps, p.paper);
      if (errs[n] > 0) dot(ctx, x, yv(errs[n]), r, p.curve);
    }
  }
  ctx.restore();
  text(ctx, p, '0.01', box.x + 6, plot.py(SERIES_TOL) - 4, p.limit, 'left', 11);
  text(ctx, p, `|f(x₁) − Sₙ(x₁)|, n = 0…${N}`, box.x + 2, box.y - 8, p.ink, 'left', 11);
  if (!Number.isFinite(f1)) text(ctx, p, 'הפונקציה אינה מוגדרת בנקודה הזו', box.x + box.w / 2, box.y + box.h / 2, p.ink2, 'center', 13);
}

/* ------------------------------------------------------------------------------------------------ component */

/** the top inset of the upper graph: the reset and fullscreen buttons sit over the canvas's top-right corner */
const TOP = 46;

export default function TaylorFit(props: TaylorFitProps) {
  const [s, setS] = useState<State>(() => fresh(props));
  const [live, setLive] = useState('');
  const stepState = useRef<State | null>(null);
  const graphRef = useRef<Plot | null>(null);
  const dragging = useRef(false);
  const taskIds = props.tasks ?? MODE_TASKS[fresh(props).mode];
  const tasks: TaskDef[] = taskIds.map((id) => ({ id, label: TASK_LABEL[id] ?? id }));
  const has = (t: string) => taskIds.includes(t);

  const P = PRESETS[s.preset];
  const tol = 10 ** -s.tolExp;

  /** the learner's own change: the only place a task can tick */
  const userSet = (patch: Partial<State>) => {
    // a new preset (a chip) brings its own centre, x₁ and window; every other patch is merged as it is
    const next: State =
      patch.sPreset && patch.sPreset !== s.sPreset
        ? withSeriesPreset({ ...s, ...patch }, patch.sPreset)
        : patch.preset && patch.preset !== s.preset
          ? withPreset(s, patch.preset)
          : { ...s, ...patch };
    next.a = snapCentre(next.preset, next.a);
    next.x1 = snapX1(next.preset, next.x1);
    next.n = snapN(next.n);
    next.N = snapN2(next.N);
    next.alpha = snapAlpha(next.alpha);
    next.sx1 = snapSx1(next, next.sx1);
    setS(next);
    if (sameState(stepState.current, next)) return;
    const tick = (t: string) => has(t) && markTask(`${props.id}:${t}`);
    const ownN = patch.n !== undefined && patch.n !== s.n;
    if (next.mode === 'series') {
      const alphaMoved = patch.alpha !== undefined && next.alpha !== s.alpha;
      const moved = (patch.N !== undefined && next.N !== s.N) || (patch.sx1 !== undefined && next.sx1 !== s.sx1) || alphaMoved || (patch.sPreset !== undefined && patch.sPreset !== s.sPreset);
      if (moved) {
        const id = next.sPreset;
        const { N, sx1: x } = next;
        if (id === 'sin' && x >= 10 && seriesError('sin', N, x) < SERIES_TOL) tick('far');
        if (id === 'flat' && N >= 20) tick('flat-zero');
        if (id === 'exp' && x === 5 && seriesError('exp', N, x) < SERIES_TOL) tick('exp-far');
        if (id === 'ln1p' && x >= 1.2 && N >= 30) tick('ln-edge');
        if (id === 'arctan' && x === 1 && (seriesBound('arctan', N, x) ?? 1) < SERIES_TOL) tick('arctan-one');
        if (id === 'binom' && alphaMoved && Number.isInteger(next.alpha) && next.alpha >= 0 && next.alpha <= 4) tick('binom-int');
      }
      return;
    }
    if (next.mode === 'approx') {
      if (ownN && next.preset === 'sin' && next.a === 0 && next.n === MATCH_SIN_N) tick('match-sin');
      if (ownN && next.preset === 'sqrt-at-4' && next.a === 4 && next.n >= 2) tick('move-centre');
      if (ownN && next.preset === 'flat' && next.n >= 6 && next.n > s.n) tick('flat-trap');
    } else {
      if (ownN && next.preset === 'exp' && next.a === 0 && next.x1 === 1 && next.tolExp === 4 && next.n === 7) tick('reach-tol');
      const arrived = ownN || (patch.x1 !== undefined && patch.x1 !== s.x1) || (patch.preset !== undefined && patch.preset !== s.preset);
      if (arrived && next.preset === 'ln1p' && next.a === 0 && next.x1 === 0.5 && next.n === 6) tick('bound-vs-true');
    }
  };

  useEffect(
    () =>
      subscribeSteps(props.id, (st) => {
        setS((prev) => {
          const next = applyStep(prev, st);
          stepState.current = next;
          return next;
        });
      }),
    [props.id],
  );

  // the numbers the readouts show
  const [wlo, whi] = windowOf(s);
  const maxErr = s.mode === 'approx' && s.preset !== 'flat' ? maxErrorOn(s.preset, s.a, s.n, wlo, whi, 2001) : null;
  const fx1 = P.f(s.x1);
  const tx1 = taylorAt(s.preset, s.a, s.n, s.x1);
  const err1 = trueError(s.preset, s.a, s.n, s.x1);
  const M1 = boundM(s.preset, s.a, s.n, s.x1);
  const bound1 = lagrangeBound(s.preset, s.a, s.n, s.x1);
  const star = smallestN(s.preset, s.a, s.x1, tol);
  const aText = centreLabel(s.preset, s.a);
  const winText = s.a === 0 && ZOOMS[s.zoomI] === Math.PI && !Number.isFinite(P.domainLo) ? '[−π, π]' : `[${num(wlo, 3)}, ${num(whi, 3)}]`;

  const describe = () => {
    if (s.mode === 'series') {
      const f1 = seriesF(s.sPreset, s.sx1, s.alpha);
      const S1 = horner(seriesCoeffs(s.sPreset, s.N, s.alpha), s.N, s.sx1);
      return `${L(SERIES_PRESETS[s.sPreset].name)}, ${L(`N = ${s.N}`)}, ${L(`x₁ = ${num(s.sx1, 2)}`)}: ${L(`${Sn(s.N)}(x₁) = ${num(S1)}`)}${Number.isFinite(f1) ? `, ${L(`f(x₁) = ${num(f1)}`)}, השגיאה ${L(num(Math.abs(f1 - S1)))}` : ', הפונקציה אינה מוגדרת בנקודה הזו'}.`;
    }
    if (s.mode === 'approx') {
      if (s.preset === 'flat') return `הפונקציה ${L(P.name)} סביב 0: כל הנגזרות ב-0 הן 0, ולכן ${L(`${Tn(s.n)}(x) = 0`)} לכל n.`;
      return `${L(P.name)} סביב ${L(`a = ${aText}`)}, פולינום טיילור מסדר ${s.n}. השגיאה הגדולה ביותר על ${L(winText)} היא בערך ${L(num(maxErr?.max ?? NaN))}.`;
    }
    const b = bound1 === null ? 'אין חסם' : `החסם ${L(num(bound1))}`;
    return `${L(P.name)} סביב ${L(`a = ${aText}`)}, ${L(`n = ${s.n}`)}, ${L(`x₁ = ${num(s.x1, 2)}`)}: השגיאה האמיתית ${L(num(err1))}, ${b}.`;
  };
  useEffect(() => {
    const id = setTimeout(() => setLive(describe()), 300);
    return () => clearTimeout(id);
  }, [s]);

  const lower = s.mode === 'remainder' || s.mode === 'series' || s.showRatio;
  const draw = ({ ctx, view, palette: p }: FrameInfo) => {
    const narrow = view.w < 420;
    const l = narrow ? 42 : 52;
    const r = narrow ? 8 : 14;
    const legendY = 28;
    if (!lower) {
      const box = insetBox({ x: 0, y: 0, w: view.w, h: view.h }, { l, r, t: TOP, b: 26 });
      graphRef.current = drawGraph(ctx, box, p, s);
    } else {
      const split = Math.round(view.h * 0.56);
      const top = insetBox({ x: 0, y: 0, w: view.w, h: split }, { l, r, t: TOP, b: 22 });
      graphRef.current = s.mode === 'series' ? drawSeriesGraph(ctx, top, p, s) : drawGraph(ctx, top, p, s);
      const bottom = insetBox({ x: 0, y: split, w: view.w, h: view.h - split }, { l, r, t: 12, b: s.mode === 'remainder' ? 34 : 24 });
      if (s.mode === 'series') drawSeriesErrors(ctx, bottom, p, s);
      else if (s.mode === 'remainder') drawErrors(ctx, bottom, p, s);
      else drawRatio(ctx, bottom, p, s);
    }
    if (s.mode === 'series') drawSeriesLegend(ctx, p, s, l, legendY);
    else drawLegend(ctx, p, s, l, legendY);
  };
  const { canvasRef, invalidate } = useFigureCanvas(draw, { worldWidth: 1.2, worldHeight: 1, animate: false });
  useEffect(invalidate, [s]);

  const onKeyDown = (e: KeyboardEvent) => {
    const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    if (s.mode === 'series') {
      const N = snapN2(s.N + d * (e.shiftKey ? 10 : 1));
      if (N !== s.N) userSet({ N });
      return;
    }
    const n = snapN(s.n + d);
    if (n !== s.n) userSet({ n });
  };
  const x1FromPointer = (e: PointerEvent): number | null => {
    const plot = graphRef.current;
    if (!plot || s.mode === 'approx') return null;
    if (e.offsetY < plot.box.y || e.offsetY > plot.box.y + plot.box.h) return null;
    const x = plot.x.min + ((e.offsetX - plot.box.x) / plot.box.w) * (plot.x.max - plot.x.min);
    return s.mode === 'series' ? snapSx1(s, x) : snapX1(s.preset, x);
  };
  const moveX1 = (x: number) => {
    if (s.mode === 'series') {
      if (x !== s.sx1) userSet({ sx1: x });
    } else if (x !== s.x1) userSet({ x1: x });
  };
  const onPointerDown = (e: PointerEvent) => {
    const x = x1FromPointer(e);
    if (x === null) return;
    dragging.current = true;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    moveX1(x);
  };
  const onPointerMove = (e: PointerEvent) => {
    if (!dragging.current) return;
    const x = x1FromPointer(e);
    if (x !== null) moveX1(x);
  };
  const onPointerUp = () => {
    dragging.current = false;
  };

  const offered = (props.presets ?? IDS).filter(isTaylorId);
  const offeredS = (props.presets ?? SERIES_IDS).filter(isSeriesId);
  const modes = (props.modes ?? []).filter((m) => MODES.includes(m));

  // ---- series mode: the numbers the readouts show, and the readouts
  const sid = s.sPreset;
  const sN = s.N;
  const sx = s.sx1;
  const sS = horner(seriesCoeffs(sid, sN, s.alpha), sN, sx);
  const sf = seriesF(sid, sx, s.alpha);
  const sErr = Math.abs(sf - sS);
  const sR = seriesRadius(sid, s.alpha);
  const sEnds = seriesEnds(sid, s.alpha);
  const sWhere = seriesWhere(sid, sx, s.alpha);
  const sBound = seriesBound(sid, sN, sx);
  const sKind = seriesBoundKind(sid);
  const [swlo, swhi] = winOf(s);
  const ro = (name: string, lead: string, t: string, value?: number | null, extra: Record<string, string> = {}, tail?: ComponentChildren) => (
    <span data-readout={name} {...extra}>
      {/[\u0590-\u05FF]/.test(t) ? (
        <>
          {lead && <>{lead} </>}
          <b class="q">
            <span data-value data-num={value === undefined || value === null || Number.isNaN(value) ? undefined : String(value)}>
              <bdi dir="rtl">{t}</bdi>
            </span>
          </b>
        </>
      ) : (
        <bdi dir="ltr" style={{ whiteSpace: 'nowrap' }}>
          {lead && <>{lead} </>}
          <b class="q">
            <span data-value data-num={value === undefined || value === null || Number.isNaN(value) ? undefined : String(value)}>
              {t}
            </span>
          </b>
        </bdi>
      )}
      {tail}
    </span>
  );
  const WHERE_WORD = { in: 'בפנים', edge: 'בקצה', out: 'בחוץ' } as const;
  const seriesReadout = (
    <>
      {ro('N', '', `N = ${sN}`, sN)}
      {ro('x1', '', `x₁ = ${num(sx, 2)}`, sx)}
      {ro('S', `${L(`${Sn(sN)}(x₁)`)} =`, num(sS), sS)}
      {Number.isFinite(sf) ? ro('f', `${L('f(x₁)')} =`, num(sf), sf) : ro('f', `${L('f(x₁)')}:`, 'לא מוגדרת')}
      {Number.isFinite(sf)
        ? ro('err', `${L(`|f(x₁) − ${Sn(sN)}(x₁)|`)} =`, num(sErr), sErr, {}, <> (חישוב בנקודה אחת: עדות, לא הוכחה)</>)
        : ro('err', `${L(`|f(x₁) − ${Sn(sN)}(x₁)|`)}:`, 'לא מוגדרת')}
      {sBound !== null
        ? ro('bound', sKind === 'lagrange' ? "חסם לגרנז':" : 'האיבר הראשון שהושמט:', num(sBound), sBound, { 'data-kind': sKind ?? 'none' })
        : ro('bound', '', 'אין חסם', null, { 'data-kind': 'none' }, sKind === 'leibniz' ? <> (חסם לייבניץ רק ב-{L('[0, 1]')})</> : undefined)}
      {ro('R', `${L('R')} =`, sR === Infinity ? '∞' : String(sR), sR, { 'data-ends': sEnds ? `${sEnds.left},${sEnds.right}` : 'none' }, sEnds ? (
        <>
          {' '}
          (בקצה {L('−1')}: {END_WORD[sEnds.left]}; בקצה {L('1')}: {END_WORD[sEnds.right]})
        </>
      ) : undefined)}
      {ro('where', '', WHERE_WORD[sWhere], null, { 'data-where': sWhere }, sWhere === 'out' ? <> — הטור מתבדר כאן</> : undefined)}
      {sid === 'binom' && ro('alpha', '', `α = ${num(s.alpha, 1)}`, s.alpha)}
    </>
  );
  const seriesControls = (
    <>
      {modes.length > 1 && (
        <div class="group" role="group" aria-label="מצב">
          {modes.map((m) => (
            <Toggle key={m} label={MODE_NAME[m]} on={s.mode === m} onChange={() => s.mode !== m && userSet({ mode: m })} />
          ))}
        </div>
      )}
      {offeredS.length > 1 && (
        <div class="group" role="group" aria-label="הפונקציה">
          {offeredS.map((id) => (
            <Toggle key={id} label={<bdi dir="ltr">{SERIES_PRESETS[id].name}</bdi>} on={s.sPreset === id} onChange={() => s.sPreset !== id && userSet({ sPreset: id })} />
          ))}
        </div>
      )}
      <WideSlider
        label="N: החזקה הגבוהה ביותר בסכום החלקי"
        value={posOfN(s.N)}
        min={0}
        max={posOfN(N_SERIES_MAX)}
        step={1}
        format={(v) => String(v === posOfN(s.N) ? s.N : nOfPos(v))}
        onChange={(v) => userSet({ N: nOfPos(v) })}
      />
      <WideSlider label="x₁: נקודת ההערכה" value={s.sx1} min={swlo} max={swhi} step={X1_STEP} format={(v) => num(v, 2)} onChange={(v) => userSet({ sx1: v })} />
      {sid === 'binom' && <WideSlider label="α: החזקה של 1 + x" value={s.alpha} min={ALPHA_MIN} max={ALPHA_MAX} step={0.5} format={(v) => num(v, 1)} onChange={(v) => userSet({ alpha: v })} />}
    </>
  );

  const poly = polyTerms(s.preset, s.a, s.n);
  const readout =
    s.mode === 'series' ? (
      seriesReadout
    ) : s.mode === 'approx' ? (
      <>
        <span data-readout="poly">
          {s.preset === 'flat' ? (
            <>
              <M>
                <b class="q">{Tn(s.n)}(x) = 0</b>
              </M>{' '}
              לכל n: כל הנגזרות של {L(P.name)} ב-0 הן 0 (והערך שם 0), ולכן כל המקדמים 0. הפולינום אינו מתקרב לפונקציה באף{' '}
              {L('x ≠ 0')}.
            </>
          ) : (
            <>
              פולינום טיילור מסדר {s.n} סביב {L(`a = ${aText}`)}:{' '}
              <bdi dir="ltr">
                <b class="q">
                  <span style={{ whiteSpace: 'nowrap' }}>{Tn(s.n)}(x) =</span>{' '}
                  {poly.map((t, i) => (
                    <span key={i} style={{ whiteSpace: 'nowrap' }}>
                      {t}{' '}
                    </span>
                  ))}
                </b>
              </bdi>
            </>
          )}
        </span>
        {maxErr && (
          <span data-readout="maxerr">
            השגיאה הגדולה ביותר על {L(winText)}:{' '}
            <M>
              max |f − {Tn(s.n)}| ≈ <b class="q">{num(maxErr.max)}</b>
            </M>{' '}
            (בדגימה של 2001 נקודות: עדות, לא הוכחה)
          </span>
        )}
        {s.showRatio && (
          <span data-readout="ratio">
            היחס{' '}
            <M>
              (f − {Tn(s.n)})(x)/(x − a){superscript(s.n)}
            </M>{' '}
            ב-{L('x = a + h')} עם {L('h = 0.1, 0.01, 0.001')}:{' '}
            <M>
              <b class="q">{[0.1, 0.01, 0.001].map((h) => num(peanoRatio(s.preset, s.a, s.n, s.a + h))).join(',  ')}</b>
            </M>
          </span>
        )}
      </>
    ) : (
      <>
        <span data-readout="point">
          <M>
            x₁ = <b class="q">{num(s.x1, 2)}</b>
          </M>
          :{' '}
          <M>
            f(x₁) = <b class="q">{num(fx1)}</b>
          </M>
          ,{' '}
          <M>
            {Tn(s.n)}(x₁) = <b class="q">{num(tx1)}</b>
          </M>
        </span>
        <span data-readout="error">
          השגיאה האמיתית:{' '}
          <M>
            |f(x₁) − {Tn(s.n)}(x₁)| ≈ <b class="q">{num(err1)}</b>
          </M>
        </span>
        <span data-readout="bound">
          {bound1 === null || M1 === null ? (
            <>אין חסם של לגרנז' באיור הזה: {P.mText}. כאן {L(`${Tn(s.n)} = 0`)} לכל n, והשגיאה נשארת {L('f(x₁)')} בכל סדר.</>
          ) : (
            <>
              החסם של לגרנז':{' '}
              <M>
                M·|x₁ − a|{superscript(s.n + 1)}/{s.n + 1}! = {num(M1, 4)}·{num(Math.abs(s.x1 - s.a), 2)}
                {superscript(s.n + 1)}/{factorial(s.n + 1)} ≈ <b class="q">{num(bound1)}</b>
              </M>
              , עם {L(`M = ${num(M1, 4)}`)} ({P.mText}).
            </>
          )}
        </span>
        <span data-readout="tol">
          הדיוק הנדרש <b class="q">{L(tolText(s.tolExp))}</b>:{' '}
          {star === null ? (
            bound1 === null ? (
              <>בלי חסם אין n שמובטח.</>
            ) : (
              <>אף n עד 40 אינו מבטיח אותו.</>
            )
          ) : (
            <>
              ה-n הקטן ביותר שהחסם שלו קטן מהדיוק: <b class="q">{L(`n = ${star}`)}</b>
              {star > N_MAX && <> (מעבר לטווח של המחוון)</>}.{' '}
              {bound1 !== null && (bound1 < tol ? <>עם {L(`n = ${s.n}`)} החסם כבר קטן מהדיוק.</> : <>עם {L(`n = ${s.n}`)} החסם עדיין גדול מהדיוק.</>)}
            </>
          )}{' '}
          {bound1 === null
            ? 'בתרשים התחתון: נקודה מלאה היא השגיאה האמיתית לכל n, והקו האופקי המקווקו הוא הדיוק הנדרש.'
            : 'בתרשים התחתון: נקודה מלאה היא השגיאה האמיתית, משולש ריק הוא החסם, והקו האופקי המקווקו הוא הדיוק הנדרש.'}
        </span>
      </>
    );

  const oldControls = (
    <>
      {modes.length > 1 && (
        <div class="group" role="group" aria-label="מצב">
          {modes.map((m) => (
            <Toggle key={m} label={MODE_NAME[m]} on={s.mode === m} onChange={() => s.mode !== m && userSet({ mode: m })} />
          ))}
        </div>
      )}
      {offered.length > 1 && (
        <div class="group" role="group" aria-label="הפונקציה">
          {offered.map((id) => (
            <Toggle key={id} label={<bdi dir="ltr">{PRESETS[id].name}</bdi>} on={s.preset === id} onChange={() => s.preset !== id && userSet({ preset: id })} />
          ))}
        </div>
      )}
      {P.centres.length > 1 && (
        <div class="group" role="group" aria-label="הנקודה שסביבה מפתחים">
          <span>סביב:</span>
          {P.centres.map((c) => (
            <Toggle key={c.label} label={<bdi dir="ltr">{`a = ${c.label}`}</bdi>} on={s.a === c.value} onChange={() => s.a !== c.value && userSet({ a: c.value })} />
          ))}
        </div>
      )}
      <Slider label="n: הסדר" value={s.n} min={0} max={N_MAX} step={1} format={(v) => String(v)} onChange={(v) => userSet({ n: v })} />
      <Slider
        label="חלון סביב a: רוחב לכל צד"
        value={s.zoomI}
        min={0}
        max={ZOOMS.length - 1}
        step={1}
        format={(i) => zoomText(ZOOMS[i])}
        onChange={(i) => userSet({ zoomI: i })}
      />
      {s.mode === 'approx' && (
        <div class="group">
          <Toggle label="הראו את היחס של פאנו ליד a" on={s.showRatio} onChange={(on) => userSet({ showRatio: on })} />
        </div>
      )}
      {s.mode === 'remainder' && (
        <>
          <Slider label="x₁: נקודת ההערכה" value={s.x1} min={P.x1.min} max={P.x1.max} step={X1_STEP} format={(v) => num(v, 2)} onChange={(v) => userSet({ x1: v })} />
          <Slider label="הדיוק הנדרש" value={s.tolExp} min={TOL_MIN} max={TOL_MAX} step={1} format={(k) => tolText(k)} onChange={(k) => userSet({ tolExp: k })} />
          {P.M && (
            <div class="group">
              <Toggle label="הראו את רצועת החסם" on={s.showBound} onChange={(on) => userSet({ showBound: on })} />
            </div>
          )}
        </>
      )}
    </>
  );

  const controls = s.mode === 'series' ? seriesControls : oldControls;

  const aria =
    s.mode === 'series'
      ? `איור חי: הגרף של ${sid === 'binom' ? `(1 + x)^${num(s.alpha, 1)}` : SERIES_PRESETS[sid].name} בקו ירוק, והסכום החלקי S${sN} של טור טיילור שלה בקו כהה, בלי להסיק שהם שווים. הרצועה התחתונה בגרף היא תחום ההתכנסות של הטור (העיגול המלא: מתכנס, הטבעת הריקה: מתבדר). נקודת ההערכה x₁ = ${num(sx, 2)}, והקו האדום הוא השגיאה בה. בחלק התחתון, בסולם לוגריתמי: השגיאה לכל n עד ${sN}${sBound !== null ? ' והחסם במשולשים ריקים' : ''}, והקו הירוק המקווקו הוא ${SERIES_TOL}. במקלדת: חצים משנים את N, ועם Shift ב-10; לחיצה על הגרף העליון מזיזה את x₁.`
      : s.mode === 'approx'
      ? `איור חי: הגרף של ${P.name} בקו מלא, ופולינום טיילור מסדר ${s.n} סביב a = ${aText} בקו מקווקו עם ריבועים ריקים. הנקודה (a, f(a)) מסומנת בעיגול מלא.${s.showRatio ? ' בחלק התחתון: היחס של השארית ל-(x − a) בחזקת n ליד a, וקו ירוק מקווקו באפס, שאליו היחס שואף.' : ''} במקלדת: חצים ימינה ושמאלה משנים את n.`
      : `איור חי: הגרף של ${P.name} בקו מלא ופולינום טיילור מסדר ${s.n} בקו מקווקו, עם נקודת ההערכה x₁ = ${num(s.x1, 2)}${P.M ? ' ורצועת החסם של לגרנז\' בין a ל-x₁' : ''}. בחלק התחתון, בסולם לוגריתמי: השגיאה האמיתית (נקודות מלאות) והחסם (משולשים ריקים) לכל n מ-0 עד 12, והדיוק הנדרש כקו ירוק מקווקו. במקלדת: חצים משנים את n; לחיצה על הגרף העליון מזיזה את x₁.`;

  return (
    <SimShell
      fig={props.id}
      label={aria}
      canvasRef={canvasRef}
      aspect={lower ? 1 : 1.3}
      live={live}
      tasks={tasks}
      cursor={s.mode !== 'approx' ? 'ew-resize' : 'default'}
      onKeyDown={onKeyDown}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onReset={() => {
        setS(fresh(props));
        stepState.current = null;
        setLive('האיור אופס.');
      }}
      readout={readout}
      controls={controls}
    />
  );
}
