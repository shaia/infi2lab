/**
 * Measure: lesson 2.5's figure, three modes of "measuring with the integral". The exact numbers in every read-out are
 * closed forms (src/math/measure.ts, recomputed with sympy); a sum over pieces (a polygon, a disc sum) is labelled a probe.
 *
 * Mode `area`: the graphs of f (solid ink) and g (dashed ink) and the region between them, shaded (where f ≥ g green with
 * "/" hatching, where g > f the series colour with "\" hatching). With `rects` on, a second panel shows h = |f − g| with
 * the inscribed rectangles (δ, cool, filled) and the circumscribed ones (ε, warm, outlined) of the uniform partition of
 * [a, b] into n parts; both totals are exact (inf and sup of h are taken at the ends and the break points of each piece).
 * Presets: 'x-x2' (x, x² on [0,1]; 1/6), 'sin-cos' (sin, cos on [0,π]; 2√2, crossing at π/4), 'parab' (2 − x², x² on
 * [−1,1]; 8/3).
 *
 * Mode `length`: the graph (ink) and the polygon inscribed at n equal parts (warm, with hollow vertices; vertices are
 * dropped above n = 64). Presets: 'x32' ((13√13 − 8)/27), 'cosh' (sinh 1), 'circle' (√(1−x²) on [0, 0.8]; arcsin 0.8),
 * 'xsin' (x sin(1/x), f(0) = 0: the length is infinite, the read-out says so). The polygon length is a probe.
 *
 * Mode `volume`: a side view of the solid of revolution about the x axis: the profile ±f(x) (ink), the n discs as
 * rectangles [xᵢ₋₁, xᵢ] × [−rᵢ, rᵢ] (δ, cool, filled; rᵢ = f at the mid-point) with a thin ellipse at each face; for
 * `washer` the hole too (outer radius 1, inner x²); for `horn` (y = 1/x on [1, b]) a slider b ∈ [1, 100]. The disc sum is
 * a probe (at b near 100 with n ≤ 64 it is far from the exact value: a point the figure makes). Presets: 'ball' (4π/3),
 * 'cone' (π/3), 'washer' (8π/5), 'horn' (V(b) = π(1 − 1/b), area ln b).
 *
 * Use:   <Spread figure={Measure} figureProps={{ mode: 'area', preset: 'x-x2', n: 4, target: 0.1,
 *                                                tasks: ['squeeze-area'] }}>
 *        <Step fig="fig-2-5a" set={{ mode: 'length', preset: 'xsin', n: 16 }}>
 *
 * PROPS (all optional; `id` is added by the Spread)
 *   mode     'area' | 'length' | 'volume'. Default 'area'.
 *   preset   a preset of that mode (listed above). Default: the first of the mode ('x-x2', 'x32', 'ball').
 *   presets  the presets offered as chips (none or one: no chips).
 *   n        the number of equal parts: area 1 … 64, length 1 … 256, volume 1 … 64. Default 4 (area), 4 (length), 8 (volume).
 *   rects    area: show the second panel with the rectangles. Default true.
 *   b        horn: the right end, 1 … 100. Default 10.
 *   target   area: the number ε for the task `squeeze-area`. Default 0.1.
 *   tasks    task ids below.
 * STEP KEYS  mode, preset, n, rects, b (as the props). A step never ticks a task. Setting `mode` without `preset` puts
 *   the mode's first preset; n is clamped to the mode's range.
 * CONTROLS   slider n (dir="ltr"; ← → on the canvas, Shift ×10), preset chips, in `area` a toggle for the rectangles, in
 *   `length` the button "×2" doubling n (up to 256), in `volume` with `horn` a slider b, reset ↺ "איפוס".
 *   Readouts carry data-readout; numbers in [data-value] with the double in [data-num].
 *   area:   "n", "inscribed", "circumscribed", "gap" (circumscribed − inscribed), "exact" (∫|f − g|; exact text and decimal).
 *   length: "n", "length" (ℓ(f, Pₙ), a probe), "exact" (data-num is "Infinity" for xsin, with a note), "grow" (ℓ(P₂ₙ) − ℓ(Pₙ) ≥ 0).
 *   volume: "n", "disc" (the disc sum, a probe), "exact" (data-num; horn: V(b)), "b" and "area" (horn only: b and ln b).
 * TASKS (ticked only by the learner's own action, never by a text step nor in the exact state the last step produced)
 *   squeeze-area   area: circumscribed − inscribed < target after the learner's move (n or preset).
 *   polygon-grows  length: the learner pressed "×2" at least twice and the length grew each time.
 *   horn           volume, horn: the learner set b ≥ 50.
 * The canvas loop honours motionAllowed(); nothing moves by itself.
 */

