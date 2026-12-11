/**
 * Bernstein: chapter 8's figure of the Bernstein polynomials B_n f(x) = sum_{k=0}^{n} f(k/n) C(n,k) x^k (1-x)^(n-k) on [0, 1]
 * (lessons 8.4 and 8.5). Two stacked panels; the math is src/math/bernstein.ts, where the weights are evaluated in log space (the
 * expanded form of B_n f is never evaluated in floating point).
 *
 * TOP PANEL. The target f (green; for `step` two pieces, with a hollow green point at (1/2, 0) and a filled one at (1/2, 1)), the
 *   polynomial B_n f (ink, bold), the nodes (k/n, f(k/n)) (small hollow green dots; tiny ticks when n > 60), the probe x as a
 *   dashed vertical line with f(x) marked by a filled green disc and B_n f(x) by a hollow ink ring, and, with `band` on, the
 *   band f ± (the current sup error) in warm. For `step` the words "הפונקציה אינה רציפה: אין התכנסות במידה שווה".
 * BOTTOM PANEL (`weights` on). The weights p_{n,k}(x) as bars at k/n: near ones (|k/n - x| < delta) are solid cool, far ones are
 *   warm outlines with a pale fill (and, for n <= 60, a filled / hollow cap), the window (x - delta, x + delta) shaded cool; the
 *   vertical scale adapts to the tallest weight and says so. The words say how much mass is far, and the Chebyshev bound.
 *   With `weights` off the top panel takes the whole height.
 *
 * PRESETS (ids; data in src/math/bernstein.ts): abs |x - 1/2|, square x^2, exp e^x, sin sin(2 pi x), sqrt sqrt(x), sqrtabs sqrt|x - 1/2| (not Lipschitz; no exact value at 1/2),
 * step 1_[1/2,1].
 *
 * Use:   <Spread figure={Bernstein} figureProps={{ preset: 'abs', presets: ['abs', 'square', 'exp', 'sin', 'sqrt', 'sqrtabs', 'step'], tasks: ['abs-under'] }}>
 *        <Step fig="fig-8-4a" set={{ n: 16, x: 0.5 }}>
 *
 * PROPS (all optional; `id` is added by the Spread)
 *   preset   'abs' | 'square' | 'exp' | 'sin' | 'sqrt' | 'sqrtabs' | 'step'. Default 'abs'.
 *   presets  the presets offered as chips (none or one: no chips). Default: none.
 *   n        integer 1 … 400. Default 4. The slider is logarithmic.
 *   x        the probe point, 0 … 1. Default 0.5.
 *   delta    the window half-width, 0.01 … 0.5. Default 0.15.
 *   weights  show the bottom (weights) panel. Default true.
 *   band     show the warm band f ± sup error. Default false.
 *   tasks    task ids below.
 * STEP KEYS  preset, n, x, delta, weights, band. A step never ticks a task, and neither does the exact state the last step
 *   produced (the step's state is remembered; a boolean flag would not do).
 * CONTROLS   sliders (dir="ltr"; n logarithmic, x, delta), preset chips, toggles "לוח המשקלים" and "הרצועה", drag of the probe in
 *   either panel, ← → move n (Shift: ×10), reset ↺ "איפוס" returns to the props' state. There is no animation: motionAllowed()
 *   has nothing to gate, and still mode changes nothing.
 * READ-OUTS  data-readout = key, the number in [data-value] with its double in [data-num]:
 *   n, x; f-x (f(x)); bnf-x (B_n f(x), a float sum); err-x (|B_n f(x) - f(x)|; data-exact="true" for abs at x = 1/2 (a
 *   rational, data-frac = "p/q"), square at every x (x(1-x)/n) and step at x = 1/2 (data-frac), otherwise "false" and
 *   labelled "חישוב מספרי"); sup-err (sup |B_n f - f| over [0,1]: exact 1/(4n) for square, data-exact="true"; otherwise the
 *   maximum over an 801-point grid, data-exact="false", labelled "בדיקה מספרית"; data-at the grid point where it is attained,
 *   also shown as "מתקבל ב-x ≈ …" in a child [data-sup-at] whose data-num is that x; a warm hollow ring marks the point
 *   (sup.at, B_n f(sup.at)) on the top panel);
 *   far-mass (sum of p_{n,k}(x) over |k/n - x| >= delta, a finite sum); far-bound (x(1-x)/(n delta^2), exact formula);
 *   lip-bound (L/(2 sqrt n), only for presets with a Lipschitz constant L; data-L = L).
 * TASKS (ticked only by the learner's own action, never by a text step nor in the exact state the last step produced)
 *   abs-under  preset abs and the exact error at x = 1/2 below 0.1, i.e. n >= 16 (the probe x does not matter).
 *   lip-under  preset abs and L/(2 sqrt n) <= 0.1 with L = 1, i.e. n >= 25 (the probe x does not matter).
 *   weights    far-bound = x(1-x)/(n delta^2) < 0.05 for the current x, delta, n, with 0.1 <= x <= 0.9 (any preset; an end
 *              point would give 0 and tick it trivially).
 */

