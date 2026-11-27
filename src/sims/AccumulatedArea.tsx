/**
 * AccumulatedArea: chapter 1's figure of the accumulation function F(x) = ∫ₐˣ f (lessons 1.4-1.5). Two panels
 * sharing the x axis. Top: the graph of f with the signed area from a to x shaded (positive in the green family,
 * hatched "/", negative in the warm family, hatched "\"). Bottom: the graph of F with the current point (x, F(x)).
 * F is an exact closed form per preset (src/math/riemann.ts), never summed on the fly. The difference quotients of
 * the read-out are probes (one-sided, h = 10⁻⁴ of the width), marked as such: they show the slope, they do not prove
 * it.
 *
 * Use:   <Spread figure={AccumulatedArea} figureProps={{ preset: 'x2', x: 0.6, showTangent: true,
 *                                                        tasks: ['drag-x', 'corner'] }}>
 *        <Step fig="fig-1-5a" set={{ preset: 'step', x: 0.5, showTangent: true }}>
 *
 * PROPS (all optional except `preset`; `id` is added by the Spread)
 *   preset       a preset with an accumulation function: 'x2' | 'sqrt' | 'step' | 'sgn' | 'exp' | 'sin' | 'removable'
 *   presets      the presets offered as chips (none or one: no chips).
 *   x            the upper limit, snapped to 1/200 of the width of [a, b]. Default 0.6 of the way.
 *   showF        draw the bottom panel (the graph of F). Default true.
 *   showTangent  the tangent to F at x with slope f(x) where f is continuous; at a jump of f (sgn at 0, step at 1/2)
 *                the two one-sided slopes (left dashed, right solid), and the read-out says F is not differentiable
 *                there; at the removable point (f(1) = 3) the slope is the limit 1 and the read-out says f(1) differs.
 *   meanRect     over [a, x] the rectangle of height F(x)/(x − a), and the points c ∈ [a, x] with f(c) equal to that
 *                height, only where f is continuous on [a, x] (otherwise the read-out says there is no promise).
 *   tasks        task ids below.
 * STEP KEYS  preset, x, showF, showTangent, meanRect (as the props). A step never ticks a task.
 * CONTROLS   slider x (dir="ltr"), preset chips when `presets` has several, dragging on the canvas and ← → (Shift: ×10)
 *   move x, reset ↺ "איפוס". Readouts carry data-readout = "x" | "F" | "f" | "slope" | "corner" | "mean"; numbers are in
 *   [data-value] with the double in [data-num]; "slope" has [data-right] and [data-left]; "mean" has [data-c], the
 *   points c separated by spaces ("אין" when there is none).
 * TASKS (ticked only by the learner's own action, never by a text step nor in the exact state the last step produced)
 *   drag-x      the learner moved x.
 *   corner      showTangent on and the learner put x at a jump of f (sgn at 0, step at 1/2): two slopes are shown.
 *   mean-point  meanRect on and the learner moved x to two different places where a point c ∈ [a, x] exists.
 * Nothing moves by itself, so there is no animation for motionAllowed() to gate; the canvas loop honours it.
 */

import { useEffect, useRef, useState } from 'preact/hooks';
import { PRESETS, PRESET_IDS, type Preset, type PresetId } from '~/math/riemann';
import { markTask } from '~/progress/store';
import { subscribeSteps, type StepState } from '~/ui/steps';
import { useFigureCanvas, type FrameInfo, type View } from './core/canvas';
import { withAlpha } from './core/ink';
import { drawAxes, drawCurve, drawMarker, insetBox, makePlot, niceTicks, type Plot } from './core/plot';
import { WINDOW, decimal, drawGraph, hatch, ltr, smallText, useNarrow, xTicksOf } from './core/riemann-draw';
import { M, MathText } from './core/MathText';
import SimShell, { Toggle, WideSlider, type TaskDef } from './core/SimShell';

/** the slider has K + 1 positions: x = a + (b − a)·k/K, so ½ and 0 are hit exactly */
const K = 200;
const withF = PRESET_IDS.filter((id) => PRESETS[id].F);
const isId = (v: unknown): v is PresetId => typeof v === 'string' && (withF as string[]).includes(v);
const clampK = (k: number) => Math.max(0, Math.min(K, Math.round(k)));