import { useEffect, useRef, useState } from 'preact/hooks';
import {
  AREA_IDS,
  AREA_PRESETS,
  LENGTH_IDS,
  LENGTH_PRESETS,
  VOLUME_IDS,
  VOLUME_PRESETS,
  areaH,
  areaTotals,
  discSum,
  hornArea,
  polygonLength,
  uniformPoints,
  type AreaPreset,
} from '~/math/measure';
import { markTask } from '~/progress/store';
import { subscribeSteps, type StepState } from '~/ui/steps';
import { useFigureCanvas, type FrameInfo, type View } from './core/canvas';
import { withAlpha } from './core/ink';
import { drawAxes, insetBox, makePlot, niceTicks, type Plot } from './core/plot';
import { decimal, hatch, useNarrow } from './core/riemann-draw';
import { M, MathText } from './core/MathText';
import { iso } from './core/iso';
import SimShell, { Toggle, WideSlider, type TaskDef } from './core/SimShell';
import { Eq } from './measure/Eq';
import { clampInt, dot, gridPalette, label, strokeCurve, zeroLines } from './measure/common';

type Mode = 'area' | 'length' | 'volume';
const MODES: Mode[] = ['area', 'length', 'volume'];
const IDS: Record<Mode, readonly string[]> = { area: AREA_IDS, length: LENGTH_IDS, volume: VOLUME_IDS };
const N_MAX: Record<Mode, number> = { area: 64, length: 256, volume: 64 };
const N_DEFAULT: Record<Mode, number> = { area: 4, length: 4, volume: 8 };
const PRESET_LABEL = (mode: Mode, id: string): string =>
  mode === 'area' ? AREA_PRESETS[id as keyof typeof AREA_PRESETS].label : mode === 'length' ? LENGTH_PRESETS[id as keyof typeof LENGTH_PRESETS].label : VOLUME_PRESETS[id as keyof typeof VOLUME_PRESETS].label;
const CHIP_TEXT: Record<string, string> = { ball: 'כדור', cone: 'חרוט', washer: 'טבעת', horn: 'קרן גבריאל' };

const isMode = (v: unknown): v is Mode => typeof v === 'string' && (MODES as string[]).includes(v);
const isPreset = (mode: Mode, v: unknown): v is string => typeof v === 'string' && IDS[mode].includes(v);

interface State {
  mode: Mode;
  preset: string;
  n: number;
  rects: boolean;
  b: number;
}

export interface MeasureProps {
  id: string;
  mode?: Mode;
  preset?: string;
  presets?: string[];
  n?: number;
  rects?: boolean;
  b?: number;
  target?: number;
  tasks?: string[];
}

const fresh = (props: MeasureProps): State => {
  const mode = isMode(props.mode) ? props.mode : 'area';
  return {
    mode,
    preset: isPreset(mode, props.preset) ? props.preset : IDS[mode][0],
    n: clampInt(typeof props.n === 'number' ? props.n : N_DEFAULT[mode], 1, N_MAX[mode]),
    rects: props.rects ?? true,
    b: clampInt(typeof props.b === 'number' ? props.b : 10, 1, 100),
  };
};

function applyStep(prev: State, st: StepState): State {
  const next = { ...prev };
  if (isMode(st.mode) && st.mode !== prev.mode) {
    next.mode = st.mode;
    next.preset = IDS[st.mode][0];
    next.n = N_DEFAULT[st.mode];
  }
  if (isPreset(next.mode, st.preset)) next.preset = st.preset;
  if (typeof st.n === 'number') next.n = st.n;
  if (typeof st.rects === 'boolean') next.rects = st.rects;
  if (typeof st.b === 'number') next.b = clampInt(st.b, 1, 100);
  next.n = clampInt(next.n, 1, N_MAX[next.mode]);
  return next;
}

const keyOf = (s: State) => `${s.mode}|${s.preset}|${s.n}|${s.rects}|${s.b}`;