import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import {
  N_MAX,
  DELTA_MAX,
  DELTA_MIN,
  PRESETS,
  bernsteinData,
  exactErrAtHalf,
  farBound,
  farMass,
  fracText,
  fracToNumber,
  isBernsteinId,
  isNear,
  lipBound,
  pnk,
  supError,
  type BernsteinId,
  bernstein,
} from '~/math/bernstein';
import { markTask } from '~/progress/store';
import { subscribeSteps, type StepState } from '~/ui/steps';
import { useFigureCanvas, type FrameInfo, type Palette } from './core/canvas';
import { withAlpha } from './core/ink';
import { drawAxes, insetBox, makePlot, niceTicks, type Plot } from './core/plot';
import { decimal, ltr, useNarrow } from './core/riemann-draw';
import { M, MathText } from './core/MathText';
import SimShell, { Toggle, WideSlider, type TaskDef } from './core/SimShell';
import { dot, label } from './techniques-draw';

const ORDER: BernsteinId[] = ['abs', 'square', 'exp', 'sin', 'sqrt', 'sqrtabs', 'step'];
const N_POS_MAX = Math.round(100 * Math.log10(N_MAX));
const X_PAD = 0.03;
const TASK_N = 0.1;
const TASK_LIP = 0.1;
const TASK_FAR = 0.05;

const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

interface State {
  preset: BernsteinId;
  n: number;
  x: number;
  delta: number;
  weights: boolean;
  band: boolean;
}

export interface BernsteinProps {
  id: string;
  preset?: string;
  presets?: string[];
  n?: number;
  x?: number;
  delta?: number;
  weights?: boolean;
  band?: boolean;
  tasks?: string[];
}

function norm(st: State): State {
  return {
    ...st,
    n: clamp(Math.round(st.n), 1, N_MAX),
    x: clamp(Math.round(st.x * 1e4) / 1e4, 0, 1),
    delta: clamp(Math.round(st.delta * 1e4) / 1e4, DELTA_MIN, DELTA_MAX),
  };
}

const fresh = (props: BernsteinProps): State =>
  norm({
    preset: isBernsteinId(props.preset) ? props.preset : 'abs',
    n: num(props.n) ? props.n : 4,
    x: num(props.x) ? props.x : 0.5,
    delta: num(props.delta) ? props.delta : 0.15,
    weights: props.weights !== false,
    band: props.band === true,
  });

function applyStep(prev: State, st: StepState): State {
  const next = { ...prev };
  if (typeof st.preset === 'string' && isBernsteinId(st.preset)) next.preset = st.preset;
  if (num(st.n)) next.n = st.n;
  if (num(st.x)) next.x = st.x;
  if (num(st.delta)) next.delta = st.delta;
  if (typeof st.weights === 'boolean') next.weights = st.weights;
  if (typeof st.band === 'boolean') next.band = st.band;
  return norm(next);
}

const keyOf = (s: State) => `${s.preset}|${s.n}|${s.x}|${s.delta}|${s.weights}|${s.band}`;

