/**
 * HalfAngle: lesson 2.4's figure of the substitution t = tan(x/2), in two modes.
 *
 * Mode `circle`: the unit circle, the point P = (cos x, sin x) (filled, ink), the point S = (−1, 0) (hollow), the line SP
 * meeting the vertical axis at (0, t) with t = tan(x/2) (a filled point in the limit, green, colour), the angle x at the
 * centre and x/2 at S marked by arcs. x is clamped to ±(π − 0.02); as |x| → π the point (0, t) leaves the view and an
 * arrow with "t → ∞" / "t → −∞" appears. The read-out sets 2t/(1 + t²) next to sin x and (1 − t²)/(1 + t²) next to cos x
 * (closed forms, equal; the second number of each pair is the library sine / cosine, shown to check the identity).
 *
 * Mode `glue`: on [−3π, 3π], the graph of 1/(2 + cos x) (ink, small panel on top) and, in the main panel, the naive
 * antiderivative G(x) = (2/√3)·arctan(tan(x/2)/√3) (warm, dashed, one branch per interval ((2k−1)π, (2k+1)π), with
 * hollow points at its jumps at ±π and the ends ±3π) and, once `glued` is on, the glued antiderivative (green, solid):
 * the branch shifted by (2π/√3)·k, continuous, G(x + 2π) = G(x) + 2π/√3. The values are closed forms, not integrals.
 *
 * Use:   <Spread figure={HalfAngle} figureProps={{ mode: 'circle', x: 1, tasks: ['near-pi'] }}>
 *        <Step fig="fig-2-4a" set={{ mode: 'glue', x: 0, glued: false }}>
 *
 * PROPS (all optional; `id` is added by the Spread)
 *   mode   'circle' | 'glue'. Default 'circle'.
 *   x      the angle (circle: clamped to ±(π − 0.02); glue: in [−3π, 3π]), snapped to the slider's 200 steps.
 *          Default 1 (circle) and 0 (glue).
 *   glued  glue mode: the glued antiderivative is drawn (the toggle "הדביקו"). Default false.
 *   tasks  task ids below.
 * STEP KEYS  mode, x, glued (as the props). A step never ticks a task. Setting `mode` without `x` puts x at the
 *   mode's default.
 * CONTROLS   slider x (dir="ltr"); dragging on the canvas (circle: the angle of the pointer; glue: its abscissa); ← →
 *   move x (Shift ×10); in glue mode the toggle "הדביקו"; reset ↺ "איפוס". There are no chips for the mode: a lesson
 *   switches mode with a Step or uses two figures.
 *   Readouts carry data-readout; numbers in [data-value] with the double in [data-num].
 *   circle: "x", "t", "sin" (data-num = 2t/(1+t²), data-ref = sin x), "cos" (data-num = (1−t²)/(1+t²), data-ref = cos x),
 *           "far" (present only when the point (0, t) is out of the view, |t| > 2.2).
 *   glue:   "x", "naive" (G(2π) − G(0) for the naive branch formula: 0), "glued" (present always; data-num is
 *           2π/√3 only while the gluing is on, else empty), "cursor" (naiveG(x) and, when on, gluedG(x)).
 * TASKS (ticked only by the learner's own action, never by a text step nor in the exact state the last step produced)
 *   near-pi    circle: the learner moved x to |x| > 3.
 *   glue-jump  glue: the learner turned the gluing on.
 * The canvas loop honours motionAllowed(); nothing moves by itself.
 */

import { useEffect, useRef, useState } from 'preact/hooks';
import { fromT, glueIntegrand, gluedG, halfAngle, naiveG } from '~/math/measure';
import { markTask } from '~/progress/store';
import { subscribeSteps, type StepState } from '~/ui/steps';
import { useFigureCanvas, type FrameInfo, type View } from './core/canvas';
import { withAlpha } from './core/ink';
import { drawAxes, insetBox, makePlot, type Plot } from './core/plot';
import { decimal, useNarrow } from './core/riemann-draw';
import { MathText } from './core/MathText';
import SimShell, { Toggle, WideSlider, type TaskDef } from './core/SimShell';
import { Eq, Ref, piMultiple } from './measure/Eq';
import { MINUS, clampInt, dot, gridPalette, label, strokeCurve, vline, zeroLines } from './measure/common';