const xTicks = (a: number, b: number): number[] => niceTicks(a, b, 6);

/** the plots of a mode: area has two panels when the rectangles are on */
function geometry(view: View, s: State): { main: Plot; aux: Plot | null } {
  const narrow = view.w < 420;
  const l = narrow ? 34 : 42;
  const top = 20;
  const bottom = 26;
  if (s.mode === 'area') {
    const p = AREA_PRESETS[s.preset as keyof typeof AREA_PRESETS];
    const pad = 0.05 * (p.b - p.a);
    const xAxis = (labels: boolean) => ({
      min: p.a - pad,
      max: p.b + pad,
      ticks: xTicks(p.a, p.b),
      format: (v: number) => (labels ? decimal(v, 2) : ''),
    });
    const avail = view.h - top - bottom - (s.rects ? 26 : 0);
    const hMain = s.rects ? avail * 0.55 : avail;
    const main = makePlot(insetBox({ x: 0, y: top, w: view.w, h: hMain + bottom }, { l, r: 14, t: 0, b: bottom }), xAxis(!s.rects), {
      min: p.yRange[0],
      max: p.yRange[1],
      ticks: niceTicks(p.yRange[0], p.yRange[1], 4),
      format: (v) => decimal(v, 2),
    });
    if (!s.rects) return { main, aux: null };
    let hMax = 0;
    for (const x of [p.a, p.b, ...p.breaks]) hMax = Math.max(hMax, areaH(p, x));
    const aux = makePlot(
      insetBox({ x: 0, y: top + hMain + 26, w: view.w, h: avail - hMain + bottom }, { l, r: 14, t: 0, b: bottom }),
      xAxis(true),
      { min: -0.04 * hMax, max: hMax * 1.12, ticks: niceTicks(0, hMax, 3), format: (v) => decimal(v, 2) },
    );
    return { main, aux };
  }
  const w =
    s.mode === 'length'
      ? LENGTH_PRESETS[s.preset as keyof typeof LENGTH_PRESETS].window
      : (() => {
          const v = VOLUME_PRESETS[s.preset as keyof typeof VOLUME_PRESETS];
          return s.preset === 'horn' ? ([0.7, Math.max(1.5, s.b) * 1.05, -1.3, 1.3] as [number, number, number, number]) : v.window;
        })();
  const main = makePlot(
    insetBox({ x: 0, y: top, w: view.w, h: view.h - top }, { l, r: 14, t: 0, b: bottom }),
    { min: w[0], max: w[1], ticks: xTicks(w[0], w[1]), format: (v) => decimal(v, 2) },
    { min: w[2], max: w[3], ticks: niceTicks(w[2], w[3], 4), format: (v) => decimal(v, 2) },
  );
  return { main, aux: null };
}