const posOfN = (n: number) => Math.round(100 * Math.log10(n));
const nOfPos = (v: number) => (v >= N_POS_MAX ? N_MAX : clamp(Math.round(10 ** (v / 100)), 1, N_MAX));

// ----- drawing helpers

/** a Hebrew label drawn right-to-left, anchored by its right edge, on an optional faint paper plate */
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

const clipBox = (ctx: CanvasRenderingContext2D, box: { x: number; y: number; w: number; h: number }) => {
  ctx.beginPath();
  ctx.rect(box.x, box.y - 2, box.w, box.h + 4);
  ctx.clip();
};

/** a polyline over xs[from..to] (inclusive), clipped to the plot box */
function trace(ctx: CanvasRenderingContext2D, plot: Plot, xs: number[], ys: number[], from: number, to: number, color: string, width: number, dash: number[] = []) {
  ctx.save();
  clipBox(ctx, plot.box);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  ctx.setLineDash(dash);
  ctx.beginPath();
  for (let i = from; i <= to; i++) {
    const sx = plot.px(xs[i]);
    const sy = plot.py(ys[i]);
    if (i === from) ctx.moveTo(sx, sy);
    else ctx.lineTo(sx, sy);
  }
  ctx.stroke();
  ctx.restore();
}

function vline(ctx: CanvasRenderingContext2D, plot: Plot, x: number, color: string, width: number, dash: number[]) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.setLineDash(dash);
  ctx.beginPath();
  ctx.moveTo(plot.px(x), plot.box.y);
  ctx.lineTo(plot.px(x), plot.box.y + plot.box.h);
  ctx.stroke();
  ctx.restore();
}

function boxes(w: number, h: number, two: boolean) {
  const narrow = w < 420;
  const l = narrow ? 42 : 52;
  const top = 22;
  const bottom = 26;
  const gap = 40;
  if (!two) return { topBox: insetBox({ x: 0, y: top, w, h: h - top }, { l, r: 14, t: 0, b: bottom }), botBox: null, narrow };
  const avail = h - top - bottom - gap;
  const hTop = avail * 0.58;
  return {
    topBox: insetBox({ x: 0, y: top, w, h: hTop + bottom }, { l, r: 14, t: 0, b: bottom }),
    botBox: insetBox({ x: 0, y: top + hTop + gap, w, h: avail - hTop + bottom }, { l, r: 14, t: 0, b: bottom }),
    narrow,
  };
}

const plainFmt = (v: number) => decimal(v, 2);
/** floating-point noise (|v| < 1e-12) is an exact 0 in every displayed value and in data-num */
const NOISE = 1e-12;
const snap = (v: number) => (Math.abs(v) < NOISE ? 0 : v);
const numText = (v: number) => (snap(v) === 0 ? '0' : Math.abs(v) < 0.0001 ? v.toExponential(2).replace(/-/g, '−') : decimal(v, 6));

/** the ↺ and ⛶ buttons cover the top-right corner of the canvas: legend text ends left of them */
const TOOLS_W = 96;

