/**
 * IntegralTest: chapter 3's figure of the integral test for series (lesson 3.3). Main panel: the graph of f (ink) over the first
 * columns, the area under it lightly shaded (green, hatched "/"), and the two families of rectangles of 3.4.6 (a):
 *   above  [k, k + 1] x [0, f(k)], k = n0 ... N   warm (ε), OUTLINED: they lie above the graph, their total is S_N, so S_N >= ∫ from n0 to N+1.
 *   below  [k - 1, k] x [0, f(k)], k = n0+1 ... N cool (δ), FILLED: they lie under the graph, their total is S_N - f(n0) <= ∫ from n0 to N.
 * When N > 40 only the first 40 columns are drawn, a "…" stands at the right edge with the number of columns left out, and the
 * read-outs carry on. Mode `tail` (convergent presets): the window moves to the right of N; the columns k >= N + 1 are drawn
 * (above: [k, k + 1], below: [k - 1, k]) and the two areas ∫ from N to ∞ (cool, hatched "\") and ∫ from N+1 to ∞ (green, hatched
 * "/") side by side, so the two bounds of 3.4.7, 1/(N+1) < R_N < 1/N for 1/x², are seen together. For `abssin` the boxes are flat
 * (f(n) = 0) while the area under the graph grows: the note says f is not decreasing and the test does not apply.
 * Small second panel (`showD`): d_k = S_k - ∫ from n0 to k, for k = n0 ... N, filled points (decreasing; N > 40: the horizontal axis
 * is logarithmic and the points are log-spaced samples); for `harmonic` only, the green line γ "γ, קבוע אוילר (למה 3.7.4 באינפי 1)".
 * No other limit line is ever drawn, and no value of a convergent series is displayed (src/math/integraltest.ts).
 *
 * Use:   <Spread figure={IntegralTest} figureProps={{ preset: 'p2', N: 5, boxes: 'both', tasks: ['stairs', 'tail-1000'] }}>
 *        <Step fig="fig-3-4b" set={{ N: 1000, mode: 'tail' }}>
 *
 * PROPS (all optional except `preset`; `id` is added by the Spread)
 *   preset   'p2' | 'harmonic' | 'p32' | 'nlog2' | 'nlogn' | 'abssin' (default 'p2').
 *   presets  the chips offered (none or one: no chips).
 *   N        1 ... 10⁶, integer, default 5 (a preset with n0 = 2 shows max(N, 2)). The slider is logarithmic; ← → on the canvas
 *            move N by 1 below 100, by 10 below 1000, by 100 below 10⁴ and so on (Shift ×10).
 *   mode     'sandwich' | 'tail', default 'sandwich'. 'tail' applies to convergent presets only (others draw the sandwich).
 *   boxes    'above' | 'below' | 'both', default 'both'.
 *   showD    the d_k panel. Default false.
 *   tasks    task ids below.
 * STEP KEYS  preset, N, mode, boxes, showD. A step never ticks a task.
 * CONTROLS   slider N (dir="ltr", logarithmic), chips for the preset (if `presets` has several), the mode, the boxes and "הפרש d";
 *   reset ↺ "איפוס". Read-outs carry data-readout = "N" | "S" | "lower" | "upper" | "tail" | "d" | "note"; the number is in
 *   [data-value] with its double in [data-num] (for "tail": the text in [data-value], the upper bound in [data-num], the lower in
 *   [data-lo]; for "note": text only). Formats: N "N = 1000"; S "S_N = 1.64393"; lower "∫₁^{N+1} f = 1.64..."; upper
 *   "f(n₀) + ∫₁^N f = ..."; tail "1/1001 < R_N < 1/1000" (p2), "2/√1001 < R_N < 2/√1000" (p32), "1/ln 1001 < R_N < 1/ln 1000"
 *   (nlog2); d "d_N = 0.5777..." (only with showD).
 * TASKS (ticked only by the learner's own action, never by a text step nor in the exact state the last step produced)
 *   stairs       the learner moved N to three different values.
 *   tail-1000    preset p2, the learner set N = 1000: the tail read-out is "1/1001 < R_N < 1/1000".
 *   euler        preset harmonic, showD on, the learner set N >= 100 (d_N − γ < 0.005; the least such N is 100).
 *   no-monotone  preset abssin, the learner moved N to >= 10.
 * Nothing moves by itself, so there is no animation for motionAllowed() to gate; the canvas loop honours it.
 */

