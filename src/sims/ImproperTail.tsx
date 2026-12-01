/**
 * ImproperTail: chapter 3's figure of the improper integral as a limit of partial integrals (lessons 3.1-3.5). Two stacked
 * panels. Top: the graph of f (ink) with the signed area shaded as in AccumulatedArea (positive: green, "/"; negative: warm,
 * "\"), the problem point marked (at ∞ an arrow, at 0 a dashed asymptote and a hollow point at ε). Bottom: the partial
 * integral F against the moving endpoint (R, on a logarithmic axis when its range is wide; or ε, on a logarithmic axis that
 * runs toward 0 to the right, so "toward the problem point" is always rightward), the current point filled. Exact closed
 * forms are labelled "מדויק"; numerical integrals (sin x/x, Gamma, sin x³, …) are labelled "בדיקה מספרית": a probe shows
 * evidence, the limit is a theorem of the lesson (src/math/improper.ts).
 *
 * MODES AND PRESETS
 *   ray      'p' (x^(−p) on [1,∞), p ∈ [0.5, 3]) | 'exp' | 'spikes' | 'spikes-tall' | 'sinc' (with `abs`: |sin x|/x) |
 *            'dirichlet-fail' | 'sin-x3'   ('abs-sinc' is accepted as 'sinc' with abs on)
 *   point    'p0' (x^(−p) on (0,1], p ∈ [0.1, 2]) | 'ln'
 *   both     'gamma' (x^(s−1)e^(−x) on (0,∞), s ∈ [0.1, 5]): sliders ε, R, s; the bottom panel shows ∫_ε¹ against ε (left
 *            half) and ∫₁^R against R (right half)
 *   compare  'gauss1' | 'below' | 'gauss-squeeze': the lower function (solid) and the upper one (dashed) with the area
 *            under the upper outlined cool; the bottom panel shows both partial integrals; for 'gauss-squeeze' (and the
 *            middle function dotted) the brackets [√k W₂ₖ₊₁, √k W₂ₖ₋₂] for k = 1 … n as vertical bands with hollow ends.
 *
 * Use:   <Spread figure={ImproperTail} figureProps={{ mode: 'ray', preset: 'p', p: 2, tasks: ['settle', 'p-one'] }}>
 *        <Step fig="fig-3-1a" set={{ p: 1, R: 1000 }}>
 *
 * PROPS (all optional except `mode`; `id` is added by the Spread)
 *   mode       'ray' | 'point' | 'both' | 'compare'.
 *   preset     a preset of the mode (defaults: p, p0, gamma, gauss1).
 *   presets    the presets offered as chips (none or one: no chips).
 *   R, eps     the moving endpoints (ray and compare: R; point: ε; both: ε and R). Clamped to the preset's range.
 *   p, s, n    the parameters (p: ray 'p' and point 'p0', on the 0.05 grid; s: 'gamma'; n: 'gauss-squeeze', 1 … 60).
 *   abs        'sinc' only: draw |sin x|/x and accumulate ∫|f|. Default false.
 *   showLimit  draw the green limit line and print the limit. Default: true for p, exp, p0, ln, gauss1, below (their limits
 *              are proved in the lesson that first uses them), false for the others. A limit line is never drawn for a
 *              value the lesson has not proved. For 'gamma' the Γ(s) read-out and line follow it too: false shows "—";
 *              'integers' shows Γ(s) at whole s only (3.6.3); true at whole and half-integer s (3.6.6); a non-exact Γ(s)
 *              is never shown (the F read-out is the numerical check).
 *   tasks      task ids below.
 * STEP KEYS  mode, preset, R, eps, p, s, n, abs, showLimit. A step that changes mode or preset first resets the parameters
 *   to the new preset's defaults (and showLimit to its default), then applies its own keys. A step never ticks a task.
 * CONTROLS   sliders (dir="ltr"; R and ε logarithmic where the range is wide), preset chips, dragging on the canvas and
 *   ← → (Shift: ×10) move the main variable, reset ↺ "איפוס". Readouts carry data-readout = "R" | "eps" | "F" | "limit" |
 *   "gap" | "param" | "bound" | "gamma" | "bracket"; the number is in [data-value] with its double in [data-num]; "limit"
 *   has data-shown ("true" | "false"); "bracket" has data-lo, data-hi and data-num = width.
 * TASKS (ticked only by the learner's own action, never by a text step nor in the exact state the last step produced)
 *   settle       ray p with p > 1: after the learner's move |limit − F(R)| < 0.01 (p = 2: R > 100).
 *   p-one        ray p: the learner set p = 1 and R ≥ 1000 (F = ln R ≥ 6.9).
 *   spikes       ray spikes or spikes-tall: the learner moved R to at least 20.
 *   shrink-eps   point p0 with p < 1: the learner set ε ≤ 0.001.
 *   squeeze-up   compare below: the learner set R ≥ 1000 (Lower ≈ 3.454, Upper ≈ 5.584, both > 3).
 *   abs-grows    ray sinc with abs on: the learner set R ≥ 30π (the staircase passes 1.9: 1.9067).
 *   settle-sinc  ray sinc: the learner set R ≥ 100 (the band half-width 2/R ≤ 0.02).
 *   no-monotone  ray dirichlet-fail: the learner set R ≥ 1000.
 *   gamma-half   both gamma: the learner set s = 0.5 (F(ε, R) then probes Γ(½) ≈ 1.7725; √π is shown only once proved).
 *   squeeze      compare gauss-squeeze: after the learner's move the width is below 0.035 (the least n is 20).
 * Nothing moves by itself, so there is no animation for motionAllowed() to gate; the canvas loop honours it.
 */

