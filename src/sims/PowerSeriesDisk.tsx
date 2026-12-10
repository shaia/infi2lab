/**
 * PowerSeriesDisk: chapter 6's figure of a power series sum a_n (x - x0)^n and where it converges (lessons 6.1–6.5). Two
 * stacked panels. Every coefficient, radius, endpoint behaviour and closed form is DATA of the preset (src/math/powerseries.ts),
 * proved in the lesson that uses it; the figure never infers a radius from what it draws.
 *
 * MODE 'radius' (6.1, 6.2). Top: the real line around x0 with the interval of convergence as a cool band, its endpoints drawn by the
 *   preset's `ends` (filled square = converges absolutely, filled disc = converges conditionally, hollow ring = diverges; the
 *   legend says so), the centre x0, and the probe point x (a dot on a stem; drag it, or use the slider) with |x - x0| against R as
 *   text: "בפנים" / "בקצה" / "בחוץ". Bottom, view 'root': the points (n, |a_n|^(1/n)) for n <= N on a logarithmic n axis (ink;
 *   gaps, where a_n = 0, are hollow at 0), the line y = L = lim sup |a_n|^(1/n) (green, dashed) labelled "הגבול העליון L = 1/R";
 *   for `central` with `ratio` on also the ratios |a_{n+1}/a_n| (small ink dots). View 'terms': |a_n (x - x0)^n| for n <= N on a
 *   logarithmic y axis (ink; the window is at most 40 decades tall, points below it are drawn at the bottom edge with an arrow) and,
 *   with `compare` on, the geometric bound M q^n of 6.1.2 (warm, dashed) with x1 = (|x - x0| + R)/2, q = |x - x0|/x1 and
 *   M = max_{n<=400} |a_n x1^n|, labelled "בדיקה מספרית" (M is a max over a finite range). `compare` needs 0 < |x - x0| < R < ∞.
 * MODE 'uniform' (6.3, 6.4). Top: S_N on [x0 - r, x0 + r] (ink, bold), the sum f on the whole open interval (green; for log-coef, which has
 *   no closed form, only on [x0 - r, x0 + r] and labelled "בדיקה מספרית"), with `band` on the band f ± mTail(N, r) (warm), the
 *   interval (x0 - R, x0 + R) as a pale cool band with [x0 - r, x0 + r] darker. With `derivative` on (presets with mTailDeriv: log,
 *   arctan) the same for the termwise derivative series and f'. Bottom: |f - S_N| on [x0 - r, x0 + r] (ink) and the horizontal
 *   line mTail(N, r) (warm, dashed) with its value; the worst grid point is marked (a grid probe). The figure never shows that the
 *   convergence is uniform: it shows a bound, and the lesson proves what it does.
 * MODE 'abel' (6.5). Top: f on [0, 1) (green), S_N on [0, 1] (ink; clipped where it leaves the window), at x = 1 a filled green disc
 *   at the endpoint value when the series converges there, or a hollow green ring at the limit of f with "הטור מתבדר ב-1" when it
 *   does not; with `band` on, the band f ± leibniz(N) over [0, 1] (warm) for log and arctan; the probe x as a stem. Bottom: the
 *   partial sums S_n(1), n <= N (ink dots; those outside the window are drawn at its edge with an arrow) with the endpoint value
 *   (green line) or, when the series diverges there, the limit of f (green, dashed), which is not their limit.
 *
 * PRESETS (ids; exact data in src/math/powerseries.ts)
 *   radius: geom, log-coef, alt-log, p32, fact, inv-fact, two-rates, squares, central; (log, arctan, alt-n1, pm, period3 also work)
 *   uniform: log, arctan, log-coef, geom      abel: log, arctan, alt-n1, pm, period3
 *   A preset that does not fit the mode is replaced by the mode's first one (radius: two-rates, uniform: log, abel: log).
 *
 * Use:   <Spread figure={PowerSeriesDisk} figureProps={{ mode: 'radius', preset: 'two-rates', presets: ['two-rates', 'squares'], tasks: ['beyond'] }}>
 *        <Step fig="fig-6-1a" set={{ N: 100, x: 0.5 }}>
 *
 * PROPS (all optional except `mode` and `preset`; `id` is added by the Spread)
 *   mode       'radius' | 'uniform' | 'abel'.
 *   preset     one of the ids above.
 *   presets    the presets offered as chips (none or one: no chips).
 *   N          integer 1 … 400. Default 10. The slider is logarithmic.
 *   x          the probe point (radius: inside the preset's window; abel: 0 … 0.999). Default: radius, the preset's own (x0 + R/2 for
 *              finite R, 3 for inv-fact, 0.3 for fact); abel, 0.5. Within 0.4% of the window of an endpoint x0 ± R it snaps onto it.
 *   r          uniform: the half-length of [x0 - r, x0 + r], 0.05 R … 0.995 R. Default 0.5 R (0.5 if R is not a positive number).
 *   view       'root' | 'terms' (radius). Default 'root'.
 *   ratio      (radius, central, view root) draw the ratios. Default false.
 *   compare    (radius, view terms) draw the geometric bound M q^n. Default false.
 *   derivative (uniform, log and arctan) switch both panels to the termwise derivative series. Default false.
 *   band       (uniform, abel) draw the warm band f ± mTail (uniform) or f ± leibniz (abel, log and arctan). Default true.
 *   tasks      task ids below.
 * STEP KEYS  mode, preset, N, x, r, view, ratio, compare, derivative, band. A step that changes the preset (or the mode) first resets
 *   x and r to the new preset's defaults, then applies its own keys. A step never ticks a task, and neither does the exact state the
 *   last step produced (the step's state is remembered; a boolean flag would not do).
 * CONTROLS   sliders (dir="ltr"; N logarithmic, x, r), preset chips, toggles, in 'radius' two buttons that put x on the left / right
 *   endpoint, drag of the probe in the top panel, ← → move N (Shift: ×10), reset ↺ "איפוס" returns to the props' state.
 * READ-OUTS  data-readout = key, the number in [data-value] with its double in [data-num] (Infinity as "Infinity"):
 *   radius:   N, root (|a_N|^(1/N); 0 in a gap), L (exact text; data-num = L), R (exact text), x, dist (|x - x0|), term (|a_N (x - x0)^N|
 *             in scientific form; data-num the number, data-log10 its decimal logarithm), where ("בפנים" | "בקצה" | "בחוץ";
 *             data-where = in | edge | out). R = 0 gives "בפנים" only at x = x0.
 *   uniform:  N, r, mTail (data-exact = true except for log-coef), supTail (grid probe, labelled), needN (least N with mTail < 0.01 at
 *             this r, data-num; "אין" and NaN if none up to 400).
 *   abel:     N, x, fx (f(x), exact), endValue (text: 'ln 2', 'π/4', 'π/(2√2)' or 'מתבדר'; data-num the series' sum at 1, NaN when it
 *             diverges; data-limit the limit of f at 1; data-converges true | false), gap (|f(x) - endValue|, or |f(x) - lim f| when the
 *             series diverges), SN1 (S_N(1), a finite sum), leibniz (log, arctan: the uniform bound on [0, 1]).
 * TASKS (ticked only by the learner's own action, never by a text step nor in the exact state the last step produced)
 *   beyond     radius, any preset with 0 < R < ∞: |x - x0| > R and N >= 100.
 *   limsup     radius, squares: N >= 64.
 *   ends       radius, log-coef or alt-log: x put on both endpoints (any order).
 *   m-tail     uniform, log, r >= 0.9: mTail < 0.01 (least N = 30 at r = 0.9).
 *   edge       uniform, any preset: r >= 0.99 R.
 *   derived    uniform, log, derivative on, r = 0.9: mTailDeriv < 0.01 (least N = 66).
 *   approach   abel, log: x >= 0.98 and |f(x) - ln 2| < 0.01 (least grid x = 0.99).
 *   uniform-01 abel, log: leibniz(N) < 0.01 (least N = 100).
 *   converse   abel, alt-n1: x >= 0.99 and N >= 20.
 */

