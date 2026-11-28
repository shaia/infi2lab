/**
 * LogFactorial: chapter 2's figure of the proof of Stirling's formula (lesson 2.6). Main panel: the graph of ln x on [1, n]
 * (ink) with the points (k, ln k), the chords from (k, ln k) to (k + 1, ln(k + 1)) (warm/ε family, dashed) and the thin lens
 * between each chord and the curve, hatched "/" in the same colour; its area is chordGap(k) = ∫ₖ^{k+1} ln − (ln k + ln(k+1))/2
 * = dₖ − dₖ₊₁. With `showTangents`, also the tangent segments at (k, ln k) over [k − ½, k + ½] (cool/δ family, solid): the
 * two halves of the proof of the estimate (chords from below, tangents from above). Small panel below: dₖ = ln k! − (k + ½)ln k + k
 * for k = 1 … n as filled points, decreasing, above the dashed warm line 1 − C₀ (C₀ = 1.5 ln 1.5 − 0.5 ≈ 0.1082) and
 * approaching the green line ln√(2π) ≈ 0.9189. Every read-out is a closed form or a sum of logs (src/math/techniques.ts); the
 * plotted points are exact values at finitely many k, so the picture is evidence and the limit is the theorem of the lesson.
 *
 * Use:   <Spread figure={LogFactorial} figureProps={{ n: 6, showTangents: false, tasks: ['chord-gap', 'ratio-close'] }}>
 *        <Step fig="fig-2-6a" set={{ n: 12, showTangents: true }}>
 *
 * PROPS (all optional; `id` is added by the Spread)
 *   n             2 … 60 (default 6): the graph is drawn on [1, n] and the points dₖ for k ≤ n.
 *   showTangents  draw the tangent segments. Default false.
 *   tasks         task ids below.
 * STEP KEYS  n, showTangents. A step never ticks a task.
 * CONTROLS   slider n (dir="ltr"), the chip "משיקים" (showTangents), dragging on the canvas and ← → (Shift: ×10) move n, reset
 *   ↺ "איפוס". Readouts carry data-readout = "lnfact" | "integral" | "d" | "ratio" | "legend"; the number is in [data-value] with
 *   its double in [data-num]. "ratio" is n!/(√(2πn)(n/e)ⁿ), shown to 6 places.
 * TASKS (ticked only by the learner's own action, never by a text step nor in the exact state the last step produced)
 *   chord-gap    the learner turned the tangents on and moved n (in either order, by their own hand).
 *   ratio-close  after the learner's move the ratio n!/(√(2πn)(n/e)ⁿ) < 1.01. The least such n is 9 (ratio 1.00930…; at n = 8 it is
 *                1.01047…).
 * Nothing moves by itself, so there is no animation for motionAllowed() to gate; the canvas loop honours it.
 */