import { useEffect, useRef, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import {
  COMPARE_PRESETS,
  TAIL_PRESETS,
  absSincLower,
  bracketWidth,
  gammaHigh,
  gammaLow,
  gammaPartial,
  gammaValue,
  gaussBracket,
  partialIntegral,
  settleDone,
  sincTailBound,
  spikeList,
  squeezeDone,
  taskThresholds,
  type CompareId,
  type ComparePreset,
  type LimitInfo,
  type TailId,
  type TailPreset,
} from '~/math/improper';
import { markTask } from '~/progress/store';
import { subscribeSteps, type StepState } from '~/ui/steps';
import { useFigureCanvas, type FrameInfo, type View } from './core/canvas';
import { withAlpha } from './core/ink';
import { drawAxes, drawCurve, drawMarker, insetBox, makePlot, niceTicks, type Axis, type Plot } from './core/plot';
import { decimal, hatch, ltr, useNarrow } from './core/riemann-draw';
import { sci } from './core/format';
import { M, MathText } from './core/MathText';
import SimShell, { Toggle, WideSlider, type TaskDef } from './core/SimShell';
import { arrowH, dot, label, shadeSigned, zeroLine } from './techniques-draw';

type Mode = 'ray' | 'point' | 'both' | 'compare';

const MODE_PRESETS: Record<Mode, string[]> = {
  ray: ['p', 'exp', 'spikes', 'spikes-tall', 'sinc', 'dirichlet-fail', 'sin-x3'],
  point: ['p0', 'ln'],
  both: ['gamma'],
  compare: ['gauss1', 'below', 'gauss-squeeze'],
};
const DEFAULT_PRESET: Record<Mode, string> = { ray: 'p', point: 'p0', both: 'gamma', compare: 'gauss1' };
const SHOW_DEFAULT = new Set(['p', 'exp', 'p0', 'ln', 'gauss1', 'below']);
/** the slider has K + 1 positions */
const K = 600;
const EPS_MIN_EXP = 6;
const SQRT_PI_2 = Math.sqrt(Math.PI) / 2;

const isMode = (v: unknown): v is Mode => v === 'ray' || v === 'point' || v === 'both' || v === 'compare';
const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

interface State {
  mode: Mode;
  preset: string;
  abs: boolean;
  R: number;
  eps: number;
  p: number;
  s: number;
  n: number;
  showLimit: ShowLimit;
}

/** true, false, or (gamma only) 'integers': Γ(s) is shown for whole s only, proved by 3.6.3 before 3.6.6. */
export type ShowLimit = boolean | 'integers';
const isShowLimit = (v: unknown): v is ShowLimit => typeof v === 'boolean' || v === 'integers';

export interface ImproperTailProps {
  id: string;
  mode: Mode;
  preset?: string;
  presets?: string[];
  R?: number;
  eps?: number;
  p?: number;
  s?: number;
  n?: number;
  abs?: boolean;
  showLimit?: ShowLimit;
  tasks?: string[];
}

interface Cfg {
  mode: Mode;
  /** effective preset id ('abs-sinc' for sinc with abs on) */
  eid: string;
  tp?: TailPreset;
  cp?: ComparePreset;
  /** the parameter of the integrand: p, s or n (0 when there is none) */
  q: number;
  squeeze: boolean;
  Rmin: number;
  Rmax: number;
  logR: boolean;
}

function cfgOf(s: State): Cfg {
  if (s.mode === 'compare') {
    const cp = COMPARE_PRESETS[s.preset as CompareId];
    return { mode: s.mode, eid: s.preset, cp, q: s.n, squeeze: s.preset === 'gauss-squeeze', Rmin: cp.Rmin, Rmax: cp.Rmax, logR: cp.Rmin > 0 && cp.Rmax / cp.Rmin > 100 };
  }
  const eid = s.mode === 'ray' && s.preset === 'sinc' && s.abs ? 'abs-sinc' : s.preset;
  const tp = TAIL_PRESETS[eid as TailId];
  const key = tp.param?.key;
  return {
    mode: s.mode,
    eid,
    tp,
    q: key === 'p' ? s.p : key === 's' ? s.s : 0,
    squeeze: false,
    Rmin: tp.Rmin,
    Rmax: tp.Rmax,
    logR: tp.Rmin > 0 && (tp.Rmax / tp.Rmin > 100 || tp.kind === 'both'),
  };
}

const presetOk = (mode: Mode, v: unknown): v is string => typeof v === 'string' && (MODE_PRESETS[mode].includes(v) || (mode === 'ray' && v === 'abs-sinc'));

/** the parameters of a fresh preset */
function defaultsFor(mode: Mode, preset: string): Pick<State, 'R' | 'eps' | 'p' | 's' | 'n' | 'showLimit'> {
  const showLimit = SHOW_DEFAULT.has(preset);
  const d = { R: 3, eps: 0.1, p: 2, s: 1.5, n: 3, showLimit };
  if (mode === 'compare') {
    const cp = COMPARE_PRESETS[preset as CompareId];
    return { ...d, R: cp.R0, n: cp.param?.def ?? 3 };
  }
  const tp = TAIL_PRESETS[preset as TailId];
  return {
    ...d,
    R: mode === 'point' ? 1 : tp.R0,
    p: tp.param?.key === 'p' ? tp.param.def : 2,
    s: tp.param?.key === 's' ? tp.param.def : 1.5,
  };
}

/** every field clamped to its range; p, s on their 0.05 grid; n an integer */
function norm(st: State): State {
  const next = { ...st };
  if (next.preset === 'abs-sinc') {
    next.preset = 'sinc';
    next.abs = true;
  }
  if (!(next.mode === 'ray' && next.preset === 'sinc')) next.abs = false;
  const c = cfgOf(next);
  if (c.tp) {
    next.R = clamp(next.R, c.Rmin, c.Rmax);
    next.eps = clamp(next.eps, 1e-6, 1);
    if (c.tp.param?.key === 'p') next.p = clamp(Math.round(next.p * 20) / 20, c.tp.param.min, c.tp.param.max);
    if (c.tp.param?.key === 's') next.s = clamp(Math.round(next.s * 20) / 20, c.tp.param.min, c.tp.param.max);
  } else if (c.cp) {
    next.R = clamp(next.R, c.Rmin, c.Rmax);
    if (c.cp.param) next.n = clamp(Math.round(next.n), c.cp.param.min, c.cp.param.max);
  }
  return next;
}

const fresh = (props: ImproperTailProps): State => {
  const mode = isMode(props.mode) ? props.mode : 'ray';
  const preset = presetOk(mode, props.preset) ? props.preset : DEFAULT_PRESET[mode];
  const base: State = { mode, preset, abs: props.abs ?? preset === 'abs-sinc', ...defaultsFor(mode, preset === 'abs-sinc' ? 'sinc' : preset) };
  if (num(props.R)) base.R = props.R;
  if (num(props.eps)) base.eps = props.eps;
  if (num(props.p)) base.p = props.p;
  if (num(props.s)) base.s = props.s;
  if (num(props.n)) base.n = props.n;
  if (isShowLimit(props.showLimit)) base.showLimit = props.showLimit;
  return norm(base);
};

function applyStep(prev: State, st: StepState): State {
  let next = { ...prev };
  const mode = isMode(st.mode) ? st.mode : prev.mode;
  let preset = presetOk(mode, st.preset) ? (st.preset as string) : prev.preset;
  if (!MODE_PRESETS[mode].includes(preset) && preset !== 'abs-sinc') preset = DEFAULT_PRESET[mode];
  const absAlias = preset === 'abs-sinc';
  const base = absAlias ? 'sinc' : preset;
  if (mode !== prev.mode || base !== prev.preset) next = { ...next, mode, preset: base, abs: absAlias, ...defaultsFor(mode, base) };
  else if (absAlias) next.abs = true;
  if (num(st.R)) next.R = st.R;
  if (num(st.eps)) next.eps = st.eps;
  if (num(st.p)) next.p = st.p;
  if (num(st.s)) next.s = st.s;
  if (num(st.n)) next.n = st.n;
  if (typeof st.abs === 'boolean') next.abs = st.abs;
  if (isShowLimit(st.showLimit)) next.showLimit = st.showLimit;
  return norm(next);
}

const keyOf = (s: State) => `${s.mode}|${s.preset}|${s.abs}|${s.R}|${s.eps}|${s.p}|${s.s}|${s.n}|${s.showLimit}`;

// ----- the slider positions

const posOfR = (c: Cfg, R: number) => Math.round((K * (c.logR ? Math.log(R / c.Rmin) / Math.log(c.Rmax / c.Rmin) : (R - c.Rmin) / (c.Rmax - c.Rmin))));
const rOfPos = (c: Cfg, k: number) => {
  const t = clamp(k, 0, K) / K;
  return c.logR ? c.Rmin * (c.Rmax / c.Rmin) ** t : c.Rmin + (c.Rmax - c.Rmin) * t;
};
/** k = 0 is ε = 1, k = K is ε = 10⁻⁶ (the problem point is to the right) */
const epsOfPos = (k: number) => 10 ** (-(EPS_MIN_EXP * clamp(k, 0, K)) / K);
const posOfEps = (e: number) => Math.round((-K * Math.log10(e)) / EPS_MIN_EXP);

/** the variable the keyboard, the drag and the main slider move */
const mainIsEps = (c: Cfg) => c.mode === 'point' || c.mode === 'both';

function withMain(s: State, c: Cfg, pos: number): State {
  if (c.squeeze) return norm({ ...s, n: pos });
  if (mainIsEps(c)) return norm({ ...s, eps: epsOfPos(pos) });
  return norm({ ...s, R: rOfPos(c, pos) });
}
const mainPos = (s: State, c: Cfg) => (c.squeeze ? s.n : mainIsEps(c) ? posOfEps(s.eps) : posOfR(c, s.R));
const mainMax = (c: Cfg) => (c.squeeze ? 60 : K);

// ----- texts

const SUPD = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const pow10 = (e: number) => (e === 0 ? '1' : `10${e < 0 ? '⁻' : ''}${String(Math.abs(e)).replace(/\d/g, (d) => SUPD[Number(d)])}`);
function numText(v: number): string {
  if (!Number.isFinite(v)) return '∞';
  const a = Math.abs(v);
  if (a >= 1000) return String(Math.round(v));
  if (a >= 100) return decimal(v, 1);
  return decimal(v, 3);
}
const epsText = (e: number) => (e >= 0.01 ? decimal(e, 3) : sci(e, 2));

/** the limit as the read-out prints it, or null when it is not to be shown */
function limitOf(c: Cfg): LimitInfo {
  if (c.tp) return c.tp.limit(c.q);
  if (c.squeeze) return { value: SQRT_PI_2, text: '√π/2' };
  if (c.eid === 'gauss1') return c.cp!.upperLimit!;
  return 'infinite';
}

interface Derived {
  c: Cfg;
  /** the partial integral of the read-out (ray, point, both) */
  F: number | null;
  exact: boolean;
  limit: LimitInfo;
  /** compare: the two partial integrals */
  lowerI: number | null;
  upperI: number | null;
  lowF: number | null;
  highF: number | null;
}

function derive(s: State): Derived {
  const c = cfgOf(s);
  const limit = limitOf(c);
  const d: Derived = { c, F: null, exact: true, limit, lowerI: null, upperI: null, lowF: null, highF: null };
  if (c.cp && !c.squeeze) {
    d.lowerI = c.cp.Lower!(s.R);
    d.upperI = c.cp.Upper!(s.R);
    d.exact = !!c.cp.lowerExact && !!c.cp.upperExact;
  } else if (c.tp?.kind === 'both') {
    d.lowF = gammaLow(s.s, s.eps);
    d.highF = gammaHigh(s.s, s.R);
    d.F = d.lowF + d.highF;
    d.exact = false;
  } else if (c.tp?.kind === 'point') {
    d.F = c.tp.F!(s.eps, c.q);
  } else if (c.tp) {
    d.F = partialIntegral(c.eid as TailId, s.R, c.q);
    d.exact = !!c.tp.F;
  }
  return d;
}

// ----- the panels

/** the y range of the top panel */
function topWindow(s: State, c: Cfg): [number, number, number, number] {
  const w = (c.tp ?? c.cp)!.window;
  if (c.tp?.kind !== 'both') return [w[0], w[1], w[2], w[3]];
  let hi = 0;
  for (let i = 1; i <= 240; i++) hi = Math.max(hi, c.tp.f((12 * i) / 240, s.s));
  const y1 = clamp(hi * 1.12, 0.6, 6);
  return [w[0], w[1], -0.06 * y1, y1];
}

/** the y range of the bottom panel (always containing 0) */
function bottomRange(s: State, c: Cfg, d: Derived): [number, number] {
  let lo = 0;
  let hi = 0;
  const see = (v: number) => {
    if (Number.isFinite(v)) {
      lo = Math.min(lo, v);
      hi = Math.max(hi, v);
    }
  };
  const showLim = limitShown(s, c, d);
  if (c.squeeze) {
    lo = 0.6;
    hi = 1.65;
    return [lo, hi];
  }
  if (c.tp?.kind === 'both') {
    see(gammaLow(s.s, 1e-6));
    see(gammaHigh(s.s, 60));
    see(gammaValue(s.s).value);
    see(d.F ?? 0);
    return [lo - 0.04 * hi, hi * 1.15];
  }
  if (c.tp?.kind === 'point') {
    for (let i = 0; i <= 60; i++) see(c.tp.F!(epsOfPos((K * i) / 60), c.q));
    if (d.limit === 'infinite') hi = Math.min(hi, 40);
    if (showLim) see((d.limit as { value: number }).value);
  } else if (c.tp) {
    for (let i = 0; i <= 80; i++) see(partialIntegral(c.eid as TailId, rOfPos(c, (K * i) / 80), c.q));
    if (c.eid === 'spikes' || c.eid === 'spikes-tall') see(1);
    if (c.eid === 'abs-sinc') see(absSincLower(Math.floor(c.Rmax / Math.PI)));
    if (showLim) see((d.limit as { value: number }).value);
  } else if (c.cp) {
    for (let i = 0; i <= 80; i++) {
      const R = rOfPos(c, (K * i) / 80);
      see(c.cp.Lower!(R));
      see(c.cp.Upper!(R));
    }
    if (showLim) see((d.limit as { value: number }).value);
  }
  const pad = 0.12 * (hi - lo || 1);
  return [lo === 0 ? -0.04 * (hi || 1) : lo - pad, hi + pad];
}

/** the composite axis of the Gamma bottom panel: u ∈ [0, 1] is ε = 10^(−6u) (toward 0), u ∈ [1, 2] is R = 60^(u−1) */
const uOfEps = (e: number) => -Math.log10(e) / EPS_MIN_EXP;
const uOfR = (R: number) => 1 + Math.log(R) / Math.log(60);

interface Geo {
  top: Plot;
  bot: Plot;
}

/**
 * Whether the limit (green line, limit and gap read-outs) may be shown. For Γ(s) only a value the lesson has proved:
 * whole s after 3.6.3 (showLimit 'integers' or true), half-integers after 3.6.6 (true); never a numerical approximation.
 */
function limitShown(s: State, c: Cfg, d: Derived): boolean {
  if (!s.showLimit || typeof d.limit !== 'object') return false;
  if (c.tp?.kind !== 'both') return true;
  const whole = Math.abs(s.s - Math.round(s.s)) < 1e-9;
  return s.showLimit === 'integers' ? whole : gammaValue(s.s).exact;
}

function geometry(view: View, s: State, c: Cfg, d: Derived): Geo {
  const narrow = view.w < 420;
  const l = narrow ? 38 : 46;
  const top = 22;
  const bottom = 26;
  const gap = 40;
  const avail = view.h - top - bottom - gap;
  const hTop = avail / 2;
  const tw = topWindow(s, c);
  const topBox = insetBox({ x: 0, y: top, w: view.w, h: hTop + bottom }, { l, r: 14, t: 0, b: bottom });
  const topPlot = makePlot(
    topBox,
    { min: tw[0], max: tw[1], ticks: niceTicks(tw[0], tw[1], narrow ? 4 : 6), format: (v) => decimal(v, 1) },
    // ticks below 0 only when the window reaches well below it (ln x): a small negative margin keeps 0 as the lowest tick
    { min: tw[2], max: tw[3], ticks: niceTicks(tw[2] < -0.2 * tw[3] ? tw[2] : Math.max(tw[2], 0), tw[3], 3), format: (v) => decimal(v, 1) },
  );
  const [y0, y1] = bottomRange(s, c, d);
  const botBox = insetBox({ x: 0, y: top + hTop + gap, w: view.w, h: avail - hTop + bottom }, { l, r: 14, t: 0, b: bottom });
  const yAxis = { min: y0, max: y1, ticks: niceTicks(y0, y1, 4), format: (v: number) => decimal(v, 2) };
  let xAxis: Axis;
  if (c.squeeze) {
    xAxis = { min: 0, max: 61, ticks: [1, 10, 20, 30, 40, 50, 60], format: (v: number) => String(v) };
  } else if (c.mode === 'point') {
    // reversed: ε = 1 at the left, ε = 10⁻⁶ at the right
    xAxis = { min: 1, max: 10 ** -EPS_MIN_EXP, scale: 'log' as const, ticks: [1, 1e-2, 1e-4, 1e-6], format: (v: number) => pow10(Math.round(Math.log10(v))) };
  } else if (c.mode === 'both') {
    xAxis = {
      min: 0,
      max: 2,
      ticks: [0, 1 / 3, 2 / 3, 1, 1 + Math.log(10) / Math.log(60), 2],
      format: (v: number) => (v === 0 ? '1' : v === 1 ? '0 | 1' : v === 2 ? '60' : v < 1 ? pow10(-Math.round(v * EPS_MIN_EXP)) : '10'),
    };
  } else if (c.logR) {
    xAxis = { min: c.Rmin, max: c.Rmax, scale: 'log' as const, ticks: [1, 10, 100, 1e3, 1e4].filter((t) => t >= c.Rmin * 0.999 && t <= c.Rmax), format: (v: number) => pow10(Math.round(Math.log10(v))) };
  } else {
    xAxis = { min: c.Rmin, max: c.Rmax, ticks: niceTicks(c.Rmin, c.Rmax, narrow ? 4 : 6), format: (v: number) => decimal(v, 1) };
  }
  return { top: topPlot, bot: makePlot(botBox, xAxis, yAxis) };
}

/** a Hebrew label drawn right-to-left, anchored by its right edge */
function hlabel(ctx: CanvasRenderingContext2D, c: { fontUi: string; ink: string }, text: string, x: number, y: number, color?: string) {
  ctx.save();
  ctx.font = `600 11px ${c.fontUi}`;
  ctx.direction = 'rtl';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'bottom';
  ctx.fillStyle = color ?? c.ink;
  ctx.fillText(text, x, y);
  ctx.restore();
}

const clampY = (v: number) => (Number.isFinite(v) ? Math.max(-60, Math.min(60, v)) : 0);

export default function ImproperTail(props: ImproperTailProps) {
  const [s, setS] = useState<State>(() => fresh(props));
  const [live, setLive] = useState('');
  const stepKey = useRef<string | null>(null);
  const narrow = useNarrow();
  const dragging = useRef(false);
  const has = (t: string) => props.tasks?.includes(t) ?? false;

  const d = derive(s);
  const { c } = d;
  const R = s.R;
  const tasks: TaskDef[] = (props.tasks ?? []).map((id) => ({ id, label: <MathText text={TASK_LABEL[id] ?? id} /> }));

  /** The learner's own change: the only path that can tick a task (see the header). */
  const userSet = (next: State) => {
    const changed = keyOf(next) !== keyOf(s);
    setS(next);
    if (!changed || keyOf(next) === stepKey.current) return;
    const q = cfgOf(next);
    const R = next.R;
    const m = (1 - 1e-9);
    if (has('settle') && next.mode === 'ray' && next.preset === 'p' && settleDone(next.p, R)) markTask(`${props.id}:settle`);
    if (has('p-one') && next.mode === 'ray' && next.preset === 'p' && next.p === 1 && R >= taskThresholds.pOne * m) markTask(`${props.id}:p-one`);
    if (has('spikes') && next.mode === 'ray' && (next.preset === 'spikes' || next.preset === 'spikes-tall') && R >= taskThresholds.spikes * m) markTask(`${props.id}:spikes`);
    if (has('shrink-eps') && next.mode === 'point' && next.preset === 'p0' && next.p < 1 && next.eps <= taskThresholds.shrinkEps * (1 + 1e-9)) markTask(`${props.id}:shrink-eps`);
    if (has('squeeze-up') && next.mode === 'compare' && next.preset === 'below' && R >= taskThresholds.squeezeUp * m) markTask(`${props.id}:squeeze-up`);
    if (has('abs-grows') && q.eid === 'abs-sinc' && R >= taskThresholds.absGrowsR * m) markTask(`${props.id}:abs-grows`);
    if (has('settle-sinc') && q.eid === 'sinc' && R >= taskThresholds.settleSinc * m) markTask(`${props.id}:settle-sinc`);
    if (has('no-monotone') && next.mode === 'ray' && next.preset === 'dirichlet-fail' && R >= taskThresholds.noMonotone * m) markTask(`${props.id}:no-monotone`);
    if (has('gamma-half') && next.mode === 'both' && Math.abs(next.s - taskThresholds.gammaHalf) < 1e-9) markTask(`${props.id}:gamma-half`);
    if (has('squeeze') && q.squeeze && squeezeDone(next.n)) markTask(`${props.id}:squeeze`);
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
  const showLim = limitShown(s, c, d);
  const limitValue = typeof d.limit === 'object' ? d.limit.value : null;
  const gap = showLim && d.F !== null && limitValue !== null ? Math.abs(limitValue - d.F) : showLim && d.upperI !== null && limitValue !== null ? Math.abs(limitValue - d.upperI) : null;
  const staircase = c.eid === 'abs-sinc' ? absSincLower(Math.floor(s.R / Math.PI)) : null;
  const bracket = c.squeeze ? gaussBracket(s.n) : null;
  const gam = c.tp?.kind === 'both' && showLim ? gammaValue(s.s) : null;
  const FName = c.mode === 'point' ? 'F(ε)' : c.mode === 'both' ? 'F(ε, R)' : 'F(R)';
  const limitText =
    !s.showLimit || (d.limit === 'none' && !c.tp?.limitNote) || (c.tp?.kind === 'both' && !showLim)
      ? '—'
      : d.limit === 'infinite'
        ? 'מתבדר ל-∞'
        : d.limit === 'none'
          ? (c.tp?.limitNote ?? '—')
          : d.limit.text;

  useEffect(() => {
    const id = setTimeout(() => {
      const parts: string[] = [`${(c.tp ?? c.cp)!.label}.`];
      if (c.squeeze && bracket) parts.push(`${ltr(`n = ${s.n}`)}: ${ltr(`${decimal(bracket.lo, 4)} ≤ √n∫ ≤ ${decimal(bracket.hi, 4)}`)}.`);
      else {
        if (c.mode === 'point' || c.mode === 'both') parts.push(ltr(`ε = ${epsText(s.eps)}`));
        if (c.mode !== 'point') parts.push(ltr(`R = ${numText(s.R)}`));
        if (d.F !== null) parts.push(`${ltr(`${FName} = ${decimal(d.F, 5)}`)} (${d.exact ? 'מדויק' : 'בדיקה מספרית'}).`);
        if (d.upperI !== null) parts.push(`${ltr(`Lower = ${decimal(d.lowerI!, 4)}, Upper = ${decimal(d.upperI, 4)}`)}.`);
        if (s.showLimit) parts.push(limitText);
      }
      setLive(parts.join(' '));
    }, 300);
    return () => clearTimeout(id);
  }, [s]);

  // ----- drawing
  const draw = ({ ctx, view, palette: col }: FrameInfo) => {
    const { top, bot } = geometry(view, s, c, d);
    const grid = { ...col, rule: withAlpha(col.ink3, 0.18) };
    const tw = topWindow(s, c);
    const R = s.R;
    const tp = c.tp;
    const cp = c.cp;
    const showLimitLine = limitShown(s, c, d);
    const nar = view.w < 420;

    // ================= top panel
    {
      const { box, px, py } = top;
      drawAxes(ctx, top, grid);
      zeroLine(ctx, top, col);
      /**
       * the letter R beside its dashed line: under the reset and full-screen buttons (the right ~90 px of the top) it moves
       * down below them, and at the right edge to the left of the line
       */
      const rLabel = (x: number) => {
        const y = x > box.x + box.w - 90 ? box.y + 54 : box.y + 12;
        if (x + 14 > box.x + box.w) label(ctx, col, 'R', x - 5, y, { align: 'right', base: 'bottom' });
        else label(ctx, col, 'R', x + 5, y, { base: 'bottom' });
      };
      /** R beyond the window: said at the top right, under the reset and full-screen buttons, clear of the axis and its "x" */
      const outsideNote = () =>
        hlabel(ctx, col, nar ? 'השטח כולל גם מה שמחוץ לחלון' : 'השטח עד R כולל גם את מה שמחוץ לחלון', box.x + box.w - 4, box.y + 48, col.ink2);

      if (tp && (c.mode === 'ray' || c.mode === 'point' || c.mode === 'both')) {
        const f = (x: number) => (x < tp.a - 1e-12 || (c.mode === 'point' && x > 1) || (tp.kind !== 'ray' && x <= 0) ? NaN : tp.f(x, c.q));
        const spikes = c.eid === 'spikes' || c.eid === 'spikes-tall';
        // ----- the shaded signed area
        const xa = c.mode === 'ray' ? Math.max(tp.a, tw[0]) : c.mode === 'point' ? Math.max(s.eps, 0) : s.eps;
        const xb = c.mode === 'ray' ? Math.min(R, tw[1]) : c.mode === 'point' ? 1 : Math.min(R, tw[1]);
        if (spikes) {
          const list = spikeList(c.eid === 'spikes-tall', tw[0], tw[1]);
          const path = () => {
            for (const [n, w, h] of list) {
              ctx.moveTo(px(n - w), py(0));
              ctx.lineTo(px(n), py(h));
              ctx.lineTo(px(n + w), py(0));
              ctx.closePath();
            }
          };
          ctx.save();
          ctx.beginPath();
          ctx.rect(box.x, box.y, Math.max(0, Math.min(box.w, px(Math.min(R, tw[1])) - box.x)), box.h);
          ctx.clip();
          ctx.beginPath();
          path();
          ctx.fillStyle = withAlpha(col.limit, 0.3);
          ctx.fill();
          hatch(ctx, path, box, col.limit, 1, 5, 1);
          ctx.restore();
        } else if (xb > xa) {
          shadeSigned(ctx, top, (x) => clampY(f(x)), xa, xb, 1, col);
        }
        // ----- the graph
        if (spikes) {
          ctx.save();
          ctx.beginPath();
          ctx.rect(box.x, box.y - 2, box.w, box.h + 4);
          ctx.clip();
          ctx.strokeStyle = col.curve;
          ctx.lineWidth = 2.2;
          ctx.lineJoin = 'round';
          ctx.beginPath();
          ctx.moveTo(px(tw[0]), py(0));
          for (const [n, w, h] of spikeList(c.eid === 'spikes-tall', tw[0], tw[1])) {
            ctx.lineTo(px(n - w), py(0));
            ctx.lineTo(px(n), py(h));
            ctx.lineTo(px(n + w), py(0));
          }
          ctx.lineTo(px(tw[1]), py(0));
          ctx.stroke();
          ctx.restore();
        } else {
          drawCurve(ctx, top, f, { color: col.curve, width: 2.4, samples: Math.min(3000, Math.ceil(box.w * 2.5)) });
        }
        // ----- the problem points
        ctx.save();
        ctx.strokeStyle = col.ink2;
        ctx.fillStyle = col.ink2;
        if (c.mode === 'point' || c.mode === 'both') {
          ctx.lineWidth = 1.4;
          ctx.setLineDash([5, 4]);
          ctx.beginPath();
          ctx.moveTo(px(0), box.y);
          ctx.lineTo(px(0), box.y + box.h);
          ctx.stroke();
          ctx.setLineDash([]);
          if (c.mode === 'both') {
            ctx.setLineDash([2, 4]);
            ctx.beginPath();
            ctx.moveTo(px(1), box.y);
            ctx.lineTo(px(1), box.y + box.h);
            ctx.stroke();
            ctx.setLineDash([]);
          }
        }
        ctx.restore();
        if (c.mode === 'point' || c.mode === 'both') {
          dot(ctx, px(s.eps), py(0), 4.5, col.ink, col.paper, false);
          label(ctx, col, 'ε', px(s.eps) + 6, py(0) - 6, { base: 'bottom' });
        }
        if (c.mode === 'ray' || c.mode === 'both') {
          if (R <= tw[1]) {
            ctx.save();
            ctx.strokeStyle = col.ink2;
            ctx.lineWidth = 1.2;
            ctx.setLineDash([4, 4]);
            ctx.beginPath();
            ctx.moveTo(px(R), box.y);
            ctx.lineTo(px(R), box.y + box.h);
            ctx.stroke();
            ctx.restore();
            dot(ctx, px(R), py(0), 4.5, col.ink, col.paper, false);
            rLabel(px(R));
          } else {
            outsideNote();
          }
          const ay = py(0) - 14;
          arrowH(ctx, box.x + box.w - 52, box.x + box.w - 22, Math.max(box.y + 8, ay), col.ink2, 2);
          label(ctx, col, '∞', box.x + box.w - 4, Math.max(box.y + 8, ay) + 5, { align: 'right' });
        }
      } else if (cp) {
        const xEnd = c.squeeze ? tw[1] : Math.min(R, tw[1]);
        const lowerArea = c.squeeze ? [0, 1] : [cp.a, xEnd];
        const n = s.n;
        const lo = (x: number) => (x < cp.a - 1e-12 ? NaN : cp.lower(x, n));
        const up = (x: number) => (x < cp.a - 1e-12 ? NaN : cp.upper(x, n));
        if (lowerArea[1] > lowerArea[0]) shadeSigned(ctx, top, (x) => clampY(cp.lower(x, n)), lowerArea[0], lowerArea[1], 1, col);
        // the area under the upper function: outlined, cool
        ctx.save();
        ctx.beginPath();
        ctx.rect(box.x, box.y - 2, box.w, box.h + 4);
        ctx.clip();
        ctx.strokeStyle = col.delta;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        const cols = Math.max(2, Math.ceil(px(xEnd) - px(cp.a)));
        ctx.moveTo(px(cp.a), py(0));
        for (let i = 0; i <= cols; i++) {
          const t = cp.a + ((xEnd - cp.a) * i) / cols;
          ctx.lineTo(px(t), py(clampY(cp.upper(t, n))));
        }
        ctx.lineTo(px(xEnd), py(0));
        ctx.closePath();
        ctx.stroke();
        ctx.restore();
        if (cp.middle) drawCurve(ctx, top, (x) => (x < cp.a - 1e-12 ? NaN : cp.middle!(x, n)), { color: col.curve, width: 2.2, dash: [2, 4], samples: 600 });
        drawCurve(ctx, top, up, { color: col.curve, width: 2.2, dash: [9, 5], samples: 600 });
        drawCurve(ctx, top, lo, { color: col.curve, width: 2.6, samples: 600 });
        if (!c.squeeze) {
          if (R <= tw[1]) {
            ctx.save();
            ctx.strokeStyle = col.ink2;
            ctx.lineWidth = 1.2;
            ctx.setLineDash([4, 4]);
            ctx.beginPath();
            ctx.moveTo(px(R), box.y);
            ctx.lineTo(px(R), box.y + box.h);
            ctx.stroke();
            ctx.restore();
            dot(ctx, px(R), py(0), 4.5, col.ink, col.paper, false);
            rLabel(px(R));
          } else {
            outsideNote();
          }
          const ay = Math.max(box.y + 8, py(0) - 14);
          arrowH(ctx, box.x + box.w - 52, box.x + box.w - 22, ay, col.ink2, 2);
          label(ctx, col, '∞', box.x + box.w - 4, ay + 5, { align: 'right' });
        }
      }
      label(ctx, col, 'y = f(x)', box.x, box.y - 6);
      label(ctx, col, 'x', box.x + box.w, box.y + box.h - 4, { align: 'right' });
    }

    // ================= bottom panel
    {
      const { box, px, py } = bot;
      drawAxes(ctx, bot, grid);
      if (!c.squeeze) zeroLine(ctx, bot, col);
      const rightX = box.x + box.w;

      /** the green limit line; `below` puts its label under the line (Gamma: above it stand the half titles ε → 0, R → ∞) */
      const limitLine = (y: number, text: string, below = false) => {
        ctx.save();
        ctx.beginPath();
        ctx.rect(box.x, box.y - 2, box.w, box.h + 4);
        ctx.clip();
        ctx.strokeStyle = col.limit;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(box.x, py(y));
        ctx.lineTo(rightX, py(y));
        ctx.stroke();
        ctx.restore();
        if (below) label(ctx, col, text, box.x + 6, py(y) + 5, { color: col.limit, base: 'top' });
        else label(ctx, col, text, box.x + 6, py(y) - 4, { color: col.limit });
      };
      const upArrow = () => {
        ctx.save();
        ctx.strokeStyle = col.ink2;
        ctx.fillStyle = col.ink2;
        ctx.lineWidth = 2;
        const ax = rightX - 10;
        ctx.beginPath();
        ctx.moveTo(ax, box.y + 40);
        ctx.lineTo(ax, box.y + 8);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(ax, box.y + 2);
        ctx.lineTo(ax - 5, box.y + 12);
        ctx.lineTo(ax + 5, box.y + 12);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
        label(ctx, col, '∞', ax - 8, box.y + 22, { align: 'right' });
      };

      if (c.squeeze) {
        const G = SQRT_PI_2;
        for (let k = 1; k <= s.n; k++) {
          const b = gaussBracket(k);
          const cur = k === s.n;
          ctx.save();
          ctx.strokeStyle = cur ? col.delta : withAlpha(col.delta, 0.55);
          ctx.lineWidth = cur ? 4 : 2;
          ctx.beginPath();
          ctx.moveTo(px(k), py(b.lo));
          ctx.lineTo(px(k), py(b.hi));
          ctx.stroke();
          ctx.restore();
          dot(ctx, px(k), py(b.lo), cur ? 4.8 : 2.4, col.delta, col.paper, false);
          dot(ctx, px(k), py(b.hi), cur ? 4.8 : 2.4, col.delta, col.paper, false);
        }
        if (showLimitLine) limitLine(G, '√π/2');
        label(ctx, col, '√n·W₂ₙ₊₁ ≤ √n∫ ≤ √n·W₂ₙ₋₂', box.x, box.y - 6);
        label(ctx, col, 'n', rightX, box.y + box.h - 4, { align: 'right' });
      } else if (c.mode === 'both') {
        const sv = s.s;
        drawCurve(ctx, bot, (u) => (u <= 1 ? gammaLow(sv, 10 ** (-EPS_MIN_EXP * u)) : NaN), { color: col.curve, width: 2.4, samples: 200 });
        drawCurve(ctx, bot, (u) => (u >= 1 ? gammaHigh(sv, 60 ** (u - 1)) : NaN), { color: col.curve, width: 2.4, samples: 200 });
        ctx.save();
        ctx.strokeStyle = col.ink3;
        ctx.lineWidth = 1.2;
        ctx.setLineDash([2, 4]);
        ctx.beginPath();
        ctx.moveTo(px(1), box.y);
        ctx.lineTo(px(1), box.y + box.h);
        ctx.stroke();
        ctx.restore();
        if (showLimitLine) limitLine(gammaValue(sv).value, `Γ(s) = ${gammaValue(sv).text}`, true);
        drawMarker(ctx, bot, uOfEps(s.eps), d.lowF!, col.accent, { radius: 5 });
        drawMarker(ctx, bot, uOfR(s.R), d.highF!, col.accent, { radius: 5 });
        dot(ctx, px(1), py(d.F!), 5.5, col.ink, col.paper, false);
        label(ctx, col, 'F', box.x, box.y - 6);
        label(ctx, col, 'ε → 0', px(0.5), box.y + 14, { align: 'center', color: col.ink2 });
        label(ctx, col, 'R → ∞', px(1.5), box.y + 14, { align: 'center', color: col.ink2 });
      } else if (tp) {
        // ----- ray and point presets
        const sampleF = (x: number) => (c.mode === 'point' ? tp.F!(x, c.q) : partialIntegral(c.eid as TailId, x, c.q));
        if (c.eid === 'abs-sinc') {
          // the exact staircase: a lower bound for F, with F(R) ≥ absSincLower(N) for R ≥ Nπ
          ctx.save();
          ctx.beginPath();
          ctx.rect(box.x, box.y - 2, box.w, box.h + 4);
          ctx.clip();
          ctx.strokeStyle = col.eps;
          ctx.lineWidth = 2;
          ctx.setLineDash([6, 4]);
          ctx.beginPath();
          const Nmax = Math.floor(c.Rmax / Math.PI);
          ctx.moveTo(px(2 * Math.PI), py(0));
          for (let N = 2; N <= Nmax; N++) {
            const y = absSincLower(N);
            ctx.lineTo(px(N * Math.PI), py(y));
            ctx.lineTo(px(Math.min((N + 1) * Math.PI, c.Rmax)), py(y));
          }
          ctx.stroke();
          ctx.restore();
          // at the top left, where F is still small and there are no stairs yet (at the bottom right it would cross them on a phone)
          const stairText = 'מדרגות: חסם תחתון מדויק';
          ctx.save();
          ctx.font = `600 11px ${col.fontUi}`;
          const stairW = ctx.measureText(stairText).width;
          ctx.restore();
          hlabel(ctx, col, stairText, box.x + 8 + stairW, box.y + 14, col.eps);
        }
        if (c.eid === 'spikes' || c.eid === 'spikes-tall') {
          ctx.save();
          ctx.beginPath();
          ctx.rect(box.x, box.y - 2, box.w, box.h + 4);
          ctx.clip();
          ctx.strokeStyle = col.eps;
          ctx.lineWidth = 2;
          ctx.setLineDash([7, 5]);
          ctx.beginPath();
          ctx.moveTo(box.x, py(1));
          ctx.lineTo(rightX, py(1));
          ctx.stroke();
          ctx.restore();
          hlabel(ctx, col, 'חסם: 1', rightX - 4, py(1) - 4, col.eps);
        }
        drawCurve(ctx, bot, sampleF, { color: col.curve, width: 2.4, samples: c.eid === 'sin-x3' ? 800 : 700 });
        if (showLimitLine && typeof d.limit === 'object') limitLine(d.limit.value, d.limit.text);
        if (s.showLimit && d.limit === 'infinite') upArrow();
        if (c.eid === 'sinc' && R >= Math.PI / 2) {
          // the band of 3.5.3 (ב): the limit, if it exists, lies within 2/R of F(R)
          const F0 = d.F!;
          const hw = sincTailBound(R);
          const bx = px(R);
          const yTop = py(F0 + hw);
          const yBot = py(F0 - hw);
          ctx.save();
          ctx.fillStyle = withAlpha(col.delta, 0.3);
          ctx.strokeStyle = col.delta;
          ctx.lineWidth = 2;
          const h = Math.max(4, yBot - yTop);
          ctx.fillRect(bx - 5, (yTop + yBot) / 2 - h / 2, 10, h);
          ctx.strokeRect(bx - 5, (yTop + yBot) / 2 - h / 2, 10, h);
          ctx.restore();
          dot(ctx, bx, (yTop + yBot) / 2 - h / 2, 3.5, col.delta, col.paper, false);
          dot(ctx, bx, (yTop + yBot) / 2 + h / 2, 3.5, col.delta, col.paper, false);
          hlabel(ctx, col, 'הגבול, אם קיים, בתוך הרצועה', rightX - 16, box.y + box.h - 6, col.delta);
        }
        const mx = c.mode === 'point' ? s.eps : R;
        ctx.save();
        ctx.strokeStyle = col.ink2;
        ctx.lineWidth = 1.2;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(px(mx), box.y);
        ctx.lineTo(px(mx), box.y + box.h);
        ctx.stroke();
        ctx.restore();
        drawMarker(ctx, bot, mx, d.F!, col.accent, { radius: 5 });
        label(ctx, col, FName, box.x, box.y - 6);
        label(ctx, col, c.mode === 'point' ? 'ε' : 'R', rightX, box.y + box.h - 4, { align: 'right' });
      } else if (cp) {
        // ----- comparison: both partial integrals
        drawCurve(ctx, bot, (x) => cp.Upper!(x), { color: col.curve, width: 2.2, dash: [9, 5], samples: 600 });
        drawCurve(ctx, bot, (x) => cp.Lower!(x), { color: col.curve, width: 2.6, samples: 600 });
        if (showLimitLine && typeof d.limit === 'object') limitLine(d.limit.value, d.limit.text);
        ctx.save();
        ctx.strokeStyle = col.ink2;
        ctx.lineWidth = 1.2;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(px(R), box.y);
        ctx.lineTo(px(R), box.y + box.h);
        ctx.stroke();
        ctx.restore();
        drawMarker(ctx, bot, R, d.lowerI!, col.accent, { radius: 5 });
        dot(ctx, px(R), py(d.upperI!), 5, col.ink, col.paper, false);
        hlabel(ctx, col, nar ? 'התחתונה בקו מלא, העליונה מקווקווה' : 'השטח עד R: התחתונה בקו מלא, העליונה מקווקווה', rightX - 16, box.y + box.h - 6);
        label(ctx, col, 'R', rightX, box.y + box.h - 4, { align: 'right' });
      }
    }
  };

  const { canvasRef, invalidate, viewRef } = useFigureCanvas(draw, { worldWidth: 1.1, worldHeight: 1, animate: false });
  useEffect(invalidate, [s]);

  /** dragging on the canvas moves the main variable to the pointer's x in the bottom panel */
  const moveTo = (e: PointerEvent) => {
    const view = viewRef.current;
    if (!view) return;
    const canvas = e.currentTarget as HTMLCanvasElement;
    const { bot } = geometry(view, s, c, d);
    const t = clamp((e.clientX - canvas.getBoundingClientRect().left - bot.box.x) / bot.box.w, 0, 1);
    let next: State;
    if (c.squeeze) next = withMain(s, c, Math.round(t * 61));
    else if (c.mode === 'both') {
      const u = 2 * t;
      next = u <= 1 ? norm({ ...s, eps: 10 ** (-EPS_MIN_EXP * u) }) : norm({ ...s, R: 60 ** (u - 1) });
    } else if (c.mode === 'point') next = withMain(s, c, Math.round(t * K));
    else next = withMain(s, c, Math.round(t * K));
    userSet(next);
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
    const step = (e.shiftKey ? 10 : 1) * (c.squeeze ? 1 : 3);
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      e.preventDefault();
      userSet(withMain(s, c, clamp(mainPos(s, c) + step, c.squeeze ? 1 : 0, mainMax(c))));
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      e.preventDefault();
      userSet(withMain(s, c, clamp(mainPos(s, c) - step, c.squeeze ? 1 : 0, mainMax(c))));
    }
  };

  // ----- read-outs
  const ro = (name: string, lead: string, text: string, value?: number | null, extra: Record<string, string> = {}, tail?: ComponentChildren) => (
    <span data-readout={name} {...extra}>
      {lead}{' '}
      <b class="q">
        <span data-value data-num={value === undefined || value === null ? undefined : String(value)}>
          {/* a Hebrew value ("מתבדר ל-∞") is isolated right-to-left: .q and <M> are LTR, and in them it would read backwards */}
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

  const paramReadout = (() => {
    if (c.squeeze) return ro('param', '', `n = ${s.n}`, s.n);
    if (c.tp?.param?.key === 'p') return ro('param', '', `p = ${decimal(s.p, 2)}`, s.p);
    if (c.tp?.param?.key === 's') return ro('param', '', `s = ${decimal(s.s, 2)}`, s.s);
    return null;
  })();

  const readout = (
    <>
      {c.mode !== 'point' && !c.squeeze && ro('R', '', `R = ${numText(s.R)}`, s.R)}
      {(c.mode === 'point' || c.mode === 'both') && ro('eps', '', `ε = ${epsText(s.eps)}`, s.eps)}
      {paramReadout}
      {d.F !== null &&
        ro('F', '', `${FName} = ${decimal(d.F, 6)}`, d.F, { 'data-exact': String(d.exact) }, <> ({d.exact ? 'מדויק' : 'בדיקה מספרית'})</>)}
      {d.upperI !== null && (
        <>
          {ro('lower', 'האינטגרל של התחתונה', decimal(d.lowerI!, 5), d.lowerI, {}, <> ({d.exact || c.cp?.lowerExact ? 'מדויק' : 'בדיקה מספרית'})</>)}
        </>
      )}
      {!c.squeeze && ro('limit', c.mode === 'compare' ? 'גבול העליונה:' : 'גבול:', limitText, showLim ? limitValue : null, { 'data-shown': String(c.tp?.kind === 'both' ? showLim : s.showLimit) })}
      {c.squeeze && ro('limit', 'הגבול:', limitText === '—' ? '—' : `√n·∫ → ${limitText}`, showLim ? limitValue : null, { 'data-shown': String(c.tp?.kind === 'both' ? showLim : s.showLimit) })}
      {gap !== null && ro('gap', 'הפער מהגבול:', decimal(gap, 6), gap)}
      {(c.eid === 'spikes' || c.eid === 'spikes-tall') && d.F !== null && ro('bound', 'חסם:', `F(R) < 1`, 1)}
      {staircase !== null && ro('bound', 'מדרגות, חסם תחתון:', decimal(staircase, 4), staircase)}
      {c.eid === 'sinc' && ro('bound', 'רוחב הרצועה סביב F:', R2(s.R), R >= Math.PI / 2 ? sincTailBound(s.R) : null)}
      {d.upperI !== null && ro('bound', 'האינטגרל של העליונה:', decimal(d.upperI, 5), d.upperI, {}, <> (מדויק)</>)}
      {c.tp?.kind === 'both' && ro('gamma', 'Γ(s) =', gam ? gam.text : '—', gam ? gam.value : null, { 'data-exact': String(gam?.exact ?? false) })}
      {bracket && (
        <span data-readout="bracket" data-lo={String(bracket.lo)} data-hi={String(bracket.hi)}>
          <M>{`${decimal(bracket.lo, 4)} ≤ √n∫ ≤ ${decimal(bracket.hi, 4)}`}</M>, הרוחב{' '}
          <b class="q">
            <span data-value data-num={String(bracketWidth(s.n))}>
              <M>{decimal(bracketWidth(s.n), 5)}</M>
            </span>
          </b>
        </span>
      )}
    </>
  );
  function R2(R: number) {
    return R >= Math.PI / 2 ? `2/R = ${decimal(sincTailBound(R), 4)}` : '—';
  }
  const offered = props.presets ?? [];
  const labelOf = (id: string) => (c.mode === 'compare' ? COMPARE_PRESETS[id as CompareId]?.label : TAIL_PRESETS[id as TailId]?.label) ?? id;
  const mainLabel = c.squeeze
    ? 'n: מספר החזקה'
    : c.mode === 'point'
      ? 'ε: הקצה התחתון (ימינה = קרוב יותר ל-0)'
      : c.mode === 'both'
        ? 'ε: הקצה התחתון (ימינה = קרוב יותר ל-0)'
        : 'R: הקצה העליון של האינטגרל';

  return (
    <SimShell
      fig={props.id}
      label={`איור חי: למעלה הגרף של ${(c.tp ?? c.cp)!.label} והשטח המסומן; למטה האינטגרל החלקי ${c.squeeze ? 'כפונקציה של n, כסדרת קטעים' : c.mode === 'point' ? 'כפונקציה של ε, שקרב ל-0 ימינה' : 'כפונקציה של הקצה R'}${
        d.F !== null ? `: ${FName} = ${decimal(d.F, 5)} (${d.exact ? 'מדויק' : 'בדיקה מספרית'})` : ''
      }${s.showLimit && limitText !== '—' ? `; הגבול: ${limitText}` : ''}. במקלדת: חצים מזיזים את המשתנה הראשי.`}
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
                .filter((id) => presetOk(c.mode, id))
                .map((id) => {
                  const isAbs = id === 'abs-sinc';
                  const on = isAbs ? s.preset === 'sinc' && s.abs : s.preset === id && !(id === 'sinc' && s.abs);
                  return (
                    <Toggle
                      key={id}
                      label={<bdi dir="ltr">{isAbs ? TAIL_PRESETS['abs-sinc'].label : labelOf(id)}</bdi>}
                      on={on}
                      onChange={() => !on && userSet(applyStep(s, { preset: id, abs: isAbs }))}
                    />
                  );
                })}
            </div>
          )}
          <WideSlider
            label={mainLabel}
            value={mainPos(s, c)}
            min={c.squeeze ? 1 : 0}
            max={mainMax(c)}
            step={1}
            // at the current position the exact value of the state (a step's R = 3 sits between grid points: not 3.02)
            format={(v) => (c.squeeze ? String(v) : v === mainPos(s, c) ? (mainIsEps(c) ? epsText(s.eps) : numText(s.R)) : mainIsEps(c) ? epsText(epsOfPos(v)) : numText(rOfPos(c, v)))}
            onChange={(v) => userSet(withMain(s, c, v))}
          />
          {c.mode === 'both' && (
            <WideSlider
              label="R: הקצה העליון (גדל ימינה)"
              value={posOfR(c, s.R)}
              min={0}
              max={K}
              step={1}
              format={(v) => numText(v === posOfR(c, s.R) ? s.R : rOfPos(c, v))}
              onChange={(v) => userSet(norm({ ...s, R: rOfPos(c, v) }))}
            />
          )}
          {c.tp?.param && (
            <WideSlider
              label={c.tp.param.key === 'p' ? 'p: החזקה' : 's: הפרמטר של הפונקציה'}
              value={c.tp.param.key === 'p' ? s.p : s.s}
              min={c.tp.param.min}
              max={c.tp.param.max}
              step={c.tp.param.step}
              format={(v) => decimal(v, 2)}
              onChange={(v) => userSet(norm({ ...s, [c.tp!.param!.key]: v }))}
            />
          )}
        </>
      }
    />
  );
}