import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import {
  N_MAX,
  PRESETS,
  compareBound,
  endpointOf,
  firstN,
  isPsId,
  partial,
  partialDeriv,
  ratio as ratioOf,
  reference,
  root as rootOf,
  termAbsLog,
  type EndKind,
  type PsId,
  type PsPreset,
} from '~/math/powerseries';
import { markTask } from '~/progress/store';
import { subscribeSteps, type StepState } from '~/ui/steps';
import { useFigureCanvas, type FrameInfo, type Palette } from './core/canvas';
import { withAlpha } from './core/ink';
import { drawAxes, insetBox, makePlot, niceTicks, type Plot } from './core/plot';
import { decimal, ltr, useNarrow } from './core/riemann-draw';
import { sci, superscript } from './core/format';
import { M, MathText } from './core/MathText';
import SimShell, { Toggle, WideSlider, type TaskDef } from './core/SimShell';
import { dot, label } from './techniques-draw';

type Mode = 'radius' | 'uniform' | 'abel';
type View = 'root' | 'terms';

const MODE_PRESETS: Record<Mode, PsId[]> = {
  radius: ['two-rates', 'squares', 'log-coef', 'alt-log', 'p32', 'geom', 'fact', 'inv-fact', 'central', 'log', 'arctan', 'alt-n1', 'pm', 'period3'],
  uniform: ['log', 'arctan', 'log-coef', 'geom'],
  abel: ['log', 'arctan', 'alt-n1', 'pm', 'period3'],
};
const FIRST: Record<Mode, PsId> = { radius: 'two-rates', uniform: 'log', abel: 'log' };

const R_FRAC_MIN = 0.05;
const R_FRAC_MAX = 0.995;
const ABEL_X_MAX = 0.999;
const N_POS_MAX = Math.round(100 * Math.log10(N_MAX));
const TOL = 1e-9;

const isMode = (v: unknown): v is Mode => v === 'radius' || v === 'uniform' || v === 'abel';
const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const fits = (mode: Mode, id: string): id is PsId => isPsId(id) && MODE_PRESETS[mode].includes(id);

interface State {
  mode: Mode;
  preset: PsId;
  N: number;
  x: number;
  r: number;
  view: View;
  ratio: boolean;
  compare: boolean;
  derivative: boolean;
  band: boolean;
}

export interface PowerSeriesDiskProps {
  id: string;
  mode: Mode;
  preset: string;
  presets?: string[];
  N?: number;
  x?: number;
  r?: number;
  view?: View;
  ratio?: boolean;
  compare?: boolean;
  derivative?: boolean;
  band?: boolean;
  tasks?: string[];
}

const xDefault = (mode: Mode, id: PsId) => (mode === 'abel' ? 0.5 : PRESETS[id].xDef);
const rDefault = (id: PsId) => {
  const R = PRESETS[id].R;
  return R > 0 && Number.isFinite(R) ? 0.5 * R : 0.5;
};
const finiteR = (p: PsPreset) => p.R > 0 && Number.isFinite(p.R);

/** every field clamped to its range; a preset that does not fit the mode is replaced */
function norm(st: State): State {
  const next = { ...st };
  if (!fits(next.mode, next.preset)) {
    next.preset = FIRST[next.mode];
    next.x = xDefault(next.mode, next.preset);
    next.r = rDefault(next.preset);
  }
  const p = PRESETS[next.preset];
  next.N = clamp(Math.round(next.N), 1, N_MAX);
  if (next.mode === 'abel') {
    next.x = clamp(Math.round(next.x * 1e4) / 1e4, 0, ABEL_X_MAX);
  } else {
    const [lo, hi] = p.window;
    let x = clamp(next.x, lo, hi);
    let snapped = false;
    if (finiteR(p)) {
      for (const side of ['left', 'right'] as const) {
        const e = endpointOf(p, side);
        if (Math.abs(x - e) < 0.004 * (hi - lo)) {
          x = e;
          snapped = true;
        }
      }
    }
    next.x = snapped ? x : Math.round(x * 1e4) / 1e4;
  }
  if (finiteR(p)) next.r = clamp(Math.round(next.r * 1e4) / 1e4, R_FRAC_MIN * p.R, R_FRAC_MAX * p.R);
  else next.r = 0.5;
  if (!p.mTailDeriv) next.derivative = false;
  return next;
}

const fresh = (props: PowerSeriesDiskProps): State => {
  const mode: Mode = isMode(props.mode) ? props.mode : 'radius';
  const preset: PsId = fits(mode, props.preset) ? props.preset : FIRST[mode];
  return norm({
    mode,
    preset,
    N: num(props.N) ? props.N : 10,
    x: num(props.x) ? props.x : xDefault(mode, preset),
    r: num(props.r) ? props.r : rDefault(preset),
    view: props.view === 'terms' ? 'terms' : 'root',
    ratio: props.ratio === true,
    compare: props.compare === true,
    derivative: props.derivative === true,
    band: props.band !== false,
  });
};

function applyStep(prev: State, st: StepState): State {
  const next = { ...prev };
  if (isMode(st.mode)) next.mode = st.mode;
  const modeChanged = next.mode !== prev.mode;
  const wanted = typeof st.preset === 'string' && isPsId(st.preset) ? st.preset : null;
  if (wanted && (wanted !== prev.preset || modeChanged)) {
    next.preset = fits(next.mode, wanted) ? wanted : FIRST[next.mode];
    next.x = xDefault(next.mode, next.preset);
    next.r = rDefault(next.preset);
  } else if (modeChanged) {
    if (!fits(next.mode, next.preset)) next.preset = FIRST[next.mode];
    next.x = xDefault(next.mode, next.preset);
    next.r = rDefault(next.preset);
  }
  if (num(st.N)) next.N = st.N;
  if (num(st.x)) next.x = st.x;
  if (num(st.r)) next.r = st.r;
  if (st.view === 'root' || st.view === 'terms') next.view = st.view;
  for (const k of ['ratio', 'compare', 'derivative', 'band'] as const) if (typeof st[k] === 'boolean') next[k] = st[k] as boolean;
  return norm(next);
}

const keyOf = (s: State) => `${s.mode}|${s.preset}|${s.N}|${s.x}|${s.r}|${s.view}|${s.ratio}|${s.compare}|${s.derivative}|${s.band}`;

// ----- slider positions

const posOfN = (N: number) => Math.round(100 * Math.log10(N));
const nOfPos = (v: number) => clamp(Math.round(10 ** (v / 100)), 1, N_MAX);

// ----- texts

type Where = 'in' | 'edge' | 'out';
const whereOf = (p: PsPreset, d: number): Where => {
  if (p.R === 0) return d === 0 ? 'in' : 'out';
  if (!Number.isFinite(p.R)) return 'in';
  if (Math.abs(d - p.R) <= TOL * Math.max(1, p.R)) return 'edge';
  return d < p.R ? 'in' : 'out';
};
const WHERE_TEXT: Record<Where, string> = { in: 'בפנים', edge: 'בקצה', out: 'בחוץ' };

