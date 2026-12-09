/**
 * SeriesSums: chapter 5's figure of the partial sums of a series of functions (lessons 5.1, 5.2, 5.3). Two stacked panels.
 *
 * MODE 'tail' (lessons 5.1, 5.3). Top: the domain D as a thick segment under the plot (filled end closed, hollow end open), the
 *   earlier partial sums S_k, k < N (faint ink, at most 8), the current S_N (ink, bold), the sum S (green; at a jump a hollow
 *   green point where the graph of S is not the value, a filled one at the value) and, with `band` on, the band S ± ε (warm).
 *   Bottom: the tail |R_N(x)| = |S − S_N| over D (ink; the vertical scale adapts to what is drawn, and says so), the line
 *   Σ_{n>N} M_n (warm, dashed) with its value or the words "∑M_n = ∞: מבחן ה-M לא חל", the worst point (x*, |R_N(x*)|) filled,
 *   or, when the supremum is not attained, a hollow point at the value approached, a filled one at the actual value and the
 *   words "הסופרמום לא מתקבל". For `alt-xexp` the Leibniz line (cool, dotted) and, with `absolute` on, the tail of Σ|f_n| (ink,
 *   dotted, supremum 1). With `derivative` on (preset geom) both panels show S_N′, S′ and R′_N, termwise. A figure never
 *   shows that the convergence is uniform: it shows sup|R_N|, and the lesson proves what it does.
 * MODE 'dirichlet' (lesson 5.2). Top: G_N(x) = Σ_{k≤N} g_k(x) on [0, 2π] (ink), the envelope ±1/|sin(x/2)| (warm, dashed, clipped
 *   at the panel edge with an arrow), the interval [δ, 2π − δ] as a cool band with the lines ±1/sin(δ/2) (cool, solid).
 *   Bottom: S_N(x) = Σ_{k≤N} a_k g_k(x) (ink) and, with `block` on, the block B_N(x) = Σ_{k=N+1}^{2N} a_k g_k(x) (ink, dotted)
 *   with the point (x_N, B_N(x_N)) as a hollow ring and its lower bound as a warm tick. The bottom x axis is LOGARITHMIC on
 *   (0, π] (the failure of uniformity lives at x ~ 1/N), with a vertical line at x = δ; the vertical scale is symmetric and
 *   the part of S_N beyond it is clipped.
 *
 * PRESETS  tail: cos3 (cos(nx)/3ⁿ on [−π, π]), xexp (x e^(−nx) on [a, 4], a ∈ [0, 1], default 0), alt-xexp ((−1)ⁿ⁺¹ x e^(−nx)
 *   on [0, 4]), geom (xⁿ on [−a, a], a ∈ [0.5, 0.95], default 0.9). dirichlet: sin-sqrt (Σ sin(kx)/√k), cos-log (Σ cos(kx)/ln(k+1)).
 *   Every closed form is in src/math/seriessums.ts; the supremum of alt-xexp is a numerical root and the maximum of |G_N| on
 *   [δ, 2π − δ] is a grid probe: both are labelled "בדיקה מספרית".
 *
 * Use:   <Spread figure={SeriesSums} figureProps={{ mode: 'tail', preset: 'cos3', band: true, tasks: ['m-bound'] }}>
 *        <Step fig="fig-5-1a" set={{ N: 20, eps: 0.01 }}>
 *
 * PROPS (all optional except `mode` and `preset`; `id` is added by the Spread)
 *   mode       'tail' | 'dirichlet'.
 *   preset     one of the ids above (a preset of the other mode is replaced by that mode's first preset).
 *   presets    the presets offered as chips (none or one: no chips).
 *   N          integer: 1 … 1000 (geom: 0 … 300). Default 5.
 *   a          the domain parameter (xexp: 0 … 1, step 0.05; geom: 0.5 … 0.95, step 0.01); the preset's default if omitted.
 *   delta      δ ∈ [0.05, π/2] (dirichlet). Default π/3. Chips at π/6, π/4, π/3, π/2.
 *   eps        ε ∈ [0.001, 0.5] (tail). Default 0.05.
 *   band       draw the band S ± ε, the line ε in the bottom panel, and the status line. Default false.
 *   absolute   (alt-xexp) draw the tail of Σ|f_n|. Default false.
 *   derivative (geom) switch both panels to the termwise derivative series. Default false.
 *   block      (dirichlet) draw the block B_N and the point (x_N, B_N(x_N)). Default false.
 *   showSum    (tail) draw the sum S (and the band). Default true.
 *   tasks      task ids below.
 * STEP KEYS  mode, preset, N, a, delta, eps, band, absolute, derivative, block, showSum. A step that changes the preset first
 *   resets a to the new preset's default, then applies its own keys (a preset of the other mode also switches the mode when
 *   the step does not give one). A step never ticks a task, and neither does the exact state the last step produced.
 * CONTROLS   sliders (dir="ltr"; N logarithmic, ε logarithmic 0.001 … 0.5, a, δ), preset chips, toggles, ← → move N
 *   (Shift: ×10), reset ↺ "איפוס" returns to the props' state. Nothing moves by itself, so there is no animation for
 *   motionAllowed() to gate (the canvas loop honours it).
 * READ-OUTS  data-readout = key, the number in [data-value] with its double in [data-num]:
 *   tail:       N, a (domain text; data-num = a; presets with a parameter), supR (sup_D |R_N| as text; data-attained, data-exact;
 *               with `derivative` it is sup |R′_N|), mTail (Σ_{n>N} M_n, or "∞"; data-num Infinity), leibniz (alt-xexp: the bound
 *               1/(e(N+1))), inside ("כן" | "לא", data-inside, data-num 1 | 0: sup|R_N| < ε), eps.
 *   dirichlet:  N, delta (data-num = δ; text π/3 etc. at the stops), M (1/sin(δ/2), exact), maxG (max |G_N| on [δ, 2π − δ],
 *               probe, labelled), tailBound (2 a_{N+1}/sin(δ/2), exact), block (B_N(x_N), exact finite sum), blockBound (the
 *               lesson's lower bound at N).
 * TASKS (ticked only by the learner's own action, never by a text step nor in the exact state the last step produced)
 *   m-bound   cos3: the learner reached an N with supR < 0.001 (least N = 6).
 *   escape    xexp at a = 0: the learner moved N to at least 50 (supR is still 1).
 *   shrink    xexp: the learner set a ≥ 0.1 and reached supR < 0.01 (least N = 46 at a = 0.1).
 *   leibniz   alt-xexp: the learner reached leibniz(N) < 0.01 (least N = 36).
 *   edge      geom with `derivative` on and a ≥ 0.9: the learner reached supR′ < 0.1 (least N = 88 at a = 0.9).
 *   jump      xexp at a = 0: the learner moved N to at least 30.
 *   block     dirichlet, sin-sqrt with `block` on: the learner moved N to at least 50.
 *   inside    dirichlet, sin-sqrt, δ ≥ π/3: the learner reached tailBound < 0.25 (least N = 256 at δ = π/3).
 */