interface State {
  preset: PresetId;
  k: number;
  showF: boolean;
  showTangent: boolean;
  meanRect: boolean;
}

export interface AccumulatedAreaProps {
  id: string;
  preset: PresetId;
  presets?: PresetId[];
  x?: number;
  showF?: boolean;
  showTangent?: boolean;
  meanRect?: boolean;
  tasks?: string[];
}

const kOf = (p: Preset, x: number) => clampK(((x - p.a) / (p.b - p.a)) * K);
const xOf = (p: Preset, k: number) => p.a + ((p.b - p.a) * k) / K;

const fresh = (props: AccumulatedAreaProps): State => {
  const preset = isId(props.preset) ? props.preset : 'x2';
  const p = PRESETS[preset];
  return {
    preset,
    k: typeof props.x === 'number' ? kOf(p, props.x) : 120,
    showF: props.showF ?? true,
    showTangent: props.showTangent ?? false,
    meanRect: props.meanRect ?? false,
  };
};

function applyStep(prev: State, st: StepState): State {
  const next = { ...prev };
  if (isId(st.preset)) next.preset = st.preset;
  if (typeof st.x === 'number') next.k = kOf(PRESETS[next.preset], st.x);
  if (typeof st.showF === 'boolean') next.showF = st.showF;
  if (typeof st.showTangent === 'boolean') next.showTangent = st.showTangent;
  if (typeof st.meanRect === 'boolean') next.meanRect = st.meanRect;
  return next;
}

const keyOf = (s: State) => `${s.preset}|${s.k}|${s.showF}|${s.showTangent}|${s.meanRect}`;

/** the points c ∈ [a, x] with f(c) = h, where f is continuous on [a, x]; null where it is not (or x = a) */
function meanPoints(p: Preset, x: number, h: number): number[] | null {
  if (!(x > p.a + 1e-9)) return null;
  if (!p.jumps.every((j) => j > x + 1e-9 || j < p.a)) return null;
  const N = 400;
  const t = (i: number) => p.a + ((x - p.a) * i) / N;
  const g = (i: number) => p.f(t(i)) - h;
  const out: number[] = [];
  const push = (c: number) => {
    if (!out.some((o) => Math.abs(o - c) < 1e-6)) out.push(c);
  };
  let flat = true;
  for (let i = 0; i <= N; i++) {
    if (Math.abs(g(i)) > 1e-12) flat = false;
    if (Math.abs(g(i)) < 1e-12) push(t(i));
    else if (i < N && g(i) * g(i + 1) < 0) {
      let lo = t(i);
      let hi = t(i + 1);
      const sLo = Math.sign(g(i));
      for (let it = 0; it < 60; it++) {
        const mid = (lo + hi) / 2;
        if (Math.sign(p.f(mid) - h) === sLo) lo = mid;
        else hi = mid;
      }
      push((lo + hi) / 2);
    }
  }
  return flat ? [(p.a + x) / 2] : out;
}

interface Derived {
  p: Preset;
  x: number;
  Fx: number;
  fx: number;
  left: number;
  right: number;
  jump: boolean;
  removable: boolean;
  /** one-sided difference quotients of F: the probes */
  qLeft: number | null;
  qRight: number | null;
  height: number | null;
  c: number[] | null;
}

function derive(s: State): Derived {
  const p = PRESETS[s.preset];
  const F = p.F!;
  const x = xOf(p, s.k);
  const [left, right] = p.oneSided(x);
  const atJumpPoint = p.jumps.some((j) => Math.abs(j - x) < 1e-9);
  const h = 1e-4 * (p.b - p.a);
  const Fx = F(x);
  const height = x > p.a + 1e-9 ? Fx / (x - p.a) : null;
  return {
    p,
    x,
    Fx,
    fx: p.f(x),
    left,
    right,
    jump: atJumpPoint && Math.abs(left - right) > 1e-12,
    removable: atJumpPoint && Math.abs(left - right) <= 1e-12,
    qLeft: x > p.a + 1e-9 ? (Fx - F(x - h)) / h : null,
    qRight: x < p.b - 1e-9 ? (F(x + h) - Fx) / h : null,
    height,
    c: s.meanRect && height !== null ? meanPoints(p, x, height) : null,
  };
}