const K = 200;
const PI = Math.PI;
const SQRT3 = Math.sqrt(3);
const X_CIRCLE = PI - 0.02;
const X_GLUE = 3 * PI;
/** the circle view: x in ±2.1 and y in ±2.2 of the math plane */
const VIEW_Y = 2.2;
const VIEW_X = 2.1;

type Mode = 'circle' | 'glue';
const isMode = (v: unknown): v is Mode => v === 'circle' || v === 'glue';
const xMax = (m: Mode) => (m === 'circle' ? X_CIRCLE : X_GLUE);
const xOf = (m: Mode, k: number) => -xMax(m) + (2 * xMax(m) * k) / K;
const kOf = (m: Mode, x: number) => clampInt(((x + xMax(m)) / (2 * xMax(m))) * K, 0, K);
const defaultX = (m: Mode) => (m === 'circle' ? 1 : 0);

interface State {
  mode: Mode;
  k: number;
  glued: boolean;
}

export interface HalfAngleProps {
  id: string;
  mode?: Mode;
  x?: number;
  glued?: boolean;
  tasks?: string[];
}

const fresh = (props: HalfAngleProps): State => {
  const mode = isMode(props.mode) ? props.mode : 'circle';
  return { mode, k: kOf(mode, typeof props.x === 'number' ? props.x : defaultX(mode)), glued: props.glued ?? false };
};

function applyStep(prev: State, st: StepState): State {
  const next = { ...prev };
  if (isMode(st.mode) && st.mode !== prev.mode) {
    next.mode = st.mode;
    next.k = kOf(st.mode, defaultX(st.mode));
  }
  if (typeof st.x === 'number') next.k = kOf(next.mode, st.x);
  if (typeof st.glued === 'boolean') next.glued = st.glued;
  return next;
}

const keyOf = (s: State) => `${s.mode}|${s.k}|${s.glued}`;

const piLabel = (k: number) => (k === 0 ? '0' : k === 1 ? 'π' : k === -1 ? `${MINUS}π` : k < 0 ? `${MINUS}${-k}π` : `${k}π`);

function circleGeometry(view: View) {
  const scale = Math.min(view.w / (2 * VIEW_X), view.h / (2 * VIEW_Y));
  const cx = view.w / 2;
  const cy = view.h / 2;
  return { scale, cx, cy, px: (x: number) => cx + x * scale, py: (y: number) => cy - y * scale };
}

function glueGeometry(view: View): { top: Plot; main: Plot } {
  const narrow = view.w < 420;
  const l = narrow ? 34 : 42;
  const topH = view.h * 0.26;
  const xs = Array.from({ length: 7 }, (_, i) => (i - 3) * PI);
  const xAxis = (labels: boolean) => ({ min: -3 * PI - 0.35, max: 3 * PI + 0.35, ticks: xs, format: (v: number) => (labels ? piLabel(Math.round(v / PI)) : '') });
  const top = makePlot(insetBox({ x: 0, y: 20, w: view.w, h: topH }, { l, r: 14, t: 0, b: 4 }), xAxis(false), {
    min: 0.2,
    max: 1.1,
    ticks: [1 / 3, 1],
    format: (v) => (v > 0.5 ? '1' : '1/3'),
  });
  const mainY = 20 + topH + 22;
  const main = makePlot(insetBox({ x: 0, y: mainY, w: view.w, h: view.h - mainY }, { l, r: 14, t: 0, b: 26 }), xAxis(true), {
    min: -6.4,
    max: 6.4,
    ticks: [-6, -3, 0, 3, 6],
    format: (v) => decimal(v, 0),
  });
  return { top, main };
}