const log10Of = (lg: number) => lg / Math.LN10;
/** a number given by its decimal logarithm, in scientific form */
function sciLog(lg10: number): string {
  if (lg10 === -Infinity) return '0';
  if (!Number.isFinite(lg10)) return '∞';
  if (lg10 > -300 && lg10 < 300) return sci(10 ** lg10, 3);
  const e = Math.floor(lg10);
  let m = 10 ** (lg10 - e);
  let ee = e;
  if (Number(m.toPrecision(3)) >= 10) {
    m = 1;
    ee += 1;
  }
  return `${m.toPrecision(3)}·10${superscript(ee)}`;
}
const numText = (v: number) => (v === 0 ? '0' : Math.abs(v) < 0.001 ? sci(v, 3) : decimal(v, 6));

// ----- data of the uniform and abel modes (memoised in the component)

interface UniformData {
  xs: number[];
  S: number[];
  F: number[];
  T: number[];
  supT: number;
  supAt: number;
  mT: number;
  exactF: boolean;
}
const GRID = 240;
function uniformData(id: PsId, N: number, r: number, dv: boolean): UniformData {
  const p = PRESETS[id];
  const xs: number[] = [];
  for (let i = 0; i <= GRID; i++) xs.push(p.x0 - r + (2 * r * i) / GRID);
  const S = xs.map((x) => (dv ? partialDeriv(p, N, x) : partial(p, N, x)));
  const F = xs.map((x) => (dv ? p.fd!(x) : reference(p, x).value));
  const T = xs.map((_, i) => Math.abs(F[i] - S[i]));
  let supT = 0;
  let supAt = xs[0];
  T.forEach((t, i) => {
    if (t > supT) {
      supT = t;
      supAt = xs[i];
    }
  });
  const mT = dv ? p.mTailDeriv!(N, r) : p.mTail!(N, r);
  return { xs, S, F, T, supT, supAt, mT, exactF: dv || !!p.f };
}

interface AbelData {
  xs: number[];
  F: number[];
  S: number[];
  s1: number[];
  n0: number;
}
function abelData(id: PsId, N: number): AbelData {
  const p = PRESETS[id];
  const xs: number[] = [];
  const M0 = 200;
  for (let i = 0; i <= M0; i++) xs.push(Math.min(ABEL_X_MAX, (i / M0) * 0.9995));
  const F = xs.map((x) => p.f!(x));
  const S = xs.map((x) => partial(p, N, x));
  const s1: number[] = [];
  let acc = 0;
  for (let n = p.start; n <= N; n++) {
    acc += p.a(n);
    s1.push(acc);
  }
  return { xs, F, S, s1, n0: p.start };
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
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(x, y - dir * 9);
  ctx.lineTo(x, y - dir * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x - 3.5, y - dir * 6);
  ctx.lineTo(x + 3.5, y - dir * 6);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** a filled square marker (an absolutely convergent endpoint) */
function square(ctx: CanvasRenderingContext2D, x: number, y: number, h: number, color: string) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.fillRect(x - h, y - h, 2 * h, 2 * h);
  ctx.restore();
}

/** the marker of an endpoint: filled square (abs), filled disc (cond), hollow ring (div) */
function endMarker(ctx: CanvasRenderingContext2D, c: Palette, kind: EndKind, x: number, y: number) {
  if (kind === 'abs') square(ctx, x, y, 5, c.pointIn);
  else if (kind === 'cond') dot(ctx, x, y, 5.5, c.pointIn, c.paper, true);
  else dot(ctx, x, y, 5.5, c.pointOut, c.paper, false);
}

/** a polyline through (x, f(x)) over xs, clipped to the plot box; a non-finite value breaks the line */
function trace(ctx: CanvasRenderingContext2D, plot: Plot, xs: number[], f: (x: number, i: number) => number, color: string, width: number, dash: number[] = []) {
  const { box, px, py } = plot;
  ctx.save();
  clipBox(ctx, box);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  ctx.setLineDash(dash);
  ctx.beginPath();
  let started = false;
  xs.forEach((x, i) => {
    const y = f(x, i);
    if (!Number.isFinite(y)) {
      started = false;
      return;
    }
    const sy = py(clamp(y, -1e9, 1e9));
    if (started) ctx.lineTo(px(x), sy);
    else ctx.moveTo(px(x), sy);
    started = true;
  });
  ctx.stroke();
  ctx.restore();
}

/** the two edges of a warm band, outlined in the band's colour */
function edgeLines(ctx: CanvasRenderingContext2D, plot: Plot, xs: number[], upper: (i: number) => number, lower: (i: number) => number, color: string) {
  trace(ctx, plot, xs, (_x, i) => upper(i), color, 1.3);
  trace(ctx, plot, xs, (_x, i) => lower(i), color, 1.3);
}

/** the marker of the current N: a ring with a filled centre and four ticks (distinct from the hollow dot of a zero coefficient) */
function targetMarker(ctx: CanvasRenderingContext2D, c: Palette, x: number, y: number) {
  ctx.save();
  ctx.strokeStyle = c.curve;
  ctx.fillStyle = c.curve;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(x, y, 6.5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    ctx.moveTo(x + dx * 6.5, y + dy * 6.5);
    ctx.lineTo(x + dx * 11, y + dy * 11);
  }
  ctx.stroke();
  ctx.restore();
}

function hline(ctx: CanvasRenderingContext2D, plot: Plot, v: number, color: string, width: number, dash: number[]) {
  const { box, py } = plot;
  ctx.save();
  clipBox(ctx, box);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.setLineDash(dash);
  ctx.beginPath();
  ctx.moveTo(box.x, py(v));
  ctx.lineTo(box.x + box.w, py(v));
  ctx.stroke();
  ctx.restore();
}

function vline(ctx: CanvasRenderingContext2D, plot: Plot, x: number, color: string, width: number, dash: number[]) {
  const { box, px } = plot;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.setLineDash(dash);
  ctx.beginPath();
  ctx.moveTo(px(x), box.y);
  ctx.lineTo(px(x), box.y + box.h);
  ctx.stroke();
  ctx.restore();
}

/** the two plots: the top one takes `share` of the height */
function boxes(w: number, h: number, share: number) {
  const narrow = w < 420;
  const l = narrow ? 42 : 52;
  const top = 22;
  const bottom = 26;
  const gap = 40;
  const avail = h - top - bottom - gap;
  const hTop = avail * share;
  const topBox = insetBox({ x: 0, y: top, w, h: hTop + bottom }, { l, r: 14, t: 0, b: bottom });
  const botBox = insetBox({ x: 0, y: top + hTop + gap, w, h: avail - hTop + bottom }, { l, r: 14, t: 0, b: bottom });
  return { topBox, botBox, narrow };
}

const pow10Format = (v: number) => `10${superscript(Math.round(v))}`;
const plainFmt = (v: number) => decimal(v, 2);