function geometry(view: View, s: State) {
  const p = PRESETS[s.preset];
  const narrow = view.w < 420;
  const l = narrow ? 38 : 46;
  const outer = { x: 0, y: 0, w: view.w, h: view.h };
  const bottom = 26;
  const top = 22;
  const gap = 26;
  const pad = 0.04 * (p.b - p.a);
  const xt = xTicksOf(s.preset, p);
  const win = WINDOW[s.preset];
  const xAxis = (labels: boolean) => ({
    min: p.a - pad,
    max: p.b + pad,
    ticks: xt.map((t) => t.v),
    format: (v: number) => (labels ? (xt.find((t) => Math.abs(t.v - v) < 1e-9)?.t ?? '') : ''),
  });
  const avail = view.h - top - bottom - (s.showF ? gap : 0);
  const hTop = s.showF ? avail / 2 : avail;
  const topBox = insetBox({ x: 0, y: top, w: view.w, h: hTop + bottom }, { l, r: 14, t: 0, b: bottom });
  const topPlot = makePlot(topBox, xAxis(!s.showF), { min: win.y[0], max: win.y[1], ticks: win.yTicks, format: (v) => decimal(v, 2) });
  if (!s.showF) return { topPlot, botPlot: null as Plot | null, outer };
  // F's range over [a, b], padded, and always including 0
  let lo = 0;
  let hi = 0;
  for (let i = 0; i <= 100; i++) {
    const v = p.F!(p.a + ((p.b - p.a) * i) / 100);
    lo = Math.min(lo, v);
    hi = Math.max(hi, v);
  }
  const padY = 0.12 * (hi - lo || 1);
  const botBox = insetBox({ x: 0, y: top + hTop + gap, w: view.w, h: avail - hTop + bottom }, { l, r: 14, t: 0, b: bottom });
  const botPlot = makePlot(botBox, xAxis(true), {
    min: lo - padY,
    max: hi + padY,
    ticks: niceTicks(lo, hi, 3),
    format: (v) => decimal(v, 2),
  });
  return { topPlot, botPlot, outer };
}