import { useEffect, useRef, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import {
  DIR_IDS,
  DIR_PRESETS,
  N_MAX,
  TAIL_IDS,
  TAIL_PRESETS,
  block as blockSum,
  dirSamples,
  envelope,
  G,
  maxG,
  S as dirSum,
  tailBound,
  uniformBound,
  type DirId,
  type SupR,
  type TailId,
  type TailPreset,
} from '~/math/seriessums';
import { distText } from '~/math/uniformband';
import { markTask } from '~/progress/store';
import { subscribeSteps, type StepState } from '~/ui/steps';
import { useFigureCanvas, type FrameInfo, type Palette, type View } from './core/canvas';
import { withAlpha } from './core/ink';
import { drawAxes, insetBox, makePlot, niceTicks, type Plot } from './core/plot';
import { decimal, ltr, useNarrow } from './core/riemann-draw';
import { sci } from './core/format';
import { M, MathText } from './core/MathText';
import SimShell, { Toggle, WideSlider, type TaskDef } from './core/SimShell';
import { dot, label } from './techniques-draw';

type Mode = 'tail' | 'dirichlet';
type AnyId = TailId | DirId;

const DEFAULT_TAIL: TailId = 'cos3';
const DEFAULT_DIR: DirId = 'sin-sqrt';
const EPS_POS_MAX = 600;
const EPS_MIN = 0.001;
const EPS_MAX = 0.5;
const DELTA_MIN = 0.05;
const DELTA_MAX = Math.PI / 2;
const DELTA_STOPS: [number, string][] = [
  [Math.PI / 6, 'π/6'],
  [Math.PI / 4, 'π/4'],
  [Math.PI / 3, 'π/3'],
  [Math.PI / 2, 'π/2'],
];
const TWO_PI = 2 * Math.PI;

const isMode = (v: unknown): v is Mode => v === 'tail' || v === 'dirichlet';
const isTail = (v: unknown): v is TailId => typeof v === 'string' && (TAIL_IDS as string[]).includes(v);
const isDir = (v: unknown): v is DirId => typeof v === 'string' && (DIR_IDS as string[]).includes(v);
const isId = (v: unknown): v is AnyId => isTail(v) || isDir(v);
const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

interface State {
  mode: Mode;
  preset: AnyId;
  N: number;
  eps: number;
  a: number;
  delta: number;
  band: boolean;
  absolute: boolean;
  derivative: boolean;
  block: boolean;
  showSum: boolean;
}

export interface SeriesSumsProps {
  id: string;
  mode: Mode;
  preset: string;
  presets?: string[];
  N?: number;
  a?: number;
  delta?: number;
  eps?: number;
  band?: boolean;
  absolute?: boolean;
  derivative?: boolean;
  block?: boolean;
  showSum?: boolean;
  tasks?: string[];
}

const aDefault = (id: AnyId) => (isTail(id) ? (TAIL_PRESETS[id].param?.def ?? 0) : 0);
const rangeOf = (id: AnyId): [number, number] => (isTail(id) ? [TAIL_PRESETS[id].nMin, TAIL_PRESETS[id].nMax] : [1, N_MAX]);

/** every field clamped to its range; N an integer, a on the preset's grid; a preset that does not fit the mode is replaced */
function norm(st: State): State {
  const next = { ...st };
  if (next.mode === 'tail' && !isTail(next.preset)) {
    next.preset = DEFAULT_TAIL;
    next.a = aDefault(DEFAULT_TAIL);
  }
  if (next.mode === 'dirichlet' && !isDir(next.preset)) {
    next.preset = DEFAULT_DIR;
    next.a = 0;
  }
  const [lo, hi] = rangeOf(next.preset);
  next.N = clamp(Math.round(next.N), lo, hi);
  next.eps = clamp(next.eps, EPS_MIN, EPS_MAX);
  next.delta = clamp(next.delta, DELTA_MIN, DELTA_MAX);
  if (isTail(next.preset) && TAIL_PRESETS[next.preset].param) {
    const prm = TAIL_PRESETS[next.preset].param!;
    next.a = clamp(Math.round(Math.round(next.a / prm.step) * prm.step * 100) / 100, prm.min, prm.max);
  } else {
    next.a = 0;
  }
  if (next.preset !== 'geom') next.derivative = false;
  if (next.preset !== 'alt-xexp') next.absolute = false;
  return next;
}

const fresh = (props: SeriesSumsProps): State => {
  const mode: Mode = isMode(props.mode) ? props.mode : isDir(props.preset) ? 'dirichlet' : 'tail';
  const preset: AnyId = isId(props.preset) ? props.preset : mode === 'tail' ? DEFAULT_TAIL : DEFAULT_DIR;
  return norm({
    mode,
    preset,
    N: num(props.N) ? props.N : 5,
    eps: num(props.eps) ? props.eps : 0.05,
    a: num(props.a) ? props.a : aDefault(preset),
    delta: num(props.delta) ? props.delta : Math.PI / 3,
    band: props.band === true,
    absolute: props.absolute === true,
    derivative: props.derivative === true,
    block: props.block === true,
    showSum: props.showSum !== false,
  });
};

function applyStep(prev: State, st: StepState): State {
  const next = { ...prev };
  if (isMode(st.mode)) next.mode = st.mode;
  if (isId(st.preset) && st.preset !== prev.preset) {
    next.preset = st.preset;
    next.a = aDefault(st.preset);
    if (!isMode(st.mode)) next.mode = isDir(st.preset) ? 'dirichlet' : 'tail';
  } else if (next.mode !== prev.mode) {
    next.preset = next.mode === 'tail' ? DEFAULT_TAIL : DEFAULT_DIR;
    next.a = aDefault(next.preset);
  }
  if (num(st.N)) next.N = st.N;
  if (num(st.eps)) next.eps = st.eps;
  if (num(st.a)) next.a = st.a;
  if (num(st.delta)) next.delta = st.delta;
  for (const k of ['band', 'absolute', 'derivative', 'block', 'showSum'] as const) if (typeof st[k] === 'boolean') next[k] = st[k] as boolean;
  return norm(next);
}

const keyOf = (s: State) => `${s.mode}|${s.preset}|${s.N}|${s.eps}|${s.a}|${s.delta}|${s.band}|${s.absolute}|${s.derivative}|${s.block}|${s.showSum}`;

// ----- slider positions

const posOfN = (N: number, lo: number) => Math.round(100 * Math.log10(N - lo + 1));
const nOfPos = (v: number, lo: number, hi: number) => clamp(Math.round(10 ** (v / 100)) + lo - 1, lo, hi);
const posOfEps = (e: number) => Math.round((EPS_POS_MAX * Math.log(e / EPS_MIN)) / Math.log(EPS_MAX / EPS_MIN));
const epsOfPos = (v: number) => EPS_MIN * (EPS_MAX / EPS_MIN) ** (clamp(v, 0, EPS_POS_MAX) / EPS_POS_MAX);

// ----- texts

const epsText = (e: number) => (e >= 0.01 ? decimal(e, 3) : sci(e, 2));
const valText = (v: number) => (v === 0 ? '0' : Number.isFinite(v) ? distText(v) : '∞');
const deltaText = (d: number) => DELTA_STOPS.find(([v]) => Math.abs(v - d) < 1e-9)?.[1] ?? decimal(d, 3);

// ----- derived numbers

interface Derived {
  /** tail mode */
  tp: TailPreset | null;
  sup: SupR | null;
  mTail: number | null;
  leib: number | null;
  inside: boolean;
  /** dirichlet mode */
  Mb: number;
  tailB: number;
  maxg: number;
  blockV: number;
  blockB: number;
  xN: number;
}

function derive(s: State): Derived {
  if (s.mode === 'tail' && isTail(s.preset)) {
    const tp = TAIL_PRESETS[s.preset];
    let sup: SupR = tp.supR(s.N, s.a);
    let mTail: number | null = tp.mTail ? tp.mTail(s.N, s.a) : null;
    if (s.derivative && tp.deriv) {
      const v = tp.deriv.supR(s.N, s.a);
      sup = { value: v, text: distText(v), attained: true, at: s.a, near: null, exact: true };
      mTail = tp.deriv.mTail(s.N, s.a);
    }
    return { tp, sup, mTail, leib: tp.leibniz ? tp.leibniz(s.N) : null, inside: sup.value < s.eps, Mb: 0, tailB: 0, maxg: 0, blockV: 0, blockB: 0, xN: 0 };
  }
  const id: DirId = isDir(s.preset) ? s.preset : DEFAULT_DIR;
  const dp = DIR_PRESETS[id];
  const xN = dp.blockX(s.N);
  return {
    tp: null,
    sup: null,
    mTail: null,
    leib: null,
    inside: false,
    Mb: uniformBound(s.delta),
    tailB: tailBound(id, s.N, s.delta),
    maxg: maxG(dp.kind, s.N, s.delta),
    blockV: blockSum(id, s.N, xN),
    blockB: dp.blockBound(s.N),
    xN,
  };
}

// ----- drawing helpers

/** a Hebrew label drawn right-to-left, anchored by its right edge, on a faint paper plate */
function hlabel(ctx: CanvasRenderingContext2D, c: Palette, text: string, x: number, y: number, color?: string, plate = false) {
  ctx.save();
  ctx.font = `600 11px ${c.fontUi}`;
  ctx.direction = 'rtl';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'bottom';
  if (plate) {
    const w = ctx.measureText(text).width;
    ctx.fillStyle = withAlpha(c.paper, 0.85);
    ctx.fillRect(x - w - 3, y - 14, w + 6, 16);
  }
  ctx.fillStyle = color ?? c.ink;
  ctx.fillText(text, x, y);
  ctx.restore();
}

/** a Hebrew label drawn right-to-left whose LEFT edge is at x */
function hlabelLeft(ctx: CanvasRenderingContext2D, c: Palette, text: string, x: number, y: number, color?: string, plate = false) {
  ctx.save();
  ctx.font = `600 11px ${c.fontUi}`;
  const w = ctx.measureText(text).width;
  ctx.restore();
  hlabel(ctx, c, text, x + w, y, color, plate);
}

const clipBox = (ctx: CanvasRenderingContext2D, box: { x: number; y: number; w: number; h: number }) => {
  ctx.beginPath();
  ctx.rect(box.x, box.y - 2, box.w, box.h + 4);
  ctx.clip();
};

/** a small vertical arrow at (x, y) pointing up (dir −1) or down (+1) in screen space */
function arrowV(ctx: CanvasRenderingContext2D, x: number, y: number, dir: 1 | -1, color: string) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, y - dir * 12);
  ctx.lineTo(x, y - dir * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x - 4, y - dir * 8);
  ctx.lineTo(x + 4, y - dir * 8);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** a polyline through (x, f(x)) for the given xs, in the plot, clipped to its box; a non-finite value breaks the line */