export default function PowerSeriesDisk(props: PowerSeriesDiskProps) {
  const [s, setS] = useState<State>(() => fresh(props));
  const [live, setLive] = useState('');
  const stepKey = useRef<string | null>(null);
  const endsSeen = useRef({ left: false, right: false });
  const dragging = useRef(false);
  const topPlot = useRef<Plot | null>(null);
  const narrow = useNarrow();
  const has = (t: string) => props.tasks?.includes(t) ?? false;

  const p = PRESETS[s.preset];
  const d = Math.abs(s.x - p.x0);
  const where = whereOf(p, d);
  const dvOn = s.derivative && !!p.mTailDeriv;

  const uni = useMemo(() => (s.mode === 'uniform' ? uniformData(s.preset, s.N, s.r, dvOn) : null), [s.mode, s.preset, s.N, s.r, dvOn]);
  const needN = useMemo(() => {
    if (s.mode !== 'uniform') return null;
    return firstN((n) => (dvOn ? p.mTailDeriv!(n, s.r) : p.mTail!(n, s.r)) < 0.01);
  }, [s.mode, s.preset, s.r, dvOn]);
  const abel = useMemo(() => (s.mode === 'abel' ? abelData(s.preset, s.N) : null), [s.mode, s.preset, s.N]);

  const tasks: TaskDef[] = (props.tasks ?? []).map((id) => ({ id, label: <MathText text={TASK_LABEL[id] ?? id} /> }));

  /** the abel numbers at the current x */
  const fx = s.mode === 'abel' ? p.f!(s.x) : NaN;
  const endR = p.endValue?.right;
  const gapV = endR ? Math.abs(fx - endR.value) : NaN;
  const leibV = p.leibniz ? p.leibniz(s.N) : null;

  /** The learner's own change: the only path that can tick a task (see the header). */
  const userSet = (next: State) => {
    const changed = keyOf(next) !== keyOf(s);
    setS(next);
    if (!changed || keyOf(next) === stepKey.current) return;
    const q = PRESETS[next.preset];
    const dd = Math.abs(next.x - q.x0);
    if (next.mode === 'radius') {
      if (has('beyond') && finiteR(q) && dd > q.R + TOL && next.N >= 100) markTask(`${props.id}:beyond`);
      if (has('limsup') && next.preset === 'squares' && next.N >= 64) markTask(`${props.id}:limsup`);
      if (has('ends') && (next.preset === 'log-coef' || next.preset === 'alt-log')) {
        if (Math.abs(next.x - endpointOf(q, 'left')) < TOL) endsSeen.current.left = true;
        if (Math.abs(next.x - endpointOf(q, 'right')) < TOL) endsSeen.current.right = true;
        if (endsSeen.current.left && endsSeen.current.right) markTask(`${props.id}:ends`);
      }
    }
    if (next.mode === 'uniform') {
      const mt = q.mTail ? q.mTail(next.N, next.r) : Infinity;
      if (has('m-tail') && next.preset === 'log' && next.r >= 0.9 - TOL && mt < 0.01) markTask(`${props.id}:m-tail`);
      if (has('edge') && finiteR(q) && next.r >= 0.99 * q.R - TOL) markTask(`${props.id}:edge`);
      if (has('derived') && next.preset === 'log' && next.derivative && Math.abs(next.r - 0.9) < TOL && q.mTailDeriv!(next.N, next.r) < 0.01) markTask(`${props.id}:derived`);
    }
    if (next.mode === 'abel') {
      if (has('approach') && next.preset === 'log' && next.x >= 0.98 - TOL && Math.abs(q.f!(next.x) - Math.LN2) < 0.01) markTask(`${props.id}:approach`);
      if (has('uniform-01') && next.preset === 'log' && q.leibniz!(next.N) < 0.01) markTask(`${props.id}:uniform-01`);
      if (has('converse') && next.preset === 'alt-n1' && next.x >= 0.99 - TOL && next.N >= 20) markTask(`${props.id}:converse`);
    }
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
      const parts: string[] = [`${p.label}.`, ltr(`N = ${s.N}`)];
      if (s.mode === 'radius') parts.push(ltr(`R = ${p.Rtext}`), ltr(`|x − x₀| = ${decimal(d, 4)}`), WHERE_TEXT[where]);
      else if (s.mode === 'uniform' && uni) parts.push(ltr(`r = ${decimal(s.r, 3)}`), `זנב ה-${ltr(`M = ${numText(uni.mT)}`)}`);
      else if (s.mode === 'abel') parts.push(ltr(`x = ${decimal(s.x, 3)}`), ltr(`f(x) = ${decimal(fx, 6)}`));
      setLive(parts.join(' '));
    }, 300);
    return () => clearTimeout(id);
  }, [s]);

  // ----- drawing
  const draw = ({ ctx, view, palette: col }: FrameInfo) => {
    const grid = { ...col, rule: withAlpha(col.ink3, 0.18) };
    const { topBox, botBox, narrow: nar } = boxes(view.w, view.h, s.mode === 'radius' ? 0.3 : 0.5);
    if (s.mode === 'radius') drawRadius(ctx, col, grid, topBox, botBox, nar);
    else if (s.mode === 'uniform' && uni) drawUniform(ctx, col, grid, topBox, botBox, nar, uni);
    else if (abel) drawAbel(ctx, col, grid, topBox, botBox, nar, abel);
  };

  function drawRadius(ctx: CanvasRenderingContext2D, col: Palette, grid: Palette, topBox: Plot['box'], botBox: Plot['box'], nar: boolean) {
    const [w0, w1] = p.window;
    const N = s.N;
    // ================= top: the real line
    {
      const plot = makePlot(topBox, { min: w0, max: w1, ticks: niceTicks(w0, w1, nar ? 4 : 7), format: plainFmt }, { min: 0, max: 1, ticks: [] });
      topPlot.current = plot;
      const { box, px } = plot;
      drawAxes(ctx, plot, grid);
      const yb = box.y + box.h * 0.55;
      // the interval of convergence
      if (p.R > 0) {
        const a = Math.max(w0, p.x0 - p.R);
        const b = Math.min(w1, p.x0 + p.R);
        ctx.save();
        ctx.fillStyle = col.deltaBand;
        ctx.fillRect(px(a), box.y, px(b) - px(a), box.h);
        ctx.strokeStyle = col.delta;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(px(a), yb);
        ctx.lineTo(px(b), yb);
        ctx.stroke();
        ctx.restore();
      }
      ctx.save();
      ctx.strokeStyle = col.ink2;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(box.x, yb);
      ctx.lineTo(box.x + box.w, yb);
      ctx.stroke();
      ctx.restore();
      // the endpoints
      if (finiteR(p) && p.ends) {
        for (const side of ['left', 'right'] as const) {
          const e = endpointOf(p, side);
          if (e >= w0 && e <= w1) endMarker(ctx, col, p.ends[side], px(e), yb);
        }
      }
      // the centre
      ctx.save();
      ctx.strokeStyle = col.ink;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(px(p.x0), yb - 9);
      ctx.lineTo(px(p.x0), yb + 9);
      ctx.stroke();
      ctx.restore();
      label(ctx, col, 'x₀', px(p.x0) + 5, yb - 10, { color: col.ink2 });
      // the probe
      const sx = px(s.x);
      ctx.save();
      ctx.strokeStyle = col.ink2;
      ctx.lineWidth = 1.2;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(sx, box.y + 4);
      ctx.lineTo(sx, yb);
      ctx.stroke();
      ctx.restore();
      const inside = where === 'in';
      const atEnd = where === 'edge';
      const endKind: EndKind | null = atEnd && p.ends ? p.ends[s.x < p.x0 ? 'left' : 'right'] : null;
      const good = inside || (endKind !== null && endKind !== 'div');
      dot(ctx, sx, box.y + 6, 6.5, good ? col.pointIn : col.pointOut, col.paper, good);
      // text
      label(ctx, col, `|x − x₀| = ${decimal(d, 3)}${p.R === 0 ? '' : `,  R = ${p.Rtext}`}`, box.x + 6, box.y + 14, { color: col.ink });
      hlabelLeft(ctx, col, WHERE_TEXT[where], box.x + 6, box.y + 30, col.ink, true);
      // legend
      const ly = box.y + box.h - 6;
      let lx = box.x + 8;
      for (const [kind, text] of [['abs', 'בהחלט'], ['cond', 'בתנאי'], ['div', 'מתבדר']] as [EndKind, string][]) {
        endMarker(ctx, col, kind, lx + 5, ly - 5);
        hlabelLeft(ctx, col, text, lx + 14, ly, col.ink2);
        lx += nar ? 60 : 70;
      }
    }
    // ================= bottom
    if (s.view === 'root') drawRoot(ctx, col, grid, botBox, nar);
    else drawTerms(ctx, col, grid, botBox, nar);
    void N;
  }

  function drawRoot(ctx: CanvasRenderingContext2D, col: Palette, grid: Palette, botBox: Plot['box'], nar: boolean) {
    const N = s.N;
    const n0 = Math.max(1, p.start);
    const nMax = Math.max(N, 10) * 1.1;
    const L = p.L;
    const yMax = L > 0 && Number.isFinite(L) ? 1.5 * L : L === 0 ? 1.2 * Math.max(...Array.from({ length: N }, (_, i) => rootOf(p, n0 + i)), 0.1) : 4;
    const xt = [1, 2, 5, 10, 20, 50, 100, 200, 400].filter((v) => v <= nMax);
    const plot = makePlot(botBox, { min: 1, max: nMax, scale: 'log', ticks: xt, format: String }, { min: 0, max: yMax, ticks: niceTicks(0, yMax, 3), format: (v) => decimal(v, 2) });
    const { box, px, py } = plot;
    const rightX = box.x + box.w;
    drawAxes(ctx, plot, grid);
    label(ctx, col, 'ⁿ√|aₙ|', box.x, box.y - 6);
    label(ctx, col, 'n', rightX, box.y + box.h - 4, { align: 'right' });
    hlabel(ctx, col, `ציר ${ltr('n')} לוגריתמי`, rightX, box.y - 6, col.ink3);
    // the limit superior
    if (Number.isFinite(L)) {
      hline(ctx, plot, L, col.limit, 2, [7, 5]);
    } else {
      hlabel(ctx, col, `הגבול העליון ${ltr('L = ∞')}: השורשים גדלים ללא גבול`, rightX - 4, box.y + 16, col.limit, true);
    }
    // the ratios
    if (s.ratio && s.preset === 'central') {
      for (let n = n0; n <= N; n++) {
        const y = ratioOf(p, n);
        if (y <= yMax) dot(ctx, px(n), py(y), 1.8, withAlpha(col.curve, 0.55), col.paper, true);
      }
      hlabel(ctx, col, `היחס ${ltr('|aₙ₊₁/aₙ|')}`, rightX - 4, box.y + box.h - 22, col.ink2, true);
    }
    // the roots
    let lastArrow = -100;
    for (let n = n0; n <= N; n++) {
      const y = rootOf(p, n);
      const x = px(n);
      if (y > yMax) {
        if (x - lastArrow > 7) arrowV(ctx, x, box.y + 12, -1, col.curve);
        lastArrow = x;
      } else if (y === 0) dot(ctx, x, py(0), 2.6, col.curve, col.paper, false);
      else dot(ctx, x, py(y), 2.4, col.curve, col.paper, true);
    }
    if (Number.isFinite(L)) hlabelLeft(ctx, col, `הגבול העליון ${ltr(`L = 1/R = ${p.Ltext}`)}`, box.x + 8, py(L) - 3 < box.y + 14 ? py(L) + 16 : py(L) - 3, col.limit, true);
    // the current N
    const yN = rootOf(p, N);
    vline(ctx, plot, N, withAlpha(col.ink2, 0.5), 1, [2, 4]);
    if (yN <= yMax) targetMarker(ctx, col, px(N), py(yN));
    void nar;
  }

  function drawTerms(ctx: CanvasRenderingContext2D, col: Palette, grid: Palette, botBox: Plot['box'], nar: boolean) {
    const N = s.N;
    const n0 = p.start;
    const lg: number[] = [];
    for (let n = n0; n <= N; n++) lg.push(log10Of(termAbsLog(p, n, s.x)));
    const finite = lg.filter(Number.isFinite);
    const cmp = s.compare ? compareBound(p, d) : null;
    let hi = finite.length ? Math.max(...finite) : 0;
    let lo = finite.length ? Math.min(...finite) : -1;
    if (cmp) {
      const e0 = log10Of(cmp.logM);
      const e1 = e0 + N * Math.log10(cmp.q);
      hi = Math.max(hi, e0);
      lo = Math.min(lo, e1);
    }
    const yMax = Math.ceil(hi + 0.5);
    const lo2 = Math.min(Math.max(Math.floor(lo - 0.5), yMax - 40), yMax - 1);
    const xMax = Math.max(N, 5);
    const plot = makePlot(
      botBox,
      { min: 0, max: xMax, ticks: niceTicks(0, xMax, nar ? 4 : 7), format: (v) => String(v) },
      { min: lo2, max: yMax, ticks: niceTicks(lo2, yMax, 4).filter((v) => Number.isInteger(v)), format: pow10Format },
    );
    const { box, px, py } = plot;
    const rightX = box.x + box.w;
    drawAxes(ctx, plot, grid);
    label(ctx, col, '|aₙ(x − x₀)ⁿ|', box.x, box.y - 6);
    label(ctx, col, 'n', rightX, box.y + box.h - 4, { align: 'right' });
    hlabel(ctx, col, 'ציר אנכי לוגריתמי', rightX, box.y - 6, col.ink3);
    if (lo2 <= 0 && yMax >= 0) hline(ctx, plot, 0, withAlpha(col.ink2, 0.6), 1, [2, 3]);
    if (cmp) {
      const e0 = log10Of(cmp.logM);
      const slope = Math.log10(cmp.q);
      trace(ctx, plot, [0, N], (n) => e0 + n * slope, col.eps, 2, [7, 5]);
      hlabel(ctx, col, `החסם ${ltr('M·qⁿ')} (בדיקה מספרית)`, rightX - 4, box.y + 16, col.eps, true);
    }
    let anyBelow = false;
    ctx.save();
    clipBox(ctx, box);
    ctx.strokeStyle = withAlpha(col.curve, 0.35);
    ctx.lineWidth = 1;
    ctx.beginPath();
    let started = false;
    lg.forEach((v, i) => {
      if (!Number.isFinite(v)) {
        started = false;
        return;
      }
      const x = px(n0 + i);
      const y = py(Math.max(v, lo2));
      if (started) ctx.lineTo(x, y);
      else ctx.moveTo(x, y);
      started = true;
    });
    ctx.stroke();
    ctx.restore();
    lg.forEach((v, i) => {
      const n = n0 + i;
      if (v === -Infinity) return;
      if (v < lo2) {
        anyBelow = true;
        if (n % Math.max(1, Math.round(N / 40)) === 0) arrowV(ctx, px(n), box.y + box.h - 3, 1, col.curve);
      } else dot(ctx, px(n), py(v), 2.4, col.curve, col.paper, true);
    });
    const vN = lg[N - n0];
    if (Number.isFinite(vN) && vN >= lo2) targetMarker(ctx, col, px(N), py(vN));
    if (d === 0) hlabelLeft(ctx, col, `${ltr('x = x₀')}: כל האיברים חוץ מהראשון הם 0`, box.x + 8, box.y + box.h - 22, col.ink2, true);
    else if (anyBelow) hlabelLeft(ctx, col, 'חלק מהנקודות מתחת לחלון', box.x + 8, box.y + box.h - 22, col.ink2, true);
    if (s.compare && !cmp) hlabelLeft(ctx, col, `החסם דורש ${ltr('0 < |x − x₀| < R')} סופי`, box.x + 8, box.y + 16, col.ink2, true);
  }

  function drawUniform(ctx: CanvasRenderingContext2D, col: Palette, grid: Palette, topBox: Plot['box'], botBox: Plot['box'], nar: boolean, u: UniformData) {
    const R = p.R;
    const r = s.r;
    const N = s.N;
    const dv = dvOn;
    const w0 = p.x0 - 1.25 * R;
    const w1 = p.x0 + 1.25 * R;
    const xs = u.xs;
    // ----- the vertical window: what is drawn on [x0 - r, x0 + r]
    let lo = Infinity;
    let hi = -Infinity;
    u.F.forEach((v) => {
      lo = Math.min(lo, v - u.mT);
      hi = Math.max(hi, v + u.mT);
    });
    lo = Math.max(lo, -8);
    hi = Math.min(hi, 8);
    if (!(hi > lo)) {
      lo = -1;
      hi = 1;
    }
    const pad = Math.max(0.12 * (hi - lo), 0.05);
    const y0 = lo - pad;
    const y1 = hi + pad;
    const top = makePlot(topBox, { min: w0, max: w1, ticks: niceTicks(w0, w1, nar ? 4 : 7), format: plainFmt }, { min: y0, max: y1, ticks: niceTicks(y0, y1, 4), format: plainFmt });
    {
      const { box, px, py } = top;
      drawAxes(ctx, top, grid);
      ctx.save();
      ctx.fillStyle = withAlpha(col.deltaBand, 0.25);
      ctx.fillRect(px(p.x0 - R), box.y, px(p.x0 + R) - px(p.x0 - R), box.h);
      ctx.fillStyle = withAlpha(col.deltaBand, 0.45);
      ctx.fillRect(px(p.x0 - r), box.y, px(p.x0 + r) - px(p.x0 - r), box.h);
      ctx.restore();
      for (const e of [p.x0 - R, p.x0 + R]) vline(ctx, top, e, col.delta, 1.2, [4, 4]);
      // the band f ± mTail
      if (s.band) {
        ctx.save();
        clipBox(ctx, box);
        ctx.beginPath();
        xs.forEach((x, i) => (i === 0 ? ctx.moveTo(px(x), py(u.F[i] + u.mT)) : ctx.lineTo(px(x), py(u.F[i] + u.mT))));
        for (let i = xs.length - 1; i >= 0; i--) ctx.lineTo(px(xs[i]), py(u.F[i] - u.mT));
        ctx.closePath();
        ctx.fillStyle = col.paper;
        ctx.fill();
        ctx.fillStyle = withAlpha(col.eps, 0.4);
        ctx.fill();
        ctx.restore();
        edgeLines(ctx, top, xs, (i) => u.F[i] + u.mT, (i) => u.F[i] - u.mT, col.eps);
      }
      // the sum f on the whole open interval
      const ff = dv ? p.fd : p.f;
      if (ff) {
        const wx: number[] = [];
        for (let i = 0; i <= 300; i++) wx.push(p.x0 - R * 0.9995 + (2 * R * 0.9995 * i) / 300);
        trace(ctx, top, wx, (x) => ff(x), col.limit, 2.4);
      } else {
        trace(ctx, top, xs, (_x, i) => u.F[i], col.limit, 2.4);
      }
      // S_N
      trace(ctx, top, xs, (_x, i) => u.S[i], col.curve, 2.8);
      label(ctx, col, dv ? 'y = S′ₙ(x), f′' : 'y = Sₙ(x), f', box.x, box.y - 6);
      label(ctx, col, 'x', box.x + box.w, box.y + box.h - 18, { align: 'right' });
      if (!u.exactF) hlabelLeft(ctx, col, `הסכום ${ltr('f')}: בדיקה מספרית`, box.x + 8, box.y + 14, col.ink2, true);
    }
    // ----- bottom: the tail and its bound
    {
      const top2 = Math.max(u.supT, u.mT, 1e-300);
      const yMax = 1.25 * top2;
      const bot = makePlot(
        botBox,
        { min: w0, max: w1, ticks: niceTicks(w0, w1, nar ? 4 : 7), format: plainFmt },
        { min: 0, max: yMax, ticks: niceTicks(0, yMax, 3), format: (v) => (v === 0 ? '0' : sci(v, 2)) },
      );
      const { box, px, py } = bot;
      const rightX = box.x + box.w;
      drawAxes(ctx, bot, grid);
      ctx.save();
      ctx.fillStyle = withAlpha(col.deltaBand, 0.45);
      ctx.fillRect(px(p.x0 - r), box.y, px(p.x0 + r) - px(p.x0 - r), box.h);
      ctx.restore();
      label(ctx, col, dv ? '|f′ − S′ₙ|' : '|f − Sₙ|', box.x, box.y - 6);
      label(ctx, col, 'x', rightX, box.y + box.h - 4, { align: 'right' });
      hlabel(ctx, col, 'קנה המידה האנכי מותאם למה שמצויר', rightX, box.y - 6, col.ink3);
      hline(ctx, bot, u.mT, col.eps, 2, [7, 5]);
      hlabel(ctx, col, `זנב ה-${ltr(`M = ${numText(u.mT)}`)}${s.preset === 'log-coef' ? ' (בדיקה מספרית)' : ''}`, rightX - 4, Math.max(py(u.mT) - 3, box.y + 16), col.eps, true);
      trace(ctx, bot, xs, (_x, i) => u.T[i], col.curve, 2.6);
      const yw = py(u.supT);
      dot(ctx, px(u.supAt), yw, 5.5, col.curve, col.paper, true);
      label(ctx, col, `x* = ${decimal(u.supAt, 3)}`, clamp(px(u.supAt) + 8, box.x + 2, rightX - 70), box.y + box.h - 14, { color: col.ink2 });
      void N;
    }
  }

  function drawAbel(ctx: CanvasRenderingContext2D, col: Palette, grid: Palette, topBox: Plot['box'], botBox: Plot['box'], nar: boolean, a: AbelData) {
    const N = s.N;
    const converges = endR?.converges ?? false;
    const endV = endR ? endR.value : NaN;
    // ----- the vertical window of the top panel: f on [0, 1) and the endpoint value
    let lo = Math.min(...a.F, endV);
    let hi = Math.max(...a.F, endV);
    const pad = Math.max(0.2 * (hi - lo), 0.05);
    lo -= pad;
    hi += pad;
    const top = makePlot(topBox, { min: 0, max: 1.1, ticks: [0, 0.25, 0.5, 0.75, 1], format: plainFmt }, { min: lo, max: hi, ticks: niceTicks(lo, hi, 4), format: plainFmt });
    {
      const { box, px, py } = top;
      drawAxes(ctx, top, grid);
      vline(ctx, top, 1, col.delta, 1.2, [4, 4]);
      if (s.band && p.leibniz) {
        const bandL = p.leibniz(N);
        ctx.save();
        clipBox(ctx, box);
        ctx.beginPath();
        a.xs.forEach((x, i) => (i === 0 ? ctx.moveTo(px(x), py(a.F[i] + bandL)) : ctx.lineTo(px(x), py(a.F[i] + bandL))));
        ctx.lineTo(px(1), py(endV + bandL));
        ctx.lineTo(px(1), py(endV - bandL));
        for (let i = a.xs.length - 1; i >= 0; i--) ctx.lineTo(px(a.xs[i]), py(a.F[i] - bandL));
        ctx.closePath();
        ctx.fillStyle = withAlpha(col.eps, 0.34);
        ctx.fill();
        ctx.restore();
        edgeLines(ctx, top, a.xs, (i) => a.F[i] + bandL, (i) => a.F[i] - bandL, col.eps);
      }
      trace(ctx, top, a.xs, (_x, i) => a.F[i], col.limit, 2.4);
      const sx = [...a.xs, 1];
      const sv = [...a.S, partial(p, N, 1)];
      trace(ctx, top, sx, (_x, i) => sv[i], col.curve, 2.8);
      if (sv.some((v) => v < lo || v > hi)) hlabelLeft(ctx, col, 'הגרף יוצא מהחלון', box.x + 8, box.y + 14, col.ink2, true);
      // the endpoint
      if (endR) {
        if (converges) dot(ctx, px(1), py(endV), 6, col.limit, col.paper, true);
        else {
          dot(ctx, px(1), py(endV), 6, col.limit, col.paper, false);
          hlabel(ctx, col, 'הטור מתבדר ב-1', px(1) - 10, py(endV) - 10, col.limit, true);
        }
      }
      // the probe
      vline(ctx, top, s.x, withAlpha(col.ink2, 0.7), 1.2, [3, 3]);
      dot(ctx, px(s.x), py(fx), 4.8, col.limit, col.paper, true);
      label(ctx, col, 'y = f(x), Sₙ(x)', box.x, box.y - 6);
      label(ctx, col, 'x', box.x + box.w, box.y + box.h - 18, { align: 'right' });
    }
    // ----- bottom: S_n(1)
    {
      const diverges = !converges;
      let vlo = Math.min(...a.s1, endV);
      let vhi = Math.max(...a.s1, endV);
      if (diverges) {
        vlo = Math.max(vlo, -12);
        vhi = Math.min(vhi, 12);
        vlo = Math.min(vlo, -1);
        vhi = Math.max(vhi, 1);
      }
      const bp = Math.max(0.2 * (vhi - vlo), 0.05);
      vlo -= bp;
      vhi += bp;
      const nMax = Math.max(N, 5);
      const bot = makePlot(botBox, { min: a.n0, max: nMax, ticks: niceTicks(a.n0, nMax, nar ? 4 : 7), format: (v) => String(v) }, { min: vlo, max: vhi, ticks: niceTicks(vlo, vhi, 4), format: plainFmt });
      const { box, px, py } = bot;
      const rightX = box.x + box.w;
      drawAxes(ctx, bot, grid);
      label(ctx, col, 'Sₙ(1)', box.x, box.y - 6);
      label(ctx, col, 'n', rightX, box.y + box.h - 4, { align: 'right' });
      if (endR) {
        hline(ctx, bot, endV, col.limit, 2, converges ? [] : [7, 5]);
      }
      let last = -100;
      a.s1.forEach((v, i) => {
        const x = px(a.n0 + i);
        if (v > vhi || v < vlo) {
          if (x - last > 6) arrowV(ctx, x, v > vhi ? box.y + 10 : box.y + box.h - 3, v > vhi ? -1 : 1, col.curve);
          last = x;
        } else dot(ctx, x, py(v), 2.4, col.curve, col.paper, true);
      });
      if (endR) hlabel(ctx, col, converges ? `סכום הטור ב-1: ${ltr(endR.text)}` : `הגבול של ${ltr('f')} ב-1: ${ltr(decimal(endV, 4))} (לא גבול הסכומים)`, rightX, box.y - 6, col.limit);
    }
  }

  const { canvasRef, invalidate } = useFigureCanvas(draw, { worldWidth: 1.1, worldHeight: 1, animate: false });
  useEffect(invalidate, [s, uni, abel]);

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

  const xFromPointer = (e: PointerEvent): number | null => {
    const plot = topPlot.current;
    if (!plot || s.mode !== 'radius') return null;
    if (e.offsetY < plot.box.y - 6 || e.offsetY > plot.box.y + plot.box.h + 6) return null;
    return plot.x.min + ((e.offsetX - plot.box.x) / plot.box.w) * (plot.x.max - plot.x.min);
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
  const ro = (name: string, lead: string, text: string, value?: number | null, extra: Record<string, string> = {}, tail?: ComponentChildren) =>
    lead && !HEB.test(lead) && !HEB.test(text) ? (
      <span data-readout={name} {...extra}>
        <bdi dir="ltr" style={{ whiteSpace: 'nowrap' }}>
          {lead.replace(/[⁦⁩]/g, '').replace(/ /g, ' ')}{' '}
          <b class="q">
            <span data-value data-num={value === undefined || value === null ? undefined : String(value)}>
              {text}
            </span>
          </b>
        </bdi>
        {tail}
      </span>
    ) : (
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

  const termLg = log10Of(termAbsLog(p, s.N, s.x));
  let readout: ComponentChildren;
  if (s.mode === 'radius') {
    const rt = rootOf(p, Math.max(1, s.N));
    readout = (
      <>
        {ro('N', '', `N = ${s.N}`, s.N)}
        {ro('root', ltr('ⁿ√|aₙ|') + ' =', rt === 0 ? '0' : decimal(rt, 5), rt)}
        {ro('L', ltr('L = lim sup ⁿ√|aₙ|') + ' =', p.Ltext, p.L)}
        {ro('R', ltr('R') + ' =', p.Rtext, p.R)}
        {ro('x', '', `x = ${decimal(s.x, 4)}`, s.x)}
        {ro('dist', ltr('|x − x₀|') + ' =', decimal(d, 4), d)}
        {ro('term', ltr('|aₙ(x − x₀)ⁿ|') + ' =', sciLog(termLg), 10 ** termLg, { 'data-log10': String(termLg) })}
        {ro('where', 'המקום ביחס לקטע:', WHERE_TEXT[where], where === 'in' ? 1 : where === 'edge' ? 0 : -1, { 'data-where': where })}
      </>
    );
  } else if (s.mode === 'uniform' && uni) {
    readout = (
      <>
        {ro('N', '', `N = ${s.N}`, s.N)}
        {ro('r', '', `r = ${decimal(s.r, 3)}`, s.r)}
        {ro('mTail', dvOn ? ltr('Σ |n·aₙ| rⁿ⁻¹ (n > N)') + ' =' : ltr('Σ |aₙ| rⁿ (n > N)') + ' =', numText(uni.mT), uni.mT, { 'data-exact': String(s.preset !== 'log-coef') }, s.preset === 'log-coef' ? <> (בדיקה מספרית)</> : undefined)}
        {ro('supTail', 'המקסימום של ' + ltr(dvOn ? '|f′ − S′ₙ|' : '|f − Sₙ|') + ' =', numText(uni.supT), uni.supT, {}, <> (בדיקה מספרית על רשת)</>)}
        {ro('needN', 'ה-N הקטן ביותר עם זנב קטן מ-' + ltr('0.01') + ':', needN === null ? 'אין' : String(needN), needN ?? NaN)}
      </>
    );
  } else {
    readout = (
      <>
        {ro('N', '', `N = ${s.N}`, s.N)}
        {ro('x', '', `x = ${decimal(s.x, 3)}`, s.x)}
        {ro('fx', ltr('f(x)') + ' =', decimal(fx, 6), fx)}
        {endR &&
          ro('endValue', 'הטור ב-1:', endR.text, endR.converges ? endR.value : NaN, { 'data-limit': String(endR.value), 'data-converges': String(endR.converges) })}
        {endR && ro('gap', endR.converges ? ltr('|f(x) − S(1)|') + ' =' : ltr('|f(x) − lim f|') + ' =', numText(gapV), gapV)}
        {ro('SN1', ltr('Sₙ(1)') + ' =', numText(abel ? abel.s1[abel.s1.length - 1] : NaN), abel ? abel.s1[abel.s1.length - 1] : NaN)}
        {leibV !== null && ro('leibniz', 'חסם לייבניץ:', numText(leibV), leibV)}
      </>
    );
  }

  const offered = (props.presets ?? []).filter((id) => fits(s.mode, id));
  const wnd = p.window;
  const xStep = 0.005;
  const rR = finiteR(p) ? p.R : 1;

  return (
    <SimShell
      fig={props.id}
      label={`איור חי: ${
        s.mode === 'radius'
          ? `הטור ${p.label} ברדיוס התכנסות ${p.Rtext}; הנקודה x במרחק ${decimal(d, 3)} מהמרכז, ${WHERE_TEXT[where]}`
          : s.mode === 'uniform'
            ? `הסכומים החלקיים של ${p.label} על הקטע [−r, r] והחסם על הזנב ${numText(uni?.mT ?? NaN)}`
            : `הסכומים החלקיים של ${p.label} על [0, 1] ובקצה 1: ${endR ? endR.text : ''}`
      }. במקלדת: חצים מזיזים את N.`}
      canvasRef={canvasRef}
      aspect={narrow ? 0.85 : 1.1}
      live={live}
      tasks={tasks}
      cursor={s.mode === 'radius' ? 'ew-resize' : 'default'}
      onKeyDown={onKeyDown}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onReset={() => {
        setS(fresh(props));
        endsSeen.current = { left: false, right: false };
        setLive('האיור אופס.');
      }}
      readout={readout}
      controls={
        <>
          {offered.length > 1 && (
            <div class="group" role="group" aria-label="הטור">
              {offered.map((id) => {
                const on = s.preset === id;
                return <Toggle key={id} label={<bdi dir="ltr">{PRESETS[id].label}</bdi>} on={on} onChange={() => !on && userSet(applyStep(s, { preset: id }))} />;
              })}
            </div>
          )}
          {s.mode === 'radius' && (
            <div class="group" role="group" aria-label="התצוגה">
              <Toggle label="השורשים" on={s.view === 'root'} onChange={() => userSet(norm({ ...s, view: 'root' }))} />
              <Toggle label="האיברים" on={s.view === 'terms'} onChange={() => userSet(norm({ ...s, view: 'terms' }))} />
            </div>
          )}
          {s.mode === 'radius' && s.view === 'root' && s.preset === 'central' && <Toggle label="היחסים" on={s.ratio} onChange={(v) => userSet(norm({ ...s, ratio: v }))} />}
          {s.mode === 'radius' && s.view === 'terms' && finiteR(p) && <Toggle label="החסם הגיאומטרי" on={s.compare} onChange={(v) => userSet(norm({ ...s, compare: v }))} />}
          {s.mode === 'radius' && finiteR(p) && (
            <div class="group" role="group" aria-label="הקצוות">
              <Toggle label="x בקצה השמאלי" on={Math.abs(s.x - endpointOf(p, 'left')) < TOL} onChange={() => userSet(norm({ ...s, x: endpointOf(p, 'left') }))} />
              <Toggle label="x בקצה הימני" on={Math.abs(s.x - endpointOf(p, 'right')) < TOL} onChange={() => userSet(norm({ ...s, x: endpointOf(p, 'right') }))} />
            </div>
          )}
          {s.mode === 'uniform' && p.mTailDeriv && <Toggle label="הנגזרת איבר-איבר" on={s.derivative} onChange={(v) => userSet(norm({ ...s, derivative: v }))} />}
          {s.mode !== 'radius' && <Toggle label="הרצועה" on={s.band} onChange={(v) => userSet(norm({ ...s, band: v }))} />}
          <WideSlider
            label="N: מספר האיברים בסכום החלקי"
            value={posOfN(s.N)}
            min={0}
            max={N_POS_MAX}
            step={1}
            // at the current position the exact N of the state (a step's N = 74 sits between grid positions)
            format={(v) => String(v === posOfN(s.N) ? s.N : nOfPos(v))}
            onChange={(v) => userSet(norm({ ...s, N: nOfPos(v) }))}
          />
          {s.mode === 'radius' && (
            <WideSlider label="x: הנקודה שבודקים" value={s.x} min={wnd[0]} max={wnd[1]} step={xStep} format={(v) => decimal(v, 3)} onChange={(v) => userSet(norm({ ...s, x: v }))} />
          )}
          {s.mode === 'abel' && (
            <WideSlider label="x: הנקודה שמתקרבים בה ל-1" value={s.x} min={0} max={0.99} step={0.01} format={(v) => decimal(v, 3)} onChange={(v) => userSet(norm({ ...s, x: v }))} />
          )}
          {s.mode === 'uniform' && (
            <WideSlider
              label="r: חצי אורך הקטע [−r, r]"
              value={s.r / rR}
              min={R_FRAC_MIN}
              max={R_FRAC_MAX}
              step={0.005}
              format={(v) => decimal(v * rR, 3)}
              onChange={(v) => userSet(norm({ ...s, r: v * rR }))}
            />
          )}
        </>
      }
    />
  );
}

const TASK_LABEL: Record<string, string> = {
  beyond: `הזיזו את ${ltr('x')} אל מחוץ לקטע ההתכנסות (${ltr('|x − x₀| > R')}) והגדילו את ${ltr('N')} עד ${ltr('100')} לפחות: האם האיברים מתקרבים ל-${ltr('0')}?`,
  limsup: `הגדילו את ${ltr('N')} עד ${ltr('64')} לפחות וראו לאן הולכים השורשים: מה הגבול העליון?`,
  ends: `הזיזו את ${ltr('x')} אל שני קצות הקטע, בכל סדר, וראו איזה קצה מתכנס ואיזה מתבדר.`,
  'm-tail': `קבעו ${ltr('r ≥ 0.9')} והגדילו את ${ltr('N')} עד שזנב ה-M קטן מ-${ltr('0.01')}.`,
  edge: `הגדילו את ${ltr('r')} עד ${ltr('0.99R')} לפחות וראו מה קורה לזנב.`,
  derived: `הדליקו את הנגזרת, קבעו ${ltr('r = 0.9')} והגדילו את ${ltr('N')} עד שזנב ה-M של הנגזרת קטן מ-${ltr('0.01')}.`,
  approach: `קרבו את ${ltr('x')} אל ${ltr('1')} עד ${ltr('x ≥ 0.98')} ועד ש-${ltr('|f(x) − ln 2|')} קטן מ-${ltr('0.01')}.`,
  'uniform-01': `הגדילו את ${ltr('N')} עד שחסם לייבניץ קטן מ-${ltr('0.01')}.`,
  converse: `קרבו את ${ltr('x')} אל ${ltr('1')} (${ltr('x ≥ 0.99')}) והגדילו את ${ltr('N')} עד ${ltr('20')} לפחות: האם הסכומים החלקיים ב-${ltr('1')} מתכנסים?`,
};
