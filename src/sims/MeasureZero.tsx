/**
 * MeasureZero: the figure of lessons 8.2 (cover) and 8.3 (oscillation): covers by open intervals, and the oscillation sets D_ε. (Not the lesson-2.5 figure `Measure`.)
 *
 * MODE 'cover'. The [0,1] axis (LTR). Above it two bars: the budget ε (warm, outlined) and the total length used (cool when it is
 *   below ε, warm when it is not). Below, per preset:
 *   rationals    the first N rationals of [0,1] (ink dots on the axis), each covered by an open interval of length ε/2^(k+1)
 *                (translucent warm bars with hollow ends; the first six on stacked rows, the rest on the axis row, at least 1 px wide).
 *   cantor       the stages C_0 … C_n as rows of closed intervals (ink); the last row is the cover (warm bars). n ≤ 10: 1024
 *                intervals, drawn with a minimum width of 1 px, and the figure says so.
 *   middle-half  the same for the middle-half set C′ (2^n intervals of length 4^−n).
 *   interval     the best attempt to cover [0,1]: N equal intervals of total length ε (warm) and the uncovered gaps (ink, thick).
 *   The infinite set is never drawn: the figure shows a finite stage and says so.
 * MODE 'oscillation'. Top: the graph on [0,1] (ink; Riemann's function as dots (p/q, 1/q) for q ≤ 40, filled warm where 1/q ≥ ε
 *   and small hollow ink otherwise, with the axis for the irrationals; the step function with its jumps ≥ ε warm; x·χ_ℚ as the
 *   dotted line y = x and the axis; 1_{C′} at stage n as bars at height 1 and the axis). Bottom: the axis with D_ε marked (warm,
 *   filled).
 *
 * PRESETS  cover: rationals, cantor, middle-half, interval. oscillation: riemann, jumps, xchi, cantor-ind.
 *   Every count and every total is exact (integers, fractions, a closed form); the figure computes no supremum.
 *
 * Use:   <Spread figure={MeasureZero} figureProps={{ mode: 'cover', preset: 'cantor', eps: 0.1, tasks: ['cantor-under-eps'] }}>
 *        <Step fig="fig-8-2a" set={{ n: 6 }}>
 *
 * PROPS (all optional except `mode` and `preset`; `id` is added by the Spread)
 *   mode       'cover' | 'oscillation'.
 *   preset     one of the ids above (a preset of the other mode is replaced by that mode's first preset).
 *   presets    the presets offered as chips (none or one: no chips).
 *   N          integer 1 … 200 (rationals: how many rationals; interval: how many intervals). Default 8.
 *   n          integer 0 … 10 (cantor, middle-half, cantor-ind: the stage). Default 2.
 *   eps        ε ∈ [0.001, 1]. Default 0.5 in cover, 0.2 in oscillation.
 *   tasks      task ids below.
 * STEP KEYS  mode, preset, N, n, eps. A step that changes the mode without giving an ε resets ε to that mode's default; a step
 *   that changes the preset keeps N, n, ε unless it gives them. A step never ticks a task, and neither does the exact state the
 *   last step produced.
 * CONTROLS   sliders (dir="ltr"; N logarithmic 1 … 200, n 0 … 10, ε logarithmic 0.001 … 1), preset chips, ← → move the main
 *   integer (N for rationals and interval, n for cantor, middle-half, cantor-ind; for riemann, jumps and xchi, which have none,
 *   they move ε by one slider position), Shift: ×10, reset ↺ "איפוס" returns to the props' state. Nothing moves by itself, so there
 *   is no animation for motionAllowed() to gate (the canvas loop honours it). cantor-ind has no ε slider (D_ε = C′ for every ε ≤ 1).
 * READ-OUTS  data-readout = key, the number in [data-value] with its double in [data-num]:
 *   cover:  eps; rationals: N, total (ε(1 − 2^(−N))/2, data-num the value), under (data-under true|false; "הסכום קטן מ-ε" |
 *           "הסכום גדול מ-ε", data-num 1 | 0); cantor / middle-half: n, pieces (2^n), total ((2/3)^n or (1/2)^n as a fraction and a
 *           decimal; data-num the value), under; interval: N, total (= ε), uncovered (1 − ε, data-num), under (here "התקציב קטן מ-1":
 *           data-under is total < 1, always true for ε < 1, and the figure says no cover of total < 1 exists).
 *   oscillation: eps; d-eps-count (riemann, jumps: the exact count, data-num it; xchi: "קטע", data-num 1; cantor-ind:
 *           "2^n = … קטעים בשלב n", data-num 2^n), riemann: Q (largest q with 1/q ≥ ε), jumps: jumps (the list's size 12);
 *           xchi: d-eps-length (1 − ε); cantor-ind: n.
 * TASKS (ticked only by the learner's own action, never by a text step nor in the exact state the last step produced)
 *   cantor-under-eps   cover, cantor, ε = 0.1 exactly (the prop's value): the learner reached a stage with (2/3)^n < ε (n = 6).
 *   count-d-eps        oscillation, riemann: the learner's ε is in (1/6, 1/5] (Q = 5, |D_ε| = 11; at ε = 1/6 exactly Q = 6 and |D_ε| = 13).
 */