export default function Bernstein(props: BernsteinProps) {
  const [s, setS] = useState<State>(() => fresh(props));
  const [live, setLive] = useState('');
  const stepKey = useRef<string | null>(null);
  const dragging = useRef(false);
  const axis = useRef<{ x0: number; w: number; min: number; max: number } | null>(null);
  const narrow = useNarrow();
  const has = (t: string) => props.tasks?.includes(t) ?? false;

  const p = PRESETS[s.preset];
  const data = useMemo(() => bernsteinData(s.preset, s.n), [s.preset, s.n]);
  const sup = supError(s.preset, s.n, data);

  const fx = snap(p.f(s.x));
  const bx = snap(bernstein(p.f, s.n, s.x));
  const errFloat = snap(Math.abs(bx - fx));
  const exactHalf = s.x === 0.5 ? exactErrAtHalf(s.preset, s.n) : null;
  const errExactSquare = p.exactErr ? p.exactErr(s.n, s.x) : null;
  const errExact = exactHalf ? fracToNumber(exactHalf) : errExactSquare;
  const errVal = errExact ?? errFloat;
  const far = farMass(s.n, s.x, s.delta);
  const fbound = farBound(s.n, s.x, s.delta);
  const lip = p.lipschitz ? lipBound(p.lipschitz, s.n) : null;

  const tasks: TaskDef[] = (props.tasks ?? []).map((id) => ({ id, label: <MathText text={TASK_LABEL[id] ?? id} /> }));

  /** The learner's own change: the only path that can tick a task (see the header). */
  const userSet = (next: State) => {
    const changed = keyOf(next) !== keyOf(s);
    setS(next);
    if (!changed || keyOf(next) === stepKey.current) return;
    if (has('abs-under') && next.preset === 'abs' && fracToNumber(exactErrAtHalf('abs', next.n)!) < TASK_N) markTask(`${props.id}:abs-under`);
    if (has('lip-under') && next.preset === 'abs' && lipBound(PRESETS.abs.lipschitz!, next.n) <= TASK_LIP + 1e-12) markTask(`${props.id}:lip-under`);
    if (has('weights') && next.x >= 0.1 && next.x <= 0.9 && farBound(next.n, next.x, next.delta) < TASK_FAR) markTask(`${props.id}:weights`);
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
      const parts = [`${p.label}.`, ltr(`n = ${s.n}`), ltr(`x = ${decimal(s.x, 3)}`), ltr(`|Bₙf(x) − f(x)| = ${numText(errVal)}`)];
      parts.push(sup.exact ? ltr(`sup = ${numText(sup.value)}`) : `בדיקה מספרית ${ltr(`sup = ${numText(sup.value)}`)}`);
      if (p.discontinuous) parts.push('הפונקציה אינה רציפה: אין התכנסות במידה שווה.');
      setLive(parts.join(' '));
    }, 300);
    return () => clearTimeout(id);
  }, [s]);

  const draw = ({ ctx, view, palette: col }: FrameInfo) => {
    const grid = { ...col, rule: withAlpha(col.ink3, 0.18) };
    const { topBox, botBox, narrow: nar } = boxes(view.w, view.h, s.weights);
    drawTop(ctx, col, grid, topBox, nar);
    if (botBox) drawWeights(ctx, col, grid, botBox, nar);
  };

  function drawTop(ctx: CanvasRenderingContext2D, col: Palette, grid: Palette, box: Plot['box'], nar: boolean) {
    const [y0, y1] = p.yRange;
    const plot = makePlot(box, { min: -X_PAD, max: 1 + X_PAD, ticks: [0, 0.25, 0.5, 0.75, 1], format: plainFmt }, { min: y0, max: y1, ticks: niceTicks(y0, y1, 4), format: plainFmt });
    axis.current = { x0: box.x, w: box.w, min: -X_PAD, max: 1 + X_PAD };
    const { px, py } = plot;
    drawAxes(ctx, plot, grid);
    const { xs } = data;
    if (s.band) {
      ctx.save();
      clipBox(ctx, box);
      ctx.fillStyle = col.epsBand;
      ctx.beginPath();
      xs.forEach((x, i) => (i === 0 ? ctx.moveTo(px(x), py(data.f[i] + sup.value)) : ctx.lineTo(px(x), py(data.f[i] + sup.value))));
      for (let i = xs.length - 1; i >= 0; i--) ctx.lineTo(px(xs[i]), py(data.f[i] - sup.value));
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      trace(ctx, plot, xs, data.f.map((v) => v + sup.value), 0, xs.length - 1, col.eps, 1.3);
      trace(ctx, plot, xs, data.f.map((v) => v - sup.value), 0, xs.length - 1, col.eps, 1.3);
    }
    const half = (xs.length - 1) / 2;
    if (p.discontinuous) {
      trace(ctx, plot, xs, data.f, 0, half - 1, col.limit, 2.4);
      trace(ctx, plot, xs, data.f, half, xs.length - 1, col.limit, 2.4);
      dot(ctx, px(0.5), py(0), 4.5, col.limit, col.paper, false);
      dot(ctx, px(0.5), py(1), 4.5, col.limit, col.paper, true);
    } else trace(ctx, plot, xs, data.f, 0, xs.length - 1, col.limit, 2.4);
    trace(ctx, plot, xs, data.B, 0, xs.length - 1, col.curve, 2.8);
    if (s.n <= 60) for (let k = 0; k <= s.n; k++) dot(ctx, px(k / s.n), py(p.f(k / s.n)), 2.6, col.limit, col.paper, false);
    else {
      ctx.save();
      ctx.strokeStyle = withAlpha(col.limit, 0.55);
      ctx.lineWidth = 1;
      for (let k = 0; k <= s.n; k++) {
        const sx = px(k / s.n);
        const sy = py(p.f(k / s.n));
        ctx.beginPath();
        ctx.moveTo(sx, sy - 2.5);
        ctx.lineTo(sx, sy + 2.5);
        ctx.stroke();
      }
      ctx.restore();
    }
    vline(ctx, plot, s.x, col.ink2, 1.2, [3, 3]);
    dot(ctx, px(sup.at), py(bernstein(p.f, s.n, sup.at)), 9, col.eps, col.paper, false);
    dot(ctx, px(s.x), py(fx), 5, col.limit, col.paper, true);
    dot(ctx, px(s.x), py(bx), 6, col.curve, col.paper, false);
    const rightX = box.x + box.w - 4;
    const legendX = Math.min(rightX, box.x + box.w + 14 - TOOLS_W);
    hlabel(ctx, col, 'הפונקציה f', legendX, box.y + 14, col.limit, true);
    hlabel(ctx, col, `הפולינום ${ltr('Bₙf')}`, legendX, box.y + 30, col.curve, true);
    if (s.band) hlabel(ctx, col, 'הרצועה: השגיאה המקסימלית סביב f', legendX, box.y + 46, col.eps, true);
    if (p.discontinuous) hlabel(ctx, col, 'הפונקציה אינה רציפה: אין התכנסות במידה שווה', rightX, box.y + box.h - 6, col.ink, true);
    label(ctx, col, 'x', box.x + box.w, box.y + box.h + (nar ? 24 : 24), { align: 'right', color: col.ink2 });
  }

  function drawWeights(ctx: CanvasRenderingContext2D, col: Palette, grid: Palette, box: Plot['box'], nar: boolean) {
    const n = s.n;
    const ps: number[] = [];
    for (let k = 0; k <= n; k++) ps.push(pnk(n, k, s.x));
    const pmax = Math.max(...ps, 1e-9);
    const yMax = pmax * 1.15;
    const plot = makePlot(box, { min: -X_PAD, max: 1 + X_PAD, ticks: [0, 0.25, 0.5, 0.75, 1], format: plainFmt }, { min: 0, max: yMax, ticks: niceTicks(0, yMax, 3), format: (v) => decimal(v, 3) });
    const { px, py } = plot;
    drawAxes(ctx, plot, grid);
    const a = Math.max(-X_PAD, s.x - s.delta);
    const b = Math.min(1 + X_PAD, s.x + s.delta);
    ctx.save();
    clipBox(ctx, box);
    ctx.fillStyle = col.deltaBand;
    ctx.fillRect(px(a), box.y, px(b) - px(a), box.h);
    ctx.strokeStyle = col.delta;
    ctx.lineWidth = 1.4;
    ctx.setLineDash([5, 4]);
    for (const e of [s.x - s.delta, s.x + s.delta]) {
      if (e < -X_PAD || e > 1 + X_PAD) continue;
      ctx.beginPath();
      ctx.moveTo(px(e), box.y);
      ctx.lineTo(px(e), box.y + box.h);
      ctx.stroke();
    }
    ctx.restore();
    vline(ctx, plot, s.x, col.ink2, 1.2, [3, 3]);
    const bw = clamp((box.w / (1 + 2 * X_PAD) / (n + 1)) * 0.75, 1.5, 16);
    const caps = n <= 60;
    ctx.save();
    clipBox(ctx, box);
    for (let k = 0; k <= n; k++) {
      const near = isNear(k, n, s.x, s.delta);
      const sx = px(k / n);
      const top = py(ps[k]);
      const h = py(0) - top;
      if (near) {
        ctx.fillStyle = col.delta;
        ctx.fillRect(sx - bw / 2, top, bw, h);
      } else {
        ctx.fillStyle = withAlpha(col.eps, 0.3);
        ctx.fillRect(sx - bw / 2, top, bw, h);
        ctx.strokeStyle = col.eps;
        ctx.lineWidth = 1.2;
        ctx.strokeRect(sx - bw / 2 + 0.5, top, Math.max(bw - 1, 1), h);
      }
    }
    ctx.restore();
    if (caps) for (let k = 0; k <= n; k++) dot(ctx, px(k / n), py(ps[k]), 3, isNear(k, n, s.x, s.delta) ? col.pointIn : col.pointOut, col.paper, isNear(k, n, s.x, s.delta));
    const rightX = box.x + box.w - 4;
    label(ctx, col, `p(n,k)(x), k/n`, box.x, box.y - 6);
    hlabel(ctx, col, `חלון ${ltr('δ')} (קרובים: מלא; רחוקים: קווי מתאר)`, rightX, box.y - 6, col.ink3);
    hlabel(ctx, col, `המסה הרחוקה ${numText(far)}, והחסם עליה ${numText(fbound)}`, rightX, box.y + 16, col.eps, true);
    hlabel(ctx, col, 'הציר האנכי מותאם לעמודה הגבוהה', rightX, box.y + box.h - 6, col.ink3, true);
    void nar;
  }

  const { canvasRef, invalidate } = useFigureCanvas(draw, { worldWidth: 1.1, worldHeight: 1, animate: false });
  useEffect(invalidate, [s, data]);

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

  const xFromPointer = (e: PointerEvent): number | null => {
    const a = axis.current;
    if (!a) return null;
    return clamp(a.min + ((e.offsetX - a.x0) / a.w) * (a.max - a.min), 0, 1);
  };
  const onPointerDown = (e: PointerEvent) => {
    const x = xFromPointer(e);
    if (x === null) return;
    dragging.current = true;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    userSet(norm({ ...s, x }));
  };
  const onPointerMove = (e: PointerEvent) => {
    if (!dragging.current) return;
    const x = xFromPointer(e);
    if (x !== null) userSet(norm({ ...s, x }));
  };
  const onPointerUp = () => {
    dragging.current = false;
  };

  // ----- read-outs
  const HEB = /[֐-׿]/;
  const ro = (name: string, lead: string, text: string, value?: number | null, extra: Record<string, string> = {}, tail?: ComponentChildren) => {
    const hebText = HEB.test(text);
    const body = (
      <>
        {lead && <MathText text={lead} />}{' '}
        <b class="q">
          <span data-value data-num={value === undefined || value === null ? undefined : String(value)}>
            {hebText ? (
              <bdi dir="rtl">
                <MathText text={text} />
              </bdi>
            ) : (
              <M>{text}</M>
            )}
          </span>
        </b>
      </>
    );
    // "label = value" with no Hebrew in either: one LTR island, so the label stays left of its value
    return (
      <span data-readout={name} {...extra}>
        {lead && !HEB.test(lead) && !hebText ? <bdi dir="ltr">{body}</bdi> : body}
        {tail}
      </span>
    );
  };

  const errExactFlag = errExact !== null;
  const errText = exactHalf && exactHalf.den.toString().length <= 8 ? `${fracText(exactHalf)} = ${decimal(errExact!, 6)}` : numText(errVal);
  const readout = (
    <>
      {ro('n', '', `n = ${s.n}`, s.n)}
      {ro('x', '', `x = ${decimal(s.x, 3)}`, s.x)}
      {ro('f-x', ltr('f(x)') + ' =', numText(fx), fx)}
      {ro('bnf-x', ltr('Bₙf(x)') + ' =', numText(bx), bx)}
      {ro('err-x', ltr('|Bₙf(x) − f(x)|') + ' =', errText, errVal, { 'data-exact': String(errExactFlag), ...(exactHalf ? { 'data-frac': fracText(exactHalf) } : {}) }, errExactFlag ? undefined : <> (חישוב מספרי)</>)}
      {ro('sup-err', ltr('sup |Bₙf − f|') + ' =', numText(sup.value), snap(sup.value), { 'data-exact': String(sup.exact), 'data-at': String(sup.at) }, <>
          {sup.exact ? null : <> (בדיקה מספרית)</>}{' '}
          <span data-sup-at data-num={String(sup.at)}>
            מתקבל ב-{ltr(`x ≈ ${decimal(sup.at, 3)}`)}
          </span>
        </>)}
      {ro('far-mass', 'המסה הרחוקה ' + ltr('Σ p') + ' =', numText(far), far)}
      {ro('far-bound', ltr('x(1 − x)/(nδ²)') + ' =', numText(fbound), fbound)}
      {lip !== null && ro('lip-bound', ltr('L/(2√n)') + ' =', numText(lip), lip, { 'data-L': String(p.lipschitz) })}
    </>
  );

  const offered = (props.presets ?? []).filter(isBernsteinId).sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b));

  return (
    <SimShell
      fig={props.id}
      label={`איור חי: פולינום ברנשטיין ממעלה ${s.n} של ${p.label}; השגיאה בנקודה ${decimal(s.x, 3)} היא ${numText(errVal)}, והמקסימום שלה על הקטע ${numText(sup.value)}${p.discontinuous ? '; הפונקציה אינה רציפה ואין התכנסות במידה שווה' : ''}. במקלדת: חצים מזיזים את n.`}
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
              {offered.map((id) => {
                const on = s.preset === id;
                return <Toggle key={id} label={<bdi dir="ltr">{PRESETS[id].label}</bdi>} on={on} onChange={() => !on && userSet(norm({ ...s, preset: id }))} />;
              })}
            </div>
          )}
          <Toggle label="לוח המשקלים" on={s.weights} onChange={(v) => userSet(norm({ ...s, weights: v }))} />
          <Toggle label="הרצועה" on={s.band} onChange={(v) => userSet(norm({ ...s, band: v }))} />
          <WideSlider
            label="n: המעלה של הפולינום"
            value={posOfN(s.n)}
            min={0}
            max={N_POS_MAX}
            step={1}
            format={(v) => String(v === posOfN(s.n) ? s.n : nOfPos(v))}
            onChange={(v) => userSet(norm({ ...s, n: nOfPos(v) }))}
          />
          <WideSlider label="x: הנקודה שבודקים" value={s.x} min={0} max={1} step={0.01} format={(v) => decimal(v, 3)} onChange={(v) => userSet(norm({ ...s, x: v }))} />
          {s.weights && (
            <WideSlider label="δ: חצי רוחב החלון" value={s.delta} min={DELTA_MIN} max={DELTA_MAX} step={0.01} format={(v) => decimal(v, 3)} onChange={(v) => userSet(norm({ ...s, delta: v }))} />
          )}
        </>
      }
    />
  );
}

const TASK_LABEL: Record<string, string> = {
  'abs-under': `בחרו ב-${ltr('|x − 1/2|')} והגדילו את ${ltr('n')} עד שהשגיאה בנקודה ${ltr('1/2')} קטנה מ-${ltr('0.1')}.`,
  'lip-under': `על ${ltr('|x − 1/2|')}: הגדילו את ${ltr('n')} עד שהחסם ${ltr('L/(2√n)')} קטן מ-${ltr('0.1')}, והשוו ל-${ltr('n')} שמצאתם לשגיאה האמיתית.`,
  weights: `קבעו ${ltr('x')}, ${ltr('δ')} ו-${ltr('n')} כך שהחסם ${ltr('x(1 − x)/(nδ²)')} על המסה הרחוקה קטן מ-${ltr('0.05')} (עם ${ltr('x')} בין ${ltr('0.1')} ל-${ltr('0.9')}).`,
};