function trace(ctx: CanvasRenderingContext2D, plot: Plot, xs: number[], f: (x: number) => number, color: string, width: number, dash: number[] = []) {
  const { box, px, py } = plot;
  ctx.save();
  clipBox(ctx, box);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  ctx.setLineDash(dash);
  ctx.beginPath();
  let started = false;
  for (const x of xs) {
    const y = f(x);
    if (!Number.isFinite(y)) {
      started = false;
      continue;
    }
    if (started) ctx.lineTo(px(x), py(clamp(y, -1e9, 1e9)));
    else ctx.moveTo(px(x), py(clamp(y, -1e9, 1e9)));
    started = true;
  }
  ctx.stroke();
  ctx.restore();
}

/** the two plots; the bottom y axis and (dirichlet) x axis are given by the caller */
function boxes(view: View) {
  const narrow = view.w < 420;
  const l = narrow ? 42 : 52;
  const top = 22;
  const bottom = 26;
  const gap = 40;
  const avail = view.h - top - bottom - gap;
  const hTop = avail / 2;
  const topBox = insetBox({ x: 0, y: top, w: view.w, h: hTop + bottom }, { l, r: 14, t: 0, b: bottom });
  const botBox = insetBox({ x: 0, y: top + hTop + gap, w: view.w, h: avail - hTop + bottom }, { l, r: 14, t: 0, b: bottom });
  return { topBox, botBox, narrow };
}

