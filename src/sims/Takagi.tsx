/**
 * Takagi: lesson 5.4's figure of the continuous nowhere differentiable function T(x) = Σ_{n≥0} s(2ⁿx)/2ⁿ, s = distance to the
 * nearest integer. Two stacked panels. Top: T (green, thin, drawn as T_{N*} with N* = 22 + zoom, within 2^−(N*+1) of T, far
 * below a pixel), the partial sum T_N (ink, bold), the previous T_{N−1} (faint ink), the one-sided band [T_N, T_N + 2^−(N+1)]
 * (warm, hatched: T lies in it because every term is ≥ 0), the point x₀ (a draggable vertical guide with a handle), the dyadic
 * interval [u, v] of level m containing x₀ (a cool column, and a thick cool bar at the foot of the plot) and the chord of T over
 * it (warm, dashed; the line through the chord's ends is continued across the window, the ends are filled warm dots). The window
 * has width 2^−zoom around x₀ and says so; the vertical scale rescales to keep T and the chord in view and says so. Bottom: the
 * integers D_1 … D_m (D_i = Σ_{n<i} ε_n, ε_n = +1 for the binary digit 0 of x₀ and −1 for the digit 1) as dots joined by thin
 * segments, a staircase that moves by ±1 at every step, with the current D_m highlighted (warm), and above it the binary
 * digits of x₀ read so far. T at x₀ and the chord's ends are exact (src/math/takagi.ts: BigInt rational arithmetic); the curves
 * are drawn from floats, and the figure infers nothing from pixels.
 *
 * Use:   <Spread figure={Takagi} figureProps={{ N: 0, x0Preset: '1/5', m: 4, tasks: ['zoom', 'slopes', 'corner'] }}>
 *        <Step fig="fig-5-4a" set={{ N: 3 }}>
 *
 * PROPS (all optional; `id` is added by the Spread)
 *   N          integer 0 … 20. Default 0 (T_0 = s).
 *   x0         the point x₀ ∈ [0, 1), snapped to the grid p/2^24 and shown as a decimal. Default 0.2 (the digits of 1/5 up to m = 24).
 *   x0Preset   '1/5' | '3/8' | none. The exact fraction (digits by long division, T(x₀) exact: 8/15 and 5/8); overrides `x0`.
 *              There is no preset at 1/3 or 1/4 (bank answers).
 *   m          the level of the dyadic interval, integer 1 … 24. Default 4.
 *   zoom       z = 0 … 8: the window around x₀ has width 2^−z (z = 0: the whole period [0, 1]). Default 0.
 *   showT      draw T (green). Default true.
 *   tasks      task ids below.
 * STEP KEYS  N, x0, x0Preset, m, zoom, showT. A step never ticks a task, nor does the exact state the last step produced.
 * CONTROLS   sliders (dir="ltr"; N, m, x₀), chips for x₀ = 1/5 and x₀ = 3/8 and for showing T, buttons "התקרבו" / "התרחקו" (zoom ±1,
 *   around x₀), dragging on the top panel moves x₀ (the window stays put while dragging), dragging on the bottom panel moves m,
 *   ← → (Shift: ×10) move N, + / − zoom, reset ↺ "איפוס". Nothing moves by itself, so there is no animation for motionAllowed() to
 *   gate (the canvas loop honours it).
 * READ-OUTS  data-readout = key, the number in [data-value] with its double in [data-num]:
 *   N          the number.                      tail   2^−(N+1) as 1/2^(N+1) (exact; data-num = the value): sup|T − T_N| ≤ tail.
 *   x0         exact text ("3/8", "3355443/2^24") and its decimal (data-num = the value).
 *   m          the number.                      interval  "[k/2^m, (k+1)/2^m]" with the unreduced denominator (data-num = k).
 *   D          D_m (data-num).                  zoom   z (data-num), with the window width 1/2^z.
 *   T0         T(x₀): exact (a preset, or a dyadic x₀ whose reduced denominator is ≤ 4096; data-exact "true") or "≈ decimal"
 *              of the exact finite sum (data-exact "false"); data-num = the value.
 * TASKS (ticked only by the learner's own action, never by a text step nor in the exact state the last step produced)
 *   zoom       the learner zoomed in ≥ 4 times (zoom ≥ the props' or the last step's zoom + 4).
 *   slopes     the learner moved m to ≥ 10.
 *   corner     the learner raised N by ≥ 3 from the state set by the props or the last step.
 */

