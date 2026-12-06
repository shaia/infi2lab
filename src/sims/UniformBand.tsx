/**
 * UniformBand: chapter 4's figure of uniform convergence as a band around the limit (lessons 4.2, 4.3, 4.4). Two stacked
 * panels. Top: the domain D as a thick segment under the plot (a filled end is closed, a hollow end is open), the limit f
 * (green; at a jump a hollow green point where the graph of f is not the value, a filled one at the value), the band
 * f ± ε (warm fill, dashed warm edges), the graph of the current f_n (ink, bold), and the worst point: a vertical segment
 * from f to f_n at x_n* (warm when d_n ≥ ε, cool when d_n < ε), the point (x_n*, f_n(x_n*)) hollow if it is outside the band
 * and filled if it is inside. When d_n is not attained, an arrow at the end the supremum is approached at says "הסופרמום לא
 * מתקבל". Bottom: the numbers d_k = sup_D |f_k − f| for k = 1 … n on a logarithmic k axis and a logarithmic d axis, the
 * line d = ε (warm, dashed), the dots below the line filled and those above it hollow, and a tick "N" at the definition's N.
 * Every d_n is a closed form (src/math/uniformband.ts); a bad set found on a grid is labelled "בדיקה מספרית". A figure never
 * shows that the convergence is uniform: it shows d_n, and the lesson proves what d_n does.
 *
 * MODES  'band' (default) | 'dini' (adds the earlier f_k, k < n, faint, at most 8; under the x axis a warm hatched bar for
 *   the bad set E_n(ε) = {x : |f_n(x) − f(x)| ≥ ε}, its text, "ריקה" when empty, and the line naming the failing
 *   hypothesis of Dini's theorem, or "כל ההנחות מתקיימות").
 * PRESETS  (BAND_PRESETS; `a` is the domain parameter where listed)
 *   xn          xⁿ on [0, a], a ∈ [0.5, 0.99]; at the top stop a = 1 the domain is [0, 1) and d_n = 1, not attained. d = aⁿ.
 *               moving point x_n = 2^(−1/n) (|f_n − f| = 1/2). Default a = 1.
 *   gauss       x e^(−nx²) on [−2, 2] → 0; d = e^(−1/2)/√(2n) at x = 1/√(2n) (and the mirror point).
 *   sqrt-shift  √(x + 1/n) on [0, 4] → √x; d = 1/√n at x = 0.
 *   step        nx/(1 + nx) on [a, 4], a ∈ [0.05, 1] (step 0.05), and (0, 4] at the bottom stop a = 0 → 1; d = 1/(1 + na) at
 *               x = a, or 1 not attained. Moving point x_n = 1/n (|f_n − f| = 1/2). Default a = 0.
 *   atan        arctan(nx) on [a, 3], a ∈ [0.05, 1], and [−3, 3] at the bottom stop a = 0 → (π/2)·sign x (hollow (0, ±π/2),
 *               filled (0, 0)); d = π/2 − arctan(na) at x = a, or π/2 not attained. Moving point x_n = 1/n (|f_n − f| = π/4).
 *               Default a = 0.
 *   tent        max(0, 1 − |nx − 1|) on [0, 1] → 0; d = 1 at x = 1/n (every n); not monotone in n.
 *   open-end    1/(1 + nx) on (0, 1] → 0; d = 1 not attained; E_n = (0, min(1, (1/ε − 1)/n)] (exact).
 *   tilt        x^(1 + 1/n) on [0, 1] → x; d = (n/(n+1))ⁿ/(n+1) at x = (n/(n+1))ⁿ.
 *   nsin        n sin(x/n) on [0, π] → x; d = π − n sin(π/n) at x = π.
 *   abs-power   |x|^(1 + 1/n) on [−1, 1] → |x|; d as tilt, at ±(n/(n+1))ⁿ.
 *
 * Use:   <Spread figure={UniformBand} figureProps={{ preset: 'xn', a: 1, moving: false, tasks: ['escape', 'shrink'] }}>
 *        <Step fig="fig-4-2a" set={{ n: 100, eps: 0.1 }}>
 *
 * PROPS (all optional except `preset`; `id` is added by the Spread)
 *   mode       'band' | 'dini'. Default 'band'.
 *   preset     one of the ids above.
 *   presets    the presets offered as chips (none or one: no chips).
 *   n          integer 1 … 1000. Default 5.        eps  ε ∈ [0.001, 0.5]. Default 0.1.
 *   a          the domain parameter (xn: 0.5 … 1, step 0.01; step, atan: 0 … 1, step 0.05); the preset's default if omitted.
 *   moving     draw the moving point x_n (presets xn, step, atan; a toggle chip is offered for them). Default false.
 *   showLimit  draw the limit, the band, the worst point and the bottom panel, and fill the read-outs d, xstar, N, inside,
 *              gap, bad. Default true. With false the figure shows only the graphs f_n (every read-out says "—").
 *   hypotheses (mode dini) draw the line naming the failing hypothesis of Dini's theorem. Default true; lesson 4.3, which
 *              shows the bad set before Dini is stated, passes false.
 *   tasks      task ids below.
 * STEP KEYS  mode, preset, n, eps, a, moving, showLimit. A step that changes the preset first resets a to the new preset's
 *   default, then applies its own keys. A step never ticks a task.
 * CONTROLS   sliders (dir="ltr"; n logarithmic 1 … 1000, ε logarithmic 0.001 … 0.5, a), preset chips, a toggle for the moving
 *   point, dragging on the bottom panel and ← → (Shift: ×10) move n, reset ↺ "איפוס". Nothing moves by itself, so there is
 *   no animation for motionAllowed() to gate (the canvas loop honours it).
 * READ-OUTS  data-readout = key, the number in [data-value] with its double in [data-num]:
 *   n, eps       the numbers.
 *   a            the domain parameter (data-num = a; the text is the domain, e.g. "[0, 0.95]"). Only for presets with a.
 *   d            d_n as exact text (data-attained "true" | "false": a supremum that is not attained says "לא מתקבל").
 *   xstar        x_n* (data-num), or "לא מתקבל".
 *   N            the definition's N: the least N with d_n < ε for every n > N, labelled "לכל n > N" (data-num; "אין" when
 *                d_n ≥ ε for all n). The task thresholds below are "least n with …": N + 1.
 *   inside       "כן" | "לא", data-inside "true" | "false", data-num 1 | 0 (every point of the graph of f_n inside the band).
 *   gap          (moving on, preset with a moving point) |f_n(x_n) − f(x_n)|, "—" when x_n is outside the domain.
 *   bad          (mode dini) the bad set E_n(ε) as text or "ריקה"; data-num = the number of intervals, data-empty, data-exact.
 * TASKS (ticked only by the learner's own action, never by a text step nor in the exact state the last step produced)
 *   inside      gauss or sqrt-shift, ε ≤ 0.05: after the learner's move d_n < ε (least n: 74 for gauss at 0.05, 401 for
 *               sqrt-shift at 0.05).
 *   escape      xn at the top stop (a = 1): the learner moved n to at least 100 (d is still 1).
 *   shrink      xn: the learner set a ≤ 0.95 and an n with aⁿ < 0.01 (at a = 0.95 the least n is 90).
 *   moving      the moving point on (xn, step, atan) and the learner moved n to at least 20.
 *   dini-ok     mode dini, tilt or nsin, ε ≤ 0.02: the learner reached an n with E_n empty (tilt n ≥ 18; nsin n ≥ 17).
 *   dini-fail   mode dini, open-end or tent: the learner moved n to at least 50 and E_n is nonempty.
 *   corner      abs-power: after the learner's move d_n < 0.02 (least n = 18).
 */