import { useEffect, useRef, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import { EULER_GAMMA, N_MAX, SERIES_IDS, SERIES_PRESETS, gapD, integral, partialSum, sandwich, type SeriesId } from '~/math/integraltest';
import { markTask } from '~/progress/store';
import { subscribeSteps, type StepState } from '~/ui/steps';
import { useFigureCanvas, type FrameInfo, type View } from './core/canvas';
import { withAlpha } from './core/ink';
import { drawAxes, drawCurve, insetBox, makePlot, niceTicks, type Plot } from './core/plot';
import { decimal, hatch, ltr, useNarrow } from './core/riemann-draw';
import { M, MathText } from './core/MathText';
import SimShell, { Toggle, WideSlider, type TaskDef } from './core/SimShell';
import { dot, label } from './techniques-draw';

type Mode = 'sandwich' | 'tail';
type Boxes = 'above' | 'below' | 'both';

const COLS = 40;
const SLIDER_MAX = 600; // N = 10^(pos / 100)
const BOXES: Boxes[] = ['above', 'below', 'both'];
const BOX_LABEL: Record<Boxes, string> = { above: 'מלבנים מעל הגרף', below: 'מלבנים מתחת לגרף', both: 'שניהם' };
const SUB = '₀₁₂₃₄₅₆₇₈₉';
const sub = (n: number) => String(n).replace(/\d/g, (d) => SUB[Number(d)]);

/** label() of techniques-draw drawn right-to-left: Hebrew text (with numbers and parentheses) in its own reading order */
function rtlLabel(
  ctx: CanvasRenderingContext2D,
  c: { fontUi: string; ink: string },
  text: string,
  x: number,
  y: number,
  opts: { align?: CanvasTextAlign; base?: CanvasTextBaseline; color?: string; size?: number } = {},
) {
  ctx.save();
  ctx.font = `600 ${opts.size ?? 12}px ${c.fontUi}`;
  ctx.direction = 'rtl';
  ctx.textAlign = opts.align ?? 'left';
  ctx.textBaseline = opts.base ?? 'bottom';
  ctx.fillStyle = opts.color ?? c.ink;
  ctx.fillText(text, x, y);
  ctx.restore();
}

const clampN = (n: number) => Math.max(1, Math.min(N_MAX, Math.round(n)));
const isPreset = (v: unknown): v is SeriesId => typeof v === 'string' && (SERIES_IDS as string[]).includes(v);

interface State {
  preset: SeriesId;
  N: number;
  mode: Mode;
  boxes: Boxes;
  showD: boolean;
}

export interface IntegralTestProps {
  id: string;
  preset?: SeriesId;
  presets?: SeriesId[];
  N?: number;
  mode?: Mode;
  boxes?: Boxes;
  showD?: boolean;
  tasks?: string[];
}

const fresh = (p: IntegralTestProps): State => ({
  preset: isPreset(p.preset) ? p.preset : 'p2',
  N: clampN(typeof p.N === 'number' ? p.N : 5),
  mode: p.mode === 'tail' ? 'tail' : 'sandwich',
  boxes: p.boxes && BOXES.includes(p.boxes) ? p.boxes : 'both',
  showD: p.showD ?? false,
});

function applyStep(prev: State, st: StepState): State {
  const next = { ...prev };
  if (isPreset(st.preset)) next.preset = st.preset;
  if (typeof st.N === 'number') next.N = clampN(st.N);
  if (st.mode === 'sandwich' || st.mode === 'tail') next.mode = st.mode;
  if (typeof st.boxes === 'string' && BOXES.includes(st.boxes as Boxes)) next.boxes = st.boxes as Boxes;
  if (typeof st.showD === 'boolean') next.showD = st.showD;
  return next;
}

const keyOf = (s: State) => `${s.preset}|${s.N}|${s.mode}|${s.boxes}|${s.showD}`;
/** the N of the figure: at least the preset's first index */
const effN = (s: State) => Math.max(s.N, SERIES_PRESETS[s.preset].n0);
const sliderPos = (N: number) => Math.round(100 * Math.log10(N));
const arrowStep = (N: number) => 10 ** Math.max(0, Math.floor(Math.log10(N)) - 1);

/** the visible window of the main panel */
function windowOf(s: State) {
  const p = SERIES_PRESETS[s.preset];
  const N = effN(s);
  if (s.mode === 'tail' && p.converges) {
    const lo = Math.max(p.n0, N - 2);
    return { x0: lo - 0.3, x1: N + 13.4, cols: 0, truncated: 0, tail: true as const };
  }
  const total = N - p.n0 + 1;
  const cols = Math.min(total, COLS);
  return { x0: p.n0 - 0.3, x1: p.n0 + cols + (total > COLS ? 3 : 0.4), cols, truncated: Math.max(0, total - COLS), tail: false as const };
}

function geometry(view: View, showD: boolean): { main: Plot['box']; small: Plot['box'] | null } {
  const narrow = view.w < 420;
  const l = narrow ? 40 : 48;
  const topPad = 22;
  const bottom = 24;
  const gap = 44;
  const avail = view.h - topPad - bottom - (showD ? gap : 0);
  const hMain = showD ? avail * 0.6 : avail;
  const mainBox = insetBox({ x: 0, y: topPad, w: view.w, h: hMain }, { l, r: 14, t: 0, b: 0 });
  const smallBox = showD ? insetBox({ x: 0, y: topPad + hMain + gap, w: view.w, h: avail - hMain }, { l, r: 14, t: 0, b: 0 }) : null;
  return { main: mainBox, small: smallBox };
}

/** the k at which d_k is plotted: all of n0 ... N when N <= 40, else log-spaced integers */
function dIndices(n0: number, N: number): number[] {
  if (N - n0 + 1 <= COLS) return Array.from({ length: N - n0 + 1 }, (_, i) => n0 + i);
  const set = new Set<number>();
  for (let i = 0; i <= 150; i++) set.add(Math.round(n0 * (N / n0) ** (i / 150)));
  set.add(N);
  return [...set].sort((a, b) => a - b);
}

export default function IntegralTest(props: IntegralTestProps) {
  const [s, setS] = useState<State>(() => fresh(props));
  const [live, setLive] = useState('');
  const stepKey = useRef<string | null>(null);
  const narrow = useNarrow();
  /** the slider position last chosen by the learner, kept while it still rounds to N (so the thumb does not jump) */
  const lastPos = useRef<number | null>(null);
  /** the N the learner set (null after a step or a preset change) and the distinct values the learner has set */
  const learnerN = useRef<number | null>(null);
  const learnerNs = useRef<Set<number>>(new Set());
  const has = (t: string) => props.tasks?.includes(t) ?? false;

  const p = SERIES_PRESETS[s.preset];
  const N = effN(s);
  const sw = p.decreasing ? sandwich(s.preset, N) : null;
  const S = partialSum(s.preset, N);
  const lower = integral(s.preset, p.n0, N + 1);
  const upper = p.f(p.n0) + integral(s.preset, p.n0, N);
  const d = gapD(s.preset, N);
  const tailText = p.tailText ? p.tailText(N) : null;
  const tailNums: [number, number] | null = p.Finf !== undefined ? [p.Finf - p.F(N + 1), p.Finf - p.F(N)] : null;
  const tasks: TaskDef[] = (props.tasks ?? []).map((id) => ({ id, label: <MathText text={TASK_LABEL[id] ?? id} /> }));
  const presets = props.presets && props.presets.length > 1 ? props.presets.filter(isPreset) : [];

  /** the learner's own change: the only path that can tick a task (see the header). */
  const userSet = (next: State) => {
    setS(next);
    if (keyOf(next) === stepKey.current) return;
    if (next.preset !== s.preset) learnerN.current = null;
    if (next.N !== s.N) {
      learnerN.current = next.N;
      learnerNs.current.add(next.N);
    }
    const n = effN(next);
    const mine = learnerN.current !== null && learnerN.current === next.N;
    if (has('stairs') && learnerNs.current.size >= 3) markTask(`${props.id}:stairs`);
    if (has('tail-1000') && next.preset === 'p2' && next.N === 1000 && mine) markTask(`${props.id}:tail-1000`);
    if (has('euler') && next.preset === 'harmonic' && next.showD && n >= 100 && mine) markTask(`${props.id}:euler`);
    if (has('no-monotone') && next.preset === 'abssin' && n >= 10 && mine) markTask(`${props.id}:no-monotone`);
  };

  useEffect(
    () =>
      subscribeSteps(props.id, (st) => {
        setS((prev) => {
          const next = applyStep(prev, st);
          stepKey.current = keyOf(next);
          if (next.N !== prev.N || next.preset !== prev.preset) learnerN.current = null;
          lastPos.current = null;
          return next;
        });
      }),
    [props.id],
  );

  useEffect(() => {
    const id = setTimeout(() => {
      setLive(`${ltr(`N = ${N}`)}: ${ltr(`S_N = ${decimal(S, 6)}`)}, ${ltr(`∫ = ${decimal(lower, 6)}`)}${s.showD ? `, ${ltr(`d_N = ${decimal(d, 6)}`)}` : ''}.`);
    }, 300);
    return () => clearTimeout(id);
  }, [s]);

  const draw = ({ ctx, view, palette: c }: FrameInfo) => {
    const geo = geometry(view, s.showD);
    const w = windowOf(s);
    const grid = { ...c, rule: withAlpha(c.ink3, 0.18) };

    // ----- main panel
    const yRef = p.decreasing ? p.f(w.tail ? Math.max(p.n0, w.x0 + 0.3) : p.n0) : 1;
    const yTop = Math.max(yRef, 1e-300) * (w.tail ? 1.2 : 1.35);
    const xTicks = niceTicks(w.x0, w.x1, narrow ? 4 : 6).filter((t) => Number.isInteger(t));
    const main = makePlot(geo.main, { min: w.x0, max: w.x1, ticks: xTicks, format: (v) => String(v) }, { min: 0, max: yTop, ticks: niceTicks(0, yTop, 3) });
    drawAxes(ctx, main, grid);
    const { box, px, py } = main;
    ctx.save();
    ctx.beginPath();
    ctx.rect(box.x, box.y - 2, box.w, box.h + 4);
    ctx.clip();

    const fx = (x: number) => p.f(x);
    const area = (a: number, b: number) => () => {
      const m = Math.max(2, Math.ceil((b - a) * 12));
      ctx.moveTo(px(a), py(0));
      for (let i = 0; i <= m; i++) {
        const x = a + ((b - a) * i) / m;
        ctx.lineTo(px(x), py(fx(x)));
      }
      ctx.lineTo(px(b), py(0));
      ctx.closePath();
    };
    const showAbove = s.boxes !== 'below';
    const showBelow = s.boxes !== 'above';

    if (!w.tail) {
      const a = p.n0;
      const b = p.n0 + w.cols;
      ctx.beginPath();
      area(a, b)();
      ctx.fillStyle = withAlpha(c.limit, 0.14);
      ctx.fill();
      hatch(ctx, area(a, b), box, withAlpha(c.limit, 0.55), 1, 6, 1);
      // below: [k - 1, k] x [0, f(k)], k = n0 + 1 ... (as many as are visible)
      if (showBelow) {
        ctx.fillStyle = withAlpha(c.delta, 0.4);
        ctx.strokeStyle = c.delta;
        ctx.lineWidth = 1.2;
        const last = Math.min(N, p.n0 + w.cols);
        for (let k = p.n0 + 1; k <= last; k++) {
          ctx.fillRect(px(k - 1), py(fx(k)), px(k) - px(k - 1), py(0) - py(fx(k)));
          ctx.strokeRect(px(k - 1), py(fx(k)), px(k) - px(k - 1), py(0) - py(fx(k)));
        }
      }
      // above: [k, k + 1] x [0, f(k)], k = n0 ... n0 + cols - 1
      if (showAbove) {
        ctx.strokeStyle = c.eps;
        ctx.lineWidth = 1.8;
        for (let k = p.n0; k < p.n0 + w.cols; k++) ctx.strokeRect(px(k), py(fx(k)), px(k + 1) - px(k), py(0) - py(fx(k)));
      }
    } else {
      const b = w.x1;
      // ∫ from N to ∞ (cool, "\") and ∫ from N + 1 to ∞ (green, "/"), both over the visible part
      ctx.beginPath();
      area(N, b)();
      ctx.fillStyle = withAlpha(c.delta, 0.16);
      ctx.fill();
      hatch(ctx, area(N, b), box, withAlpha(c.delta, 0.7), -1, 6, 1);
      ctx.beginPath();
      area(N + 1, b)();
      ctx.fillStyle = withAlpha(c.limit, 0.14);
      ctx.fill();
      hatch(ctx, area(N + 1, b), box, withAlpha(c.limit, 0.7), 1, 6, 1);
      const lastK = Math.floor(b);
      if (showBelow) {
        ctx.fillStyle = withAlpha(c.delta, 0.4);
        ctx.strokeStyle = c.delta;
        ctx.lineWidth = 1.2;
        for (let k = N + 1; k <= lastK; k++) {
          ctx.fillRect(px(k - 1), py(fx(k)), px(k) - px(k - 1), py(0) - py(fx(k)));
          ctx.strokeRect(px(k - 1), py(fx(k)), px(k) - px(k - 1), py(0) - py(fx(k)));
        }
      }
      if (showAbove) {
        ctx.strokeStyle = c.eps;
        ctx.lineWidth = 1.8;
        for (let k = N + 1; k < lastK; k++) ctx.strokeRect(px(k), py(fx(k)), px(k + 1) - px(k), py(0) - py(fx(k)));
      }
      // the cut at N and at N + 1
      ctx.setLineDash([4, 3]);
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = c.ink2;
      for (const x of [N, N + 1]) {
        ctx.beginPath();
        ctx.moveTo(px(x), box.y);
        ctx.lineTo(px(x), box.y + box.h);
        ctx.stroke();
      }
      ctx.setLineDash([]);
    }
    ctx.restore();

    // 20 samples per unit from x0 = (integer − 0.3): every integer is a sample, so the graph starts at (n₀, f(n₀)) and
    // |sin πx| touches 0 at each integer, where its points are drawn
    const base = Math.round((w.x1 - w.x0) * 20);
    const samples = base * Math.max(1, Math.ceil(60 / base));
    drawCurve(ctx, main, (x) => (x >= (w.tail ? w.x0 : p.n0) - 1e-9 ? fx(Math.abs(x - Math.round(x)) < 1e-9 ? Math.round(x) : x) : NaN), { color: c.curve, width: 2.6, samples });
    // the points (k, f(k)) on the graph (filled)
    ctx.save();
    ctx.fillStyle = c.curve;
    const k0 = w.tail ? Math.max(p.n0, Math.ceil(w.x0)) : p.n0;
    const k1 = w.tail ? Math.floor(w.x1) : p.n0 + w.cols;
    for (let k = k0; k <= k1; k++) {
      ctx.beginPath();
      ctx.arc(px(k), py(fx(k)), 2.6, 0, 2 * Math.PI);
      ctx.fill();
    }
    ctx.restore();
    label(ctx, c, `y = ${p.label}`, box.x, box.y - 6);
    label(ctx, c, 'x', box.x + box.w, box.y + box.h - 4, { align: 'right' });
    // the top right corner lies under the reset and full-screen buttons: these notes stand below them
    if (w.truncated > 0) {
      label(ctx, c, '…', px(p.n0 + w.cols) + 3, py(0) - 4, { size: 22 });
      rtlLabel(ctx, c, `עוד ${w.truncated} עמודות`, box.x + box.w - 4, box.y + 40, { align: 'right', size: 11 });
    }
    if (w.tail) label(ctx, c, '→ ∞', box.x + box.w, box.y + 40, { align: 'right', base: 'top', size: 12 });

    // ----- small panel: d_k
    if (geo.small) {
      const ks = dIndices(p.n0, N);
      const ds = ks.map((k) => gapD(s.preset, k));
      const lo0 = Math.min(...ds, s.preset === 'harmonic' ? EULER_GAMMA : Infinity);
      const hi0 = Math.max(...ds, s.preset === 'harmonic' ? EULER_GAMMA : -Infinity);
      const span = hi0 - lo0 || Math.max(0.2, Math.abs(hi0) * 0.2);
      // room under the lowest point for the axis name at the bottom right (and for γ under the points)
      const yLo = lo0 - span * 0.3;
      const yHi = hi0 + span * 0.12;
      const log = N - p.n0 + 1 > COLS;
      const sx = log
        ? { min: p.n0, max: N, scale: 'log' as const }
        : { min: p.n0 - 0.5, max: Math.max(N, p.n0 + 1) + 0.5, ticks: niceTicks(p.n0, Math.max(N, p.n0 + 1), 6).filter((t) => Number.isInteger(t)), format: (v: number) => String(v) };
      const digits = hi0 - lo0 > 5 ? 0 : 2;
      const small = makePlot(geo.small, sx, { min: yLo, max: yHi, ticks: niceTicks(yLo, yHi, 3), format: (v) => decimal(v, digits) });
      drawAxes(ctx, small, grid);
      ctx.save();
      ctx.beginPath();
      ctx.rect(small.box.x, small.box.y - 2, small.box.w, small.box.h + 4);
      ctx.clip();
      if (s.preset === 'harmonic') {
        ctx.strokeStyle = c.limit;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(small.box.x, small.py(EULER_GAMMA));
        ctx.lineTo(small.box.x + small.box.w, small.py(EULER_GAMMA));
        ctx.stroke();
      }
      ctx.fillStyle = c.curve;
      for (let i = 0; i < ks.length; i++) {
        ctx.beginPath();
        ctx.arc(small.px(ks[i]), small.py(ds[i]), ks.length > 60 ? 2 : 3, 0, 2 * Math.PI);
        ctx.fill();
      }
      ctx.restore();
      dot(ctx, small.px(N), small.py(d), 5, c.accent, c.paper, true);
      label(ctx, c, 'y = d_k', small.box.x, small.box.y - 6);
      label(ctx, c, log ? 'k (סקאלה לוגריתמית)' : 'k', small.box.x + small.box.w, small.box.y + small.box.h - 4, { align: 'right' });
      if (s.preset === 'harmonic') {
        rtlLabel(ctx, c, 'γ, קבוע אוילר (למה 3.7.4 באינפי 1)', small.box.x + 6, small.py(EULER_GAMMA) + 4, { color: c.limit, size: 11, base: 'top' });
      }
    }
  };

  const { canvasRef, invalidate } = useFigureCanvas(draw, { worldWidth: 1.2, worldHeight: 1, animate: false });
  useEffect(invalidate, [s]);

  const onKeyDown = (e: KeyboardEvent) => {
    const step = arrowStep(N) * (e.shiftKey ? 10 : 1);
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      e.preventDefault();
      lastPos.current = null;
      userSet({ ...s, N: clampN(N + step) });
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      e.preventDefault();
      lastPos.current = null;
      userSet({ ...s, N: clampN(N - step) });
    }
  };

  const reading = (name: string, lead: string, tex: string, v: number, places: number) => (
    <span data-readout={name}>
      {lead}{' '}
      <b class="q">
        <M>
          {tex}
          <span data-value data-num={String(v)}>
            {decimal(v, places)}
          </span>
        </M>
      </b>
    </span>
  );

  const posNow = lastPos.current !== null && clampN(10 ** (lastPos.current / 100)) === N ? lastPos.current : sliderPos(N);
  const tailView = s.mode === 'tail' && p.converges;
  const divergent = !p.converges;

  return (
    <SimShell
      fig={props.id}
      label={`איור חי: מבחן האינטגרל לטור של ${p.label}. הגרף של הפונקציה בשחור${
        s.boxes !== 'below' ? ', מלבנים מעל הגרף בקווי מתאר כתומים' : ''
      }${s.boxes !== 'above' ? ', מלבנים מתחת לגרף בכחול מלא' : ''}, והשטח שמתחת לגרף מקווקו בירוק. N = ${N}, הסכום החלקי S_N = ${decimal(S, 6)}, האינטגרל מ-${p.n0} עד N+1 הוא ${decimal(lower, 6)}.${
        p.decreasing ? '' : ' הפונקציה אינה יורדת: ערכיה בשלמים הם 0 והשטח גדל.'
      } במקלדת: חצים משנים את N.`}
      canvasRef={canvasRef}
      aspect={narrow ? (s.showD ? 0.8 : 1.0) : s.showD ? 1.0 : 1.3}
      live={live}
      tasks={tasks}
      cursor="ew-resize"
      onKeyDown={onKeyDown}
      onReset={() => {
        setS(fresh(props));
        lastPos.current = null;
        learnerN.current = null;
        learnerNs.current = new Set();
        setLive('האיור אופס.');
      }}
      readout={
        <>
          <span data-readout="N">
            מספר האיברים{' '}
            <b class="q">
              <M>
                {'N = '}
                <span data-value data-num={String(N)}>
                  {N}
                </span>
              </M>
            </b>
          </span>
          {reading('S', 'הסכום החלקי', 'S_N = ', S, 6)}
          {reading('lower', 'האינטגרל עד N+1', `∫${sub(p.n0)}^{N+1} f = `, lower, 6)}
          {sw && reading('upper', 'החסם העליון', `f(n₀) + ∫${sub(p.n0)}^{N} f = `, upper, 6)}
          {tailText && tailNums && (
            <span data-readout="tail">
              חסמי הזנב{' '}
              <b class="q">
                <M>
                  <span data-value data-num={String(tailNums[1])} data-lo={String(tailNums[0])}>
                    {tailText}
                  </span>
                </M>
              </b>
            </span>
          )}
          {s.showD && p.decreasing && reading('d', 'ההפרש', 'd_N = ', d, 6)}
          {!p.decreasing && (
            <span data-readout="note">f אינה יורדת: ההשוואה של מבחן האינטגרל אינה חלה. כל הערכים בשלמים הם 0, ולכן S_N = 0, אבל השטח מתחת לגרף גדל ללא חסם.</span>
          )}
          {divergent && p.decreasing && (
            <span data-readout="note">
              הטור מתבדר: S_N ≥ <M>{`∫${sub(p.n0)}^{N+1} f = ${decimal(lower, 3)}`}</M>, והאינטגרל גדל ללא חסם כש-N גדל.
            </span>
          )}
          <span data-readout="legend" style={{ display: 'inline-flex', flexWrap: 'wrap', gap: '4px 14px', alignItems: 'center' }}>
            {s.boxes !== 'below' && <Swatch kind="above">מלבנים מעל הגרף</Swatch>}
            {s.boxes !== 'above' && <Swatch kind="below">מלבנים מתחת לגרף</Swatch>}
            <Swatch kind="area">השטח מתחת לגרף</Swatch>
            {tailView && <Swatch kind="cool">
              <M>{`∫_N^∞ f`}</M>
            </Swatch>}
          </span>
        </>
      }
      controls={
        <>
          <WideSlider
            label="N: כמה איברים בסכום (סקאלה לוגריתמית)"
            value={posNow}
            min={0}
            max={SLIDER_MAX}
            step={1}
            format={() => String(N)}
            onChange={(v) => {
              lastPos.current = v;
              userSet({ ...s, N: clampN(10 ** (v / 100)) });
            }}
          />
          {presets.length > 0 && (
            <div class="group" role="group" aria-label="הפונקציה">
              {presets.map((id) => (
                <Toggle key={id} label={<M>{SERIES_PRESETS[id].label}</M>} on={s.preset === id} onChange={() => userSet({ ...s, preset: id })} />
              ))}
            </div>
          )}
          <div class="group" role="group" aria-label="המלבנים">
            {BOXES.map((b) => (
              <Toggle key={b} label={BOX_LABEL[b]} on={s.boxes === b} onChange={() => userSet({ ...s, boxes: b })} />
            ))}
          </div>
          <div class="group">
            {p.converges && <Toggle label="הזנב R_N" on={s.mode === 'tail'} onChange={(v) => userSet({ ...s, mode: v ? 'tail' : 'sandwich' })} />}
            <Toggle label="ההפרש d" on={s.showD} onChange={(v) => userSet({ ...s, showD: v })} />
          </div>
        </>
      }
    />
  );
}

