/**
 * FunctionSequence: chapter 4's figure of a sequence of functions f_n and its pointwise limit f (lessons 4.1, 4.5 and 4.6). Two
 * stacked panels. Top (every mode): the graphs f_k for k < n as faint ink (at most 8, evenly spaced in k, lighter for small
 * k), the current f_n bold ink, the limit f green (dashed in mode `integral`, to keep the shaded area readable) with its
 * discontinuities drawn as a hollow green point (the limit of the graph) and a filled green point (the value), and a dashed
 * vertical guide at x₀ (draggable) with the point (x₀, f_n(x₀)) filled ink and (x₀, f(x₀)) filled green. Bottom: the numbers
 * of the mode, k = 1 … n, on a logarithmic k axis when nMax > 100. The y axis of the top panel rescales with n for `bump`
 * and `tail-mass` and says so ("קנה המידה האנכי משתנה"); in mode `derivative` the bottom y range grows with the slopes and
 * says so. Exact values come from closed forms (src/math/funcseq.ts); the N of a preset without a closed form is a scan up
 * to nMax and is labelled "בדיקה מספרית". A limit is drawn only when `showLimit` is true: the figure proves nothing.
 *
 * MODES (what each draws)
 *   pointwise   bottom: f_k(x₀) for k = 1 … n; the green line f(x₀), the warm ε-band around it (dashed edges); dots inside the
 *               band filled (`pointIn`), dots outside hollow (`pointOut`). With showLimit false: no line, no band, all dots ink.
 *   integral    top: the signed area under f_n over the preset's integral interval, green "/" hatching (negative parts warm
 *               "\"; for `tail-mass` the visible part [0, 60] only, with the note "השטח נמשך מעבר לחלון"); bottom: ∫ f_k for
 *               k = 1 … n (ink dots) and the green line ∫ f.
 *   derivative  top: the tangent to f_n at x₀ (ink, dashed) and, where f′(x₀) exists, the tangent to f (green, dotted); where
 *               it does not, a green "∄" at (x₀, f(x₀)); bottom: f_k′(x₀) for k = 1 … n (symmetric y range) and the green
 *               line f′(x₀) when it exists.
 *
 * PRESETS (ids; formulas; nMax; default x₀)
 *   xn         xⁿ on [0, 1] → 0, 1 at x = 1 (hollow (1, 0), filled (1, 1)); 1000; 0.5
 *   exp        (1 + x/n)ⁿ on [−2, 2] → eˣ; 200; 1
 *   bump       (n+1)(n+2)xⁿ(1 − x) on [0, 1] → 0, ∫ = 1; 200; 0.5
 *   n-log      n ln(1 + x/n) on [0, 1] → x, ∫ = n((n+1)ln(1+1/n) − 1) → 1/2; 200; 0.5
 *   tail-mass  x e^(−x/n)/n² on [0, ∞) (window [0, 60]) → 0, ∫ = 1, sup = 1/(en); 200; 10
 *   abs-power  |x|^(1+1/n) on [−1, 1] → |x|; f_n′(0) = 0 and f′(0) does not exist; 200; 0
 *   sin-sqrt   sin(nx)/√n on [0, 2π] → 0; f_n′(0) = √n; 200; 0
 *   slope-one  x/(1 + n²x²) on [−1, 1] → 0; f_n′(0) = 1 for every n; 200; 0
 *   Derivatives exist in the module for every preset (xn: n xⁿ⁻¹, none at x = 1), so every mode works with every preset.
 *
 * Use:   <Spread figure={FunctionSequence} figureProps={{ mode: 'pointwise', preset: 'xn', presets: ['xn', 'exp'], tasks: ['slow-point', 'endpoint'] }}>
 *        <Step fig="fig-4-1a" set={{ x0: 0.99, eps: 0.01 }}>
 *
 * PROPS (all optional except `mode`; `id` is added by the Spread)
 *   mode       'pointwise' | 'integral' | 'derivative' (required).
 *   preset     a preset id (default 'xn').
 *   presets    the presets offered as chips (none or one: no chips).
 *   n          1 … nMax, whole. Default 5.
 *   x0         the point; clamped to the window; xn snaps to exactly 1 within 0.005 of 1. Default per preset (above).
 *   eps        0.001 … 0.5. Default 0.1.
 *   showLimit  draw the limit (green curve, the green guide point, the band, the line in the bottom panel) and print its
 *              read-outs. Default true; with false the read-outs "limit", "limitIntegral", "limitSlope", "gap" and "N" show "—".
 *   tasks      task ids below.
 * STEP KEYS  mode, preset, n, x0, eps, showLimit. A step that changes the preset first resets x0, n (5), ε (0.1) and showLimit
 *   (true) to the new preset's defaults, then applies its own keys; a step that changes only the mode keeps the state.
 *   A step never ticks a task, nor does the exact state the last step produced.
 * CONTROLS   sliders (dir="ltr"): n (logarithmic when nMax > 100, so 1 … 200 and 1 … 1000), x₀ (every mode), ε (pointwise
 *   only, logarithmic 0.001 … 0.5); preset chips; ← → (or ↑ ↓) on the canvas move n (Shift ×10); dragging in the top panel
 *   moves x₀, dragging in the bottom panel moves n; reset ↺ "איפוס" returns to the props' state.
 * READ-OUTS  data-readout = key; the number is in [data-value] with its double in [data-num]:
 *   all modes     n, x0
 *   pointwise     value (f_n(x₀)), limit (f(x₀); data-shown), eps, N ("לכל n > N": the definition's N; data-exact "true" when
 *                 from a closed form, "false" for the scan "בדיקה מספרית עד n = nMax"; no data-num when the scan has not
 *                 settled by nMax, the text then says so)
 *   integral      integral (∫ f_n, exact), limitIntegral (∫ f; data-shown), gap (|∫ f_n − ∫ f|); `tail-mass` also sup (1/(en),
 *                 the maximum of f_n over [0, ∞)) and visible (∫ over the window [0, 60], exact)
 *   derivative    slope (f_n′(x₀)), limitSlope (f′(x₀); data-exists "false" and the text "לא קיימת" where f is not
 *                 differentiable; data-shown)
 * TASKS (ticked only by the learner's own action, never by a text step nor in the exact state the last step produced)
 *   slow-point    pointwise xn: ε ≤ 0.01 and x₀ ≥ 0.99 (N ≥ 458).
 *   endpoint      pointwise xn: x₀ = 1 exactly (the slider has 1 as a stop and a drag within 0.005 of 1 snaps to it).
 *   area-one      integral bump: n ≥ 30.
 *   slope         derivative sin-sqrt at x₀ = 0: n ≥ 25 (slope √n ≥ 5).
 *   tail-mass     integral tail-mass: n ≥ 20 (sup ≤ 1/(20e) ≈ 0.0184, integral still 1).
 *   uniform-area  integral n-log: |∫ f_n − 1/2| < 0.005 (the least n is 33: gap 0.0049753 at 33, 0.0051284 at 32).
 * Nothing moves by itself, so there is no animation for motionAllowed() to gate; the canvas loop honours it.
 */