import { useEffect, useRef, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import {
  BAND_PRESETS,
  N_MAX,
  badSet,
  badText,
  diniFor,
  insideBand,
  leastN,
  movingInDomain,
  type BandId,
  type BandPreset,
  type Domain,
  type Fails,
} from '~/math/uniformband';
import { markTask } from '~/progress/store';
import { subscribeSteps, type StepState } from '~/ui/steps';
import { useFigureCanvas, type FrameInfo, type Palette, type View } from './core/canvas';
import { withAlpha } from './core/ink';
import { drawAxes, insetBox, makePlot, niceTicks, type Plot } from './core/plot';
import { decimal, hatch, ltr, useNarrow } from './core/riemann-draw';
import { sci } from './core/format';
import { M, MathText } from './core/MathText';
import SimShell, { Toggle, WideSlider, type TaskDef } from './core/SimShell';
import { arrowH, dot, label } from './techniques-draw';

type Mode = 'band' | 'dini';

const IDS = Object.keys(BAND_PRESETS) as BandId[];
const DEFAULT_PRESET: BandId = 'xn';
/** the n slider has 301 positions: n = round(10^(v/100)) */
const N_POS_MAX = 300;
/** the ε slider has 601 positions: ε = 0.001 · 500^(v/600) */
const EPS_POS_MAX = 600;
const EPS_MIN = 0.001;
const EPS_MAX = 0.5;
const SUPD = '⁰¹²³⁴⁵⁶⁷⁸⁹';

const isMode = (v: unknown): v is Mode => v === 'band' || v === 'dini';
const isId = (v: unknown): v is BandId => typeof v === 'string' && (IDS as string[]).includes(v);
const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

interface State {
  mode: Mode;
  preset: BandId;
  n: number;
  eps: number;
  a: number;
  moving: boolean;
  showLimit: boolean;
}

export interface UniformBandProps {
  id: string;
  mode?: Mode;
  preset: string;
  presets?: string[];
  n?: number;
  eps?: number;
  a?: number;
  moving?: boolean;
  showLimit?: boolean;
  hypotheses?: boolean;
  tasks?: string[];
}

const paramOf = (id: BandId) => BAND_PRESETS[id].param;
const aDefault = (id: BandId) => paramOf(id)?.def ?? 0;

/** every field clamped to its range; n an integer, a on the preset's grid */
function norm(st: State): State {
  const p = BAND_PRESETS[st.preset];
  const next = { ...st };
  next.n = clamp(Math.round(next.n), 1, N_MAX);
  next.eps = clamp(next.eps, EPS_MIN, EPS_MAX);
  if (p.param) {
    const g = p.param.step;
    next.a = clamp(Math.round(Math.round(next.a / g) * g * 100) / 100, p.param.min, p.param.max);
  } else {
    next.a = 0;
  }
  if (!p.moving) next.moving = false;
  return next;
}

const fresh = (props: UniformBandProps): State => {
  const preset = isId(props.preset) ? props.preset : DEFAULT_PRESET;
  const base: State = {
    mode: isMode(props.mode) ? props.mode : 'band',
    preset,
    n: num(props.n) ? props.n : 5,
    eps: num(props.eps) ? props.eps : 0.1,
    a: num(props.a) ? props.a : aDefault(preset),
    moving: props.moving === true,
    showLimit: props.showLimit !== false,
  };
  return norm(base);
};

function applyStep(prev: State, st: StepState): State {
  const next = { ...prev };
  if (isMode(st.mode)) next.mode = st.mode;
  if (isId(st.preset) && st.preset !== prev.preset) {
    next.preset = st.preset;
    next.a = aDefault(st.preset);
  }
  if (num(st.n)) next.n = st.n;
  if (num(st.eps)) next.eps = st.eps;
  if (num(st.a)) next.a = st.a;
  if (typeof st.moving === 'boolean') next.moving = st.moving;
  if (typeof st.showLimit === 'boolean') next.showLimit = st.showLimit;
  return norm(next);
}

const keyOf = (s: State) => `${s.mode}|${s.preset}|${s.n}|${s.eps}|${s.a}|${s.moving}|${s.showLimit}`;

// ----- slider positions

const posOfN = (n: number) => Math.round(100 * Math.log10(n));
const nOfPos = (v: number) => clamp(Math.round(10 ** (v / 100)), 1, N_MAX);
const posOfEps = (e: number) => Math.round((EPS_POS_MAX * Math.log(e / EPS_MIN)) / Math.log(EPS_MAX / EPS_MIN));
const epsOfPos = (v: number) => EPS_MIN * (EPS_MAX / EPS_MIN) ** (clamp(v, 0, EPS_POS_MAX) / EPS_POS_MAX);

// ----- texts

const pow10 = (e: number) => `10${e < 0 ? '⁻' : ''}${String(Math.abs(e)).replace(/\d/g, (d) => SUPD[Number(d)])}`;
const epsText = (e: number) => (e >= 0.01 ? decimal(e, 3) : sci(e, 2));
const valText = (v: number) => (v === 0 ? '0' : Math.abs(v) < 1e-4 ? sci(v, 3) : decimal(v, 5));

const FAILS: Record<Fails, string> = {
  closed: 'הקטע אינו סגור',
  bounded: 'הקטע אינו חסום',
  'fn-continuous': 'f_n אינן רציפות',
  'f-continuous': 'הגבול f אינו רציף',
  monotone: 'f_n אינן מונוטוניות ב-n',
};

// ----- derived numbers

interface Derived {
  p: BandPreset;
  D: Domain;
  dist: ReturnType<BandPreset['d']>;
  N: number | null;
  inside: boolean;
  /** the moving point (preset has one and the toggle is on) */
  mv: ReturnType<NonNullable<BandPreset['moving']>> | null;
  mvIn: boolean;
  mvGap: number | null;
  bad: ReturnType<typeof badSet> | null;
}

function derive(s: State): Derived {
  const p = BAND_PRESETS[s.preset];
  const a = s.a;
  const dist = p.d(s.n, a);
  const mv = s.moving && p.moving ? p.moving(s.n) : null;
  const mvIn = mv ? movingInDomain(s.preset, s.n, a) : false;
  return {
    p,
    D: p.domain(a),
    dist,
    N: leastN(s.preset, s.eps, a),
    inside: insideBand(s.preset, s.n, s.eps, a),
    mv,
    mvIn,
    mvGap: mv && mvIn ? Math.abs(p.f(s.n, mv.x) - p.limit(mv.x)) : null,
    bad: s.mode === 'dini' ? badSet(s.preset, s.n, s.eps, a) : null,
  };
}

// ----- geometry

interface Geo {
  top: Plot;
  bot: Plot;
  yLo: number;
  yHi: number;
}

/** the y range of the logarithmic bottom panel: below every ε, above d_1 and ε */
function bottomRange(s: State, d1: number): [number, number] {
  const yLo = 10 ** (Math.floor(Math.log10(s.eps)) - 1);
  return [yLo, Math.max(d1, s.eps) * 1.6];
}

function geometry(view: View, s: State, d1: number): Geo {
  const narrow = view.w < 420;
  const l = narrow ? 38 : 46;
  const top = 22;
  const bottom = 26;
  const gap = s.mode === 'dini' ? 108 : 40;
  const avail = view.h - top - bottom - gap;
  const hTop = avail / 2;
  const w = BAND_PRESETS[s.preset].window;
  const topBox = insetBox({ x: 0, y: top, w: view.w, h: hTop + bottom }, { l, r: 14, t: 0, b: bottom });
  const topPlot = makePlot(
    topBox,
    { min: w[0], max: w[1], ticks: niceTicks(w[0], w[1], narrow ? 4 : 6), format: (v) => decimal(v, 1) },
    { min: w[2], max: w[3], ticks: niceTicks(w[2] < -0.3 * w[3] ? w[2] : Math.max(w[2], -0.2 * w[3]), w[3], 4), format: (v) => decimal(v, 1) },
  );
  const [yLo, yHi] = bottomRange(s, d1);
  const botBox = insetBox({ x: 0, y: top + hTop + gap, w: view.w, h: avail - hTop + bottom }, { l, r: 14, t: 0, b: bottom });
  const decades: number[] = [];
  for (let e = Math.ceil(Math.log10(yLo) - 1e-9); 10 ** e <= yHi * 1.0001; e++) decades.push(10 ** e);
  const botPlot = makePlot(
    botBox,
    { min: 1, max: N_MAX, scale: 'log', ticks: [1, 10, 100, 1000], format: (v) => String(v) },
    { min: yLo, max: yHi, scale: 'log', ticks: decades, format: (v) => (v === 1 ? '1' : pow10(Math.round(Math.log10(v)))) },
  );
  return { top: topPlot, bot: botPlot, yLo, yHi };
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

/** sample points between u and v: a uniform grid plus the preset's features (kinks, steep places) */
function samplePoints(id: BandId, n: number, u: number, v: number, base: number): number[] {
  const xs: number[] = [];
  for (let i = 0; i <= base; i++) xs.push(u + ((v - u) * i) / base);
  const add = (x: number) => {
    if (x > u && x < v) xs.push(x);
  };
  const near = (c: number, scale: number, count: number) => {
    for (let j = -count; j <= count; j++) add(c + (j * scale) / 4);
  };
  if (id === 'tent') {
    for (const j of [0.5, 1, 1.5, 2]) add(j / n);
  } else if (id === 'atan' || id === 'step' || id === 'open-end' || id === 'sqrt-shift') {
    near(0, 1 / n, 40);
  } else if (id === 'gauss') {
    for (let j = -60; j <= 60; j++) add((j / 60) * (4 / Math.sqrt(n)));
  } else if (id === 'xn') {
    for (let j = 0; j <= 40; j++) add(1 - j / (4 * n));
  }
  xs.sort((p, q) => p - q);
  return xs;
}

/** the pieces of the domain between the jumps of the limit */
function pieces(p: BandPreset, a: number, D: Domain): [number, number][] {
  const cuts = (p.limitPoints?.(a) ?? []).map((q) => q.x).filter((x) => x > D.lo && x < D.hi);
  const edges = [D.lo, ...cuts, D.hi];
  const out: [number, number][] = [];
  for (let i = 0; i + 1 < edges.length; i++) out.push([edges[i], edges[i + 1]]);
  return out;
}

/** the limit evaluated inside a piece (its end points belong to the other side or to a jump) */
const limitIn = (p: BandPreset, u: number, v: number, x: number) => {
  const eps = 1e-9 * (v - u + 1);
  return p.limit(clamp(x, u + eps, v - eps));
};

/** the part of the graph of f_n beyond the domain that is still a function worth drawing, drawn grey */
function greyRanges(id: BandId, D: Domain): [number, number][] {
  if (id === 'xn' && D.hi < 1) return [[D.hi, 1]];
  if (id === 'step' && D.lo > 0) return [[0, D.lo]];
  if (id === 'atan' && D.lo > 0) return [[-3, D.lo]];
  return [];
}

const clipBox = (ctx: CanvasRenderingContext2D, box: { x: number; y: number; w: number; h: number }) => {
  ctx.beginPath();
  ctx.rect(box.x, box.y - 2, box.w, box.h + 4);
  ctx.clip();
};

export default function UniformBand(props: UniformBandProps) {
  const [s, setS] = useState<State>(() => fresh(props));
  const [live, setLive] = useState('');
  const stepKey = useRef<string | null>(null);
  const narrow = useNarrow();
  const dragging = useRef(false);
  const has = (t: string) => props.tasks?.includes(t) ?? false;

  const d = derive(s);
  const { p } = d;
  const lim = s.showLimit;
  const tasks: TaskDef[] = (props.tasks ?? []).map((id) => ({ id, label: <MathText text={TASK_LABEL[id] ?? id} /> }));

  /** The learner's own change: the only path that can tick a task (see the header). */
  const userSet = (next: State) => {
    const changed = keyOf(next) !== keyOf(s);
    setS(next);
    if (!changed || keyOf(next) === stepKey.current) return;
    const q = derive(next);
    const dv = q.dist.value;
    if (has('inside') && (next.preset === 'gauss' || next.preset === 'sqrt-shift') && next.eps <= 0.05 * (1 + 1e-9) && q.inside) markTask(`${props.id}:inside`);
    if (has('escape') && next.preset === 'xn' && next.a >= 0.995 && next.n >= 100) markTask(`${props.id}:escape`);
    if (has('shrink') && next.preset === 'xn' && next.a <= 0.95 + 1e-9 && dv < 0.01) markTask(`${props.id}:shrink`);
    if (has('moving') && next.moving && q.p.moving && next.n >= 20) markTask(`${props.id}:moving`);
    if (has('dini-ok') && next.mode === 'dini' && (next.preset === 'tilt' || next.preset === 'nsin') && next.eps <= 0.02 * (1 + 1e-9) && q.bad && q.bad.intervals.length === 0) markTask(`${props.id}:dini-ok`);
    if (has('dini-fail') && next.mode === 'dini' && (next.preset === 'open-end' || next.preset === 'tent') && next.n >= 50 && q.bad && q.bad.intervals.length > 0) markTask(`${props.id}:dini-fail`);
    if (has('corner') && next.preset === 'abs-power' && dv < 0.02) markTask(`${props.id}:corner`);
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
      const parts: string[] = [`${p.label}.`, ltr(`n = ${s.n}`), ltr(`ε = ${epsText(s.eps)}`)];
      if (lim) {
        parts.push(`${ltr(`d = ${d.dist.text}`)}${d.dist.attained ? '' : ' (הסופרמום לא מתקבל)'}.`);
        parts.push(d.inside ? 'כל הגרף בתוך הרצועה.' : 'יש נקודה מחוץ לרצועה.');
        if (d.N !== null) parts.push(`${ltr(`N = ${d.N}`)} (לכל ${ltr('n > N')}).`);
        if (d.bad) parts.push(`הקבוצה הרעה: ${d.bad.intervals.length === 0 ? 'ריקה' : ltr(badText(d.bad))}.`);
      }
      setLive(parts.join(' '));
    }, 300);
    return () => clearTimeout(id);
  }, [s]);

  // ----- drawing
  const draw = ({ ctx, view, palette: col }: FrameInfo) => {
    const g = geometry(view, s, p.d(1, s.a).value);
    const { top, bot } = g;
    const grid = { ...col, rule: withAlpha(col.ink3, 0.18) };
    const nar = view.w < 420;
    const { D } = d;
    const a = s.a;
    const n = s.n;
    const eps = s.eps;
    const w = p.window;

    /** a polyline of f over [u, v] in the top plot, clipped to the box, with the preset's feature points */
    const trace = (f: (x: number) => number, u: number, v: number, color: string, width: number, dash: number[] = []) => {
      if (!(v > u)) return;
      const { box, px, py } = top;
      ctx.save();
      clipBox(ctx, box);
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.lineJoin = 'round';
      ctx.setLineDash(dash);
      ctx.beginPath();
      let started = false;
      for (const x of samplePoints(s.preset, n, u, v, Math.min(1400, Math.max(200, Math.ceil(box.w * 1.5))))) {
        const y = f(x);
        if (!Number.isFinite(y)) {
          started = false;
          continue;
        }
        if (started) ctx.lineTo(px(x), py(y));
        else ctx.moveTo(px(x), py(y));
        started = true;
      }
      ctx.stroke();
      ctx.restore();
    };
    const fn = (k: number) => (x: number) => p.f(k, x);

    // ================= top panel
    {
      const { box, px, py } = top;
      drawAxes(ctx, top, grid);

      // ----- the band f ± ε
      if (lim) {
        for (const [u, v] of pieces(p, a, D)) {
          const m = 240;
          const xs: number[] = [];
          for (let i = 0; i <= m; i++) xs.push(u + ((v - u) * i) / m);
          ctx.save();
          clipBox(ctx, box);
          ctx.beginPath();
          xs.forEach((x, i) => (i === 0 ? ctx.moveTo(px(x), py(limitIn(p, u, v, x) + eps)) : ctx.lineTo(px(x), py(limitIn(p, u, v, x) + eps))));
          for (let i = xs.length - 1; i >= 0; i--) ctx.lineTo(px(xs[i]), py(limitIn(p, u, v, xs[i]) - eps));
          ctx.closePath();
          ctx.fillStyle = col.epsBand;
          ctx.fill();
          ctx.strokeStyle = col.eps;
          ctx.lineWidth = 1.6;
          ctx.setLineDash([6, 4]);
          for (const sgn of [1, -1]) {
            ctx.beginPath();
            xs.forEach((x, i) => (i === 0 ? ctx.moveTo(px(x), py(limitIn(p, u, v, x) + sgn * eps)) : ctx.lineTo(px(x), py(limitIn(p, u, v, x) + sgn * eps))));
            ctx.stroke();
          }
          ctx.restore();
        }
      }

      // ----- the earlier f_k (Dini)
      if (s.mode === 'dini' && n > 1) {
        const m = Math.min(8, n - 1);
        const ks = new Set<number>();
        for (let j = 1; j <= m; j++) ks.add(Math.max(1, Math.round((j * n) / (m + 1))));
        const list = [...ks].filter((k) => k < n).sort((x, y) => x - y);
        list.forEach((k, i) => {
          const t = list.length > 1 ? i / (list.length - 1) : 1;
          for (const [u, v] of pieces(p, a, D)) trace(fn(k), u, v, withAlpha(col.curve, 0.18 + 0.32 * t), 1.4);
        });
      }

      // ----- grey continuation of f_n beyond the domain
      for (const [u, v] of greyRanges(s.preset, D)) trace(fn(n), u, v, withAlpha(col.ink3, 0.55), 1.6, [3, 4]);

      // ----- the limit f
      if (lim) {
        for (const [u, v] of pieces(p, a, D)) trace((x) => limitIn(p, u, v, x), u, v, col.limit, 2.6);
        for (const q of p.limitPoints?.(a) ?? []) {
          for (const y of q.hollow) dot(ctx, px(q.x), py(y), 4.5, col.limit, col.paper, false);
          dot(ctx, px(q.x), py(q.filled), 4.5, col.limit, col.paper, true);
        }
        if (D.loOpen) dot(ctx, px(D.lo), py(p.limit(D.lo + 1e-9 * (D.hi - D.lo))), 4.2, col.limit, col.paper, false);
        if (D.hiOpen) dot(ctx, px(D.hi), py(p.limit(D.hi - 1e-9 * (D.hi - D.lo))), 4.2, col.limit, col.paper, false);
      }

      // ----- the graph of f_n
      for (const [u, v] of pieces(p, a, D)) trace(fn(n), u, v, col.curve, 2.8);
      if (D.loOpen) dot(ctx, px(D.lo), py(p.f(n, D.lo)), 4.2, col.curve, col.paper, false);
      if (D.hiOpen) dot(ctx, px(D.hi), py(p.f(n, D.hi)), 4.2, col.curve, col.paper, false);

      // ----- the worst point
      if (lim) {
        const warm = d.dist.value >= eps;
        const segColor = warm ? col.eps : col.delta;
        if (d.dist.attained && d.dist.at !== null) {
          const mirror = s.preset === 'gauss' || s.preset === 'abs-power';
          for (const x of mirror ? [d.dist.at, -d.dist.at] : [d.dist.at]) {
            const yl = p.limit(x);
            const yn = p.f(n, x);
            ctx.save();
            ctx.strokeStyle = segColor;
            ctx.lineWidth = 3.6;
            ctx.beginPath();
            ctx.moveTo(px(x), py(yl));
            ctx.lineTo(px(x), py(yn));
            ctx.stroke();
            ctx.restore();
            dot(ctx, px(x), py(yn), 5.5, warm ? col.pointOut : col.pointIn, col.paper, !warm);
          }
          label(ctx, col, `x_n* = ${decimal(d.dist.at, 3)}`, clamp(px(d.dist.at) + 8, box.x + 2, box.x + box.w - 70), box.y + box.h - 14, { color: col.ink2, base: 'bottom' });
        } else if (d.dist.near !== null) {
          // the supremum is approached at an end and never reached: an arrow toward it
          const x = d.dist.near;
          const yMid = (p.limit(x === D.lo ? x + 1e-9 : x - 1e-9) + p.f(n, x)) / 2;
          const dirRight = x <= (D.lo + D.hi) / 2;
          const sx = px(x) + (dirRight ? 30 : -30);
          arrowH(ctx, sx, px(x) + (dirRight ? 7 : -7), py(yMid), segColor, 2.4);
          const txt = 'הסופרמום לא מתקבל';
          const ty = clamp(py(yMid) - 8, box.y + 60, box.y + box.h - 20);
          if (dirRight) hlabelLeft(ctx, col, txt, sx + 4, ty, col.ink, true);
          else hlabel(ctx, col, txt, sx - 4, ty, col.ink, true);
        }
      }

      // ----- the moving point
      if (d.mv) {
        if (d.mvIn) {
          const yn = p.f(n, d.mv.x);
          if (lim) {
            ctx.save();
            ctx.strokeStyle = col.ink2;
            ctx.lineWidth = 2;
            ctx.setLineDash([2, 3]);
            ctx.beginPath();
            ctx.moveTo(px(d.mv.x), py(p.limit(d.mv.x)));
            ctx.lineTo(px(d.mv.x), py(yn));
            ctx.stroke();
            ctx.restore();
          }
          dot(ctx, px(d.mv.x), py(yn), 6.5, col.curve, col.paper, false);
          label(ctx, col, 'x_n', clamp(px(d.mv.x), box.x + 8, box.x + box.w - 8), box.y + box.h - 14, { align: 'center', color: col.ink });
          ctx.save();
          ctx.strokeStyle = col.ink2;
          ctx.lineWidth = 1.2;
          ctx.setLineDash([2, 4]);
          ctx.beginPath();
          ctx.moveTo(px(d.mv.x), py(yn));
          ctx.lineTo(px(d.mv.x), box.y + box.h);
          ctx.stroke();
          ctx.restore();
        } else {
          hlabel(ctx, col, 'הנקודה הנעה יצאה מהתחום', box.x + box.w - 4, box.y + 62, col.ink2, true);
        }
      }

      // ----- the domain, under the plot: a thick segment, filled ends closed, hollow ends open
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

      // ----- the status line and the titles
      if (lim) {
        hlabelLeft(ctx, col, d.inside ? 'כל הגרף בתוך הרצועה' : 'יש נקודה מחוץ לרצועה', box.x + 6, box.y + 14, d.inside ? col.ink : col.ink, true);
      }
      label(ctx, col, `y = f${nar ? '' : '_n'}(x)`, box.x, box.y - 6);
      label(ctx, col, 'x', box.x + box.w, box.y + box.h - 18, { align: 'right' });

      // ----- Dini: the bad set under the x axis
      if (s.mode === 'dini' && lim && d.bad) {
        const by = box.y + box.h + 22;
        ctx.save();
        ctx.strokeStyle = col.rule;
        ctx.lineWidth = 1;
        ctx.strokeRect(box.x, by, box.w, 12);
        ctx.restore();
        for (const iv of d.bad.intervals) {
          const x0 = px(Math.max(iv.lo, w[0]));
          const x1 = Math.max(px(Math.min(iv.hi, w[1])), x0 + 3);
          const path = () => ctx.rect(x0, by, x1 - x0, 12);
          ctx.save();
          ctx.beginPath();
          path();
          ctx.fillStyle = withAlpha(col.eps, 0.28);
          ctx.fill();
          ctx.restore();
          hatch(ctx, path, { x: x0, y: by, w: x1 - x0, h: 12 }, col.eps, -1, 4, 1.2);
          ctx.save();
          ctx.strokeStyle = col.eps;
          ctx.lineWidth = 1.6;
          ctx.strokeRect(x0, by, x1 - x0, 12);
          ctx.restore();
        }
        hlabel(ctx, col, `קבוצת הנקודות הרעות${d.bad.exact ? '' : ' (בדיקה מספרית)'}`, box.x + box.w, by + 28, col.ink);
        if (d.bad.intervals.length === 0) hlabel(ctx, col, 'ריקה', box.x + box.w, by + 11, col.ink2);
        else label(ctx, col, `E_n = ${badText(d.bad)}`, box.x, by + 44, { color: col.ink2, size: 11 });
        const info = diniFor(s.preset, a);
        if (props.hypotheses !== false) hlabel(ctx, col, info.ok ? 'כל ההנחות מתקיימות' : (FAILS[info.fails as Fails] ?? ''), box.x + box.w, by + 44, info.ok ? col.ink2 : col.ink);
      }
    }

    // ================= bottom panel
    {
      const { box, px, py } = bot;
      drawAxes(ctx, bot, grid);
      const rightX = box.x + box.w;
      label(ctx, col, 'd_n = sup |f_n − f|', box.x, box.y - 6);
      label(ctx, col, 'n', rightX, box.y + box.h - 4, { align: 'right' });
      if (lim) {
        const yc = (v: number) => clamp(v, g.yLo, g.yHi);
        // ----- the line d = ε
        ctx.save();
        clipBox(ctx, box);
        ctx.strokeStyle = col.eps;
        ctx.lineWidth = 2;
        ctx.setLineDash([7, 5]);
        ctx.beginPath();
        ctx.moveTo(box.x, py(eps));
        ctx.lineTo(rightX, py(eps));
        ctx.stroke();
        ctx.restore();
        label(ctx, col, 'ε', rightX - 4, py(eps) - 3, { align: 'right', color: col.eps });
        // ----- the mark N
        if (d.N !== null) {
          const nx = px(clamp(Math.max(d.N, 1), 1, N_MAX));
          ctx.save();
          ctx.strokeStyle = col.ink2;
          ctx.lineWidth = 1.6;
          ctx.setLineDash([2, 3]);
          ctx.beginPath();
          ctx.moveTo(nx, box.y);
          ctx.lineTo(nx, box.y + box.h);
          ctx.stroke();
          ctx.restore();
          const over = d.N > N_MAX;
          label(ctx, col, over ? 'N >1000 →' : 'N', nx + (over ? -4 : 4), box.y + 12, { align: over ? 'right' : 'left', color: col.ink2 });
        }
        // ----- the dots d_k
        const small = n > 150;
        for (let k = 1; k <= n; k++) {
          const dk = p.d(k, a).value;
          const below = dk < eps;
          dot(ctx, px(k), py(yc(dk)), small ? 1.9 : 3.4, below ? col.pointIn : col.pointOut, col.paper, below);
        }
        // ----- the current n
        ctx.save();
        ctx.strokeStyle = col.ink2;
        ctx.lineWidth = 1.2;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(px(n), box.y);
        ctx.lineTo(px(n), box.y + box.h);
        ctx.stroke();
        ctx.restore();
        const cur = d.dist.value < eps;
        dot(ctx, px(n), py(yc(d.dist.value)), 5.6, cur ? col.pointIn : col.pointOut, col.paper, cur);
      } else {
        hlabel(ctx, col, 'הגבול עוד לא ידוע: אין מה למדוד', rightX - 8, box.y + box.h / 2, col.ink2);
      }
    }
  };

  const { canvasRef, invalidate, viewRef } = useFigureCanvas(draw, { worldWidth: 1.1, worldHeight: 1, animate: false });
  useEffect(invalidate, [s]);

  /** dragging on the canvas moves n to the pointer's x in the bottom panel (a logarithmic axis) */
  const moveTo = (e: PointerEvent) => {
    const view = viewRef.current;
    if (!view) return;
    const canvas = e.currentTarget as HTMLCanvasElement;
    const { bot } = geometry(view, s, p.d(1, s.a).value);
    const t = clamp((e.clientX - canvas.getBoundingClientRect().left - bot.box.x) / bot.box.w, 0, 1);
    userSet(norm({ ...s, n: nOfPos(t * N_POS_MAX) }));
  };
  const onPointerDown = (e: PointerEvent) => {
    dragging.current = true;
    (e.currentTarget as HTMLCanvasElement).setPointerCapture?.(e.pointerId);
    moveTo(e);
  };
  const onPointerMove = (e: PointerEvent) => {
    if (dragging.current) moveTo(e);
  };
  const onPointerUp = () => {
    dragging.current = false;
  };
  const onKeyDown = (e: KeyboardEvent) => {
    const step = e.shiftKey ? 10 : 1;
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      e.preventDefault();
      userSet(norm({ ...s, n: s.n + step }));
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      e.preventDefault();
      userSet(norm({ ...s, n: s.n - step }));
    }
  };

  // ----- read-outs
  const ro = (name: string, lead: string, text: string, value?: number | null, extra: Record<string, string> = {}, tail?: ComponentChildren) => (
    <span data-readout={name} {...extra}>
      {lead}{' '}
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

  const DASH = '—';
  const readout = (
    <>
      {ro('n', '', `n = ${s.n}`, s.n)}
      {ro('eps', '', `ε = ${epsText(s.eps)}`, s.eps)}
      {p.param && ro('a', 'התחום:', p.param.text(s.a), s.a)}
      {ro('d', 'd_n =', lim ? d.dist.text : DASH, lim ? d.dist.value : null, { 'data-attained': String(d.dist.attained) }, lim ? <> ({d.dist.attained ? 'מדויק' : 'לא מתקבל'})</> : undefined)}
      {ro('xstar', 'x_n* =', lim && d.dist.at !== null ? decimal(d.dist.at, 5) : lim ? 'לא מתקבל' : DASH, lim ? d.dist.at : null)}
      {ro('N', 'N (לכל n > N) =', lim ? (d.N === null ? 'אין' : String(d.N)) : DASH, lim ? d.N : null)}
      {ro('inside', 'כל הגרף בתוך הרצועה:', lim ? (d.inside ? 'כן' : 'לא') : DASH, lim ? (d.inside ? 1 : 0) : null, { 'data-inside': lim ? String(d.inside) : '' })}
      {s.moving && p.moving && ro('gap', 'הפער |f_n(x_n) − f(x_n)| =', lim && d.mvGap !== null ? `${valText(d.mvGap)}` : DASH, lim ? d.mvGap : null, {}, d.mv ? <> ({d.mvIn ? d.mv.text : 'x_n מחוץ לתחום'})</> : undefined)}
      {s.mode === 'dini' &&
        ro(
          'bad',
          'הקבוצה הרעה E_n:',
          lim && d.bad ? badText(d.bad) : DASH,
          lim && d.bad ? d.bad.intervals.length : null,
          { 'data-empty': String(!!d.bad && d.bad.intervals.length === 0), 'data-exact': String(!!d.bad?.exact) },
          lim && d.bad ? <> ({d.bad.exact ? 'מדויק' : 'בדיקה מספרית'})</> : undefined,
        )}
    </>
  );

  const offered = props.presets ?? [];
  const mainPos = posOfN(s.n);

  return (
    <SimShell
      fig={props.id}
      label={`איור חי: למעלה הגרף של ${p.label} ברצועה סביב הגבול, למטה המרחק d_n = sup |f_n − f| כפונקציה של n${
        lim ? `: d_n = ${d.dist.text}${d.dist.attained ? '' : ', הסופרמום לא מתקבל'}; ${d.inside ? 'כל הגרף בתוך הרצועה' : 'יש נקודה מחוץ לרצועה'}` : ''
      }. במקלדת: חצים מזיזים את n.`}
      canvasRef={canvasRef}
      aspect={narrow ? 0.85 : 1.1}
      live={live}
      tasks={tasks}
      cursor="ew-resize"
      onKeyDown={onKeyDown}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onReset={() => {
        setS(fresh(props));
        setLive('האיור אופס.');
      }}
      readout={readout}
      controls={
        <>
          {offered.length > 1 && (
            <div class="group" role="group" aria-label="הפונקציה">
              {offered
                .filter(isId)
                .map((id) => {
                  const on = s.preset === id;
                  return <Toggle key={id} label={<bdi dir="ltr">{BAND_PRESETS[id].label}</bdi>} on={on} onChange={() => !on && userSet(applyStep(s, { preset: id }))} />;
                })}
            </div>
          )}
          {p.moving && <Toggle label="הנקודה הנעה" on={s.moving} onChange={(v) => userSet(norm({ ...s, moving: v }))} />}
          <WideSlider
            label="n: מספר האיבר בסדרה"
            value={mainPos}
            min={0}
            max={N_POS_MAX}
            step={1}
            // at the current position the exact n of the state (a step's n = 74 sits between grid positions)
            format={(v) => String(v === mainPos ? s.n : nOfPos(v))}
            onChange={(v) => userSet(norm({ ...s, n: nOfPos(v) }))}
          />
          <WideSlider
            label="ε: חצי הרוחב של הרצועה"
            value={posOfEps(s.eps)}
            min={0}
            max={EPS_POS_MAX}
            step={1}
            format={(v) => epsText(v === posOfEps(s.eps) ? s.eps : epsOfPos(v))}
            onChange={(v) => userSet(norm({ ...s, eps: epsOfPos(v) }))}
          />
          {p.param && (
            <WideSlider
              label="a: קצה התחום"
              value={s.a}
              min={p.param.min}
              max={p.param.max}
              step={p.param.step}
              format={(v) => p.param!.text(v)}
              onChange={(v) => userSet(norm({ ...s, a: v }))}
            />
          )}
        </>
      }
    />
  );
}