/** a legend chip: the mark as the figure draws it */
function Swatch(p: { kind: 'above' | 'below' | 'area' | 'cool'; children: ComponentChildren }) {
  const base = { display: 'inline-block', width: '22px', height: '12px', verticalAlign: '-1px', marginInlineEnd: '6px', boxSizing: 'border-box' as const };
  const style =
    p.kind === 'above'
      ? { ...base, border: '2px solid var(--eps)' }
      : p.kind === 'below'
        ? { ...base, border: '1.5px solid var(--delta)', background: 'var(--delta-band)' }
        : p.kind === 'area'
          ? { ...base, background: 'repeating-linear-gradient(135deg, var(--limit) 0 1px, transparent 1px 5px)' }
          : { ...base, background: 'repeating-linear-gradient(45deg, var(--delta) 0 1px, transparent 1px 5px)' };
  return (
    <span>
      <span style={style} aria-hidden="true" />
      {p.children}
    </span>
  );
}

const TASK_LABEL: Record<string, string> = {
  stairs: `הזיזו את ${ltr('N')} לשלושה ערכים שונים, וראו את המלבנים מעל הגרף ואת המלבנים מתחתיו.`,
  'tail-1000': `בטור של ${ltr('1/x²')} קבעו ${ltr('N = 1000')} וקראו את חסמי הזנב.`,
  euler: `בטור ההרמוני הדליקו את ההפרש ${ltr('d')} והעלו את ${ltr('N')} עד ${ltr('100')} לפחות.`,
  'no-monotone': `בטור של ${ltr('|sin πx|')} העלו את ${ltr('N')} עד ${ltr('10')} לפחות, והשוו את הסכום החלקי לשטח.`,
};