export default function AccumulatedArea(props: AccumulatedAreaProps) {
  const [s, setS] = useState<State>(() => fresh(props));
  const [live, setLive] = useState('');
  const stepKey = useRef<string | null>(null);
  const narrow = useNarrow();
  const meanKs = useRef<Set<number>>(new Set());
  const dragging = useRef(false);
  const has = (t: string) => props.tasks?.includes(t) ?? false;

  const d = derive(s);
  const { p } = d;
  const tasks: TaskDef[] = (props.tasks ?? []).map((id) => ({ id, label: <MathText text={TASK_LABEL[id] ?? id} /> }));

  /** The learner's own change: the only path that can tick a task (see the header). */
  const userSet = (next: State) => {
    const moved = next.k !== s.k || next.preset !== s.preset;
    setS(next);
    if (keyOf(next) === stepKey.current) return;
    const q = derive(next);
    if (has('drag-x') && moved) markTask(`${props.id}:drag-x`);
    if (has('corner') && moved && next.showTangent && q.jump) markTask(`${props.id}:corner`);
    if (has('mean-point') && moved && next.meanRect && q.c && q.c.length > 0) {
      meanKs.current.add(next.k);
      if (meanKs.current.size >= 2) markTask(`${props.id}:mean-point`);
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

  const xText = smallText(d.x);
  const FText = smallText(d.Fx);
  const fText = smallText(d.fx);
  const slopeR = d.qRight === null ? '—' : decimal(d.qRight, 3);
  const slopeL = d.qLeft === null ? '—' : decimal(d.qLeft, 3);
  const cText = d.c === null ? '' : d.c.length === 0 ? 'אין' : d.c.map((c) => decimal(c, 3)).join(' ');

  const cornerText = d.jump
    ? `ל-${ltr('f')} יש קפיצה ב-${ltr(`x = ${xText}`)}: הגבולות החד-צדדיים ${ltr(String(decimal(d.left)))} משמאל ו-${ltr(String(decimal(d.right)))} מימין הם שני השיפועים של ${ltr('F')}, ולכן ${ltr('F')} אינה גזירה בנקודה.`
    : d.removable
      ? `${ltr(`f(${xText}) = ${fText}`)} שונה מהגבול ${ltr(decimal(d.left))}: ${ltr('F')} גזירה בנקודה, עם שיפוע ${ltr(decimal(d.left))}. ערך בודד אינו משנה את האינטגרל.`
      : '';

  useEffect(() => {
    const id = setTimeout(() => {
      setLive(
        [
          `${p.label}.`,
          `${ltr(`x = ${xText}`)}, ${ltr(`F(x) = ${FText}`)}, ${ltr(`f(x) = ${fText}`)}.`,
          cornerText,
          s.meanRect && d.height !== null ? `גובה המלבן הממוצע ${ltr(decimal(d.height))}.` : '',
        ].join(' '),
      );
    }, 300);
    return () => clearTimeout(id);
  }, [s]);

  const draw = ({ ctx, view, palette: c }: FrameInfo) => {
    const { topPlot, botPlot } = geometry(view, s);
    const grid = { ...c, rule: withAlpha(c.ink3, 0.18) };
    const { x, Fx } = d;

    // ----- top panel: f and the signed area
    {
      const plot = topPlot;
      const { box, px, py } = plot;
      drawAxes(ctx, plot, grid);
      ctx.save();
      ctx.strokeStyle = c.ink2;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(box.x, py(0));
      ctx.lineTo(box.x + box.w, py(0));
      ctx.stroke();
      ctx.restore();

      // signed area from a to x: one column per pixel, evaluated on the formula pieces (an isolated point has no area)
      const piece = (t: number) => {
        const pc = [...p.pieces].reverse().find((q) => t >= q.x0 - 1e-12 && t <= q.x1 + 1e-12);
        return pc ? pc.f(t) : p.f(t);
      };
      const xa = px(p.a);
      const xb = px(x);
      const cols = Math.max(2, Math.ceil(xb - xa));
      const ts: number[] = [];
      const vs: number[] = [];
      for (let i = 0; i <= cols; i++) {
        const t = p.a + ((x - p.a) * i) / cols;
        ts.push(t);
        vs.push(piece(i === cols ? t - 1e-12 : t));
      }
      const region = (sign: 1 | -1) => () => {
        ctx.moveTo(xa, py(0));
        for (let i = 0; i <= cols; i++) ctx.lineTo(px(ts[i]), py(sign === 1 ? Math.max(vs[i], 0) : Math.min(vs[i], 0)));
        ctx.lineTo(xb, py(0));
        ctx.closePath();
      };
      if (x > p.a + 1e-9) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(box.x, box.y, box.w, box.h);
        ctx.clip();
        for (const sign of [1, -1] as const) {
          if (!vs.some((v) => v * sign > 0)) continue;
          const col = sign === 1 ? c.limit : c.eps;
          ctx.beginPath();
          region(sign)();
          ctx.fillStyle = withAlpha(col, sign === 1 ? 0.22 : 0.26);
          ctx.fill();
          hatch(ctx, region(sign), box, col, sign === 1 ? 1 : -1, sign === 1 ? 6 : 4, 1);
        }
        ctx.restore();
      }

      // the mean-value rectangle and the points c
      if (s.meanRect && d.height !== null) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(box.x, box.y, box.w, box.h);
        ctx.clip();
        ctx.strokeStyle = c.curve2;
        ctx.lineWidth = 2;
        ctx.setLineDash([7, 4]);
        ctx.strokeRect(xa, Math.min(py(0), py(d.height)), xb - xa, Math.abs(py(0) - py(d.height)));
        ctx.setLineDash([]);
        for (const cc of d.c ?? []) {
          const sx = px(cc);
          const sy = py(d.height);
          ctx.setLineDash([3, 3]);
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(sx, py(0));
          ctx.lineTo(sx, sy);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = c.curve2;
          ctx.strokeStyle = c.paper;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(sx, sy - 6);
          ctx.lineTo(sx + 6, sy);
          ctx.lineTo(sx, sy + 6);
          ctx.lineTo(sx - 6, sy);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
      }

      drawGraph(ctx, plot, p, c);

      // the current x: a dashed guide and the point (x, f(x))
      ctx.save();
      ctx.strokeStyle = c.ink2;
      ctx.lineWidth = 1.2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(px(x), box.y);
      ctx.lineTo(px(x), box.y + box.h);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = c.ink;
      ctx.strokeStyle = c.paper;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(px(x), py(d.fx), 4.4, 0, 2 * Math.PI);
      ctx.fill();
      ctx.stroke();
      ctx.font = `600 12px ${c.fontUi}`;
      ctx.direction = 'ltr';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'bottom';
      ctx.fillStyle = c.ink;
      ctx.fillText('y = f(t)', box.x, box.y - 6);
      ctx.restore();
    }

    // ----- bottom panel: F
    if (botPlot) {
      const plot = botPlot;
      const { box, px, py } = plot;
      drawAxes(ctx, plot, grid);
      ctx.save();
      ctx.strokeStyle = c.ink2;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(box.x, py(0));
      ctx.lineTo(box.x + box.w, py(0));
      ctx.stroke();
      ctx.restore();
      drawCurve(ctx, plot, p.F!, { color: c.curve, width: 2.4, samples: 240 });

      if (s.showTangent) {
        const h = 0.2 * (p.b - p.a);
        ctx.save();
        ctx.beginPath();
        ctx.rect(box.x, box.y, box.w, box.h);
        ctx.clip();
        ctx.strokeStyle = c.curve2;
        ctx.lineWidth = 2.2;
        const seg = (x0: number, x1: number, slope: number, dash: number[]) => {
          ctx.setLineDash(dash);
          ctx.beginPath();
          ctx.moveTo(px(x0), py(Fx + slope * (x0 - x)));
          ctx.lineTo(px(x1), py(Fx + slope * (x1 - x)));
          ctx.stroke();
        };
        if (d.jump) {
          seg(x - h, x, d.left, [7, 4]);
          seg(x, x + h, d.right, []);
        } else seg(x - h, x + h, d.left, []);
        ctx.restore();
      }

      ctx.save();
      ctx.strokeStyle = c.ink2;
      ctx.lineWidth = 1.2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(px(x), box.y);
      ctx.lineTo(px(x), box.y + box.h);
      ctx.stroke();
      ctx.restore();
      drawMarker(ctx, plot, x, Fx, c.accent, { radius: 5 });
      ctx.save();
      ctx.font = `600 12px ${c.fontUi}`;
      ctx.direction = 'ltr';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'bottom';
      ctx.fillStyle = c.ink;
      ctx.fillText('y = F(x)', box.x, box.y - 6);
      ctx.restore();
    }
  };

  const { canvasRef, invalidate, viewRef } = useFigureCanvas(draw, { worldWidth: 1.1, worldHeight: 1, animate: false });
  useEffect(invalidate, [s]);

  const moveTo = (e: PointerEvent) => {
    const view = viewRef.current;
    if (!view) return;
    const canvas = e.currentTarget as HTMLCanvasElement;
    const { topPlot } = geometry(view, s);
    const sx = e.clientX - canvas.getBoundingClientRect().left;
    const xv = topPlot.x.min + ((sx - topPlot.box.x) / topPlot.box.w) * (topPlot.x.max - topPlot.x.min);
    const k = kOf(p, xv);
    if (k !== s.k) userSet({ ...s, k });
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
      userSet({ ...s, k: clampK(s.k + step) });
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      e.preventDefault();
      userSet({ ...s, k: clampK(s.k - step) });
    }
  };

  const offered = props.presets ?? [];
  return (
    <SimShell
      fig={props.id}
      label={`איור חי: למעלה הגרף של ${p.label}, ${p.formula}, על הקטע [${decimal(p.a)}, ${decimal(p.b)}], עם השטח המסומן מ-${decimal(p.a)} עד x = ${xText} (חיובי בירוק מקווקו באלכסון אחד, שלילי בכתום באלכסון הפוך)${
        s.showF ? `; למטה הגרף של F(x), הצבירה, והנקודה (${xText}, ${FText})` : ''
      }. F(x) = ${FText}, f(x) = ${fText}. במקלדת: חצים מזיזים את x.`}
      canvasRef={canvasRef}
      aspect={s.showF ? (narrow ? 0.85 : 1.1) : narrow ? 1.2 : 1.5}
      live={live}
      tasks={tasks}
      cursor="ew-resize"
      onKeyDown={onKeyDown}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onReset={() => {
        setS(fresh(props));
        meanKs.current.clear();
        setLive('האיור אופס.');
      }}
      readout={
        <>
          <span data-readout="x">
            <b class="q">
              <M>{'x = '}</M>
              <span data-value data-num={String(d.x)}><M>{xText}</M></span>
            </b>
          </span>
          <span data-readout="F">
            <b class="q">
              <M>{'F(x) = '}</M>
              <span data-value data-num={String(d.Fx)}><M>{FText}</M></span>
            </b>
          </span>
          <span data-readout="f">
            <b class="q">
              <M>{'f(x) = '}</M>
              <span data-value data-num={String(d.fx)}><M>{fText}</M></span>
            </b>
          </span>
          <span data-readout="slope">
            שיפוע <M>F</M> לפי מנת הפרשים (בדיקה, לא הוכחה): ימנית{' '}
            <b class="q" data-right={d.qRight === null ? '' : String(d.qRight)}>
              <M>{slopeR}</M>
            </b>
            , שמאלית{' '}
            <b class="q" data-left={d.qLeft === null ? '' : String(d.qLeft)}>
              <M>{slopeL}</M>
            </b>
          </span>
          {cornerText && (
            <span data-readout="corner">
              <MathText text={cornerText} />
            </span>
          )}
          {s.meanRect && (
            <span data-readout="mean">
              {d.height === null ? (
                <>ב-<M>x = a</M> אין קטע.</>
              ) : (
                <>
                  גובה המלבן <b class="q"><M>{`F(x)/(x − a) = ${decimal(d.height)}`}</M></b>
                  {d.c === null ? (
                    <>
                      ; ‏<span>
                        <M>f</M> אינה רציפה בקטע, ואין הבטחה לנקודה <M>c</M>.
                      </span>
                      <span data-c hidden>
                        אין
                      </span>
                    </>
                  ) : (
                    <>
                      ; נקודות <b class="q"><M>{'c'}</M></b> עם <b class="q"><M>{'f(c) = F(x)/(x − a)'}</M></b>:{' '}
                      <b class="q" data-c>
                        <M>{cText}</M>
                      </b>
                    </>
                  )}
                </>
              )}
            </span>
          )}
        </>
      }
      controls={
        <>
          {offered.length > 1 && (
            <div class="group" role="group" aria-label="הפונקציה">
              {offered.filter(isId).map((id) => (
                <Toggle key={id} label={PRESETS[id].label} on={s.preset === id} onChange={() => id !== s.preset && userSet({ ...s, preset: id })} />
              ))}
            </div>
          )}
          <WideSlider
            label="x: הקצה העליון של השטח הנצבר"
            value={s.k}
            min={0}
            max={K}
            step={1}
            format={(v) => smallText(xOf(p, v))}
            onChange={(v) => userSet({ ...s, k: clampK(v) })}
          />
        </>
      }
    />
  );
}

const TASK_LABEL: Record<string, string> = {
  'drag-x': 'הזיזו את x, וראו איך השטח המסומן ואיך הנקודה על הגרף של F משתנים יחד.',
  corner: 'הציבו את x בנקודת הקפיצה של f, כשהמשיק מוצג, וראו ש-F מקבלת שני שיפועים שונים.',
  'mean-point': 'כשהמלבן הממוצע מוצג, הזיזו את x לשני מקומות שונים, וראו שבכל אחד יש נקודה c בקטע עם f(c) שווה לגובה המלבן.',
};