const TASK_LABEL: Record<string, string> = {
  inside: `הגדילו את ${ltr('n')} עד שכל הגרף של ${ltr('f_n')} נכנס לרצועה, כש-${ltr('ε ≤ 0.05')}, וראו כמה גדול ${ltr('n')} צריך להיות.`,
  escape: `על ${ltr('[0, 1)')}: הגדילו את ${ltr('n')} עד ${ltr('100')} לפחות, וראו שיש נקודה מחוץ לרצועה גם אז.`,
  shrink: `הקטינו את ${ltr('a')} עד ${ltr('0.95')} או פחות, והגדילו את ${ltr('n')} עד שכל הגרף בתוך הרצועה כש-${ltr('ε = 0.01')}.`,
  moving: `הדליקו את הנקודה הנעה והגדילו את ${ltr('n')} עד ${ltr('20')} לפחות: האם הפער בינה לבין הגבול קטן?`,
  'dini-ok': `הציבו ${ltr('ε ≤ 0.02')} והגדילו את ${ltr('n')} עד שהקבוצה הרעה ריקה.`,
  'dini-fail': `הגדילו את ${ltr('n')} עד ${ltr('50')} לפחות, וראו שהקבוצה הרעה אינה מתרוקנת.`,
  corner: `הגדילו את ${ltr('n')} עד שהמרחק ${ltr('d_n')} קטן מ-${ltr('0.02')}: האם הפינה ב-${ltr('x = 0')} מפריעה?`,
};