import { useEffect, useRef, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import {
  COVER_IDS,
  COVER_LABEL,
  EPS_MAX,
  EPS_MIN,
  N_MAX,
  OSC_IDS,
  OSC_PRESETS,
  RIEMANN_PLOT_Q,
  STAGE_MAX,
  cantorStage,
  cantorTotal,
  coverIntervals,
  coverTotal,
  fracText,
  fracValue,
  intervalAttempt,
  jumpList,
  jumpsDEps,
  jumpsF,
  middleHalfStage,
  middleHalfTotal,
  rationalsByDenominator,
  riemannCount,
  riemannPoints,
  riemannQ,
  type CoverId,
  type OscId,
  type Piece,
} from '~/math/measurezero';
import { markTask } from '~/progress/store';
import { subscribeSteps, type StepState } from '~/ui/steps';
import { useFigureCanvas, type FrameInfo, type Palette } from './core/canvas';
import { withAlpha } from './core/ink';
import { drawAxes, insetBox, makePlot } from './core/plot';
import { decimal, ltr, useNarrow } from './core/riemann-draw';
import { sci } from './core/format';
import { M, MathText } from './core/MathText';
import SimShell, { Toggle, WideSlider, type TaskDef } from './core/SimShell';
import { dot, label } from './techniques-draw';

type Mode = 'cover' | 'oscillation';
type AnyId = CoverId | OscId;

const DEFAULT_COVER: CoverId = 'rationals';
const DEFAULT_OSC: OscId = 'riemann';
const EPS_POS_MAX = 600;
const EPS_COVER = 0.5;
const EPS_OSC = 0.2;

const isMode = (v: unknown): v is Mode => v === 'cover' || v === 'oscillation';
const isCover = (v: unknown): v is CoverId => typeof v === 'string' && (COVER_IDS as string[]).includes(v);
const isOsc = (v: unknown): v is OscId => typeof v === 'string' && (OSC_IDS as string[]).includes(v);
const isId = (v: unknown): v is AnyId => isCover(v) || isOsc(v);
const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

interface State {
  mode: Mode;
  preset: AnyId;
  N: number;
  n: number;
  eps: number;
}

export interface MeasureZeroProps {
  id: string;
  mode: Mode;
  preset: string;
  presets?: string[];
  N?: number;
  n?: number;
  eps?: number;
  tasks?: string[];
}

const epsDefault = (m: Mode) => (m === 'cover' ? EPS_COVER : EPS_OSC);

function norm(st: State): State {
  const next = { ...st };
  if (next.mode === 'cover' && !isCover(next.preset)) next.preset = DEFAULT_COVER;
  if (next.mode === 'oscillation' && !isOsc(next.preset)) next.preset = DEFAULT_OSC;
  next.N = clamp(Math.round(next.N), 1, N_MAX);
  next.n = clamp(Math.round(next.n), 0, STAGE_MAX);
  next.eps = clamp(next.eps, EPS_MIN, EPS_MAX);
  return next;
}

const fresh = (props: MeasureZeroProps): State => {
  const mode: Mode = isMode(props.mode) ? props.mode : isOsc(props.preset) ? 'oscillation' : 'cover';
  const preset: AnyId = isId(props.preset) ? props.preset : mode === 'cover' ? DEFAULT_COVER : DEFAULT_OSC;
  return norm({
    mode,
    preset,
    N: num(props.N) ? props.N : 8,
    n: num(props.n) ? props.n : 2,
    eps: num(props.eps) ? props.eps : epsDefault(mode),
  });
};

function applyStep(prev: State, st: StepState): State {
  const next = { ...prev };
  if (isMode(st.mode)) next.mode = st.mode;
  if (isId(st.preset) && st.preset !== prev.preset) {
    next.preset = st.preset;
    if (!isMode(st.mode)) next.mode = isOsc(st.preset) ? 'oscillation' : 'cover';
  } else if (next.mode !== prev.mode) {
    next.preset = next.mode === 'cover' ? DEFAULT_COVER : DEFAULT_OSC;
  }
  if (next.mode !== prev.mode && !num(st.eps)) next.eps = epsDefault(next.mode);
  if (num(st.N)) next.N = st.N;
  if (num(st.n)) next.n = st.n;
  if (num(st.eps)) next.eps = st.eps;
  return norm(next);
}

const keyOf = (s: State) => `${s.mode}|${s.preset}|${s.N}|${s.n}|${s.eps}`;

// ----- slider positions

const posOfN = (N: number) => Math.round(100 * Math.log10(N));
const nOfPos = (v: number) => clamp(Math.round(10 ** (v / 100)), 1, N_MAX);
const posOfEps = (e: number) => Math.round((EPS_POS_MAX * Math.log(e / EPS_MIN)) / Math.log(EPS_MAX / EPS_MIN));
const epsOfPos = (v: number) => EPS_MIN * (EPS_MAX / EPS_MIN) ** (clamp(v, 0, EPS_POS_MAX) / EPS_POS_MAX);

const epsText = (e: number) => (e >= 0.01 ? decimal(e, 3) : sci(e, 2));
const valText = (v: number) => (v === 0 ? '0' : v >= 0.001 ? decimal(v, 4) : sci(v, 3));

// ----- derived numbers

interface Derived {
  total: number;
  totalText: string;
  under: boolean;
  underText: string;
  pieces: number;
  uncovered: number;
  count: number;
  countText: string;
  Q: number;
}

function derive(s: State): Derived {
  const base: Derived = { total: 0, totalText: '', under: false, underText: '', pieces: 0, uncovered: 0, count: 0, countText: '', Q: 0 };
  if (s.mode === 'cover') {
    if (s.preset === 'rationals') {
      base.total = coverTotal(s.N, s.eps);
      base.totalText = `ε(1 − 2^(−${s.N}))/2 = ${valText(base.total)}`;
      base.under = base.total < s.eps;
    } else if (s.preset === 'cantor' || s.preset === 'middle-half') {
      const f = s.preset === 'cantor' ? cantorTotal(s.n) : middleHalfTotal(s.n);
      base.total = fracValue(f);
      base.totalText = `${fracText(f)}${f.den === 1 ? '' : ` ≈ ${valText(base.total)}`}`;
      base.pieces = 2 ** s.n;
      base.under = base.total < s.eps;
    } else {
      base.total = s.eps;
      base.totalText = valText(s.eps);
      base.uncovered = 1 - s.eps;
      base.under = s.eps < 1;
    }
    base.underText = s.preset === 'interval' ? (base.under ? 'התקציב קטן מ-1' : 'התקציב שווה ל-1') :base.under ? 'הסכום קטן מ-ε' : 'הסכום גדול מ-ε';
    return base;
  }
  if (s.preset === 'riemann') {
    base.Q = riemannQ(s.eps);
    base.count = riemannCount(s.eps);
    base.countText = `${base.count} נקודות`;
  } else if (s.preset === 'jumps') {
    base.count = jumpsDEps(s.eps).length;
    base.countText = `${base.count} נקודות`;
  } else if (s.preset === 'xchi') {
    base.count = 1;
    base.countText = 'קטע';
    base.uncovered = 1 - s.eps;
  } else {
    base.count = 2 ** s.n;
    base.pieces = base.count;
    base.countText = `${ltr(`2^${s.n}`)} = ${base.count} קטעים בשלב ${s.n}`;
  }
  return base;
}

// ----- drawing helpers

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

function hlabelLeft(ctx: CanvasRenderingContext2D, c: Palette, text: string, x: number, y: number, color?: string, plate = false) {
  ctx.save();
  ctx.font = `600 11px ${c.fontUi}`;
  const w = ctx.measureText(text).width;
  ctx.restore();
  hlabel(ctx, c, text, x + w, y, color, plate);
}

/** a horizontal bar from x0 to x1 (at least 1 px wide) */
function bar(ctx: CanvasRenderingContext2D, x0: number, x1: number, y: number, h: number, fill: string, stroke?: string, width = 1) {
  const w = Math.max(1, x1 - x0);
  ctx.save();
  ctx.fillStyle = fill;
  ctx.fillRect(x0, y, w, h);
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    ctx.strokeRect(x0 + 0.5, y + 0.5, Math.max(0, w - 1), Math.max(0, h - 1));
  }
  ctx.restore();
}