/** the sample points of a curve over [lo, hi]: a uniform grid plus a cluster near 0 where x e^(−Nx) turns */
function tailXs(id: TailId, N: number, lo: number, hi: number, width: number): number[] {
  const m = clamp(Math.ceil(width * 1.5), 300, 1600);
  const xs: number[] = [];
  for (let i = 0; i <= m; i++) xs.push(lo + ((hi - lo) * i) / m);
  if ((id === 'xexp' || id === 'alt-xexp') && N > 0) {
    for (let j = 1; j <= 120; j++) {
      const x = lo + (j * 12) / (120 * N);
      if (x > lo && x < hi) xs.push(x);
    }
  }
  xs.sort((p, q) => p - q);
  if (lo === 0 && (id === 'xexp')) xs[0] = 1e-7;
  return xs;
}

/** the tail panel's vertical extent: what is drawn, padded */
const niceMax = (v: number) => Math.max(v, 1e-12);

export default function SeriesSums(props: SeriesSumsProps) {
  const [s, setS] = useState<State>(() => fresh(props));
  const [live, setLive] = useState('');
  const stepKey = useRef<string | null>(null);
  const narrow = useNarrow();
  const has = (t: string) => props.tasks?.includes(t) ?? false;

  const d = derive(s);
  const tasks: TaskDef[] = (props.tasks ?? []).map((id) => ({ id, label: <MathText text={TASK_LABEL[id] ?? id} /> }));
  const [nLo, nHi] = rangeOf(s.preset);

  /** The learner's own change: the only path that can tick a task (see the header). */
  const userSet = (next: State) => {
    const changed = keyOf(next) !== keyOf(s);
    setS(next);
    if (!changed || keyOf(next) === stepKey.current) return;
    const q = derive(next);
    if (has('m-bound') && next.preset === 'cos3' && q.sup && q.sup.value < 0.001) markTask(`${props.id}:m-bound`);
    if (has('escape') && next.preset === 'xexp' && next.a <= 0 && next.N >= 50) markTask(`${props.id}:escape`);
    if (has('shrink') && next.preset === 'xexp' && next.a >= 0.1 - 1e-9 && q.sup && q.sup.value < 0.01) markTask(`${props.id}:shrink`);
    if (has('leibniz') && next.preset === 'alt-xexp' && q.leib !== null && q.leib < 0.01) markTask(`${props.id}:leibniz`);
    if (has('edge') && next.preset === 'geom' && next.derivative && next.a >= 0.9 - 1e-9 && q.sup && q.sup.value < 0.1) markTask(`${props.id}:edge`);
    if (has('jump') && next.preset === 'xexp' && next.a <= 0 && next.N >= 30) markTask(`${props.id}:jump`);
    if (has('block') && next.mode === 'dirichlet' && next.preset === 'sin-sqrt' && next.block && next.N >= 50) markTask(`${props.id}:block`);
    if (has('inside') && next.mode === 'dirichlet' && next.preset === 'sin-sqrt' && next.delta >= Math.PI / 3 - 1e-9 && q.tailB < 0.25 * (1 - 1e-12)) markTask(`${props.id}:inside`);
  };

  useEffect(
    () =>
      subscribeSteps(props.id, (st) => {
        setS((prev) => {
          const next = applyStep(prev, st);
          stepKey.current = keyOf(next);
          return next;
        });
      }),
    [props.id],
  );

  useEffect(() => {
    const id = setTimeout(() => {
      const parts: string[] = [];
      if (d.tp && d.sup) {
        parts.push(`${d.tp.label}.`, ltr(`N = ${s.N}`));
        parts.push(`${ltr(`sup|R_N| = ${d.sup.text}`)}${d.sup.attained ? '' : ' (הסופרמום לא מתקבל)'}.`);
        if (d.mTail !== null) parts.push(Number.isFinite(d.mTail) ? ltr(`∑M_n = ${valText(d.mTail)}`) : 'מבחן ה-M לא חל.');
        if (s.band) parts.push(d.inside ? 'כל הגרף בתוך הרצועה.' : 'יש נקודה מחוץ לרצועה.');
      } else {
        const dp = DIR_PRESETS[isDir(s.preset) ? s.preset : DEFAULT_DIR];
        parts.push(`${dp.label}.`, ltr(`N = ${s.N}`), ltr(`δ = ${deltaText(s.delta)}`), ltr(`B_N(x_N) = ${valText(d.blockV)}`));
      }
      setLive(parts.join(' '));
    }, 300);
    return () => clearTimeout(id);
  }, [s]);

  // ----- drawing
  const draw = ({ ctx, view, palette: col }: FrameInfo) => {
    const { topBox, botBox, narrow: nar } = boxes(view);
    const grid = { ...col, rule: withAlpha(col.ink3, 0.18) };
    if (s.mode === 'tail' && d.tp && d.sup && isTail(s.preset)) drawTail(ctx, col, grid, topBox, botBox, nar);
    else drawDirichlet(ctx, col, grid, topBox, botBox, nar);
  };

  function drawTail(ctx: CanvasRenderingContext2D, col: Palette, grid: Palette, topBox: Plot['box'], botBox: Plot['box'], nar: boolean) {
    const id = s.preset as TailId;
    const p = d.tp!;
    const sup = d.sup!;
    const D = p.domain(s.a);
    const N = s.N;
    const dv = s.derivative && !!p.deriv;
    const lps = dv ? [] : (p.limitPoints?.(s.a) ?? []);
    const W = p.windowAt(s.a);
    let w: [number, number, number, number] = W;
    if (dv) {
      const top = Math.max(4.6, 1.15 * p.deriv!.S(D.hi));
      w = [W[0], W[1], -0.1 * top, top];
    }
    const topPlot = makePlot(
      topBox,
      { min: w[0], max: w[1], ticks: niceTicks(w[0], w[1], nar ? 4 : 6), format: (v) => decimal(v, 2) },
      { min: w[2], max: w[3], ticks: niceTicks(Math.max(w[2], -0.2 * w[3]), w[3], 4), format: (v) => decimal(v, 2) },
    );
    const fS = dv ? p.deriv!.S : (p.S as (x: number) => number);
    const fRn = (n: number, x: number) => (dv ? p.deriv!.R(n, x) : p.R(n, x));
    const fPart = (n: number, x: number) => (dv ? p.deriv!.S(x) - p.deriv!.R(n, x) : p.partial(n, x));
    const xs = tailXs(id, N, D.lo, D.hi, topBox.w);
    const eps = s.eps;
    const showS = s.showSum;

    // ================= top panel
    {
      const { box, px, py } = topPlot;
      drawAxes(ctx, topPlot, grid);

      // ----- the band S ± ε
      if (s.band && showS) {
        ctx.save();
        clipBox(ctx, box);
        ctx.beginPath();
        xs.forEach((x, i) => (i === 0 ? ctx.moveTo(px(x), py(fS(x) + eps)) : ctx.lineTo(px(x), py(fS(x) + eps))));
        for (let i = xs.length - 1; i >= 0; i--) ctx.lineTo(px(xs[i]), py(fS(xs[i]) - eps));
        ctx.closePath();
        ctx.fillStyle = col.epsBand;
        ctx.fill();
        ctx.strokeStyle = col.eps;
        ctx.lineWidth = 1.6;
        ctx.setLineDash([6, 4]);
        for (const sgn of [1, -1]) {
          ctx.beginPath();
          xs.forEach((x, i) => (i === 0 ? ctx.moveTo(px(x), py(fS(x) + sgn * eps)) : ctx.lineTo(px(x), py(fS(x) + sgn * eps))));
          ctx.stroke();
        }
        ctx.restore();
      }

      // ----- the earlier S_k (at most 8, fainter the older)
      if (N > p.nMin) {
        const room = N - p.nMin;
        const m = Math.min(8, room);
        const ks = new Set<number>();
        for (let j = 1; j <= m; j++) ks.add(Math.max(p.nMin, Math.round(p.nMin + (j * room) / (m + 1))));
        const list = [...ks].filter((k) => k < N).sort((x, y) => x - y);
        list.forEach((k, i) => {
          const t = list.length > 1 ? i / (list.length - 1) : 1;
          trace(ctx, topPlot, xs, (x) => fPart(k, x), withAlpha(col.curve, 0.18 + 0.32 * t), 1.4);
        });
      }

      // ----- the sum S
      if (showS) {
        trace(ctx, topPlot, xs, fS, col.limit, 2.6);
        for (const q of lps) {
          for (const y of q.hollow) dot(ctx, px(q.x), py(y), 4.5, col.limit, col.paper, false);
          dot(ctx, px(q.x), py(q.filled), 4.5, col.limit, col.paper, true);
        }
      }

      // ----- the current S_N
      trace(ctx, topPlot, xs, (x) => fPart(N, x), col.curve, 2.8);

      // ----- the domain, under the plot
      {
        const y = box.y + box.h - 5;
        ctx.save();
        ctx.strokeStyle = col.ink;
        ctx.lineWidth = 5;
        ctx.lineCap = 'butt';
        ctx.beginPath();
        ctx.moveTo(px(D.lo), y);
        ctx.lineTo(px(D.hi), y);
        ctx.stroke();
        ctx.restore();
        dot(ctx, px(D.lo), y, 4.2, col.ink, col.paper, !D.loOpen);
        dot(ctx, px(D.hi), y, 4.2, col.ink, col.paper, !D.hiOpen);
      }

      if (s.band && showS) hlabelLeft(ctx, col, d.inside ? 'כל הגרף בתוך הרצועה' : 'יש נקודה מחוץ לרצועה', box.x + 6, box.y + 14, col.ink, true);
      label(ctx, col, dv ? `y = S′${nar ? '' : '_N'}(x)` : `y = S${nar ? '' : '_N'}(x)`, box.x, box.y - 6);
      label(ctx, col, 'x', box.x + box.w, box.y + box.h - 18, { align: 'right' });
    }

    // ================= bottom panel
    {
      const curve = (x: number) => Math.abs(fRn(N, x));
      let top = 0;
      for (const x of xs) top = Math.max(top, curve(x));
      top = Math.max(top, sup.value);
      if (d.mTail !== null && Number.isFinite(d.mTail)) top = Math.max(top, d.mTail);
      if (d.leib !== null) top = Math.max(top, d.leib);
      if (s.absolute && p.absSup) top = Math.max(top, p.absSup);
      if (s.band) top = Math.max(top, eps);
      const yMax = niceMax(1.2 * top);
      const botPlot = makePlot(
        botBox,
        { min: w[0], max: w[1], ticks: niceTicks(w[0], w[1], nar ? 4 : 6), format: (v) => decimal(v, 2) },
        { min: 0, max: yMax, ticks: niceTicks(0, yMax, 3), format: (v) => (v === 0 ? '0' : sci(v, 2)) },
      );
      const { box, px, py } = botPlot;
      const rightX = box.x + box.w;
      drawAxes(ctx, botPlot, grid);
      label(ctx, col, dv ? '|R′_N(x)|' : '|R_N(x)|', box.x, box.y - 6);
      label(ctx, col, 'x', rightX, box.y + box.h - 4, { align: 'right' });
      hlabel(ctx, col, 'קנה המידה האנכי מותאם למה שמצויר', rightX, box.y - 6, col.ink3);

      const lowY = (y: number) => Math.min(y, box.y + box.h - 22);
      const hline = (v: number, color: string, width: number, dash: number[]) => {
        ctx.save();
        clipBox(ctx, box);
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.setLineDash(dash);
        ctx.beginPath();
        ctx.moveTo(box.x, py(v));
        ctx.lineTo(rightX, py(v));
        ctx.stroke();
        ctx.restore();
      };

      // ----- the line ε
      if (s.band) {
        hline(eps, col.eps, 1.6, []);
        label(ctx, col, 'ε', box.x + 4, py(eps) - 3, { color: col.eps });
      }
      // ----- the M-tail
      if (d.mTail !== null) {
        if (Number.isFinite(d.mTail)) {
          hline(d.mTail, col.eps, 2, [7, 5]);
          hlabel(ctx, col, ltr(`∑M_n = ${valText(d.mTail)}`), rightX - 4, lowY(py(d.mTail) - 3), col.eps, true);
        } else {
          hlabel(ctx, col, `${ltr('∑M_n = ∞')}: מבחן ה-M לא חל`, rightX - 4, box.y + 18, col.eps, true);
        }
      }
      // ----- the Leibniz bound
      if (d.leib !== null && !s.derivative) {
        hline(d.leib, col.delta, 2, [2, 4]);
        hlabel(ctx, col, `חסם לייבניץ: ${ltr(valText(d.leib))}`, rightX - 4, lowY(py(d.leib) + 14), col.delta, true);
      }
      // ----- the tail of Σ|f_n|
      if (s.absolute && p.absTail) {
        trace(ctx, botPlot, xs, (x) => Math.abs(p.absTail!(N, x)), col.curve, 2, [2, 4]);
        hlabel(ctx, col, `הזנב של ${ltr('∑|f_n|')}: סופרמום ${ltr('1')}`, rightX - 4, lowY(py(1) - 3), col.ink, true);
      }
      // ----- the tail |R_N|
      trace(ctx, botPlot, xs, curve, col.curve, 2.8);

      // ----- the worst point, or the supremum that is not reached
      if (sup.attained && sup.at !== null) {
        const yv = sup.value;
        ctx.save();
        ctx.strokeStyle = col.ink2;
        ctx.lineWidth = 1.2;
        ctx.setLineDash([2, 4]);
        ctx.beginPath();
        ctx.moveTo(px(sup.at), py(yv));
        ctx.lineTo(px(sup.at), box.y + box.h);
        ctx.stroke();
        ctx.restore();
        dot(ctx, px(sup.at), py(yv), 5.5, sup.value < eps || !s.band ? col.pointIn : col.pointOut, col.paper, true);
        label(ctx, col, `x* = ${decimal(sup.at, 3)}`, clamp(px(sup.at) + 8, box.x + 2, rightX - 70), box.y + box.h - 14, { color: col.ink2 });
      } else if (sup.near !== null) {
        const x = sup.near;
        dot(ctx, px(x), py(sup.value), 4.8, col.curve, col.paper, false);
        dot(ctx, px(x), py(0), 4.8, col.curve, col.paper, true);
        hlabelLeft(ctx, col, 'הסופרמום לא מתקבל', px(x) + 12, py(sup.value) + 14, col.ink, true);
      }
    }
  }

  function drawDirichlet(ctx: CanvasRenderingContext2D, col: Palette, grid: Palette, topBox: Plot['box'], botBox: Plot['box'], nar: boolean) {
    const id: DirId = isDir(s.preset) ? s.preset : DEFAULT_DIR;
    const dp = DIR_PRESETS[id];
    const N = s.N;
    const delta = s.delta;
    const Mb = d.Mb;
    const Y = clamp(1.4 * Mb, 3, 6);
    const kind = dp.kind;

    // ================= top panel: G_N on [0, 2 pi]
    {
      const topPlot = makePlot(
        topBox,
        { min: 0, max: TWO_PI, ticks: [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2, TWO_PI], format: (v) => ['0', 'π/2', 'π', '3π/2', '2π'][Math.round(v / (Math.PI / 2))] ?? '' },
        { min: -Y, max: Y, ticks: niceTicks(-Y, Y, 4), format: (v) => decimal(v, 1) },
      );
      const { box, px, py } = topPlot;
      drawAxes(ctx, topPlot, grid);
      // ----- the interval [delta, 2 pi - delta]
      ctx.save();
      ctx.fillStyle = col.deltaBand;
      ctx.fillRect(px(delta), box.y, px(TWO_PI - delta) - px(delta), box.h);
      ctx.restore();
      // ----- the envelope, clipped where it leaves the panel
      const x0 = 2 * Math.asin(Math.min(1, 1 / Y));
      const envXs: number[] = [];
      const m = 400;
      for (let i = 0; i <= m; i++) envXs.push(x0 + ((TWO_PI - 2 * x0) * i) / m);
      for (const sgn of [1, -1]) trace(ctx, topPlot, envXs, (x) => sgn * envelope(x), col.eps, 1.8, [6, 4]);
      for (const x of [x0, TWO_PI - x0]) {
        arrowV(ctx, px(x), box.y + 12, -1, col.eps);
        arrowV(ctx, px(x), box.y + box.h - 12, 1, col.eps);
      }
      // ----- the uniform bound on the interval
      for (const sgn of [1, -1]) {
        if (Mb <= Y) {
          ctx.save();
          ctx.strokeStyle = col.delta;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(px(delta), py(sgn * Mb));
          ctx.lineTo(px(TWO_PI - delta), py(sgn * Mb));
          ctx.stroke();
          ctx.restore();
        } else {
          arrowV(ctx, (px(delta) + px(TWO_PI - delta)) / 2, sgn > 0 ? box.y + 12 : box.y + box.h - 12, sgn > 0 ? -1 : 1, col.delta);
        }
      }
      // ----- G_N
      const ns = dirSamples(N);
      const gx: number[] = [];
      for (let i = 0; i <= ns; i++) gx.push((TWO_PI * i) / ns);
      trace(ctx, topPlot, gx, (x) => G(kind, N, x), col.curve, 2.4);
      for (const x of [delta, TWO_PI - delta]) {
        ctx.save();
        ctx.strokeStyle = col.delta;
        ctx.lineWidth = 1.2;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(px(x), box.y);
        ctx.lineTo(px(x), box.y + box.h);
        ctx.stroke();
        ctx.restore();
      }
      label(ctx, col, `y = G${nar ? '' : '_N'}(x) = ${kind === 'sin' ? 'Σ sin kx' : 'Σ cos kx'}`, box.x, box.y - 6);
      label(ctx, col, 'x', box.x + box.w, box.y + box.h - 18, { align: 'right' });
      hlabelLeft(ctx, col, Mb <= Y ? `הרצועה: ${ltr(`±1/sin(δ/2) = ±${decimal(Mb, 3)}`)}` : `החסם ${ltr(`±${decimal(Mb, 2)}`)} מחוץ לחלון`, box.x + 8, box.y + box.h - 8, col.delta, true);
    }

    // ================= bottom panel: S_N(x) (and the block) on a logarithmic x axis
    {
      const xLo = 3e-4;
      const nsamp = clamp(Math.ceil(botBox.w * 2.5), 300, 1000);
      const bx: number[] = [];
      for (let i = 0; i <= nsamp; i++) bx.push(xLo * (Math.PI / xLo) ** (i / nsamp));
      const sv = bx.map((x) => dirSum(id, N, x));
      const ring = d.blockV;
      let yS = 0;
      bx.forEach((x, i) => {
        if (x >= delta) yS = Math.max(yS, Math.abs(sv[i]));
      });
      const Yb = Math.max(1, 1.4 * Math.max(Math.abs(ring), yS, d.blockB));
      const botPlot = makePlot(
        botBox,
        { min: xLo, max: Math.PI, scale: 'log', ticks: [1e-3, 1e-2, 1e-1, 1], format: (v) => String(v) },
        { min: -Yb, max: Yb, ticks: niceTicks(-Yb, Yb, 4), format: (v) => decimal(v, 1) },
      );
      const { box, px, py } = botPlot;
      const rightX = box.x + box.w;
      drawAxes(ctx, botPlot, grid);
      label(ctx, col, `y = S${nar ? '' : '_N'}(x) = Σ a_k ${kind === 'sin' ? 'sin kx' : 'cos kx'}`, box.x, box.y - 6);
      label(ctx, col, 'x', rightX, box.y + box.h - 4, { align: 'right' });
      hlabel(ctx, col, 'ציר x לוגריתמי', rightX, box.y - 6, col.ink3);
      // ----- x = delta
      ctx.save();
      ctx.strokeStyle = col.delta;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(px(delta), box.y);
      ctx.lineTo(px(delta), box.y + box.h);
      ctx.stroke();
      ctx.restore();
      label(ctx, col, 'δ', px(delta) + 4, box.y + 12, { color: col.delta });
      // ----- S_N
      const lookup = new Map<number, number>();
      bx.forEach((x, i) => lookup.set(x, sv[i]));
      trace(ctx, botPlot, bx, (x) => lookup.get(x) ?? NaN, col.curve, 2.6);
      let clipped = false;
      for (const v of sv) if (Math.abs(v) > Yb) clipped = true;
      if (clipped && !nar) hlabelLeft(ctx, col, 'הגרף יוצא מהחלון', box.x + 8, box.y + box.h - 8, col.ink2, true);
      // ----- the block and its point
      if (s.block) {
        trace(ctx, botPlot, bx, (x) => blockSum(id, N, x), col.curve, 2.2, [2, 4]);
        const xN = d.xN;
        ctx.save();
        ctx.strokeStyle = col.eps;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(px(xN) - 12, py(d.blockB));
        ctx.lineTo(px(xN) + 12, py(d.blockB));
        ctx.stroke();
        ctx.restore();
        dot(ctx, px(xN), py(ring), 6.5, col.curve, col.paper, false);
        if (!nar) label(ctx, col, `x_N = ${dp.blockXText}`, clamp(px(xN) + 10, box.x + 2, rightX - 90), py(ring) - 8, { color: col.ink2 });
        hlabel(ctx, col, `${ltr(`B_N(x_N) = ${decimal(ring, 3)}`)} ≥ ${ltr(decimal(d.blockB, 3))}`, rightX - 4, box.y + box.h - 22, col.ink, true);
      }
    }
  }

  const { canvasRef, invalidate } = useFigureCanvas(draw, { worldWidth: 1.1, worldHeight: 1, animate: false });
  useEffect(invalidate, [s]);

  const onKeyDown = (e: KeyboardEvent) => {
    const step = e.shiftKey ? 10 : 1;
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      e.preventDefault();
      userSet(norm({ ...s, N: s.N + step }));
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      e.preventDefault();
      userSet(norm({ ...s, N: s.N - step }));
    }
  };

  // ----- read-outs
  const ro = (name: string, lead: string, text: string, value?: number | null, extra: Record<string, string> = {}, tail?: ComponentChildren) => (
    <span data-readout={name} {...extra}>
      {lead && <MathText text={lead} />}{' '}
      <b class="q">
        <span data-value data-num={value === undefined || value === null ? undefined : String(value)}>
          {/* a Hebrew value is isolated right-to-left: .q and <M> are LTR, and in them it would read backwards */}
          {/[֐-׿]/.test(text) ? (
            <bdi dir="rtl">
              <MathText text={text} />
            </bdi>
          ) : (
            <M>{text}</M>
          )}
        </span>
      </b>
      {tail}
    </span>
  );

  const tp = d.tp;
  const dv = s.derivative && !!tp?.deriv;
  const readout =
    s.mode === 'tail' && tp && d.sup ? (
      <>
        {ro('N', '', `N = ${s.N}`, s.N)}
        {tp.param && ro('a', 'התחום:', tp.param.text(s.a), s.a)}
        {ro('supR', dv ? ltr('sup|R′_N|') + ' =' : ltr('sup|R_N|') + ' =', d.sup.text, d.sup.value, { 'data-attained': String(d.sup.attained), 'data-exact': String(d.sup.exact) }, <> ({d.sup.attained ? (d.sup.exact ? 'מדויק' : 'בדיקה מספרית') : 'לא מתקבל'})</>)}
        {d.mTail !== null &&
          ro(
            'mTail',
            ltr('∑M_n') + ' =',
            Number.isFinite(d.mTail) ? valText(d.mTail) : '∞',
            d.mTail,
            {},
            Number.isFinite(d.mTail) ? undefined : <> (מבחן ה-M לא חל)</>,
          )}
        {d.leib !== null && ro('leibniz', 'חסם לייבניץ:', valText(d.leib), d.leib)}
        {ro('inside', (dv ? ltr('sup|R′_N| < ε') : ltr('sup|R_N| < ε')) + ':', d.inside ? 'כן' : 'לא', d.inside ? 1 : 0, { 'data-inside': String(d.inside) })}
        {ro('eps', '', `ε = ${epsText(s.eps)}`, s.eps)}
      </>
    ) : (
      <>
        {ro('N', '', `N = ${s.N}`, s.N)}
        {ro('delta', '', `δ = ${deltaText(s.delta)}`, s.delta)}
        {ro('M', ltr('M = 1/sin(δ/2)') + ' =', decimal(d.Mb, 5), d.Mb)}
        {ro('maxG', ltr('max|G_N|') + ' ב-' + ltr('[δ, 2π − δ]') + ':', decimal(d.maxg, 5), d.maxg, {}, <> (בדיקה מספרית)</>)}
        {ro('tailBound', ltr('2a_{N+1}/sin(δ/2)') + ' =', valText(d.tailB), d.tailB)}
        {ro('block', ltr('B_N(x_N)') + ' =', decimal(d.blockV, 5), d.blockV)}
        {ro('blockBound', 'החסם התחתון:', decimal(d.blockB, 5), d.blockB)}
      </>
    );

  const offered = (props.presets ?? []).filter((id) => (s.mode === 'tail' ? isTail(id) : isDir(id)));
  const labelOf = (id: string) => (isTail(id) ? TAIL_PRESETS[id].label : isDir(id) ? DIR_PRESETS[id].label : id);
  const aggr = tp?.param;
  const mainPos = posOfN(s.N, nLo);
  const dirP = isDir(s.preset) ? DIR_PRESETS[s.preset] : null;

  return (
    <SimShell
      fig={props.id}
      label={`איור חי: ${
        s.mode === 'tail' && tp && d.sup
          ? `למעלה הסכומים החלקיים של ${tp.label} והסכום שלהם, למטה הזנב |R_N(x)|: sup|R_N| = ${d.sup.text}${d.sup.attained ? '' : ', הסופרמום לא מתקבל'}`
          : `למעלה הסכומים החלקיים G_N של ${kindWord(dirP?.kind)} והמעטפת 1/|sin(x/2)|, למטה S_N והבלוק B_N: B_N(x_N) = ${decimal(d.blockV, 3)}`
      }. במקלדת: חצים מזיזים את N.`}
      canvasRef={canvasRef}
      aspect={narrow ? 0.85 : 1.1}
      live={live}
      tasks={tasks}
      cursor="default"
      onKeyDown={onKeyDown}
      onReset={() => {
        setS(fresh(props));
        setLive('האיור אופס.');
      }}
      readout={readout}
      controls={
        <>
          {offered.length > 1 && (
            <div class="group" role="group" aria-label="הטור">
              {offered.map((id) => {
                const on = s.preset === id;
                return <Toggle key={id} label={<bdi dir="ltr">{labelOf(id)}</bdi>} on={on} onChange={() => !on && userSet(applyStep(s, { preset: id }))} />;
              })}
            </div>
          )}
          {s.mode === 'tail' && <Toggle label="הרצועה" on={s.band} onChange={(v) => userSet(norm({ ...s, band: v }))} />}
          {s.mode === 'tail' && <Toggle label="הסכום" on={s.showSum} onChange={(v) => userSet(norm({ ...s, showSum: v }))} />}
          {s.preset === 'alt-xexp' && <Toggle label="הזנב של הערכים המוחלטים" on={s.absolute} onChange={(v) => userSet(norm({ ...s, absolute: v }))} />}
          {s.preset === 'geom' && <Toggle label="הנגזרת איבר איבר" on={s.derivative} onChange={(v) => userSet(norm({ ...s, derivative: v }))} />}
          {s.mode === 'dirichlet' && <Toggle label="הבלוק" on={s.block} onChange={(v) => userSet(norm({ ...s, block: v }))} />}
          <WideSlider
            label="N: מספר האיברים בסכום החלקי"
            value={mainPos}
            min={0}
            max={posOfN(nHi, nLo)}
            step={1}
            // at the current position the exact N of the state (a step's N = 74 sits between grid positions)
            format={(v) => String(v === mainPos ? s.N : nOfPos(v, nLo, nHi))}
            onChange={(v) => userSet(norm({ ...s, N: nOfPos(v, nLo, nHi) }))}
          />
          {s.mode === 'tail' && (
            <WideSlider
              label="ε: חצי הרוחב של הרצועה"
              value={posOfEps(s.eps)}
              min={0}
              max={EPS_POS_MAX}
              step={1}
              format={(v) => epsText(v === posOfEps(s.eps) ? s.eps : epsOfPos(v))}
              onChange={(v) => userSet(norm({ ...s, eps: epsOfPos(v) }))}
            />
          )}
          {s.mode === 'tail' && aggr && (
            <WideSlider
              label="a: קצה התחום"
              value={s.a}
              min={aggr.min}
              max={aggr.max}
              step={aggr.step}
              format={(v) => aggr.text(v)}
              onChange={(v) => userSet(norm({ ...s, a: v }))}
            />
          )}
          {s.mode === 'dirichlet' && (
            <>
              <div class="group" role="group" aria-label="δ">
                {DELTA_STOPS.map(([v, t]) => (
                  <Toggle key={t} label={<bdi dir="ltr">{`δ = ${t}`}</bdi>} on={Math.abs(s.delta - v) < 1e-9} onChange={() => userSet(norm({ ...s, delta: v }))} />
                ))}
              </div>
              <WideSlider
                label="δ: רוחב הפס מסביב ל-0 ול-2π"
                value={s.delta}
                min={DELTA_MIN}
                max={DELTA_MAX}
                step={0.001}
                format={(v) => deltaText(v)}
                onChange={(v) => userSet(norm({ ...s, delta: v }))}
              />
            </>
          )}
        </>
      }
    />
  );
}