export default function Measure(props: MeasureProps) {
  const [s, setS] = useState<State>(() => fresh(props));
  const [live, setLive] = useState('');
  const stepKey = useRef<string | null>(null);
  const doubles = useRef(0);
  const narrow = useNarrow();
  const has = (t: string) => props.tasks?.includes(t) ?? false;
  const target = typeof props.target === 'number' ? props.target : 0.1;

  const tasks: TaskDef[] = (props.tasks ?? []).map((id) => ({
    id,
    label: <MathText text={id === 'squeeze-area' ? `${TASK_LABEL[id]} המספר הנתון: ${iso(String(props.target ?? 0.1))}.` : TASK_LABEL[id] ?? id} />,
  }));

  // ---- the numbers of the current state
  const area = s.mode === 'area' ? AREA_PRESETS[s.preset as keyof typeof AREA_PRESETS] : null;
  const len = s.mode === 'length' ? LENGTH_PRESETS[s.preset as keyof typeof LENGTH_PRESETS] : null;
  const vol = s.mode === 'volume' ? VOLUME_PRESETS[s.preset as keyof typeof VOLUME_PRESETS] : null;
  const horn = s.mode === 'volume' && s.preset === 'horn';
  const totals = area ? areaTotals(area, s.n) : null;
  const lenAt = (p: typeof len, n: number) => (p ? polygonLength(p, uniformPoints(p.a, p.b, n)) : 0);
  const L = len ? lenAt(len, s.n) : 0;
  const L2 = len ? lenAt(len, 2 * s.n) : 0;
  const bEnd = vol ? (horn ? s.b : vol.b) : 0;
  const disc = vol ? discSum(vol, s.n, bEnd) : 0;
  const volExact = vol ? vol.exact(horn ? s.b : undefined) : 0;

  /** The learner's own change: the only path that can tick a task (see the header). */
  const userSet = (next: State, how: 'move' | 'double' = 'move') => {
    setS(next);
    if (next.preset !== s.preset || next.mode !== s.mode) doubles.current = 0;
    if (keyOf(next) === stepKey.current) return;
    if (has('squeeze-area') && next.mode === 'area' && (next.n !== s.n || next.preset !== s.preset)) {
      const q = areaTotals(AREA_PRESETS[next.preset as keyof typeof AREA_PRESETS], next.n);
      if (q.circumscribed - q.inscribed < target) markTask(`${props.id}:squeeze-area`);
    }
    if (has('polygon-grows') && next.mode === 'length' && how === 'double' && next.n > s.n) {
      const p = LENGTH_PRESETS[next.preset as keyof typeof LENGTH_PRESETS];
      if (lenAt(p, next.n) > lenAt(p, s.n)) doubles.current += 1;
      if (doubles.current >= 2) markTask(`${props.id}:polygon-grows`);
    }
    if (has('horn') && next.mode === 'volume' && next.preset === 'horn' && next.b !== s.b && next.b >= 50) markTask(`${props.id}:horn`);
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

  const liveText = (): string => {
    if (area && totals) return `${area.label}, ${s.n} חלקים: סכום פנימי ${decimal(totals.inscribed)}, סכום חיצוני ${decimal(totals.circumscribed)}, השטח המדויק ${area.exactText}.`;
    if (len) return `${len.label}, ${s.n} חלקים: אורך הקו השבור ${decimal(L, 5)}${Number.isFinite(len.exact) ? `, האורך המדויק ${len.exactText}` : ', והאורך המדויק אינסופי'}.`;
    if (vol) return `${vol.label}, ${s.n} דיסקות: סכום ${decimal(disc, 4)}, הנפח המדויק ${decimal(volExact, 4)}.`;
    return '';
  };
  useEffect(() => {
    const id = setTimeout(() => setLive(liveText()), 300);
    return () => clearTimeout(id);
  }, [s]);

  // ---- drawing
  const draw = ({ ctx, view, palette: c }: FrameInfo) => {
    const { main, aux } = geometry(view, s);
    const grid = gridPalette(c);
    drawAxes(ctx, main, grid);

    if (area && totals) {
      zeroLines(ctx, main, c.ink2);
      shadeBetween(ctx, main, area, c.limit, c.curve2);
      strokeCurve(ctx, main, area.g, { color: c.curve, width: 2.4, dash: [8, 5] });
      strokeCurve(ctx, main, area.f, { color: c.curve, width: 2.8 });
      label(ctx, `f(x) = ${area.fLabel}   g(x) = ${area.gLabel}`, main.box.x, main.box.y - 6, c);
      if (aux) {
        drawAxes(ctx, aux, grid);
        for (const q of totals.parts) {
          const x0 = aux.px(q.x0);
          const x1 = aux.px(q.x1);
          // inscribed: cool, filled
          ctx.fillStyle = withAlpha(c.delta, 0.3);
          ctx.strokeStyle = c.delta;
          ctx.lineWidth = 1.2;
          ctx.fillRect(x0, aux.py(q.inf), x1 - x0, aux.py(0) - aux.py(q.inf));
          ctx.strokeRect(x0, aux.py(q.inf), x1 - x0, aux.py(0) - aux.py(q.inf));
          // circumscribed: warm, outlined
          ctx.strokeStyle = c.eps;
          ctx.lineWidth = 1.8;
          ctx.strokeRect(x0, aux.py(q.sup), x1 - x0, aux.py(0) - aux.py(q.sup));
        }
        strokeCurve(ctx, aux, (x) => areaH(area, x), { color: c.curve, width: 2.4, x0: area.a, x1: area.b });
        label(ctx, 'h(x) = |f(x) − g(x)|', aux.box.x, aux.box.y - 6, c);
      }
      return;
    }

    if (len) {
      strokeCurve(ctx, main, len.f, { color: c.curve, width: 2.6, x0: len.a, x1: len.b });
      const P = uniformPoints(len.a, len.b, s.n);
      ctx.save();
      ctx.beginPath();
      ctx.rect(main.box.x, main.box.y, main.box.w, main.box.h);
      ctx.clip();
      ctx.strokeStyle = c.eps;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      P.forEach((x, i) => (i === 0 ? ctx.moveTo(main.px(x), main.py(len.f(x))) : ctx.lineTo(main.px(x), main.py(len.f(x)))));
      ctx.stroke();
      ctx.restore();
      if (s.n <= 64) for (const x of P) dot(ctx, main.px(x), main.py(len.f(x)), 3.6, c.eps, c.paper, true);
      label(ctx, `y = ${len.label}`, main.box.x, main.box.y - 6, c);
      return;
    }

    if (vol) {
      zeroLines(ctx, main, c.ink2);
      const a = vol.a;
      const bb = bEnd;
      const dx = (bb - a) / s.n;
      for (let i = 0; i < s.n; i++) {
        const x0 = a + i * dx;
        const x1 = a + (i + 1) * dx;
        const xm = (x0 + x1) / 2;
        const R = vol.R(xm);
        const r = vol.r(xm);
        ctx.fillStyle = withAlpha(c.delta, 0.28);
        ctx.strokeStyle = c.delta;
        ctx.lineWidth = 1.1;
        const sx0 = main.px(x0);
        const wpx = main.px(x1) - sx0;
        for (const sgn of [1, -1]) {
          const yTop = main.py(sgn * R);
          const yIn = main.py(sgn * r);
          ctx.fillRect(sx0, Math.min(yTop, yIn), wpx, Math.abs(yIn - yTop));
          ctx.strokeRect(sx0, Math.min(yTop, yIn), wpx, Math.abs(yIn - yTop));
        }
        // the face of the disc: a thin ellipse
        const ry = Math.abs(main.py(0) - main.py(R));
        const rx = Math.max(1.5, Math.min(7, 0.18 * Math.abs(wpx)));
        if (ry > 1) {
          ctx.beginPath();
          ctx.ellipse(sx0, main.py(0), rx, ry, 0, 0, 2 * Math.PI);
          ctx.stroke();
        }
      }
      const end = bb;
      for (const sgn of [1, -1]) strokeCurve(ctx, main, (x) => sgn * vol.R(x), { color: c.curve, width: 2.6, x0: a, x1: end });
      if (s.preset === 'washer')
        for (const sgn of [1, -1]) strokeCurve(ctx, main, (x) => sgn * vol.r(x), { color: c.curve, width: 2.2, dash: [8, 5], x0: a, x1: end });
      label(ctx, horn ? `y = ±1/x,  1 ≤ x ≤ ${s.b}` : `y = ±${vol.label}`, main.box.x, main.box.y - 6, c);
    }
  };

  const { canvasRef, invalidate } = useFigureCanvas(draw, { worldWidth: 1.3, worldHeight: 1, animate: false });
  useEffect(invalidate, [s]);

  const onKeyDown = (e: KeyboardEvent) => {
    const step = e.shiftKey ? 10 : 1;
    const nMax = N_MAX[s.mode];
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      e.preventDefault();
      userSet({ ...s, n: clampInt(s.n + step, 1, nMax) });
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      e.preventDefault();
      userSet({ ...s, n: clampInt(s.n - step, 1, nMax) });
    }
  };

  const volRatio = vol ? (vol.window[1] - vol.window[0]) / (vol.window[3] - vol.window[2]) : 1.3;
  const aspect = s.mode === 'volume' ? (narrow ? Math.max(1, Math.min(1.6, volRatio)) : Math.min(2.2, Math.max(1.2, volRatio))) : s.mode === 'area' && s.rects ? (narrow ? 0.9 : 1.1) : narrow ? 1.1 : 1.4;
  const offered = (props.presets ?? []).filter((id) => isPreset(s.mode, id));
  const chipLabel = (id: string) => (s.mode === 'volume' ? (CHIP_TEXT[id] ?? id) : <M>{PRESET_LABEL(s.mode, id)}</M>);
  const nLabel = s.mode === 'volume' ? 'n: מספר הדיסקות' : 'n: מספר החלקים בחלוקה האחידה';

  const num = (v: number) => (Number.isFinite(v) ? String(v) : 'Infinity');
  const exactNote =
    len && !Number.isFinite(len.exact)
      ? 'אורך הגרף אינסופי: כשמעדנים את החלוקה, אורכי הקווים השבורים אינם חסומים (הם גדלים לאט, כמו הטור ההרמוני).'
      : '';

  return (
    <SimShell
      fig={props.id}
      label={`איור חי: ${s.mode === 'area' ? 'השטח בין שני גרפים, עם מלבנים פנימיים וחיצוניים' : s.mode === 'length' ? 'אורך גרף כגבול של אורכי קווים שבורים חסומים בו' : 'נפח גוף סיבוב כסכום של דיסקות'}. ${liveText()} במקלדת: חצים משנים את n.`}
      canvasRef={canvasRef}
      aspect={aspect}
      live={live}
      tasks={tasks}
      cursor="default"
      onKeyDown={onKeyDown}
      onReset={() => {
        setS(fresh(props));
        doubles.current = 0;
        setLive('האיור אופס.');
      }}
      readout={
        <>
          {area && totals && (
            <>
              <span data-readout="n">
                <Eq lhs="n = " num={String(s.n)}>{String(s.n)}</Eq>
              </span>
              <span data-readout="inscribed">
                סכום פנימי (מלבנים פנימיים) <Eq lhs="" num={String(totals.inscribed)}>{decimal(totals.inscribed, 5)}</Eq>
              </span>
              <span data-readout="circumscribed">
                סכום חיצוני (מלבנים חיצוניים) <Eq lhs="" num={String(totals.circumscribed)}>{decimal(totals.circumscribed, 5)}</Eq>
              </span>
              <span data-readout="gap">
                ההפרש <Eq lhs="" num={String(totals.circumscribed - totals.inscribed)}>{decimal(totals.circumscribed - totals.inscribed, 5)}</Eq>
              </span>
              <span data-readout="exact">
                השטח המדויק <Eq lhs="∫|f − g| = " num={String(area.exact)}>{`${area.exactText} ≈ ${decimal(area.exact, 5)}`}</Eq>
              </span>
            </>
          )}
          {len && (
            <>
              <span data-readout="n">
                <Eq lhs="n = " num={String(s.n)}>{String(s.n)}</Eq>
              </span>
              <span data-readout="length">
                אורך הקו השבור (בדיקה מספרית) <Eq lhs="ℓ(f, Pₙ) = " num={String(L)}>{decimal(L, 6)}</Eq>
              </span>
              <span data-readout="exact">
                האורך המדויק{' '}
                <Eq lhs="" num={num(len.exact)}>{Number.isFinite(len.exact) ? `${len.exactText} ≈ ${decimal(len.exact, 6)}` : '∞'}</Eq>
                {exactNote && <> {exactNote}</>}
              </span>
              <span data-readout="grow">
                <Eq lhs="ℓ(f, P₂ₙ) − ℓ(f, Pₙ) = " num={String(L2 - L)}>{decimal(L2 - L, 6)}</Eq>
                {' (אי-שלילי, כי החלוקה P₂ₙ עידון של Pₙ)'}
              </span>
            </>
          )}
          {vol && (
            <>
              <span data-readout="n">
                <Eq lhs="n = " num={String(s.n)}>{String(s.n)}</Eq>
              </span>
              <span data-readout="disc">
                סכום הדיסקות (בדיקה מספרית) <Eq lhs="" num={String(disc)}>{decimal(disc, 5)}</Eq>
              </span>
              <span data-readout="exact">
                {horn ? (
                  <>
                    הנפח המדויק 
                  </>
                ) : (
                  <>
                    הנפח המדויק 
                  </>
                )}
                <Eq lhs={horn ? 'V(b) = π(1 − 1/b) = ' : `${vol.exactText()} = `} num={String(volExact)}>{decimal(volExact, 5)}</Eq>
              </span>
              {horn && (
                <>
                  <span data-readout="b">
                    <Eq lhs="b = " num={String(s.b)}>{String(s.b)}</Eq>
                  </span>
                  <span data-readout="area">
                    השטח מתחת לגרף <Eq lhs="ln b = " num={String(hornArea(s.b))}>{decimal(hornArea(s.b), 5)}</Eq>
                    {', והנפח אינו עולה על '}<M>{'π ≈ 3.1416'}</M>
                  </span>
                </>
              )}
            </>
          )}
        </>
      }
      controls={
        <>
          {offered.length > 1 && (
            <div class="group" role="group" aria-label="הדוגמה">
              {offered.map((id) => (
                <Toggle key={id} label={chipLabel(id)} on={s.preset === id} onChange={() => id !== s.preset && userSet({ ...s, preset: id })} />
              ))}
            </div>
          )}
          {s.mode === 'area' && <Toggle label="מלבנים פנימיים וחיצוניים" on={s.rects} onChange={(v) => userSet({ ...s, rects: v })} />}
          <WideSlider label={nLabel} value={s.n} min={1} max={N_MAX[s.mode]} step={1} format={(v) => String(v)} onChange={(v) => userSet({ ...s, n: clampInt(v, 1, N_MAX[s.mode]) })} />
          {s.mode === 'length' && (
            <button
              type="button"
              class="toggle"
              data-action="double"
              disabled={s.n >= N_MAX.length}
              onClick={() => userSet({ ...s, n: Math.min(N_MAX.length, 2 * s.n) }, 'double')}
            >
              ×2
            </button>
          )}
          {horn && (
            <WideSlider
              label="b: הקצה הימני של הקרן"
              value={s.b}
              min={1}
              max={100}
              step={1}
              format={(v) => String(v)}
              onChange={(v) => userSet({ ...s, b: clampInt(v, 1, 100) })}
            />
          )}
        </>
      }
    />
  );
}