import { useEffect, useRef, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import {
  SEQ_IDS,
  SEQ_PRESETS,
  areaOneDone,
  definitionN,
  endpointDone,
  sampleXs,
  slopeDone,
  slowPointDone,
  tailMassDone,
  tailSup,
  tailVisible,
  uniformAreaDone,
  yWindow,
  type SeqId,
  type SeqPreset,
} from '~/math/funcseq';
import { markTask } from '~/progress/store';
import { subscribeSteps, type StepState } from '~/ui/steps';
import { useFigureCanvas, type FrameInfo, type View } from './core/canvas';
import { withAlpha } from './core/ink';
import { drawAxes, insetBox, makePlot, niceTicks, type Plot } from './core/plot';
import { decimal, ltr, useNarrow } from './core/riemann-draw';
import { sci } from './core/format';
import { M, MathText } from './core/MathText';
import SimShell, { Toggle, WideSlider, type TaskDef } from './core/SimShell';
import { dot, label, shadeSigned, zeroLine } from './techniques-draw';

type Mode = 'pointwise' | 'integral' | 'derivative';

const MODES: Mode[] = ['pointwise', 'integral', 'derivative'];
const isMode = (v: unknown): v is Mode => typeof v === 'string' && (MODES as string[]).includes(v);
const isPreset = (v: unknown): v is SeqId => typeof v === 'string' && (SEQ_IDS as string[]).includes(v);
const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** the n slider has K + 1 positions when it is logarithmic; the ε slider has KE + 1 */
const K = 3000;
const KE = 600;
const EPS_LO = 0.001;
const EPS_HI = 0.5;
const DEFAULT_N = 5;
const DEFAULT_EPS = 0.1;

interface State {
  mode: Mode;
  preset: SeqId;
  n: number;
  x0: number;
  eps: number;
  showLimit: boolean;
}

export interface FunctionSequenceProps {
  id: string;
  mode: Mode;
  preset?: SeqId;
  presets?: SeqId[];
  n?: number;
  x0?: number;
  eps?: number;
  showLimit?: boolean;
  tasks?: string[];
}

/** the interval x₀ can take: the domain cut to the window */
const x0Range = (p: SeqPreset): [number, number] => [Math.max(p.domain[0], p.window[0]), Math.min(p.domain[1], p.window[1])];

function norm(st: State): State {
  const p = SEQ_PRESETS[st.preset];
  const [lo, hi] = x0Range(p);
  let x0 = clamp(st.x0, lo, hi);
  if (p.snap && Math.abs(x0 - p.snap.to) <= p.snap.tol + 1e-9) x0 = p.snap.to;
  return { ...st, n: clamp(Math.round(st.n), 1, p.nMax), x0, eps: clamp(st.eps, EPS_LO, EPS_HI) };
}

const defaultsFor = (preset: SeqId): Pick<State, 'n' | 'x0' | 'eps' | 'showLimit'> => ({ n: DEFAULT_N, x0: SEQ_PRESETS[preset].x0, eps: DEFAULT_EPS, showLimit: true });

const fresh = (props: FunctionSequenceProps): State => {
  const preset = isPreset(props.preset) ? props.preset : 'xn';
  const base: State = { mode: isMode(props.mode) ? props.mode : 'pointwise', preset, ...defaultsFor(preset) };
  if (num(props.n)) base.n = props.n;
  if (num(props.x0)) base.x0 = props.x0;
  if (num(props.eps)) base.eps = props.eps;
  if (typeof props.showLimit === 'boolean') base.showLimit = props.showLimit;
  return norm(base);
};

function applyStep(prev: State, st: StepState): State {
  let next = { ...prev };
  if (isMode(st.mode)) next.mode = st.mode;
  if (isPreset(st.preset) && st.preset !== prev.preset) next = { ...next, preset: st.preset, ...defaultsFor(st.preset) };
  if (num(st.n)) next.n = st.n;
  if (num(st.x0)) next.x0 = st.x0;
  if (num(st.eps)) next.eps = st.eps;
  if (typeof st.showLimit === 'boolean') next.showLimit = st.showLimit;
  return norm(next);
}

const keyOf = (s: State) => `${s.mode}|${s.preset}|${s.n}|${s.x0}|${s.eps}|${s.showLimit}`;

// ----- slider positions

const logN = (nMax: number) => nMax > 100;
const posOfN = (nMax: number, n: number) => (logN(nMax) ? Math.round((K * Math.log(n)) / Math.log(nMax)) : n);
const nOfPos = (nMax: number, k: number) => (logN(nMax) ? clamp(Math.round(Math.exp((clamp(k, 0, K) / K) * Math.log(nMax))), 1, nMax) : clamp(Math.round(k), 1, nMax));
const nMaxPos = (nMax: number) => (logN(nMax) ? K : nMax);
const nMinPos = (nMax: number) => (logN(nMax) ? 0 : 1);
const epsOfPos = (k: number) => EPS_LO * (EPS_HI / EPS_LO) ** (clamp(k, 0, KE) / KE);
const posOfEps = (e: number) => Math.round((KE * Math.log(e / EPS_LO)) / Math.log(EPS_HI / EPS_LO));

/** one keyboard step: 1 below 20, then 5 % of n (at least 1); Shift ×10 */
function keyStepN(nMax: number, n: number, dir: 1 | -1, shift: boolean): number {
  const base = logN(nMax) ? Math.max(1, Math.round(n * 0.05)) : 1;
  return clamp(n + dir * base * (shift ? 10 : 1), 1, nMax);
}

// ----- texts

function valText(v: number): string {
  if (v === 0) return '0';
  if (!Number.isFinite(v)) return '∞';
  if (Math.abs(v) < 1e-4) return sci(v, 3);
  if (Math.abs(v) >= 10000) return String(Math.round(v));
  return decimal(v, 6);
}
const epsText = (e: number) => (e >= 0.01 ? decimal(e, 3) : sci(e, 2));
const tickFmt = (span: number) => {
  const d = clamp(Math.ceil(-Math.log10(span / 4)), 0, 6);
  return (v: number) => decimal(v, d);
};
/** the least of 1, 2, 5 · 10^k that is ≥ v */
function niceCeil(v: number): number {
  const mag = 10 ** Math.floor(Math.log10(v));
  for (const m of [1, 2, 5, 10]) if (m * mag >= v * (1 - 1e-12)) return m * mag;
  return 10 * mag;
}

interface Derived {
  p: SeqPreset;
  /** pointwise */
  value: number;
  L: number;
  N: ReturnType<typeof definitionN>;
  /** integral */
  integral: number;
  /** derivative */
  slope: number;
  limitSlope: number | 'none';
}

function derive(s: State): Derived {
  const p = SEQ_PRESETS[s.preset];
  return {
    p,
    value: p.f(s.n, s.x0),
    L: p.limit ? p.limit(s.x0) : NaN,
    N: s.mode === 'pointwise' ? definitionN(s.preset, s.x0, s.eps) : { N: null, exact: false },
    integral: p.integral(s.n),
    slope: p.df(s.n, s.x0),
    limitSlope: p.dlimit(s.x0),
  };
}

/** the y range of the bottom panel for the mode */
function bottomRange(s: State, d: Derived): [number, number] {
  const p = d.p;
  let lo = Infinity;
  let hi = -Infinity;
  const see = (v: number) => {
    if (Number.isFinite(v)) {
      lo = Math.min(lo, v);
      hi = Math.max(hi, v);
    }
  };
  if (s.mode === 'pointwise') {
    for (let k = 1; k <= p.nMax; k++) see(p.f(k, s.x0));
    if (s.showLimit) {
      see(d.L - s.eps);
      see(d.L + s.eps);
    }
  } else if (s.mode === 'integral') {
    see(0);
    for (let k = 1; k <= p.nMax; k++) see(p.integral(k));
    if (s.showLimit) see(p.limitIntegral);
  } else {
    let m = 0;
    for (let k = 1; k <= s.n; k++) m = Math.max(m, Math.abs(p.df(k, s.x0)));
    if (s.showLimit && typeof d.limitSlope === 'number') m = Math.max(m, Math.abs(d.limitSlope));
    const r = niceCeil(Math.max(1.1 * m, 1));
    return [-r, r];
  }
  if (!(hi - lo > 1e-9)) return [lo - 0.5, hi + 0.5];
  const pad = 0.1 * (hi - lo);
  return [lo - pad, hi + pad];
}

interface Geo {
  top: Plot;
  bot: Plot;
}

function geometry(view: View, s: State, d: Derived): Geo {
  const narrow = view.w < 420;
  const l = narrow ? 42 : 52;
  const topM = 22;
  const bottom = 26;
  const gap = 40;
  const avail = view.h - topM - bottom - gap;
  const hTop = avail / 2;
  const p = d.p;
  const w = p.window;
  const pad = 0.03 * (w[1] - w[0]);
  const [y0, y1] = yWindow(s.preset, s.n);
  const topBox = insetBox({ x: 0, y: topM, w: view.w, h: hTop + bottom }, { l, r: 14, t: 0, b: bottom });
  const topPlot = makePlot(
    topBox,
    { min: w[0] - pad, max: w[1] + pad, ticks: niceTicks(w[0], w[1], narrow ? 4 : 6), format: (v) => decimal(v, 2) },
    { min: y0, max: y1, ticks: niceTicks(y0 < -0.2 * y1 ? y0 : Math.max(y0, 0), y1, 3), format: tickFmt(y1 - y0) },
  );
  const [b0, b1] = bottomRange(s, d);
  const botBox = insetBox({ x: 0, y: topM + hTop + gap, w: view.w, h: avail - hTop + bottom }, { l, r: 14, t: 0, b: bottom });
  const nMax = p.nMax;
  const xAxis = logN(nMax)
    ? { min: 0.8, max: nMax * 1.2, scale: 'log' as const, ticks: [1, 10, 100, 1000, nMax].filter((t, i, a) => t <= nMax && a.indexOf(t) === i), format: (v: number) => String(v) }
    : { min: 0, max: nMax + 1, ticks: niceTicks(0, nMax, 5), format: (v: number) => String(v) };
  return { top: topPlot, bot: makePlot(botBox, xAxis, { min: b0, max: b1, ticks: niceTicks(b0, b1, 4), format: tickFmt(b1 - b0) }) };
}

/** a Hebrew label drawn right-to-left, anchored by its right edge */
function hlabel(ctx: CanvasRenderingContext2D, c: { fontUi: string; ink: string }, text: string, x: number, y: number, color?: string, align: 'right' | 'left' = 'right') {
  ctx.save();
  ctx.font = `600 11px ${c.fontUi}`;
  ctx.direction = 'rtl';
  ctx.textAlign = align;
  ctx.textBaseline = 'bottom';
  ctx.fillStyle = color ?? c.ink;
  ctx.fillText(text, x, y);
  ctx.restore();
}

/** a polyline through (x, fn(x)), clipped to the plot box; a non-finite value breaks the line */
function strokeXs(ctx: CanvasRenderingContext2D, plot: Plot, xs: number[], fn: (x: number) => number, o: { color: string; width: number; dash?: number[] }) {
  const { box, px, py } = plot;
  ctx.save();
  ctx.beginPath();
  ctx.rect(box.x, box.y - 2, box.w, box.h + 4);
  ctx.clip();
  ctx.strokeStyle = o.color;
  ctx.lineWidth = o.width;
  ctx.lineJoin = 'round';
  ctx.setLineDash(o.dash ?? []);
  ctx.beginPath();
  let started = false;
  for (const x of xs) {
    const y = fn(x);
    if (!Number.isFinite(y)) {
      started = false;
      continue;
    }
    const sy = Math.max(-1e6, Math.min(1e6, py(y)));
    if (started) ctx.lineTo(px(x), sy);
    else ctx.moveTo(px(x), sy);
    started = true;
  }
  ctx.stroke();
  ctx.restore();
}

const uniform = (a: number, b: number, m: number) => Array.from({ length: m + 1 }, (_, i) => a + ((b - a) * i) / m);

/** the k < n of the faint earlier graphs: at most 8, evenly spaced in k */
function earlierKs(n: number): number[] {
  const c = Math.min(8, n - 1);
  if (c <= 0) return [];
  if (c === 1) return [1];
  const out: number[] = [];
  for (let j = 0; j < c; j++) {
    const k = Math.round(1 + ((n - 2) * j) / (c - 1));
    if (!out.includes(k)) out.push(k);
  }
  return out;
}

const SMALL = 2.6;

export default function FunctionSequence(props: FunctionSequenceProps) {
  const [s, setS] = useState<State>(() => fresh(props));
  const [live, setLive] = useState('');
  const stepKey = useRef<string | null>(null);
  const narrow = useNarrow();
  const dragging = useRef<'x0' | 'n' | null>(null);
  const has = (t: string) => props.tasks?.includes(t) ?? false;

  const d = derive(s);
  const { p } = d;
  const tasks: TaskDef[] = (props.tasks ?? []).map((id) => ({ id, label: <MathText text={TASK_LABEL[id] ?? id} /> }));

  /** The learner's own change: the only path that can tick a task (see the header). */
  const userSet = (next: State) => {
    const changed = keyOf(next) !== keyOf(s);
    setS(next);
    if (!changed || keyOf(next) === stepKey.current) return;
    const pw = next.mode === 'pointwise';
    if (has('slow-point') && pw && next.preset === 'xn' && slowPointDone(next.x0, next.eps)) markTask(`${props.id}:slow-point`);
    if (has('endpoint') && pw && next.preset === 'xn' && endpointDone(next.x0)) markTask(`${props.id}:endpoint`);
    if (has('area-one') && next.mode === 'integral' && next.preset === 'bump' && areaOneDone(next.n)) markTask(`${props.id}:area-one`);
    if (has('slope') && next.mode === 'derivative' && next.preset === 'sin-sqrt' && slopeDone(next.n, next.x0)) markTask(`${props.id}:slope`);
    if (has('tail-mass') && next.mode === 'integral' && next.preset === 'tail-mass' && tailMassDone(next.n)) markTask(`${props.id}:tail-mass`);
    if (has('uniform-area') && next.mode === 'integral' && next.preset === 'n-log' && uniformAreaDone(next.n)) markTask(`${props.id}:uniform-area`);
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

  // ----- the numbers of the read-out
  const lim = s.showLimit && p.limit !== null;
  const slopeExists = typeof d.limitSlope === 'number';
  const NText = !lim ? '—' : d.N.N === null ? `עוד לא התייצב עד n = ${p.nMax}` : String(d.N.N);

  useEffect(() => {
    const id = setTimeout(() => {
      const parts: string[] = [`${p.label}.`, ltr(`n = ${s.n}`), ltr(`x₀ = ${decimal(s.x0, 3)}`)];
      if (s.mode === 'pointwise') {
        parts.push(ltr(`fₙ(x₀) = ${valText(d.value)}`));
        if (lim) parts.push(ltr(`f(x₀) = ${valText(d.L)}`), `N = ${NText} (${d.N.exact ? 'מדויק' : 'בדיקה מספרית'})`);
      } else if (s.mode === 'integral') {
        parts.push(ltr(`∫fₙ = ${valText(d.integral)}`));
        if (lim) parts.push(ltr(`∫f = ${p.limitIntegralText}`));
      } else {
        parts.push(ltr(`fₙ′(x₀) = ${valText(d.slope)}`));
        if (lim) parts.push(slopeExists ? ltr(`f′(x₀) = ${valText(d.limitSlope as number)}`) : 'f אינה גזירה ב-x₀');
      }
      setLive(parts.join(' '));
    }, 300);
    return () => clearTimeout(id);
  }, [s]);

  // ----- drawing
  const draw = ({ ctx, view, palette: col }: FrameInfo) => {
    const { top, bot } = geometry(view, s, d);
    const grid = { ...col, rule: withAlpha(col.ink3, 0.18) };
    const nar = view.w < 420;
    const n = s.n;
    const w = p.window;
    const [y0] = yWindow(s.preset, n);
    const limitFn = p.limit;
    const lps = p.limitPoints ?? [];

    // ================= top panel
    {
      const { box, px, py } = top;
      drawAxes(ctx, top, grid);
      if (y0 < 0) zeroLine(ctx, top, col);
      const count = clamp(Math.round(box.w * 2), 300, 1200);

      if (s.mode === 'integral') {
        const a = Math.max(p.intInterval[0], w[0]);
        const b = Math.min(p.intInterval[1], w[1]);
        shadeSigned(ctx, top, (x) => Math.max(-1e6, Math.min(1e6, p.f(n, x))), a, b, 1, col);
      }
      // the earlier graphs, faint
      const ks = earlierKs(n);
      ks.forEach((k, j) => {
        strokeXs(ctx, top, sampleXs(s.preset, k, Math.round(count / 2)), (x) => p.f(k, x), { color: withAlpha(col.curve, 0.12 + (0.34 * (j + 1)) / ks.length), width: 1.4 });
      });
      // the limit
      if (lim && limitFn) {
        strokeXs(ctx, top, uniform(w[0], w[1], 400), (x) => (lps.some((q) => Math.abs(x - q.x) < 1e-12) ? NaN : limitFn(x)), {
          color: col.limit,
          width: 2.6,
          dash: s.mode === 'integral' ? [8, 5] : undefined,
        });
        for (const q of lps) {
          dot(ctx, px(q.x), py(q.hollow), 4.6, col.limit, col.paper, false);
          dot(ctx, px(q.x), py(q.filled), 4.6, col.limit, col.paper, true);
        }
      }
      // the current f_n
      strokeXs(ctx, top, sampleXs(s.preset, n, count), (x) => p.f(n, x), { color: col.curve, width: 2.8 });

      // the tangents
      if (s.mode === 'derivative') {
        const yn = d.value;
        strokeXs(ctx, top, [w[0], w[1]], (x) => yn + d.slope * (x - s.x0), { color: col.curve, width: 1.8, dash: [7, 4] });
        if (lim && limitFn) {
          if (slopeExists) {
            const yl = d.L;
            const sl = d.limitSlope as number;
            strokeXs(ctx, top, [w[0], w[1]], (x) => yl + sl * (x - s.x0), { color: col.limit, width: 2.4, dash: [2, 4] });
          } else {
            label(ctx, col, '∄', px(s.x0) + 9, py(d.L) - 8, { color: col.limit, size: 18 });
          }
        }
      }

      // the guide at x0 and its two points
      ctx.save();
      ctx.strokeStyle = col.ink2;
      ctx.lineWidth = 1.2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(px(s.x0), box.y);
      ctx.lineTo(px(s.x0), box.y + box.h);
      ctx.stroke();
      ctx.restore();
      if (lim && limitFn) dot(ctx, px(s.x0), py(d.L), 5, col.limit, col.paper, true);
      dot(ctx, px(s.x0), py(d.value), 4.6, col.curve, col.paper, true);
      label(ctx, col, 'x₀', px(s.x0) + 5, box.y + 12, { base: 'bottom' });

      label(ctx, col, 'y = fₙ(x)', box.x, box.y - 6);
      label(ctx, col, 'x', box.x + box.w, box.y + box.h - 4, { align: 'right' });
      let noteY = box.y + 54;
      const sideMax = (u: number, v: number) => {
        let m = -Infinity;
        for (let i = 0; i <= 24; i++) m = Math.max(m, p.f(n, w[0] + (w[1] - w[0]) * (u + ((v - u) * i) / 24)));
        return m;
      };
      const noteLeft = sideMax(0.6, 1) > sideMax(0, 0.4);
      const noteX = noteLeft ? box.x + 30 : box.x + box.w - 4;
      const noteAlign = noteLeft ? 'left' : 'right';
      if (p.rescalesY) {
        hlabel(ctx, col, 'קנה המידה האנכי משתנה', noteX, noteY, col.ink2, noteAlign);
        noteY += 14;
      }
      if (s.mode === 'integral' && s.preset === 'tail-mass') hlabel(ctx, col, 'השטח נמשך מעבר לחלון', noteX, noteY, col.ink2, noteAlign);
    }

    // ================= bottom panel
    {
      const { box, px, py } = bot;
      drawAxes(ctx, bot, grid);
      const [b0, b1] = [bot.y.min, bot.y.max];
      if (b0 < 0 && b1 > 0) zeroLine(ctx, bot, col);
      const rightX = box.x + box.w;
      const hline = (y: number, text: string, color: string) => {
        strokeXs(ctx, bot, [bot.x.min, bot.x.max], () => y, { color, width: 2.4 });
        label(ctx, col, text, box.x + 6, py(y) - 4, { color });
      };
      let series: (k: number) => number;
      let name: string;
      if (s.mode === 'pointwise') {
        series = (k) => p.f(k, s.x0);
        name = 'fₖ(x₀)';
        if (lim) {
          const clipBand = () => {
            ctx.save();
            ctx.beginPath();
            ctx.rect(box.x, box.y, box.w, box.h);
            ctx.clip();
            const yHi = py(d.L + s.eps);
            const yLo = py(d.L - s.eps);
            ctx.fillStyle = col.epsBand;
            ctx.fillRect(box.x, yHi, box.w, yLo - yHi);
            ctx.restore();
          };
          clipBand();
          for (const e of [s.eps, -s.eps]) strokeXs(ctx, bot, [bot.x.min, bot.x.max], () => d.L + e, { color: col.eps, width: 1.8, dash: [6, 4] });
          hline(d.L, 'f(x₀)', col.limit);
        }
      } else if (s.mode === 'integral') {
        series = (k) => p.integral(k);
        name = '∫ fₖ';
        if (lim) hline(p.limitIntegral, `∫ f = ${p.limitIntegralText}`, col.limit);
      } else {
        series = (k) => p.df(k, s.x0);
        name = 'fₖ′(x₀)';
        if (lim && slopeExists) hline(d.limitSlope as number, "f′(x₀)", col.limit);
      }
      // the guide at k = n
      ctx.save();
      ctx.strokeStyle = col.ink2;
      ctx.lineWidth = 1.2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(px(n), box.y);
      ctx.lineTo(px(n), box.y + box.h);
      ctx.stroke();
      ctx.restore();
      // the dots k = 1 … n
      const inBand = (v: number) => s.mode === 'pointwise' && lim && Math.abs(v - d.L) < s.eps;
      const showBand = s.mode === 'pointwise' && lim;
      ctx.save();
      ctx.beginPath();
      ctx.rect(box.x - 6, box.y - 6, box.w + 12, box.h + 12);
      ctx.clip();
      for (let k = 1; k <= n; k++) {
        const v = series(k);
        if (!Number.isFinite(v)) continue;
        const cur = k === n;
        const r = cur ? 5 : SMALL;
        if (showBand) {
          const inside = inBand(v);
          dot(ctx, px(k), py(v), r, inside ? col.pointIn : col.pointOut, col.paper, inside);
        } else {
          dot(ctx, px(k), py(v), r, col.curve, col.paper, true);
        }
      }
      ctx.restore();
      // the current point ringed in ink
      const vn = series(n);
      if (Number.isFinite(vn)) {
        ctx.save();
        ctx.strokeStyle = col.ink;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(px(n), py(vn), 8, 0, 2 * Math.PI);
        ctx.stroke();
        ctx.restore();
      }
      label(ctx, col, name, box.x, box.y - 6);
      label(ctx, col, 'k', rightX, box.y + box.h - 4, { align: 'right' });
      if (s.mode === 'derivative') hlabel(ctx, col, 'קנה המידה האנכי משתנה', rightX - 4, box.y + 54, col.ink2);
      if (s.mode === 'derivative' && lim && !slopeExists) hlabel(ctx, col, 'f אינה גזירה ב-x₀', rightX - 4, box.y + box.h - 22, col.limit);
    }
  };

  const { canvasRef, invalidate, viewRef } = useFigureCanvas(draw, { worldWidth: 1.1, worldHeight: 1, animate: false });
  useEffect(invalidate, [s]);

  /** pointer: in the top panel it moves x₀, in the bottom panel n */
  const moveTo = (e: PointerEvent, target: 'x0' | 'n') => {
    const view = viewRef.current;
    if (!view) return;
    const canvas = e.currentTarget as HTMLCanvasElement;
    const { top, bot } = geometry(view, s, d);
    const sx = e.clientX - canvas.getBoundingClientRect().left;
    if (target === 'x0') {
      const t = clamp((sx - top.box.x) / top.box.w, 0, 1);
      userSet(norm({ ...s, x0: top.x.min + t * (top.x.max - top.x.min) }));
    } else {
      const t = clamp((sx - bot.box.x) / bot.box.w, 0, 1);
      const k = logN(p.nMax) ? 10 ** (Math.log10(bot.x.min) + t * (Math.log10(bot.x.max) - Math.log10(bot.x.min))) : bot.x.min + t * (bot.x.max - bot.x.min);
      userSet(norm({ ...s, n: k }));
    }
  };
  const onPointerDown = (e: PointerEvent) => {
    const view = viewRef.current;
    if (!view) return;
    const canvas = e.currentTarget as HTMLCanvasElement;
    const { top } = geometry(view, s, d);
    const sy = e.clientY - canvas.getBoundingClientRect().top;
    dragging.current = sy <= top.box.y + top.box.h + 12 ? 'x0' : 'n';
    canvas.setPointerCapture?.(e.pointerId);
    moveTo(e, dragging.current);
  };
  const onPointerMove = (e: PointerEvent) => {
    if (dragging.current) moveTo(e, dragging.current);
  };
  const onPointerUp = () => {
    dragging.current = null;
  };
  const onKeyDown = (e: KeyboardEvent) => {
    const dir = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : 0;
    if (dir === 0) return;
    e.preventDefault();
    userSet(norm({ ...s, n: keyStepN(p.nMax, s.n, dir, e.shiftKey) }));
  };

  // ----- read-outs
  const ro = (name: string, lead: string, text: string, value?: number | null, extra: Record<string, string> = {}, tail?: ComponentChildren) => (
    <span data-readout={name} {...extra}>
      {lead}{' '}
      <b class="q">
        <span data-value data-num={value === undefined || value === null ? undefined : String(value)}>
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

  const shown = { 'data-shown': String(lim) };
  const gapI = lim ? Math.abs(d.integral - p.limitIntegral) : null;
  const readout = (
    <>
      {ro('n', '', `n = ${s.n}`, s.n)}
      {ro('x0', '', `x₀ = ${decimal(s.x0, 3)}`, s.x0)}
      {s.mode === 'pointwise' && (
        <>
          {ro('value', '', `fₙ(x₀) = ${valText(d.value)}`, d.value)}
          {ro('limit', '', lim ? `f(x₀) = ${valText(d.L)}` : '—', lim ? d.L : null, shown)}
          {ro('eps', '', `ε = ${epsText(s.eps)}`, s.eps)}
          {ro('N', 'N, לכל n > N:', NText, lim && d.N.N !== null ? d.N.N : null, { 'data-exact': String(d.N.exact) }, lim ? <> ({d.N.exact ? 'מדויק' : `בדיקה מספרית עד n = ${p.nMax}`})</> : undefined)}
        </>
      )}
      {s.mode === 'integral' && (
        <>
          {ro('integral', '', `∫ fₙ = ${valText(d.integral)}`, d.integral, { 'data-exact': 'true' }, <> (מדויק)</>)}
          {ro('limitIntegral', '', lim ? `∫ f = ${p.limitIntegralText}` : '—', lim ? p.limitIntegral : null, shown)}
          {ro('gap', 'הפער:', gapI === null ? '—' : valText(gapI), gapI)}
          {s.preset === 'tail-mass' && (
            <>
              {ro('sup', 'הגובה המרבי של fₙ:', valText(tailSup(s.n)), tailSup(s.n), {}, <> (מדויק, 1/(e·n) ב-x = n)</>)}
              {ro('visible', 'השטח בחלון [0, 60]:', valText(tailVisible(s.n)), tailVisible(s.n), {}, <> (מדויק)</>)}
            </>
          )}
        </>
      )}
      {s.mode === 'derivative' && (
        <>
          {ro('slope', '', `fₙ′(x₀) = ${valText(d.slope)}`, d.slope)}
          {ro('limitSlope', '', !lim ? '—' : slopeExists ? `f′(x₀) = ${valText(d.limitSlope as number)}` : 'לא קיימת', lim && slopeExists ? (d.limitSlope as number) : null, {
            'data-shown': String(lim),
            'data-exists': String(slopeExists),
          })}
          {lim && !slopeExists && <span>f אינה גזירה ב-<M>x₀</M></span>}
        </>
      )}
    </>
  );

  const offered = props.presets ?? [];
  const nm = p.nMax;
  const [xlo, xhi] = x0Range(p);
  const sceneLabel = s.mode === 'pointwise' ? 'המספרים fₖ(x₀) לכל k ≤ n' : s.mode === 'integral' ? 'האינטגרלים ∫ fₖ לכל k ≤ n' : 'השיפועים fₖ′(x₀) לכל k ≤ n';

  return (
    <SimShell
      fig={props.id}
      label={`איור חי: למעלה הגרפים של הסדרה ${p.label} ושל הגבול שלה; למטה ${sceneLabel}. n = ${s.n}, x₀ = ${decimal(s.x0, 3)}. במקלדת: חצים מזיזים את n.`}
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
            <div class="group" role="group" aria-label="הסדרה">
              {offered
                .filter(isPreset)
                .map((id) => {
                  const on = s.preset === id;
                  return <Toggle key={id} label={<bdi dir="ltr">{SEQ_PRESETS[id].label}</bdi>} on={on} onChange={() => !on && userSet(applyStep(s, { preset: id }))} />;
                })}
            </div>
          )}
          <WideSlider
            label="n: מקום בסדרה"
            value={posOfN(nm, s.n)}
            min={nMinPos(nm)}
            max={nMaxPos(nm)}
            step={1}
            format={(v) => String(v === posOfN(nm, s.n) ? s.n : nOfPos(nm, v))}
            onChange={(v) => userSet(norm({ ...s, n: nOfPos(nm, v) }))}
          />
          <WideSlider
            label="x₀: הנקודה"
            value={s.x0}
            min={xlo}
            max={xhi}
            step={p.x0Step}
            format={(v) => decimal(v, 3)}
            onChange={(v) => userSet(norm({ ...s, x0: v }))}
          />
          {s.mode === 'pointwise' && (
            <WideSlider
              label="ε: חצי רוחב הרצועה"
              value={posOfEps(s.eps)}
              min={0}
              max={KE}
              step={1}
              format={(v) => epsText(v === posOfEps(s.eps) ? s.eps : epsOfPos(v))}
              onChange={(v) => userSet(norm({ ...s, eps: epsOfPos(v) }))}
            />
          )}
        </>
      }
    />
  );
}

const TASK_LABEL: Record<string, string> = {
  'slow-point': `הציבו ${ltr('ε ≤ 0.01')} והזיזו את ${ltr('x₀')} אל ${ltr('0.99')} או מעבר לו, וראו כמה גדול ${ltr('N')}.`,
  endpoint: `הזיזו את ${ltr('x₀')} אל ${ltr('1')} בדיוק, וראו מה קורה לערכים ${ltr('fₙ(x₀)')}.`,
  'area-one': `הגדילו את ${ltr('n')} עד ${ltr('30')} לפחות, וראו מה קורה לגרף ומה קורה לשטח.`,
  slope: `ב-${ltr('x₀ = 0')} הגדילו את ${ltr('n')} עד ${ltr('25')} לפחות, וראו את השיפוע של ${ltr('fₙ')}.`,
  'tail-mass': `הגדילו את ${ltr('n')} עד ${ltr('20')} לפחות: הגובה המרבי קטן מ-${ltr('0.0184')} והשטח עדיין ${ltr('1')}.`,
  'uniform-area': `הגדילו את ${ltr('n')} עד שהפער בין ${ltr('∫ fₙ')} ל-${ltr('1/2')} קטן מ-${ltr('0.005')}.`,
};