/** an open covering interval: translucent warm bar with hollow ends */
function openBar(ctx: CanvasRenderingContext2D, c: Palette, x0: number, x1: number, yc: number, h: number) {
  bar(ctx, x0, x1, yc - h / 2, h, c.epsBand, c.eps, 1.2);
  if (x1 - x0 >= 10) {
    for (const x of [x0, x1]) dot(ctx, x, yc, 2.6, c.eps, c.paper, false);
  }
}

/** the ↺ and ⛶ buttons cover the top-right corner of the canvas: captions in the top rows sit below them */
const CAP_Y = 56;
const CAP_STEP = 16;

const TICKS_01: number[] = [0, 0.5, 1];
const tick01 = (v: number) => (v === 0 ? '0' : v === 1 ? '1' : '1/2');

const piecesOf = (p: Piece[], px: (v: number) => number) => p.map((q) => [px(fracValue(q.lo)), px(fracValue(q.hi))] as const);

export default function MeasureZero(props: MeasureZeroProps) {
  const [s, setS] = useState<State>(() => fresh(props));
  const [live, setLive] = useState('');
  const stepKey = useRef<string | null>(null);
  const narrow = useNarrow();
  const has = (t: string) => props.tasks?.includes(t) ?? false;

  const d = derive(s);
  const tasks: TaskDef[] = (props.tasks ?? []).map((id) => ({ id, label: <MathText text={TASK_LABEL[id] ?? id} /> }));

  /** The learner's own change: the only path that can tick a task (see the header). */
  const userSet = (next: State) => {
    const changed = keyOf(next) !== keyOf(s);
    setS(next);
    if (!changed || keyOf(next) === stepKey.current) return;
    const q = derive(next);
    if (has('cantor-under-eps') && next.mode === 'cover' && next.preset === 'cantor' && Math.abs(next.eps - 0.1) < 1e-9 && q.under) markTask(`${props.id}:cantor-under-eps`);
    if (has('count-d-eps') && next.mode === 'oscillation' && next.preset === 'riemann' && next.eps > 1 / 6 + 1e-9 && next.eps <= 1 / 5 + 1e-9) markTask(`${props.id}:count-d-eps`);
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
      if (s.mode === 'cover') {
        parts.push(`${COVER_LABEL[s.preset as CoverId] ?? ''}.`, ltr(`ε = ${epsText(s.eps)}`), ltr(`סכום = ${d.totalText}`), `${d.underText}.`);
      } else {
        parts.push(`${OSC_PRESETS[s.preset as OscId]?.label ?? ''}.`, ltr(`ε = ${epsText(s.eps)}`), `${d.countText}.`);
      }
      setLive(parts.join(' '));
    }, 300);
    return () => clearTimeout(id);
  }, [s]);

  // ----- drawing
  const draw = ({ ctx, view, palette: col }: FrameInfo) => {
    const nar = view.w < 420;
    const grid = { ...col, rule: withAlpha(col.ink3, 0.18) };
    if (s.mode === 'cover') drawCover(ctx, col, view.w, view.h, nar);
    else drawOsc(ctx, col, grid, view.w, view.h, nar);
  };

  function drawCover(ctx: CanvasRenderingContext2D, col: Palette, W: number, H: number, nar: boolean) {
    const x0 = nar ? 14 : 24;
    const x1 = W - x0;
    const span = x1 - x0;
    const px = (v: number) => x0 + v * span;
    const eps = s.eps;
    const preset = s.preset as CoverId;
    const yAxis = H - 34;

    // ----- budget and used total
    const yB = 30;
    const yU = 62;
    const barH = 12;
    bar(ctx, px(0), px(Math.min(1, eps)), yB, barH, col.epsBand, col.eps, 1.6);
    label(ctx, col, `ε = ${epsText(eps)}`, x0, yB - 4, { color: col.eps });
    const usedColor = d.total < eps ? col.delta : col.eps;
    const usedFill = d.total < eps ? col.deltaBand : col.epsBand;
    bar(ctx, px(0), px(Math.min(1, d.total)), yU, barH, usedFill, usedColor, 1.6);
    if (d.total < 0.5 / span) {
      ctx.save();
      ctx.fillStyle = usedColor;
      ctx.fillRect(px(0), yU - 3, 2, barH + 6);
      ctx.restore();
    }
    hlabelLeft(ctx, col, `סכום האורכים: ${ltr(valText(d.total))}`, x0, yU - 4, usedColor);
    hlabel(ctx, col, d.underText, x1, yU - 4, d.under ? col.delta : col.eps);

    // ----- the axis [0, 1]
    ctx.save();
    ctx.strokeStyle = col.ink;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(px(0), yAxis);
    ctx.lineTo(px(1), yAxis);
    ctx.stroke();
    ctx.restore();
    for (const v of TICKS_01) {
      ctx.save();
      ctx.strokeStyle = col.ink2;
      ctx.beginPath();
      ctx.moveTo(px(v), yAxis);
      ctx.lineTo(px(v), yAxis + 5);
      ctx.stroke();
      ctx.restore();
      label(ctx, col, tick01(v), px(v), yAxis + 20, { align: 'center' });
    }

    if (preset === 'rationals') {
      const cover = coverIntervals(s.N, eps);
      const qs = rationalsByDenominator(s.N);
      const rowH = 9;
      cover.forEach((c, i) => {
        const row = i < 6 ? i + 1 : 0;
        openBar(ctx, col, px(c.lo), px(c.hi), yAxis - 8 - row * rowH, 7);
      });
      for (const { p, q } of qs) dot(ctx, px(p / q), yAxis, 2.8, col.curve, col.paper, true);
      hlabelLeft(ctx, col, 'ששת הקטעים הראשונים בשורות, הצרים מהם על הציר', x0, yAxis - 8 - 7 * rowH - 4, col.ink2);
    } else if (preset === 'cantor' || preset === 'middle-half') {
      const stage = (k: number) => (preset === 'cantor' ? cantorStage(k) : middleHalfStage(k));
      const rowH = clamp((yAxis - 90 - 18) / (s.n + 1), 5, 13);
      const base = preset === 'cantor' ? 3 : 4;
      let tiny = false;
      for (let k = 0; k <= s.n; k++) {
        const y = yAxis - 12 - (s.n - k) * rowH - rowH;
        const last = k === s.n;
        const rects = piecesOf(stage(k), px);
        for (const [a, b] of rects) {
          if (b - a < 1) tiny = true;
          if (last) openBar(ctx, col, a, b, y + rowH / 2, Math.max(4, rowH - 2));
          bar(ctx, a, b, y + rowH / 2 - 1.5, 3, col.curve);
        }
      }
      hlabelLeft(ctx, col, `שלב ${s.n}: ${2 ** s.n} קטעים, אורך כל אחד 1/${base ** s.n}`, x0, 98, col.ink2);
      if (tiny) hlabel(ctx, col, 'קטעים צרים מפיקסל מצוירים ברוחב פיקסל אחד', x1, 114, col.ink3);
    } else {
      const a = intervalAttempt(s.N, eps);
      a.cover.forEach((c) => openBar(ctx, col, px(c.lo), px(c.hi), yAxis - 14, 12));
      for (const g of a.gaps) bar(ctx, px(g.lo), px(g.hi), yAxis - 3, 6, col.curve);
      hlabelLeft(ctx, col, `החלק שלא מכוסה (בשחור): ${ltr(`1 − ε = ${valText(a.uncovered)}`)}`, x0, yAxis - 34, col.ink);
      hlabelLeft(ctx, col, 'אין כיסוי של [0,1] בסכום קטן מ-1', x0, yAxis - 52, col.ink2);
    }
  }

  function drawOsc(ctx: CanvasRenderingContext2D, col: Palette, grid: Palette, W: number, H: number, nar: boolean) {
    const l = nar ? 34 : 44;
    const topBox = insetBox({ x: 0, y: 22, w: W, h: H - 22 - 74 }, { l, r: 14, t: 0, b: 0 });
    const stripBox = insetBox({ x: 0, y: H - 70, w: W, h: 44 }, { l, r: 14, t: 0, b: 0 });
    const eps = s.eps;
    const preset = s.preset as OscId;
    const plot = makePlot(topBox, { min: 0, max: 1, ticks: TICKS_01, format: tick01 }, { min: -0.04, max: 1.08, ticks: [0, 0.5, 1], format: (v) => (v === 0 ? '0' : v === 1 ? '1' : '0.5') });
    const { box, px, py } = plot;
    drawAxes(ctx, plot, grid);
    const rightX = box.x + box.w;

    // the eps line / band (warm)
    const epsLine = () => {
      ctx.save();
      ctx.strokeStyle = col.eps;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(box.x, py(eps));
      ctx.lineTo(rightX, py(eps));
      ctx.stroke();
      ctx.restore();
      label(ctx, col, 'ε', box.x + 4, py(eps) - 3, { color: col.eps });
    };
    const axisLine = () => {
      ctx.save();
      ctx.strokeStyle = col.ink;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(px(0), py(0));
      ctx.lineTo(px(1), py(0));
      ctx.stroke();
      ctx.restore();
    };

    // strip: the axis with D_eps
    const sy = stripBox.y + 22;
    const sx = (v: number) => stripBox.x + v * stripBox.w;
    ctx.save();
    ctx.strokeStyle = col.ink;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(sx(0), sy);
    ctx.lineTo(sx(1), sy);
    ctx.stroke();
    ctx.restore();
    for (const v of TICKS_01) label(ctx, col, tick01(v), sx(v), sy + 22, { align: 'center' });
    label(ctx, col, 'D', stripBox.x - (nar ? 28 : 38), sy + 4, { color: col.eps, base: 'middle' });
    label(ctx, col, 'ε', stripBox.x - (nar ? 28 : 38) + 9, sy + 8, { color: col.eps, base: 'middle', size: 9 });

    if (preset === 'riemann') {
      const pts = riemannPoints(RIEMANN_PLOT_Q);
      axisLine();
      epsLine();
      for (const { p, q } of pts) {
        const inD = 1 / q >= eps * (1 - 1e-12);
        if (inD) dot(ctx, px(p / q), py(1 / q), 3.6, col.eps, col.paper, true);
        else dot(ctx, px(p / q), py(1 / q), 1.8, col.ink3, col.paper, false);
      }
      const Q = riemannQ(eps);
      for (const { p, q } of riemannPoints(Math.min(Q, RIEMANN_PLOT_Q))) dot(ctx, sx(p / q), sy, 3.4, col.eps, col.paper, true);
      hlabel(ctx, col, 'מצוירות הנקודות שהמכנה שלהן עד 40; האי-רציונליים על הציר', rightX, box.y + CAP_Y, col.ink3, true);
      if (Q > RIEMANN_PLOT_Q) hlabel(ctx, col, 'יש עוד נקודות כאלה, שאינן מצוירות', stripBox.x + stripBox.w, sy - 8, col.ink3);
    } else if (preset === 'jumps') {
      const js = jumpList();
      // the staircase
      ctx.save();
      ctx.strokeStyle = col.curve;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      const xs = [0, ...js.map((j) => j.x).reverse(), 1];
      let started = false;
      for (let i = 0; i < xs.length - 1; i++) {
        const a = xs[i];
        const b = xs[i + 1];
        const y = jumpsF(a);
        if (!started) {
          ctx.moveTo(px(a), py(y));
          started = true;
        }
        ctx.lineTo(px(b), py(y));
        ctx.lineTo(px(b), py(jumpsF(b)));
      }
      ctx.stroke();
      ctx.restore();
      const big = jumpsDEps(eps);
      for (const j of js) {
        const isBig = big.some((b) => b.n === j.n);
        const hi = jumpsF(j.x);
        const lo = hi - j.size;
        if (isBig) {
          ctx.save();
          ctx.strokeStyle = col.eps;
          ctx.lineWidth = 3.4;
          ctx.beginPath();
          ctx.moveTo(px(j.x), py(lo));
          ctx.lineTo(px(j.x), py(hi));
          ctx.stroke();
          ctx.restore();
          dot(ctx, sx(j.x), sy, 4, col.eps, col.paper, true);
        }
        dot(ctx, px(j.x), py(lo), isBig ? 3.8 : 2.2, isBig ? col.eps : col.curve, col.paper, false);
        dot(ctx, px(j.x), py(hi), isBig ? 3.8 : 2.2, isBig ? col.eps : col.curve, col.paper, true);
      }
      // the ruler of length eps
      ctx.save();
      ctx.strokeStyle = col.eps;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(px(0.015), py(0));
      ctx.lineTo(px(0.015), py(eps));
      ctx.stroke();
      ctx.restore();
      label(ctx, col, 'ε', px(0.03), py(eps / 2), { color: col.eps, base: 'middle' });
      hlabel(ctx, col, 'קפיצות בגובה ε ומעלה מסומנות בצבע חם', rightX, box.y + CAP_Y, col.ink3, true);
    } else if (preset === 'xchi') {
      // D_eps = [eps, 1], shaded
      ctx.save();
      ctx.fillStyle = col.epsBand;
      ctx.fillRect(px(eps), box.y, px(1) - px(eps), box.h);
      ctx.strokeStyle = col.eps;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(px(eps), box.y);
      ctx.lineTo(px(eps), box.y + box.h);
      ctx.stroke();
      ctx.restore();
      axisLine();
      // the dotted line y = x (the rationals)
      ctx.save();
      ctx.strokeStyle = col.curve;
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.setLineDash([0.1, 7]);
      ctx.beginPath();
      ctx.moveTo(px(0), py(0));
      ctx.lineTo(px(1), py(1));
      ctx.stroke();
      ctx.restore();
      label(ctx, col, 'ε', px(eps) + 3, box.y + 14, { color: col.eps });
      // the strip: the whole interval [eps, 1]
      bar(ctx, sx(eps), sx(1), sy - 7, 14, col.epsBand, col.eps, 1.6);
      dot(ctx, sx(eps), sy, 4, col.eps, col.paper, true);
      dot(ctx, sx(1), sy, 4, col.eps, col.paper, true);
      hlabel(ctx, col, 'נקודות על הישר: הרציונליים; הציר: האי-רציונליים', rightX, box.y + CAP_Y, col.ink3, true);
    } else {
      // 1_{C'} at stage n: bars at height 1 and the axis
      const st = middleHalfStage(s.n);
      axisLine();
      for (const [a, b] of piecesOf(st, px)) {
        bar(ctx, a, b, py(1) - 1.5, 3, col.curve);
      }
      for (const [a, b] of piecesOf(st, sx)) bar(ctx, a, b, sy - 7, 14, col.epsBand, col.eps, 1.2);
      for (const [a, b] of piecesOf(st, sx)) {
        if (b - a >= 10) {
          dot(ctx, a, sy, 3, col.eps, col.paper, true);
          dot(ctx, b, sy, 3, col.eps, col.paper, true);
        }
      }
      hlabel(ctx, col, `שלב ${s.n}: הערך 1 על הקטעים, 0 מחוצה להם`, rightX, box.y + CAP_Y, col.ink3, true);
      if (st.some((p) => fracValue(p.hi) - fracValue(p.lo) < 1 / stripBox.w)) hlabel(ctx, col, 'קטעים צרים מפיקסל מצוירים ברוחב פיקסל אחד', rightX, box.y + CAP_Y + CAP_STEP, col.ink3, true);
    }
    label(ctx, col, preset === 'jumps' ? 'y = f(x)' : preset === 'riemann' ? 'y = ω(x) = 1/q' : preset === 'xchi' ? 'y = x·χ(x)' : 'y = 1(x ∈ C′)', box.x, box.y - 6);
  }

  const { canvasRef, invalidate } = useFigureCanvas(draw, { worldWidth: 1.1, worldHeight: 1, animate: false });
  useEffect(invalidate, [s]);

  // the main integer: N (rationals, interval), n (stages), else eps by slider position
  const mainKind: 'N' | 'n' | 'eps' =
    s.mode === 'cover' ? (s.preset === 'rationals' || s.preset === 'interval' ? 'N' : 'n') : s.preset === 'cantor-ind' ? 'n' : 'eps';
  const moveMain = (delta: number) => {
    if (mainKind === 'N') userSet(norm({ ...s, N: s.N + delta }));
    else if (mainKind === 'n') userSet(norm({ ...s, n: s.n + delta }));
    else userSet(norm({ ...s, eps: epsOfPos(posOfEps(s.eps) + delta) }));
  };
  const onKeyDown = (e: KeyboardEvent) => {
    const step = e.shiftKey ? 10 : 1;
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      e.preventDefault();
      moveMain(step);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      e.preventDefault();
      moveMain(-step);
    }
  };

  // ----- read-outs
  const HEB = /[֐-׿]/;
  const ro = (name: string, lead: ComponentChildren, text: string, value?: number | null, extra: Record<string, string> = {}, tail?: ComponentChildren) => {
    const hebText = HEB.test(text);
    const body = (
      <>
        {typeof lead === 'string' ? lead && <MathText text={lead} /> : lead}{' '}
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
        {typeof lead === 'string' && lead && !HEB.test(lead) && !hebText ? <bdi dir="ltr">{body}</bdi> : body}
        {tail}
      </span>
    );
  };

  const readout =
    s.mode === 'cover' ? (
      <>
        {(s.preset === 'rationals' || s.preset === 'interval') && ro('N', '', `N = ${s.N}`, s.N)}
        {(s.preset === 'cantor' || s.preset === 'middle-half') && ro('n', '', `n = ${s.n}`, s.n)}
        {(s.preset === 'cantor' || s.preset === 'middle-half') && ro('pieces', 'מספר הקטעים:', String(d.pieces), d.pieces)}
        {ro('eps', '', `ε = ${epsText(s.eps)}`, s.eps)}
        {ro('total', 'סכום האורכים:', d.totalText, d.total)}
        {s.preset === 'interval' && ro('uncovered', 'החלק שלא מכוסה:', valText(d.uncovered), d.uncovered)}
        {ro('under', '', d.underText, d.under ? 1 : 0, { 'data-under': String(d.under) })}
      </>
    ) : (
      <>
        {ro('eps', '', `ε = ${epsText(s.eps)}`, s.eps)}
        {s.preset === 'cantor-ind' && ro('n', '', `n = ${s.n}`, s.n)}
        {s.preset === 'riemann' && ro('Q', ltr('q ≤ 1/ε') + ':', `Q = ${d.Q}`, d.Q)}
        {ro('d-eps-count', <><M>D<sub>ε</sub></M>:</>, d.countText, d.count)}
        {s.preset === 'xchi' && ro('d-eps-length', 'אורך הקטע:', valText(d.uncovered), d.uncovered)}
      </>
    );

  const offered = (props.presets ?? []).filter((id) => (s.mode === 'cover' ? isCover(id) : isOsc(id)));
  const chipLabel = (id: string): ComponentChildren =>
    id === 'xchi' ? (
      <>
        x·χ<sub>ℚ</sub>
      </>
    ) : id === 'cantor-ind' ? (
      <>
        1<sub>C′</sub>
      </>
    ) : (
      labelOf(id)
    );
  const labelOf = (id: string) => (isCover(id) ? COVER_LABEL[id] : isOsc(id) ? OSC_PRESETS[id].label : id);
  const showEps = !(s.mode === 'oscillation' && s.preset === 'cantor-ind');
  const showN = s.mode === 'cover' && (s.preset === 'rationals' || s.preset === 'interval');
  const showStage = (s.mode === 'cover' && (s.preset === 'cantor' || s.preset === 'middle-half')) || (s.mode === 'oscillation' && s.preset === 'cantor-ind');

  return (
    <SimShell
      fig={props.id}
      label={`איור חי: ${
        s.mode === 'cover'
          ? `כיסוי של ${COVER_LABEL[s.preset as CoverId]} בקטעים פתוחים, סכום האורכים ${d.totalText}, ${d.underText}`
          : `הסט ${ltr('D_ε')} של ${OSC_PRESETS[s.preset as OscId].label}: ${d.countText}`
      }. במקלדת: חצים מזיזים את המחוון הראשי.`}
      canvasRef={canvasRef}
      aspect={narrow ? 0.95 : 1.25}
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
            <div class="group" role="group" aria-label="הקבוצה">
              {offered.map((id) => {
                const on = s.preset === id;
                return <Toggle key={id} label={<bdi dir="ltr">{chipLabel(id)}</bdi>} on={on} onChange={() => !on && userSet(applyStep(s, { preset: id }))} />;
              })}
            </div>
          )}
          {showN && (
            <WideSlider
              label={s.preset === 'rationals' ? 'N: כמה רציונליים מכוסים' : 'N: כמה קטעים'}
              value={posOfN(s.N)}
              min={0}
              max={posOfN(N_MAX)}
              step={1}
              format={(v) => String(v === posOfN(s.N) ? s.N : nOfPos(v))}
              onChange={(v) => userSet(norm({ ...s, N: nOfPos(v) }))}
            />
          )}
          {showStage && (
            <WideSlider
              label="n: השלב"
              value={s.n}
              min={0}
              max={STAGE_MAX}
              step={1}
              format={(v) => String(v)}
              onChange={(v) => userSet(norm({ ...s, n: v }))}
            />
          )}
          {showEps && (
            <WideSlider
              label={s.mode === 'cover' ? 'ε: התקציב לסכום האורכים' : 'ε: הסף של התנודה'}
              value={posOfEps(s.eps)}
              min={0}
              max={EPS_POS_MAX}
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
  'cantor-under-eps': `על קבוצת קנטור עם ${ltr('ε = 0.1')}: הגדילו את ${ltr('n')} עד שסכום האורכים ${ltr('(2/3)^n')} קטן מ-${ltr('ε')}.`,
  'count-d-eps': `על פונקציית רימן: הזיזו את ${ltr('ε')} עד שעל הציר התחתון יהיו בדיוק 11 נקודות כתומות.`,
};