/** the region between the graphs: f ≥ g in `above` with "/" hatching, g > f in `below` with "\" hatching */
function shadeBetween(ctx: CanvasRenderingContext2D, plot: Plot, p: AreaPreset, above: string, below: string) {
  const { box } = plot;
  const cols = Math.max(2, Math.ceil(plot.px(p.b) - plot.px(p.a)));
  const xs: number[] = [];
  for (let i = 0; i <= cols; i++) xs.push(p.a + ((p.b - p.a) * i) / cols);
  // a crossing is included as a column boundary so the two signs meet at it
  for (const q of p.crossings) xs.push(q);
  xs.sort((u, v) => u - v);
  const sign = (i: number) => (p.f((xs[i] + xs[i + 1]) / 2) >= p.g((xs[i] + xs[i + 1]) / 2) ? 1 : -1);
  const region = (sg: 1 | -1) => () => {
    let i = 0;
    while (i < xs.length - 1) {
      if (sign(i) !== sg) {
        i++;
        continue;
      }
      let j = i;
      while (j < xs.length - 1 && sign(j) === sg) j++;
      ctx.moveTo(plot.px(xs[i]), plot.py(sg === 1 ? p.g(xs[i]) : p.f(xs[i])));
      for (let k = i; k <= j; k++) ctx.lineTo(plot.px(xs[k]), plot.py(sg === 1 ? p.f(xs[k]) : p.g(xs[k])));
      for (let k = j; k >= i; k--) ctx.lineTo(plot.px(xs[k]), plot.py(sg === 1 ? p.g(xs[k]) : p.f(xs[k])));
      ctx.closePath();
      i = j;
    }
  };
  ctx.save();
  ctx.beginPath();
  ctx.rect(box.x, box.y, box.w, box.h);
  ctx.clip();
  for (const sg of [1, -1] as const) {
    const col = sg === 1 ? above : below;
    ctx.beginPath();
    region(sg)();
    ctx.fillStyle = withAlpha(col, 0.2);
    ctx.fill();
    hatch(ctx, region(sg), box, col, sg === 1 ? 1 : -1, sg === 1 ? 6 : 5, 1);
  }
  ctx.restore();
}

const TASK_LABEL: Record<string, string> = {
  'squeeze-area': 'הגדילו את n עד שההפרש בין הסכום החיצוני לסכום הפנימי קטן מהמספר הנתון, וראו ששטח הצורה כלוא ביניהם.',
  'polygon-grows': 'הכפילו את n פעמיים לפחות בכפתור ×2, וראו שאורך הקו השבור גדל ולא קטן.',
  horn: 'הציבו b גדול מ-50 וראו שהנפח של הקרן כמעט אינו גדל, בעוד השטח מתחת לגרף ממשיך לגדול.',
};