const kindWord = (k: 'sin' | 'cos' | undefined) => (k === 'cos' ? 'cos kx' : 'sin kx');

const TASK_LABEL: Record<string, string> = {
  'm-bound': `הגדילו את ${ltr('N')} עד שהסופרמום ${ltr('sup|R_N|')} קטן מ-${ltr('0.001')}, וראו שהוא שווה לזנב ${ltr('∑M_n')}.`,
  escape: `על ${ltr('[0, 4]')}: הגדילו את ${ltr('N')} עד ${ltr('50')} לפחות, וראו שהסופרמום עדיין ${ltr('1')}.`,
  shrink: `הגדילו את ${ltr('a')} עד ${ltr('0.1')} לפחות, והגדילו את ${ltr('N')} עד שהסופרמום קטן מ-${ltr('0.01')}.`,
  leibniz: `הגדילו את ${ltr('N')} עד שחסם לייבניץ קטן מ-${ltr('0.01')}.`,
  edge: `הדליקו את הנגזרת, קבעו ${ltr('a ≥ 0.9')} והגדילו את ${ltr('N')} עד שהסופרמום של ${ltr('|R′_N|')} קטן מ-${ltr('0.1')}.`,
  jump: `על ${ltr('[0, 4]')}: הגדילו את ${ltr('N')} עד ${ltr('30')} לפחות, וראו מה קורה ליד ${ltr('x = 0')}.`,
  block: `הדליקו את הבלוק והגדילו את ${ltr('N')} עד ${ltr('50')} לפחות: האם הבלוק קטן?`,
  inside: `קבעו ${ltr('δ ≥ π/3')} והגדילו את ${ltr('N')} עד שחסם הזנב ${ltr('2a_{N+1}/sin(δ/2)')} קטן מ-${ltr('0.25')}.`,
};