import { useEffect, useRef, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import { D_LOWER, LN_SQRT_2PI, leastN, lnFactorial, stirlingD, stirlingRatio } from '~/math/techniques';
import { markTask } from '~/progress/store';
import { subscribeSteps, type StepState } from '~/ui/steps';
import { useFigureCanvas, type FrameInfo, type View } from './core/canvas';
import { withAlpha } from './core/ink';
import { drawAxes, drawCurve, insetBox, makePlot, niceTicks, type Plot } from './core/plot';
import { decimal, hatch, ltr, useNarrow } from './core/riemann-draw';
import { M, MathText } from './core/MathText';
import SimShell, { Toggle, WideSlider, type TaskDef } from './core/SimShell';
import { dot, label } from './techniques-draw';

const N_MIN = 2;
const N_MAX = 60;
const clampN = (n: number) => Math.max(N_MIN, Math.min(N_MAX, Math.round(n)));
/** the least n with ratio < 1.01, computed from the model (documented in the header) */
export const RATIO_CLOSE_N = leastN((n) => stirlingRatio(n) < 1.01, 1, 60);

interface State {
  n: number;
  showTangents: boolean;
}

export interface LogFactorialProps {
  id: string;
  n?: number;
  showTangents?: boolean;
  tasks?: string[];
}

const fresh = (p: LogFactorialProps): State => ({ n: clampN(typeof p.n === 'number' ? p.n : 6), showTangents: p.showTangents ?? false });

function applyStep(prev: State, st: StepState): State {
  const next = { ...prev };
  if (typeof st.n === 'number') next.n = clampN(st.n);
  if (typeof st.showTangents === 'boolean') next.showTangents = st.showTangents;
  return next;
}

const keyOf = (s: State) => `${s.n}|${s.showTangents}`;

function geometry(view: View, n: number): { main: Plot; small: Plot } {
  const narrow = view.w < 420;
  const l = narrow ? 38 : 46;
  const topPad = 24;
  const bottom = 26;
  const gap = 46;
  const avail = view.h - topPad - bottom - gap;
  const hMain = avail * 0.62;
  const hSmall = avail - hMain;
  const mainBox = insetBox({ x: 0, y: topPad, w: view.w, h: hMain }, { l, r: 14, t: 0, b: 0 });
  const smallBox = insetBox({ x: 0, y: topPad + hMain + gap, w: view.w, h: hSmall }, { l, r: 14, t: 0, b: 0 });
  const L = Math.log(n);
  const xTicks = niceTicks(1, n, 6).filter((t) => Number.isInteger(t));
  const fmt = (v: number) => String(v);
  return {
    main: makePlot(
      mainBox,
      { min: 0.4, max: n + 0.6, ticks: xTicks, format: fmt },
      { min: -0.1 * L, max: 1.12 * L, ticks: niceTicks(0, L, 3), format: (v) => decimal(v, 1) },
    ),
    small: makePlot(
      smallBox,
      { min: 0.4, max: n + 0.6, ticks: xTicks, format: fmt },
      { min: 0.88, max: 1.015, ticks: [0.9, 0.95, 1], format: (v) => decimal(v, 2) },
    ),
  };
}

export default function LogFactorial(props: LogFactorialProps) {
  const [s, setS] = useState<State>(() => fresh(props));
  const [live, setLive] = useState('');
  const stepKey = useRef<string | null>(null);
  const narrow = useNarrow();
  const dragging = useRef(false);
  const tangentsByLearner = useRef(false);
  const movedByLearner = useRef(false);
  const has = (t: string) => props.tasks?.includes(t) ?? false;

  const { n } = s;
  const lnf = lnFactorial(n);
  const integral = n * Math.log(n) - n + 1;
  const d = stirlingD(n);
  const ratio = stirlingRatio(n);
  const tasks: TaskDef[] = (props.tasks ?? []).map((id) => ({ id, label: <MathText text={TASK_LABEL[id] ?? id} /> }));

  /** The learner's own change: the only path that can tick a task (see the header). */
  const userSet = (next: State) => {
    setS(next);
    if (keyOf(next) === stepKey.current) return;
    if (next.n !== s.n) movedByLearner.current = true;
    if (next.showTangents && !s.showTangents) tangentsByLearner.current = true;
    if (has('chord-gap') && next.showTangents && tangentsByLearner.current && movedByLearner.current) markTask(`${props.id}:chord-gap`);
    if (has('ratio-close') && next.n !== s.n && stirlingRatio(next.n) < 1.01) markTask(`${props.id}:ratio-close`);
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
      setLive(`${ltr(`n = ${n}`)}: ${ltr(`ln n! = ${decimal(lnf)}`)}, ${ltr(`d = ${decimal(d, 6)}`)}, ${ltr(`n!/(√(2πn)(n/e)ⁿ) = ${decimal(ratio, 6)}`)}.`);
    }, 300);
    return () => clearTimeout(id);
  }, [s]);

  const draw = ({ ctx, view, palette: c }: FrameInfo) => {
    const { main, small } = geometry(view, n);
    const grid = { ...c, rule: withAlpha(c.ink3, 0.18) };

    // ----- main panel: ln x, the chords, the lenses, the tangents
    drawAxes(ctx, main, grid);
    const { box, px, py } = main;
    ctx.save();
    ctx.beginPath();
    ctx.rect(box.x, box.y - 2, box.w, box.h + 4);
    ctx.clip();

    // the lenses: the region between each chord and the curve (one path, so one hatch pass)
    const SUB = 12;
    const lensPath = () => {
      for (let k = 1; k < n; k++) {
        ctx.moveTo(px(k), py(Math.log(k)));
        for (let i = 1; i <= SUB; i++) {
          const x = k + i / SUB;
          ctx.lineTo(px(x), py(Math.log(x)));
        }
        ctx.lineTo(px(k), py(Math.log(k)));
        ctx.closePath();
      }
    };
    ctx.beginPath();
    lensPath();
    ctx.fillStyle = withAlpha(c.eps, 0.22);
    ctx.fill();
    hatch(ctx, lensPath, box, c.eps, 1, 4, 1);

    // the chords
    ctx.strokeStyle = c.eps;
    ctx.lineWidth = 1.9;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    for (let k = 1; k <= n; k++) (k === 1 ? ctx.moveTo : ctx.lineTo).call(ctx, px(k), py(Math.log(k)));
    ctx.stroke();
    ctx.setLineDash([]);

    // the tangents at (k, ln k) over [k − ½, k + ½]
    if (s.showTangents) {
      ctx.strokeStyle = c.delta;
      ctx.lineWidth = 2.4;
      for (let k = 1; k <= n; k++) {
        ctx.beginPath();
        ctx.moveTo(px(k - 0.5), py(Math.log(k) - 0.5 / k));
        ctx.lineTo(px(k + 0.5), py(Math.log(k) + 0.5 / k));
        ctx.stroke();
      }
    }
    ctx.restore();

    drawCurve(ctx, main, (x) => (x >= 1 && x <= n ? Math.log(x) : NaN), { color: c.curve, width: 2.6, samples: 300 });
    ctx.save();
    ctx.fillStyle = c.curve;
    const r = n > 30 ? 2 : 3;
    for (let k = 1; k <= n; k++) {
      ctx.beginPath();
      ctx.arc(px(k), py(Math.log(k)), r, 0, 2 * Math.PI);
      ctx.fill();
    }
    ctx.restore();
    label(ctx, c, 'y = ln x', box.x, box.y - 6);
    label(ctx, c, 'x', box.x + box.w, box.y + box.h - 4, { align: 'right' });

    // ----- small panel: dₖ
    drawAxes(ctx, small, grid);
    ctx.save();
    ctx.beginPath();
    ctx.rect(small.box.x, small.box.y - 2, small.box.w, small.box.h + 4);
    ctx.clip();
    ctx.lineWidth = 2;
    ctx.strokeStyle = c.limit;
    ctx.beginPath();
    ctx.moveTo(small.box.x, small.py(LN_SQRT_2PI));
    ctx.lineTo(small.box.x + small.box.w, small.py(LN_SQRT_2PI));
    ctx.stroke();
    ctx.strokeStyle = c.eps;
    ctx.setLineDash([7, 4]);
    ctx.beginPath();
    ctx.moveTo(small.box.x, small.py(D_LOWER));
    ctx.lineTo(small.box.x + small.box.w, small.py(D_LOWER));
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = c.curve;
    for (let k = 1; k <= n; k++) {
      ctx.beginPath();
      ctx.arc(small.px(k), small.py(stirlingD(k)), r, 0, 2 * Math.PI);
      ctx.fill();
    }
    ctx.restore();
    dot(ctx, small.px(n), small.py(d), 5, c.accent, c.paper, true);
    label(ctx, c, 'y = dₖ', small.box.x, small.box.y - 6);
    label(ctx, c, 'ln√(2π)', small.box.x + small.box.w, small.py(LN_SQRT_2PI) - 3, { align: 'right', color: c.limit, size: 11 });
    label(ctx, c, '1 − C₀', small.box.x + small.box.w, small.py(D_LOWER) - 3, { align: 'right', color: c.eps, size: 11 });
    label(ctx, c, 'k', small.box.x + small.box.w, small.box.y + small.box.h - 4, { align: 'right' });
  };

  const { canvasRef, invalidate, viewRef } = useFigureCanvas(draw, { worldWidth: 1.2, worldHeight: 1, animate: false });
  useEffect(invalidate, [s]);

  const moveTo = (e: PointerEvent) => {
    const view = viewRef.current;
    if (!view) return;
    const canvas = e.currentTarget as HTMLCanvasElement;
    const { main } = geometry(view, n);
    const sx = e.clientX - canvas.getBoundingClientRect().left;
    // the pointer's x in the graph picks n only inside [2, 60]: the x axis shows [0.4, n + 0.6], so dragging right grows n
    const frac = Math.max(0, Math.min(1, (sx - main.box.x) / main.box.w));
    const k = clampN(N_MIN + frac * (N_MAX - N_MIN));
    if (k !== s.n) userSet({ ...s, n: k });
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
      userSet({ ...s, n: clampN(s.n + step) });
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      e.preventDefault();
      userSet({ ...s, n: clampN(s.n - step) });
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

  return (
    <SimShell
      fig={props.id}
      label={`איור חי: הגרף של ln x על הקטע מ-1 עד ${n}, הנקודות (k, ln k), והמיתרים ביניהן בקווים מקווקווים כתומים; הצר שבין כל מיתר לעקומה מקווקו באלכסון${
        s.showTangents ? '; ובכחול המשיקים בכל נקודה לאורך חצי יחידה לכל כיוון' : ''
      }. למטה: הנקודות d_k עבור k עד ${n}, יורדות, מעל הקו 1 − C₀ ובדרך אל ln√(2π). ln n! = ${decimal(lnf)}, d_n = ${decimal(d, 6)}, והיחס n!/(√(2πn)(n/e)ⁿ) = ${decimal(ratio, 6)}. במקלדת: חצים משנים את n.`}
      canvasRef={canvasRef}
      aspect={narrow ? 0.9 : 1.1}
      live={live}
      tasks={tasks}
      cursor="ew-resize"
      onKeyDown={onKeyDown}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onReset={() => {
        setS(fresh(props));
        tangentsByLearner.current = false;
        movedByLearner.current = false;
        setLive('האיור אופס.');
      }}
      readout={
        <>
          {reading('lnfact', 'הלוגריתם של העצרת', 'ln n! = ', lnf, 4)}
          {reading('integral', 'האינטגרל', '∫₁ⁿ ln x dx = n ln n − n + 1 = ', integral, 4)}
          {reading('d', 'ההפרש', 'dₙ = ln n! − (n + ½)ln n + n = ', d, 6)}
          {reading('ratio', 'היחס', 'n!/(√(2πn)·(n/e)ⁿ) = ', ratio, 6)}
          <span data-readout="legend" style={{ display: 'inline-flex', flexWrap: 'wrap', gap: '4px 14px', alignItems: 'center' }}>
            <Swatch kind="chord">מיתרים</Swatch>
            <Swatch kind="lens">
              <M>{`dₖ − dₖ₊₁`}</M> (הצר)
            </Swatch>
            {s.showTangents && <Swatch kind="tangent">משיקים</Swatch>}
          </span>
        </>
      }
      controls={
        <>
          <WideSlider label="n: כמה נקודות" value={s.n} min={N_MIN} max={N_MAX} step={1} format={(v) => String(v)} onChange={(v) => userSet({ ...s, n: clampN(v) })} />
          <div class="group">
            <Toggle label="משיקים" on={s.showTangents} onChange={(v) => userSet({ ...s, showTangents: v })} />
          </div>
        </>
      }
    />
  );
}