const TASK_LABEL: Record<string, string> = {
  settle: `הזיזו את ${ltr('R')} ימינה עד שהפער בין ${ltr('F(R)')} לגבול קטן מ-${ltr('0.01')}, וראו כמה רחוק צריך ללכת.`,
  'p-one': `הציבו ${ltr('p = 1')} והגדילו את ${ltr('R')} עד ${ltr('1000')} לפחות: האם ${ltr('F(R)')} מתייצבת?`,
  spikes: `הזיזו את ${ltr('R')} עד ${ltr('20')} לפחות, וראו שהשטח הנצבר נשאר קטן מ-${ltr('1')} אף שהפונקציה אינה שואפת ל-${ltr('0')} כש-${ltr('x → ∞')}.`,
  'shrink-eps': `הקטינו את ${ltr('ε')} עד ${ltr('0.001')} לפחות, כש-${ltr('p < 1')}, וראו לאן מתקרב השטח.`,
  'squeeze-up': `הגדילו את ${ltr('R')} עד ${ltr('1000')} לפחות, וראו ששני האינטגרלים החלקיים עוברים את ${ltr('3')}.`,
  'abs-grows': `עם הערך המוחלט: הזיזו את ${ltr('R')} בעצמכם אל ${ltr('30π')} או מעבר לו (אם הוא כבר שם, הקטינו ואז הגדילו), וראו את המדרגות עוברות את ${ltr('1.9')}.`,
  'settle-sinc': `הזיזו את ${ltr('R')} בעצמכם לערך של ${ltr('100')} או יותר, וראו את הרצועה סביב ${ltr('F(R)')} מצטמצמת.`,
  'no-monotone': `הזיזו את ${ltr('R')} בעצמכם לערך של ${ltr('1000')} או יותר, וראו ש-${ltr('F(R)')} ממשיכה לגדול, אף ש-${ltr('g')} שואפת ל-${ltr('0')}.`,
  'gamma-half': `הציבו ${ltr('s = 0.5')} וקראו את הבדיקה המספרית ${ltr('F(ε, R)')}.`,
  squeeze: `הגדילו את ${ltr('n')} עד שרוחב הקטע קטן מ-${ltr('0.035')}.`,
};