export default function HalfAngle(props: HalfAngleProps) {
  const [s, setS] = useState<State>(() => fresh(props));
  const [live, setLive] = useState('');
  const stepKey = useRef<string | null>(null);
  const dragging = useRef(false);
  const narrow = useNarrow();
  const has = (t: string) => props.tasks?.includes(t) ?? false;

  const circle = s.mode === 'circle';
  const x = xOf(s.mode, s.k);
  const t = halfAngle(x);
  const trig = fromT(t);
  const far = circle && Math.abs(t) > VIEW_Y;
  const tasks: TaskDef[] = (props.tasks ?? []).map((id) => ({ id, label: <MathText text={TASK_LABEL[id] ?? id} /> }));

  /** The learner's own change: the only path that can tick a task (see the header). */
  const userSet = (next: State) => {
    setS(next);
    if (keyOf(next) === stepKey.current) return;
    if (has('near-pi') && next.mode === 'circle' && next.k !== s.k && Math.abs(xOf('circle', next.k)) > 3) markTask(`${props.id}:near-pi`);
    if (has('glue-jump') && next.mode === 'glue' && next.glued && !s.glued) markTask(`${props.id}:glue-jump`);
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

  const naiveDiff = Math.abs(naiveG(2 * PI) - naiveG(0)) < 1e-12 ? 0 : naiveG(2 * PI) - naiveG(0);
  const gluedDiff = gluedG(2 * PI) - gluedG(0);
  const nx = naiveG(x);
  const gx = gluedG(x);

  useEffect(() => {
    const id = setTimeout(() => {
      setLive(
        circle
          ? `x = ${decimal(x, 3)}, t = ${far ? (t > 0 ? 'גדול מאוד' : 'שלילי וגדול בערכו המוחלט') : decimal(t, 3)}. 2t/(1+t²) = ${decimal(trig.sin, 4)}, sin x = ${decimal(Math.sin(x), 4)}.`
          : `x = ${decimal(x, 3)}. ${s.glued ? `אחרי ההדבקה G(2π) − G(0) = ${decimal(gluedDiff, 4)}.` : 'בלי ההדבקה G(2π) − G(0) = 0, ולכן הפונקציה קופצת.'}`,
      );
    }, 300);
    return () => clearTimeout(id);
  }, [s]);

  const draw = ({ ctx, view, palette: c }: FrameInfo) => {
    if (circle) {
      const g = circleGeometry(view);
      const { px, py, scale } = g;
      ctx.save();
      ctx.beginPath();
      ctx.rect(px(-VIEW_X), py(VIEW_Y), 2 * VIEW_X * scale, 2 * VIEW_Y * scale);
      ctx.clip();
      // axes
      ctx.strokeStyle = withAlpha(c.ink3, 0.55);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(px(-VIEW_X), py(0));
      ctx.lineTo(px(VIEW_X), py(0));
      ctx.moveTo(px(0), py(-VIEW_Y));
      ctx.lineTo(px(0), py(VIEW_Y));
      ctx.stroke();
      // the circle
      ctx.strokeStyle = c.curve;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(px(0), py(0), scale, 0, 2 * PI);
      ctx.stroke();
      const Px = Math.cos(x);
      const Py = Math.sin(x);
      // the radius OP
      ctx.strokeStyle = c.ink2;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(px(0), py(0));
      ctx.lineTo(px(Px), py(Py));
      ctx.stroke();
      // the line S P (extended to the vertical axis)
      const ty = Math.max(-VIEW_Y * 1.5, Math.min(VIEW_Y * 1.5, t));
      ctx.strokeStyle = c.curve2;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(px(-1), py(0));
      ctx.lineTo(px(0), py(ty));
      ctx.stroke();
      // the angle x at the centre and x/2 at S
      ctx.strokeStyle = c.ink;
      ctx.lineWidth = 1.6;
      if (Math.abs(x) > 0.05) {
        ctx.beginPath();
        ctx.arc(px(0), py(0), 0.26 * scale, 0, -x, x > 0);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(px(-1), py(0), 0.42 * scale, 0, -x / 2, x > 0);
        ctx.stroke();
      }
      ctx.restore();
      if (Math.abs(x) > 0.2) {
        label(ctx, 'x', px(0.4 * Math.cos(x / 2)), py(0.4 * Math.sin(x / 2)), c, { align: 'center', base: 'middle', size: 13 });
        label(ctx, 'x/2', px(-1 + 0.66 * Math.cos(x / 4)), py(0.66 * Math.sin(x / 4)), c, { align: 'center', base: 'middle', size: 12 });
      }
      // points: S hollow, P filled, (0, t) filled green
      dot(ctx, px(-1), py(0), 5.2, c.curve, c.paper, true);
      label(ctx, 'S', px(-1) - 8, py(0) + 16, c, { align: 'right', base: 'top' });
      dot(ctx, px(Px), py(Py), 5.4, c.curve, c.paper);
      label(ctx, 'P', px(Px) + (Px >= 0 ? 8 : -8), py(Py) + (Py >= 0 ? -6 : 14), c, { align: Px >= 0 ? 'left' : 'right', base: 'bottom' });
      if (!far) {
        dot(ctx, px(0), py(t), 5.6, c.limit, c.paper);
        label(ctx, 't', px(0) + 9, py(t) + (t >= 0 ? -4 : 14), c, { color: c.limit, align: 'left', base: 'bottom' });
      } else {
        // the point has left the view: an arrow at the edge
        const up = t > 0;
        const ay = up ? py(VIEW_Y) + 22 : py(-VIEW_Y) - 22;
        ctx.save();
        ctx.fillStyle = c.limit;
        ctx.strokeStyle = c.limit;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(px(0), ay + (up ? 18 : -18));
        ctx.lineTo(px(0), ay);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(px(0), ay + (up ? -6 : 6));
        ctx.lineTo(px(0) - 6, ay + (up ? 4 : -4));
        ctx.lineTo(px(0) + 6, ay + (up ? 4 : -4));
        ctx.closePath();
        ctx.fill();
        ctx.restore();
        label(ctx, up ? 't → ∞' : `t → ${MINUS}∞`, px(0) + 12, ay + (up ? 8 : -2), c, { color: c.limit, align: 'left', base: 'middle' });
      }
      return;
    }

    // ----- glue mode
    const { top, main } = glueGeometry(view);
    const grid = gridPalette(c);
    drawAxes(ctx, top, grid);
    strokeCurve(ctx, top, glueIntegrand, { color: c.curve, width: 2.4 });
    label(ctx, 'y = 1/(2 + cos x)', top.box.x, top.box.y - 4, c);
    vline(ctx, top, x, c.ink2, [4, 4]);
    drawAxes(ctx, main, grid);
    zeroLines(ctx, main, c.ink2);
    label(ctx, 'y = G(x)', main.box.x, main.box.y - 6, c);
    // the naive branches
    for (const k of [-1, 0, 1]) {
      const ctr = 2 * k * PI;
      strokeCurve(ctx, main, naiveG, { color: c.eps, width: 2.4, dash: [8, 5], x0: ctr - PI, x1: ctr + PI });
      dot(ctx, main.px(ctr - PI), main.py(-PI / SQRT3), 4.6, c.eps, c.paper, true);
      dot(ctx, main.px(ctr + PI), main.py(PI / SQRT3), 4.6, c.eps, c.paper, true);
    }
    if (s.glued) strokeCurve(ctx, main, gluedG, { color: c.limit, width: 2.8 });
    // the cursor
    vline(ctx, main, x, c.ink2, [4, 4]);
    dot(ctx, main.px(x), main.py(nx), 4.6, c.eps, c.paper);
    if (s.glued) dot(ctx, main.px(x), main.py(gx), 5, c.limit, c.paper);
  };

  const { canvasRef, invalidate, viewRef } = useFigureCanvas(draw, { worldWidth: 1.3, worldHeight: 1, animate: false });
  useEffect(invalidate, [s]);

  const moveTo = (e: PointerEvent) => {
    const view = viewRef.current;
    if (!view) return;
    const canvas = e.currentTarget as HTMLCanvasElement;
    const rect = canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    let xv: number;
    if (circle) {
      const g = circleGeometry(view);
      xv = Math.atan2(-(sy - g.cy), sx - g.cx);
    } else {
      const { main } = glueGeometry(view);
      xv = main.x.min + ((sx - main.box.x) / main.box.w) * (main.x.max - main.x.min);
    }
    const k = kOf(s.mode, xv);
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
      userSet({ ...s, k: clampInt(s.k + step, 0, K) });
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      e.preventDefault();
      userSet({ ...s, k: clampInt(s.k - step, 0, K) });
    }
  };

  const xTextOf = (v: number) => {
    const m = piMultiple(v);
    return m === null ? decimal(v, 3) : m === '0' ? '0' : `${m} ≈ ${decimal(v, 3)}`;
  };
  const tText = far ? (t > 0 ? '∞' : `${MINUS}∞`) : decimal(t, 4);

  return (
    <SimShell
      fig={props.id}
      label={
        circle
          ? `איור חי: מעגל היחידה, הנקודה P = (cos x, sin x), הנקודה S = (−1, 0) והישר SP החותך את הציר האנכי בנקודה (0, t), כאשר t = tan(x/2). עכשיו x = ${decimal(x, 3)} ו-t = ${tText}. 2t/(1+t²) = ${decimal(trig.sin, 4)} ושווה ל-sin x; (1−t²)/(1+t²) = ${decimal(trig.cos, 4)} ושווה ל-cos x. במקלדת: חצים מזיזים את x.`
          : `איור חי: למעלה הגרף של 1/(2 + cos x) על [−3π, 3π]; למטה הפונקציה הקדומה G(x) = (2/√3)·arctan(tan(x/2)/√3) בקו מקווקו, עם קפיצות ב-±π, ואחרי ההדבקה (${s.glued ? 'מופעלת' : 'כבויה'}) הפונקציה הרציפה בירוק. G(2π) − G(0) הוא 0 בלי ההדבקה ו-2π/√3 אחריה. במקלדת: חצים מזיזים את x.`
      }
      canvasRef={canvasRef}
      aspect={circle ? (narrow ? 1 : 1.15) : narrow ? 0.95 : 1.3}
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
      readout={
        circle ? (
          <>
            <span data-readout="x">
              <Eq lhs="x = " num={String(x)}>{decimal(x, 3)}</Eq>
            </span>
            <span data-readout="t">
              <Eq lhs="t = tan(x/2) = " num={String(t)}>{tText}</Eq>
            </span>
            <span data-readout="sin" data-ref={String(Math.sin(x))}>
              <Eq lhs="2t/(1 + t²) = " num={String(trig.sin)}>{decimal(trig.sin, 4)}</Eq>
              {' ליד '}
              <Ref>{`sin x = ${decimal(Math.sin(x), 4)}`}</Ref>
            </span>
            <span data-readout="cos" data-ref={String(Math.cos(x))}>
              <Eq lhs="(1 − t²)/(1 + t²) = " num={String(trig.cos)}>{decimal(trig.cos, 4)}</Eq>
              {' ליד '}
              <Ref>{`cos x = ${decimal(Math.cos(x), 4)}`}</Ref>
            </span>
            {far && (
              <span data-readout="far">
                כש-<Ref>|x| → π</Ref> הנקודה <Ref>(0, t)</Ref> בורחת מהתצוגה: <Ref>{t > 0 ? 't → ∞' : `t → ${MINUS}∞`}</Ref>, ו-<Ref>sin x</Ref>, <Ref>cos x</Ref> עדיין מתקבלים מהנוסחאות.
              </span>
            )}
          </>
        ) : (
          <>
            <span data-readout="x">
              <Eq lhs="x = " num={String(x)}>{xTextOf(x)}</Eq>
            </span>
            <span data-readout="naive" data-num={String(naiveDiff)}>
              בלי ההדבקה: <Eq lhs="G(2π) − G(0) = " num={String(naiveDiff)}>{decimal(naiveDiff, 4)}</Eq>
              {'. הפונקציה קופצת ב-'}<Ref>±π</Ref>{', ולכן ההפרש הזה אינו האינטגרל של '}<Ref>1/(2 + cos x)</Ref>{' על '}<Ref>[0, 2π]</Ref>{'.'}
            </span>
            <span data-readout="glued" data-num={s.glued ? String(gluedDiff) : ''}>
              {s.glued ? (
                <>
                  אחרי ההדבקה: <Eq lhs="G(2π) − G(0) = 2π/√3 ≈ " num={String(gluedDiff)}>{decimal(gluedDiff, 4)}</Eq>
                </>
              ) : (
                <>הדביקו כדי לראות את הפרש הערכים של הפונקציה הרציפה.</>
              )}
            </span>
            <span data-readout="cursor">
              <Ref>{`G(x) = ${decimal(nx, 4)}`}</Ref>
              {s.glued && (
                <>
                  {', מודבקת: '}
                  <Ref>{decimal(gx, 4)}</Ref>
                </>
              )}
            </span>
          </>
        )
      }
      controls={
        <>
          {!circle && <Toggle label="הדביקו" on={s.glued} onChange={(v) => userSet({ ...s, glued: v })} />}
          <WideSlider
            label={circle ? 'x: הזווית במרכז' : 'x: הנקודה על הציר'}
            value={s.k}
            min={0}
            max={K}
            step={1}
            format={(v) => `⁦${xTextOf(xOf(s.mode, v))}⁩`}
            onChange={(v) => userSet({ ...s, k: clampInt(v, 0, K) })}
          />
        </>
      }
    />
  );
}

const TASK_LABEL: Record<string, string> = {
  'near-pi': 'הזיזו את x קרוב מאוד ל-π (|x| גדול מ-3) וראו מה קורה לנקודה (0, t) ולערכים של sin x ושל cos x.',
  'glue-jump': 'הפעילו את ההדבקה וראו איך הקפיצות נעלמות ו-G(2π) − G(0) הופך מ-0 ל-2π/√3.',
};