/** a legend chip: the mark as the figure draws it */
function Swatch(p: { kind: 'chord' | 'lens' | 'tangent'; children: ComponentChildren }) {
  const base = { display: 'inline-block', width: '22px', height: '12px', verticalAlign: '-1px', marginInlineEnd: '6px', boxSizing: 'border-box' as const };
  const style =
    p.kind === 'chord'
      ? { ...base, height: '0', borderTop: '2px dashed var(--eps)', verticalAlign: '3px' }
      : p.kind === 'lens'
        ? { ...base, background: 'repeating-linear-gradient(135deg, var(--eps) 0 1px, transparent 1px 5px)' }
        : { ...base, height: '0', borderTop: '3px solid var(--delta)', verticalAlign: '3px' };
  return (
    <span>
      <span style={style} aria-hidden="true" />
      {p.children}
    </span>
  );
}

const TASK_LABEL: Record<string, string> = {
  'chord-gap': `הדליקו את המשיקים והזיזו את ${ltr('n')}, וראו איך הצר שבין המיתר לעקומה ואיך המשיק מעל העקומה מוצאים את ${ltr('ln n!')} משני הצדדים.`,
  'ratio-close': `העלו את ${ltr('n')} עד שהיחס ${ltr('n!/(√(2πn)(n/e)ⁿ)')} קטן מ-${ltr('1.01')}.`,
};