import { useEffect, useRef, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import {
  GRID,
  M_MAX,
  N_MAX,
  Z_MAX,
  binaryDigits,
  chordSlope,
  dyadicInterval,
  snapX0,
  staircase,
  takagiDyadic,
  takagiFraction,
  takagiPartial,
  toNumber,
  x0Text,
  x0Value,
  type X0,
} from '~/math/takagi';
import { markTask } from '~/progress/store';
import { subscribeSteps, type StepState } from '~/ui/steps';
import { useFigureCanvas, type FrameInfo, type Palette, type View } from './core/canvas';
import { withAlpha } from './core/ink';
import { drawAxes, insetBox, makePlot, niceTicks, type Plot } from './core/plot';
import { decimal, hatch, ltr, useNarrow } from './core/riemann-draw';
import { M, MathText } from './core/MathText';
import SimShell, { Toggle, WideSlider, type TaskDef } from './core/SimShell';
import { arrowH, dot, label } from './techniques-draw';

type Preset = '1/5' | '3/8';

const PRESETS: Record<Preset, X0> = { '1/5': { p: 1, q: 5 }, '3/8': { p: 3, q: 8 } };
const isPreset = (v: unknown): v is Preset => v === '1/5' || v === '3/8';
const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
/** the x₀ slider has 65537 positions: x₀ = v / 65536 */
const X_POS = 65536;
const X_MAX_P = GRID - 1;

interface State {
  N: number;
  x0: X0;
  preset: Preset | null;
  /** the centre of the window: x₀ at the last change that was not a drag */
  cx: number;
  m: number;
  zoom: number;
  showT: boolean;
}

export interface TakagiProps {
  id: string;
  N?: number;
  x0?: number;
  x0Preset?: string;
  m?: number;
  zoom?: number;
  showT?: boolean;
  tasks?: string[];
}

function norm(st: State): State {
  const x0 = { p: clamp(Math.round(st.x0.p), 0, st.x0.q === GRID ? X_MAX_P : st.x0.q - 1), q: st.x0.q };
  return { ...st, x0, N: clamp(Math.round(st.N), 0, N_MAX), m: clamp(Math.round(st.m), 1, M_MAX), zoom: clamp(Math.round(st.zoom), 0, Z_MAX) };
}

/** x₀ changed by anything but a drag: the window re-centres on it */
const recentre = (st: State): State => ({ ...st, cx: x0Value(st.x0) });

const fresh = (props: TakagiProps): State => {
  const preset = isPreset(props.x0Preset) ? props.x0Preset : null;
  const x0 = preset ? PRESETS[preset] : snapX0(num(props.x0) ? clamp(props.x0, 0, 1) : 0.2);
  return recentre(
    norm({
      N: num(props.N) ? props.N : 0,
      x0,
      preset,
      cx: 0,
      m: num(props.m) ? props.m : 4,
      zoom: num(props.zoom) ? props.zoom : 0,
      showT: props.showT !== false,
    }),
  );
};

function applyStep(prev: State, st: StepState): State {
  const next = { ...prev };
  if (num(st.N)) next.N = st.N;
  if (num(st.x0)) {
    next.x0 = snapX0(clamp(st.x0, 0, 1));
    next.preset = null;
  }
  if ('x0Preset' in st) {
    if (isPreset(st.x0Preset)) {
      next.x0 = PRESETS[st.x0Preset];
      next.preset = st.x0Preset;
    } else if (next.preset) {
      next.x0 = snapX0(x0Value(next.x0));
      next.preset = null;
    }
  }
  if (num(st.m)) next.m = st.m;
  if (num(st.zoom)) next.zoom = st.zoom;
  if (typeof st.showT === 'boolean') next.showT = st.showT;
  return recentre(norm(next));
}

const keyOf = (s: State) => `${s.N}|${s.x0.p}/${s.x0.q}|${s.m}|${s.zoom}|${s.showT}`;

// ----- derived numbers

interface Derived {
  x0v: number;
  k: number;
  u: number;
  v: number;
  D: number;
  Tu: number;
  Tv: number;
  tail: number;
  T0: { text: string; value: number; exact: boolean };
  wl: number;
  wr: number;
  w: number;
}

function derive(s: State): Derived {
  const x0v = x0Value(s.x0);
  const iv = dyadicInterval(s.x0, s.m);
  const D = chordSlope(s.x0, s.m);
  const w = 2 ** -s.zoom;
  const c = clamp(s.cx, w / 2, 1 - w / 2);
  const f = s.preset ? takagiFraction(s.x0.p, s.x0.q) : takagiDyadic(s.x0.p, Math.log2(s.x0.q));
  const exact = s.preset !== null || f.den <= 4096;
  const value = toNumber(f);
  return {
    x0v,
    k: iv.k,
    u: iv.u,
    v: iv.v,
    D,
    Tu: toNumber(takagiDyadic(iv.k, s.m)),
    Tv: toNumber(takagiDyadic(iv.k + 1, s.m)),
    tail: 2 ** -(s.N + 1),
    T0: { text: exact ? (f.den === 1 ? String(f.num) : `${f.num}/${f.den}`) : `≈ ${decimal(value, 5)}`, value, exact },
    wl: c - w / 2,
    wr: c + w / 2,
    w,
  };
}

// ----- geometry

interface Geo {
  top: Plot;
  bot: Plot;
  yLo: number;
  yHi: number;
}

/** the multiples of 2^−(N+1) in the window: the corner candidates of T_N, capped */
function cornerPts(N: number, wl: number, wr: number): number[] {
  const step = 2 ** -(N + 1);
  const k0 = Math.ceil(wl / step);
  const k1 = Math.floor(wr / step);
  const out: number[] = [];
  if (k1 - k0 > 3000) return out;
  for (let k = k0; k <= k1; k++) out.push(k * step);
  return out;
}

/** the vertical range of the top panel: T and the chord, plus T_N and its band when they do not blow the range up */
function yRange(s: State, d: Derived): [number, number] {
  const Ns = 22 + s.zoom;
  let lo = Infinity;
  let hi = -Infinity;
  const take = (y: number) => {
    lo = Math.min(lo, y);
    hi = Math.max(hi, y);
  };
  for (let i = 0; i <= 160; i++) take(takagiPartial(Ns, d.wl + (d.w * i) / 160));
  const chord = (x: number) => d.Tu + d.D * (x - d.u);
  take(chord(d.wl));
  take(chord(d.wr));
  const base = hi - lo;
  let lo2 = lo;
  let hi2 = hi;
  for (let i = 0; i <= 160; i++) {
    const y = takagiPartial(s.N, d.wl + (d.w * i) / 160);
    lo2 = Math.min(lo2, y);
    hi2 = Math.max(hi2, y + d.tail);
  }
  if (hi2 - lo2 <= 6 * base) {
    lo = lo2;
    hi = hi2;
  }
  const pad = Math.max(0.12 * (hi - lo), 1e-12);
  return [lo - pad, hi + pad];
}

function layout(view: View, s: State, d: Derived): Geo {
  const narrow = view.w < 420;
  const l = narrow ? 40 : 52;
  const top = 22;
  const bottom = 26;
  const gap = 44;
  const avail = view.h - top - bottom - gap;
  const hTop = avail * 0.6;
  const [yLo, yHi] = yRange(s, d);
  const dx = Math.max(1, Math.ceil(Math.log10(1 / d.w)) + 1);
  const dy = clamp(Math.ceil(-Math.log10(yHi - yLo)) + 2, 2, 9);
  const topBox = insetBox({ x: 0, y: top, w: view.w, h: hTop + bottom }, { l, r: 14, t: 0, b: bottom });
  const topPlot = makePlot(
    topBox,
    { min: d.wl, max: d.wr, ticks: niceTicks(d.wl, d.wr, narrow ? 3 : 5), format: (v) => decimal(v, dx) },
    { min: yLo, max: yHi, ticks: niceTicks(yLo, yHi, 4), format: (v) => decimal(v, dy) },
  );
  const D = staircase(s.x0, M_MAX);
  const dLo = Math.min(0, ...D) - 1;
  const dHi = Math.max(0, ...D) + 1;
  const span = dHi - dLo;
  const yt = niceTicks(dLo, dHi, 5).filter((t) => Number.isInteger(t));
  const botBox = insetBox({ x: 0, y: top + hTop + gap, w: view.w, h: avail - hTop + bottom }, { l, r: 14, t: 0, b: bottom });
  const botPlot = makePlot(
    botBox,
    { min: 0, max: M_MAX + 0.6, ticks: [0, 4, 8, 12, 16, 20, 24], format: (v) => String(v) },
    { min: dLo, max: dHi, ticks: span <= 8 ? Array.from({ length: span + 1 }, (_, i) => dLo + i) : yt, format: (v) => String(v) },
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

const clipBox = (ctx: CanvasRenderingContext2D, box: { x: number; y: number; w: number; h: number }) => {
  ctx.beginPath();
  ctx.rect(box.x, box.y - 2, box.w, box.h + 4);
  ctx.clip();
};

export default function Takagi(props: TakagiProps) {
  const [s, setS] = useState<State>(() => fresh(props));
  const [live, setLive] = useState('');
  const stepKey = useRef<string | null>(null);
  const base = useRef({ N: s.N, zoom: s.zoom });
  const drag = useRef<'x0' | 'm' | null>(null);
  const narrow = useNarrow();
  const has = (t: string) => props.tasks?.includes(t) ?? false;

  const d = derive(s);
  const tasks: TaskDef[] = (props.tasks ?? []).map((id) => ({ id, label: <MathText text={TASK_LABEL[id] ?? id} /> }));

  /** The learner's own change: the only path that can tick a task (see the header). */
  const userSet = (next: State) => {
    const changed = keyOf(next) !== keyOf(s);
    setS(next);
    if (!changed || keyOf(next) === stepKey.current) return;
    if (has('zoom') && next.zoom - base.current.zoom >= 4) markTask(`${props.id}:zoom`);
    if (has('slopes') && next.m >= 10) markTask(`${props.id}:slopes`);
    if (has('corner') && next.N - base.current.N >= 3) markTask(`${props.id}:corner`);
  };

  useEffect(
    () =>
      subscribeSteps(props.id, (st) => {
        setS((prev) => {
          const next = applyStep(prev, st);
          stepKey.current = keyOf(next);
          base.current = { N: next.N, zoom: next.zoom };
          return next;
        });
      }),
    [props.id],
  );

  useEffect(() => {
    const id = setTimeout(() => {
      setLive(
        [
          `${ltr(`N = ${s.N}`)}, ${ltr(`x₀ = ${x0Text(s.x0)}`)}, ${ltr(`m = ${s.m}`)}.`,
          `הקטע הדיאדי ${ltr(`[${d.k}/${2 ** s.m}, ${d.k + 1}/${2 ** s.m}]`)}, שיפוע המיתר ${ltr(`D = ${d.D}`)}.`,
          `${ltr(`T(x₀) = ${d.T0.text}`)}.`,
          `רוחב החלון ${ltr(`1/${2 ** s.zoom}`)}.`,
        ].join(' '),
      );
    }, 300);
    return () => clearTimeout(id);
  }, [s]);

  // ----- drawing
  const draw = ({ ctx, view, palette: col }: FrameInfo) => {
    const g = layout(view, s, d);
    const { top, bot } = g;
    const grid = { ...col, rule: withAlpha(col.ink3, 0.18) };
    const nar = view.w < 420;
    const Ns = 22 + s.zoom;

    // ================= top panel
    {
      const { box, px, py } = top;
      drawAxes(ctx, top, grid);
      const nGrid = clamp(Math.ceil(box.w * 1.5), 200, 1200);
      const xs: number[] = [];
      for (let i = 0; i <= nGrid; i++) xs.push(d.wl + (d.w * i) / nGrid);
      for (const x of cornerPts(s.N, d.wl, d.wr)) xs.push(x);
      xs.sort((p, q) => p - q);

      const trace = (f: (x: number) => number, color: string, width: number, dash: number[] = []) => {
        ctx.save();
        clipBox(ctx, box);
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.lineJoin = 'round';
        ctx.setLineDash(dash);
        ctx.beginPath();
        xs.forEach((x, i) => (i === 0 ? ctx.moveTo(px(x), py(f(x))) : ctx.lineTo(px(x), py(f(x)))));
        ctx.stroke();
        ctx.restore();
      };
      const TN = (x: number) => takagiPartial(s.N, x);

      // ----- the dyadic interval: a cool column
      {
        const x0 = px(d.u);
        const x1 = Math.max(px(d.v), x0 + 2);
        ctx.save();
        clipBox(ctx, box);
        ctx.fillStyle = col.deltaBand;
        ctx.fillRect(x0, box.y, x1 - x0, box.h);
        ctx.restore();
      }

      // ----- the one-sided band [T_N, T_N + 2^-(N+1)]
      {
        const path = () => {
          xs.forEach((x, i) => (i === 0 ? ctx.moveTo(px(x), py(TN(x) + d.tail)) : ctx.lineTo(px(x), py(TN(x) + d.tail))));
          for (let i = xs.length - 1; i >= 0; i--) ctx.lineTo(px(xs[i]), py(TN(xs[i])));
          ctx.closePath();
        };
        ctx.save();
        clipBox(ctx, box);
        ctx.beginPath();
        path();
        ctx.fillStyle = col.epsBand;
        ctx.fill();
        hatch(ctx, path, box, withAlpha(col.eps, 0.8), 1, 5, 1);
        ctx.strokeStyle = col.eps;
        ctx.lineWidth = 1.4;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        xs.forEach((x, i) => (i === 0 ? ctx.moveTo(px(x), py(TN(x) + d.tail)) : ctx.lineTo(px(x), py(TN(x) + d.tail))));
        ctx.stroke();
        ctx.restore();
      }

      // ----- T_{N-1}, T, T_N
      if (s.N >= 1) trace((x) => takagiPartial(s.N - 1, x), withAlpha(col.curve, 0.3), 1.4);
      if (s.showT) trace((x) => takagiPartial(Ns, x), col.limit, 1.5);
      trace(TN, col.curve, 2.8);

      // ----- the chord of T over [u, v]: the line through its ends, continued, and the part over the interval
      {
        const chord = (x: number) => d.Tu + d.D * (x - d.u);
        ctx.save();
        clipBox(ctx, box);
        ctx.strokeStyle = withAlpha(col.eps, 0.5);
        ctx.lineWidth = 1.4;
        ctx.setLineDash([3, 4]);
        ctx.beginPath();
        ctx.moveTo(px(d.wl), py(chord(d.wl)));
        ctx.lineTo(px(d.wr), py(chord(d.wr)));
        ctx.stroke();
        ctx.strokeStyle = col.eps;
        ctx.lineWidth = 2.6;
        ctx.setLineDash([7, 4]);
        ctx.beginPath();
        ctx.moveTo(px(d.u), py(d.Tu));
        ctx.lineTo(px(d.v), py(d.Tv));
        ctx.stroke();
        ctx.restore();
        for (const [x, y] of [[d.u, d.Tu], [d.v, d.Tv]] as const) if (x >= d.wl && x <= d.wr) dot(ctx, px(x), py(y), 4.6, col.eps, col.paper, true);
      }

      // ----- the guide x₀ and the point (x₀, T(x₀))
      {
        const gx = px(d.x0v);
        ctx.save();
        ctx.strokeStyle = col.ink2;
        ctx.lineWidth = 1.4;
        ctx.setLineDash([2, 3]);
        ctx.beginPath();
        ctx.moveTo(gx, box.y + 8);
        ctx.lineTo(gx, box.y + box.h);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = col.ink2;
        ctx.beginPath();
        ctx.moveTo(gx - 6, box.y);
        ctx.lineTo(gx + 6, box.y);
        ctx.lineTo(gx, box.y + 9);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
        label(ctx, col, 'x₀', clamp(gx + 8, box.x + 2, box.x + box.w - 20), box.y + 12, { color: col.ink2 });
        if (s.showT) dot(ctx, gx, py(d.T0.value), 4.4, col.limit, col.paper, true);
      }

      // ----- the interval's bar at the foot of the plot
      {
        const y = box.y + box.h - 5;
        const x0 = px(d.u);
        const x1 = Math.max(px(d.v), x0 + 3);
        ctx.save();
        clipBox(ctx, box);
        ctx.strokeStyle = col.delta;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(x0, y);
        ctx.lineTo(x1, y);
        ctx.stroke();
        ctx.restore();
        if (x0 > box.x && x1 < box.x + box.w) {
          dot(ctx, x0, y, 3.4, col.delta, col.paper, true);
          dot(ctx, x1, y, 3.4, col.delta, col.paper, true);
        } else if (x1 >= box.x + box.w) arrowH(ctx, box.x + box.w - 24, box.x + box.w - 4, y - 10, col.delta, 2);
        else arrowH(ctx, box.x + 24, box.x + 4, y - 10, col.delta, 2);
      }

      // ----- titles
      label(ctx, col, 'y = T(x)', box.x, box.y - 6);
      label(ctx, col, 'x', box.x + box.w, box.y + box.h - 18, { align: 'right' });
      hlabel(ctx, col, `רוחב החלון: ${ltr(`1/${2 ** s.zoom}`)}`, box.x + box.w - 84, box.y + 14, col.ink, true);
      if (s.zoom > 0) hlabel(ctx, col, 'קנה המידה האנכי משתנה', box.x + box.w - 84, box.y + 32, col.ink2, true);
    }

    // ================= bottom panel
    {
      const { box, px, py } = bot;
      drawAxes(ctx, bot, grid);
      const rightX = box.x + box.w;
      ctx.save();
      ctx.strokeStyle = col.ink3;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(box.x, py(0));
      ctx.lineTo(rightX, py(0));
      ctx.stroke();
      ctx.restore();
      label(ctx, col, 'D_m = ε₀ + … + ε_{m−1}', box.x, box.y - 6);
      label(ctx, col, 'm', rightX, box.y + box.h - 4, { align: 'right' });
      const digits = binaryDigits(s.x0, s.m).join('');
      label(ctx, col, `x₀ = 0.${digits}…₂`, rightX, box.y - 6, { align: 'right', color: col.ink2, size: nar ? 10 : 11 });

      const D = staircase(s.x0, s.m);
      // ----- the staircase
      ctx.save();
      clipBox(ctx, box);
      ctx.strokeStyle = col.ink2;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(px(0), py(0));
      D.forEach((v, i) => ctx.lineTo(px(i + 1), py(v)));
      ctx.stroke();
      ctx.restore();
      dot(ctx, px(0), py(0), 2.6, col.ink2, col.paper, false);
      D.forEach((v, i) => {
        if (i + 1 < s.m) dot(ctx, px(i + 1), py(v), 3.2, col.curve, col.paper, true);
      });
      // ----- the current D_m
      const cur = D[D.length - 1];
      ctx.save();
      ctx.strokeStyle = col.ink2;
      ctx.lineWidth = 1.2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(px(s.m), box.y);
      ctx.lineTo(px(s.m), box.y + box.h);
      ctx.stroke();
      ctx.restore();
      dot(ctx, px(s.m), py(cur), 6, col.eps, col.paper, true);
      label(ctx, col, `D_${s.m} = ${cur}`, clamp(px(s.m) + 9, box.x + 2, rightX - 62), clamp(py(cur) - 7, box.y + 12, box.y + box.h - 4), { color: col.ink });
    }
  };

  const { canvasRef, invalidate, viewRef } = useFigureCanvas(draw, { worldWidth: 1.1, worldHeight: 1, animate: false });
  useEffect(invalidate, [s]);

  /** dragging on the top panel moves x₀ (the window stays put), on the bottom panel m */
  const moveTo = (e: PointerEvent) => {
    const view = viewRef.current;
    if (!view || !drag.current) return;
    const canvas = e.currentTarget as HTMLCanvasElement;
    const { top, bot } = layout(view, s, d);
    const cx = e.clientX - canvas.getBoundingClientRect().left;
    if (drag.current === 'x0') {
      const t = clamp((cx - top.box.x) / top.box.w, 0, 1);
      userSet(norm({ ...s, x0: snapX0(d.wl + t * d.w), preset: null }));
    } else {
      const m = Math.round(bot.x.min + ((cx - bot.box.x) / bot.box.w) * (bot.x.max - bot.x.min));
      userSet(norm({ ...s, m }));
    }
  };
  const onPointerDown = (e: PointerEvent) => {
    const view = viewRef.current;
    if (!view) return;
    const canvas = e.currentTarget as HTMLCanvasElement;
    const { bot } = layout(view, s, d);
    const cy = e.clientY - canvas.getBoundingClientRect().top;
    drag.current = cy < bot.box.y - 16 ? 'x0' : 'm';
    canvas.setPointerCapture?.(e.pointerId);
    moveTo(e);
  };
  const onPointerMove = (e: PointerEvent) => {
    if (drag.current) moveTo(e);
  };
  const onPointerUp = () => {
    drag.current = null;
  };
  const onKeyDown = (e: KeyboardEvent) => {
    const step = e.shiftKey ? 10 : 1;
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      e.preventDefault();
      userSet(norm({ ...s, N: s.N + step }));
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      e.preventDefault();
      userSet(norm({ ...s, N: s.N - step }));
    } else if (e.key === '+' || e.key === '=') {
      e.preventDefault();
      userSet(recentre(norm({ ...s, zoom: s.zoom + 1 })));
    } else if (e.key === '-') {
      e.preventDefault();
      userSet(recentre(norm({ ...s, zoom: s.zoom - 1 })));
    }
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

  const x0Dec = decimal(d.x0v, 7);
  const readout = (
    <>
      {ro('N', '', `N = ${s.N}`, s.N)}
      {ro('tail', 'חסם הזנב:', `1/${2 ** (s.N + 1)}`, d.tail)}
      {ro('x0', '', `x₀ = ${x0Text(s.x0)}${x0Text(s.x0) === x0Dec ? '' : ` ≈ ${x0Dec}`}`, d.x0v)}
      {ro('m', '', `m = ${s.m}`, s.m)}
      {ro('interval', 'הקטע הדיאדי:', `[${d.k}/${2 ** s.m}, ${d.k + 1}/${2 ** s.m}]`, d.k)}
      {ro('D', 'שיפוע המיתר', `D_${s.m} = ${d.D}`, d.D)}
      {ro('T0', 'הערך', `T(x₀) = ${d.T0.text}`, d.T0.value, { 'data-exact': String(d.T0.exact) }, d.T0.exact ? undefined : <> (קירוב עשרוני של סכום סופי מדויק)</>)}
      {ro('zoom', 'התקרבות:', `z = ${s.zoom}`, s.zoom, {}, <> (רוחב החלון <M>{`1/${2 ** s.zoom}`}</M>)</>)}
    </>
  );

  const xPos = Math.round(d.x0v * X_POS);
  return (
    <SimShell
      fig={props.id}
      label={`איור חי: למעלה פונקציית טקאגי T, הסכום החלקי T_N והרצועה שבה T נמצאת, הקטע הדיאדי סביב x₀ והמיתר שלו; למטה השיפועים D_1 עד D_m של המיתרים. N = ${s.N}, x₀ = ${x0Text(s.x0)}, m = ${s.m}, D_m = ${d.D}, T(x₀) = ${d.T0.text}. במקלדת: חצים מזיזים את N, פלוס ומינוס מקרבים.`}
      canvasRef={canvasRef}
      aspect={narrow ? 0.85 : 1.1}
      live={live}
      tasks={tasks}
      cursor="crosshair"
      onKeyDown={onKeyDown}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onReset={() => {
        const f = fresh(props);
        stepKey.current = null;
        base.current = { N: f.N, zoom: f.zoom };
        setS(f);
        setLive('האיור אופס.');
      }}
      readout={readout}
      controls={
        <>
          <div class="group" role="group" aria-label="הנקודה x₀">
            {(['1/5', '3/8'] as Preset[]).map((id) => {
              const on = s.preset === id;
              return <Toggle key={id} label={<bdi dir="ltr">{`x₀ = ${id}`}</bdi>} on={on} onChange={() => !on && userSet(recentre(norm({ ...s, x0: PRESETS[id], preset: id })))} />;
            })}
            <Toggle label="הצגת T" on={s.showT} onChange={(v) => userSet({ ...s, showT: v })} />
            <button type="button" class="toggle" disabled={s.zoom >= Z_MAX} onClick={() => userSet(recentre(norm({ ...s, zoom: s.zoom + 1 })))}>
              התקרבו
            </button>
            <button type="button" class="toggle" disabled={s.zoom <= 0} onClick={() => userSet(recentre(norm({ ...s, zoom: s.zoom - 1 })))}>
              התרחקו
            </button>
          </div>
          <WideSlider label="N: מספר האיבר האחרון בסכום החלקי" value={s.N} min={0} max={N_MAX} step={1} format={(v) => String(v)} onChange={(v) => userSet(norm({ ...s, N: v }))} />
          <WideSlider label="m: רמת הקטע הדיאדי" value={s.m} min={1} max={M_MAX} step={1} format={(v) => String(v)} onChange={(v) => userSet(norm({ ...s, m: v }))} />
          <WideSlider
            label="x₀: הנקודה"
            value={xPos}
            min={0}
            max={X_POS - 1}
            step={1}
            // at the current position the exact x₀ of the state (a preset or a step's value sits between grid positions)
            format={(v) => decimal(v === xPos ? d.x0v : v / X_POS, 5)}
            onChange={(v) => userSet(recentre(norm({ ...s, x0: snapX0(v / X_POS), preset: null })))}
          />
        </>
      }
    />
  );
}

const TASK_LABEL: Record<string, string> = {
  zoom: `לחצו על ״התקרבו״ ארבע פעמים לפחות, וראו שהגרף של ${ltr('T')} אינו נעשה ישר.`,
  slopes: `הגדילו את ${ltr('m')} עד ${ltr('10')} לפחות, וראו שהשיפוע ${ltr('D_m')} ממשיך לזוז ב-${ltr('±1')} בכל צעד.`,
  corner: `הגדילו את ${ltr('N')} ב-3 לפחות, וראו כמה פינות נוספות יש לסכום החלקי.`,
};
