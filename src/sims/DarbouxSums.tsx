/**
 * DarbouxSums: chapter 1's figure of lower and upper Darboux sums (lessons 1.1-1.3). The graph of a preset f on [a, b],
 * a partition P (n equal parts, plus the points the learner adds), over every interval [xᵢ₋₁, xᵢ] the lower rectangle
 * (height mᵢ = inf, --delta, filled), the upper rectangle (height Mᵢ = sup, --eps, outlined) and the gap between them
 * hatched; in `riemann` mode the tags ξᵢ as filled points and the rectangles of the Riemann sum. The read-out gives
 * L(f,P), U(f,P), U − L, λ(P) and, in `riemann` mode, S(f,P,ξ), as exact fractions when the preset and the partition
 * are rational (the fraction and its 4-place decimal), else as 4 decimals. All bounds are closed forms
 * (src/math/riemann.ts), never a maximum over a grid. The Dirichlet and Riemann functions are drawn as a finite sample
 * of dots (Riemann's up to denominator 40): the caption must say so; a Riemann sum is a probe, not the integral.
 *
 * Use:   <Spread figure={DarbouxSums} figureProps={{ preset: 'x2', n: 4, show: 'both', allowRefine: true,
 *                                                    target: 0.1, tasks: ['refine-up', 'gap-below'] }}>
 *        <Step fig="fig-1-2a" set={{ n: 8, show: 'upper', refine: [0.5] }}>
 *
 * PROPS (all optional except `preset`; `id` is added by the Spread)
 *   preset       'x2' | 'sqrt' | 'step' | 'dirichlet' | 'riemann' | 'sinrecip' | 'sgn' | 'exp' | 'sin' | 'removable'
 *   n            the number of equal parts, 1 … 64. Default 4.
 *   show         'lower' | 'upper' | 'both' | 'riemann'. Default 'both'.
 *   tag          'left' | 'right' | 'mid' | 'random': the tags ξᵢ of `riemann` mode. Default 'left'.
 *   allowRefine  a click or tap on the plot adds a partition point (snapped to 1/64 of the width), Enter bisects the
 *                widest interval, and the button "חצו את הקטע הרחב ביותר" does the same. Default false.
 *   target       a number ε for the tasks `gap-below` and `tags-agree`.
 *   tasks        task ids below.
 * STEP KEYS  preset, n, show, tag, refine (an array of points to add). `preset` and `n` first reset the partition to
 *   uniform (n parts), then `refine` adds its points; a step with only show or tag leaves the partition alone.
 *   A step never ticks a task.
 * CONTROLS   slider n (dir="ltr"), chips lower | upper | both | Riemann sum, in `riemann` mode chips left | right |
 *   mid | random, the refine button when allowRefine, and the reset button ↺ "איפוס" (back to the props' state).
 *   The slider sets a uniform partition: it discards the added points.
 *   Readouts carry data-readout = "L" | "U" | "gap" | "mesh" | "S" | "refine" | "note" | "legend"; the number inside
 *   is [data-value], its double in [data-num]. "refine" appears after a refinement: [data-dl], [data-du] are the
 *   changes of L and U (↑ for L when it grew, ↓ for U when it fell).
 * TASKS (ticked only by the learner's own action, never by a text step nor in the exact state the last step produced)
 *   refine-up      a refinement by the learner raised L or lowered U.
 *   gap-below      U − L < target after the learner's action.
 *   dirichlet-gap  preset dirichlet, the learner set n ≥ 16, and the gap is still 1.
 *   tags-agree     show riemann, target given, and the sums with left, right and mid tags are all within target of
 *                  each other, after the learner's action.
 * Nothing moves by itself, so there is no animation for motionAllowed() to gate; the canvas loop honours it.
 */

import { useEffect, useRef, useState } from 'preact/hooks';
import {
  PRESETS,
  PRESET_IDS,
  asFraction,
  lowerSum,
  mesh,
  randomTags,
  refine,
  riemannSum,
  tagPoints,
  uniformPartition,
  upperSum,
  type Partition,
  type PresetId,
} from '~/math/riemann';
import { markTask } from '~/progress/store';
import { subscribeSteps, type StepState } from '~/ui/steps';
import { useFigureCanvas, type FrameInfo, type View } from './core/canvas';
import { withAlpha } from './core/ink';
import { drawAxes, insetBox, makePlot, type Plot } from './core/plot';
import { WINDOW, decimal, drawGraph, hatch, ltr, sumText, useNarrow, xTicksOf } from './core/riemann-draw';
import { M, MathText } from './core/MathText';
import SimShell, { Toggle, WideSlider, type TaskDef } from './core/SimShell';

type Show = 'lower' | 'upper' | 'both' | 'riemann';
type TagKind = 'left' | 'right' | 'mid' | 'random';

const N_MAX = 64;
/** a click lands on a multiple of 1/SNAP of the width: the points stay rational */
const SNAP = 64;
const SHOWS: Show[] = ['lower', 'upper', 'both', 'riemann'];
const TAGS: TagKind[] = ['left', 'right', 'mid', 'random'];
const SHOW_LABEL: Record<Show, string> = { lower: 'תחתון', upper: 'עליון', both: 'שניהם', riemann: 'סכום רימן' };
const TAG_LABEL: Record<TagKind, string> = { left: 'שמאלית', right: 'ימנית', mid: 'אמצעית', random: 'אקראית' };

const isId = (v: unknown): v is PresetId => typeof v === 'string' && (PRESET_IDS as string[]).includes(v);
const isShow = (v: unknown): v is Show => typeof v === 'string' && (SHOWS as string[]).includes(v);
const isTag = (v: unknown): v is TagKind => typeof v === 'string' && (TAGS as string[]).includes(v);
const clampN = (v: number) => Math.max(1, Math.min(N_MAX, Math.round(v)));

interface State {
  preset: PresetId;
  n: number;
  /** the points added to the uniform partition */
  extra: number[];
  show: Show;
  tag: TagKind;
  seed: number;
  /** the change of L and U caused by the last refinement by hand */
  last: { dL: number; dU: number } | null;
}

export interface DarbouxSumsProps {
  id: string;
  preset: PresetId;
  n?: number;
  show?: Show;
  tag?: TagKind;
  allowRefine?: boolean;
  target?: number;
  tasks?: string[];
}

const fresh = (p: DarbouxSumsProps): State => ({
  preset: isId(p.preset) ? p.preset : 'x2',
  n: clampN(p.n ?? 4),
  extra: [],
  show: isShow(p.show) ? p.show : 'both',
  tag: isTag(p.tag) ? p.tag : 'left',
  seed: 1,
  last: null,
});

const partitionOf = (s: State): Partition => {
  const p = PRESETS[s.preset];
  return s.extra.reduce((P, x) => refine(P, x), uniformPartition(p.a, p.b, s.n));
};

function applyStep(prev: State, st: StepState): State {
  const next: State = { ...prev, last: null };
  if (isId(st.preset)) {
    next.preset = st.preset;
    next.extra = [];
  }
  if (typeof st.n === 'number') {
    next.n = clampN(st.n);
    next.extra = [];
  }
  if (isShow(st.show)) next.show = st.show;
  if (isTag(st.tag)) next.tag = st.tag;
  if (Array.isArray(st.refine)) next.extra = [...next.extra, ...st.refine.filter((x): x is number => typeof x === 'number')];
  return next;
}

const keyOf = (s: State) => `${s.preset}|${s.n}|${s.extra.join(',')}|${s.show}|${s.tag}|${s.seed}`;

interface Sums {
  P: Partition;
  L: number;
  U: number;
  lambda: number;
  xi: number[];
  S: number;
  /** the three standard tags, for the tags-agree task */
  spread: number;
  rationalP: boolean;
}

function sumsOf(s: State): Sums {
  const p = PRESETS[s.preset];
  const P = partitionOf(s);
  const xi = s.tag === 'random' ? randomTags(P, s.seed) : tagPoints(P, s.tag);
  const three = (['left', 'right', 'mid'] as const).map((t) => riemannSum(p, P, t));
  return {
    P,
    L: lowerSum(p, P),
    U: upperSum(p, P),
    lambda: mesh(P),
    xi,
    S: riemannSum(p, P, xi),
    spread: Math.max(...three) - Math.min(...three),
    rationalP: P.every((x) => asFraction(x, 1000) !== null),
  };
}

function geometry(view: View, id: PresetId) {
  const p = PRESETS[id];
  const narrow = view.w < 420;
  const box = insetBox({ x: 0, y: 0, w: view.w, h: view.h }, { l: narrow ? 34 : 44, r: 14, t: 14, b: 30 });
  const pad = 0.04 * (p.b - p.a);
  const xt = xTicksOf(id, p);
  const win = WINDOW[id];
  return makePlot(
    box,
    { min: p.a - pad, max: p.b + pad, ticks: xt.map((t) => t.v), format: (v) => xt.find((t) => Math.abs(t.v - v) < 1e-9)?.t ?? '' },
    { min: win.y[0], max: win.y[1], ticks: win.yTicks, format: (v) => decimal(v, 2) },
  );
}

export default function DarbouxSums(props: DarbouxSumsProps) {
  const [s, setS] = useState<State>(() => fresh(props));
  const [live, setLive] = useState('');
  const stepKey = useRef<string | null>(null);
  const narrow = useNarrow();
  const has = (t: string) => props.tasks?.includes(t) ?? false;
  const target = props.target;

  const p = PRESETS[s.preset];
  const sums = sumsOf(s);
  const gap = sums.U - sums.L;
  const exact = p.rational && sums.rationalP;
  const exactS = exact && s.tag !== 'random';

  const tasks: TaskDef[] = (props.tasks ?? []).map((id) => ({ id, label: <MathText text={taskLabel(id, target)} /> }));

  /** The learner's own change: the only path that can tick a task (see the header). */
  const userSet = (next: State, refined?: { dL: number; dU: number }) => {
    setS(next);
    if (keyOf(next) === stepKey.current) return;
    const q = sumsOf(next);
    const g = q.U - q.L;
    if (has('refine-up') && refined && (refined.dL > 1e-12 || refined.dU < -1e-12)) markTask(`${props.id}:refine-up`);
    if (has('gap-below') && target !== undefined && g < target) markTask(`${props.id}:gap-below`);
    if (has('dirichlet-gap') && next.preset === 'dirichlet' && next.n >= 16 && Math.abs(g - 1) < 1e-9) markTask(`${props.id}:dirichlet-gap`);
    if (has('tags-agree') && next.show === 'riemann' && target !== undefined && q.spread < target) markTask(`${props.id}:tags-agree`);
  };

  const refineAt = (x: number) => {
    const P = sums.P;
    if (!(x > P[0] + 1e-12 && x < P[P.length - 1] - 1e-12) || P.some((v) => Math.abs(v - x) < 1e-12)) return;
    const next = { ...s, extra: [...s.extra, x] };
    const q = sumsOf(next);
    const last = { dL: q.L - sums.L, dU: q.U - sums.U };
    userSet({ ...next, last }, last);
  };

  const bisectWidest = () => {
    const P = sums.P;
    let k = 1;
    for (let i = 2; i < P.length; i++) if (P[i] - P[i - 1] > P[k] - P[k - 1] + 1e-12) k = i;
    refineAt((P[k - 1] + P[k]) / 2);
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

  const valText = (v: number, ex: boolean) => sumText(v, ex);
  const lText = valText(sums.L, exact);
  const uText = valText(sums.U, exact);
  const gText = valText(gap, exact);
  const lamText = valText(sums.lambda, sums.rationalP);
  const sText = valText(sums.S, exactS);
  const parts = sums.P.length - 1;

  useEffect(() => {
    const id = setTimeout(() => {
      setLive(
        [
          `${p.label}, ${parts} קטעים.`,
          `${ltr(`L = ${lText}`)}, ${ltr(`U = ${uText}`)}, ${ltr(`U − L = ${gText}`)}, ${ltr(`λ = ${lamText}`)}.`,
          s.show === 'riemann' ? `${ltr(`S = ${sText}`)}.` : '',
        ].join(' '),
      );
    }, 300);
    return () => clearTimeout(id);
  }, [s]);

  const draw = ({ ctx, view, palette: c }: FrameInfo) => {
    const plot = geometry(view, s.preset);
    const { box, px, py } = plot;
    drawAxes(ctx, plot, { ...c, rule: withAlpha(c.ink3, 0.18) });
    const y0 = py(0);
    ctx.save();
    ctx.strokeStyle = c.ink2;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(box.x, y0);
    ctx.lineTo(box.x + box.w, y0);
    ctx.stroke();
    ctx.restore();

    const P = sums.P;
    const rectBox = (x0: number, x1: number, ya: number, yb: number) => {
      const top = Math.min(py(ya), py(yb));
      return { x: px(x0), y: top, w: px(x1) - px(x0), h: Math.abs(py(ya) - py(yb)) };
    };
    const showLower = s.show === 'lower' || s.show === 'both';
    const showUpper = s.show === 'upper' || s.show === 'both';
    ctx.save();
    ctx.beginPath();
    ctx.rect(box.x, box.y - 2, box.w, box.h + 4);
    ctx.clip();
    if (s.show === 'riemann') {
      for (let i = 0; i < parts; i++) {
        const r = rectBox(P[i], P[i + 1], 0, p.f(sums.xi[i]));
        ctx.fillStyle = withAlpha(c.curve2, 0.2);
        ctx.fillRect(r.x, r.y, r.w, r.h);
        ctx.strokeStyle = c.curve2;
        ctx.lineWidth = r.w < 8 ? 0.8 : 1.4;
        ctx.strokeRect(r.x, r.y, r.w, r.h);
      }
    } else {
      for (let i = 0; i < parts; i++) {
        const [m, M] = p.bounds(P[i], P[i + 1]);
        const thin = px(P[i + 1]) - px(P[i]) < 8;
        if (showLower && m !== 0) {
          const r = rectBox(P[i], P[i + 1], 0, m);
          ctx.fillStyle = withAlpha(c.delta, 0.36);
          ctx.fillRect(r.x, r.y, r.w, r.h);
          ctx.strokeStyle = c.delta;
          ctx.lineWidth = thin ? 0.8 : 1.4;
          ctx.strokeRect(r.x, r.y, r.w, r.h);
        }
        if (s.show === 'both' && M > m) {
          const g = rectBox(P[i], P[i + 1], m, M);
          if (g.w < 4) {
            ctx.fillStyle = withAlpha(c.eps, 0.3);
            ctx.fillRect(g.x, g.y, g.w, g.h);
          } else {
            hatch(ctx, () => ctx.rect(g.x, g.y, g.w, g.h), g, c.eps, 1, 5, 1);
          }
        }
        if (showUpper && M !== 0) {
          const r = rectBox(P[i], P[i + 1], 0, M);
          if (s.show === 'upper') {
            ctx.fillStyle = c.epsBand;
            ctx.fillRect(r.x, r.y, r.w, r.h);
          }
          ctx.strokeStyle = c.eps;
          ctx.lineWidth = thin ? 1 : 2;
          ctx.strokeRect(r.x, r.y, r.w, r.h);
        }
      }
    }
    ctx.restore();

    drawGraph(ctx, plot, p, c);

    if (s.show === 'riemann') {
      for (let i = 0; i < parts; i++) {
        const x = px(sums.xi[i]);
        const y = py(p.f(sums.xi[i]));
        ctx.save();
        ctx.fillStyle = c.curve2;
        ctx.strokeStyle = c.paper;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(x, y, 3.6, 0, 2 * Math.PI);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }

    // the partition: a tick for each point; a point the learner added is a longer tick with a triangle
    const added = new Set(s.extra.map((x) => Math.round(((x - p.a) / (p.b - p.a)) * 1e9)));
    ctx.save();
    ctx.strokeStyle = c.ink;
    ctx.fillStyle = c.ink;
    ctx.lineWidth = 1.4;
    for (const x of P) {
      const sx = px(x);
      const isAdded = added.has(Math.round(((x - p.a) / (p.b - p.a)) * 1e9));
      ctx.beginPath();
      ctx.moveTo(sx, y0 - 4);
      ctx.lineTo(sx, y0 + (isAdded ? 9 : 5));
      ctx.stroke();
      if (isAdded) {
        ctx.fillStyle = c.accent;
        ctx.beginPath();
        ctx.moveTo(sx, y0 + 7);
        ctx.lineTo(sx - 4.5, y0 + 15);
        ctx.lineTo(sx + 4.5, y0 + 15);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = c.ink;
      }
    }
    ctx.restore();
  };

  const { canvasRef, invalidate, viewRef } = useFigureCanvas(draw, { worldWidth: 1.5, worldHeight: 1, animate: false });
  useEffect(invalidate, [s]);

  const onPointerDown = (e: PointerEvent) => {
    if (!props.allowRefine) return;
    const canvas = e.currentTarget as HTMLCanvasElement;
    const view = viewRef.current;
    if (!view) return;
    const rect = canvas.getBoundingClientRect();
    const plot: Plot = geometry(view, s.preset);
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    if (sx < plot.box.x || sx > plot.box.x + plot.box.w || sy < plot.box.y || sy > view.h) return;
    const xv = plot.x.min + ((sx - plot.box.x) / plot.box.w) * (plot.x.max - plot.x.min);
    const w = p.b - p.a;
    refineAt(p.a + (Math.round(((xv - p.a) / w) * SNAP) / SNAP) * w);
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      e.preventDefault();
      userSet({ ...s, n: clampN(s.n + 1), extra: [], last: null });
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      e.preventDefault();
      userSet({ ...s, n: clampN(s.n - 1), extra: [], last: null });
    } else if (e.key === 'Enter' && props.allowRefine) {
      e.preventDefault();
      bisectWidest();
    }
  };

  const sampleNote = p.kind !== 'curve';
  const last = s.last;
  const change = (v: number, dir: '↑' | '↓') => (Math.abs(v) < 1e-12 ? 'ללא שינוי' : `${dir} ${decimal(Math.abs(v))}`);

  return (
    <SimShell
      fig={props.id}
      label={`איור חי: הפונקציה ${p.label} על הקטע [${decimal(p.a)}, ${decimal(p.b)}], חלוקה ל-${parts} קטעים. ${
        s.show === 'riemann' ? 'סכום רימן עם נקודות דגימה מסומנות' : 'מלבנים תחתונים בכחול ממולא, עליונים בכתום מתווה, והפער ביניהם מקווקו'
      }. סכום תחתון ${lText}, סכום עליון ${uText}, הפער ${gText}, הפרמטר של החלוקה ${lamText}.${
        props.allowRefine ? ' לחיצה על הציר מוסיפה נקודת חלוקה.' : ''
      } במקלדת: חצים משנים את n${props.allowRefine ? ', ואנטר חוצה את הקטע הרחב ביותר' : ''}.`}
      canvasRef={canvasRef}
      aspect={narrow ? 1.2 : 1.5}
      live={live}
      tasks={tasks}
      cursor={props.allowRefine ? 'crosshair' : 'default'}
      onKeyDown={onKeyDown}
      onPointerDown={onPointerDown}
      onReset={() => {
        setS(fresh(props));
        setLive('האיור אופס.');
      }}
      readout={
        <>
          <span data-readout="L">
            תחתון{' '}
            <b class="q">
              <M>{'L(f,P) = '}</M>
              <span data-value data-num={String(sums.L)}><M>{lText}</M></span>
            </b>
          </span>
          <span data-readout="U">
            עליון{' '}
            <b class="q">
              <M>{'U(f,P) = '}</M>
              <span data-value data-num={String(sums.U)}><M>{uText}</M></span>
            </b>
          </span>
          <span data-readout="gap">
            פער{' '}
            <b class="q">
              <M>{'U − L = '}</M>
              <span data-value data-num={String(gap)}><M>{gText}</M></span>
            </b>
          </span>
          <span data-readout="mesh">
            הפרמטר של החלוקה{' '}
            <b class="q">
              <M>{'λ(P) = '}</M>
              <span data-value data-num={String(sums.lambda)}><M>{lamText}</M></span>
            </b>
          </span>
          {s.show === 'riemann' && (
            <span data-readout="S">
              סכום רימן{' '}
              <b class="q">
                <M>{'S(f,P,ξ) = '}</M>
                <span data-value data-num={String(sums.S)}><M>{sText}</M></span>
              </b>
            </span>
          )}
          {last && (
            <span data-readout="refine">
              אחרי הוספת הנקודה:{' '}
              <b class="q" data-dl={String(last.dL)}>
                <M>{`L ${change(last.dL, '↑')}`}</M>
              </b>
              ,{' '}
              <b class="q" data-du={String(last.dU)}>
                <M>{`U ${change(last.dU, '↓')}`}</M>
              </b>
            </span>
          )}
          <span data-readout="legend" style={{ display: 'inline-flex', flexWrap: 'wrap', gap: '4px 14px', alignItems: 'center' }}>
            {s.show === 'riemann' ? (
              <Swatch kind="riemann">מלבני סכום רימן</Swatch>
            ) : (
              <>
                {(s.show === 'lower' || s.show === 'both') && <Swatch kind="lower">תחתון</Swatch>}
                {(s.show === 'upper' || s.show === 'both') && <Swatch kind="upper">עליון</Swatch>}
                {s.show === 'both' && <Swatch kind="gap">הפער</Swatch>}
              </>
            )}
          </span>
          {sampleNote && (
            <span data-readout="note">
              {p.kind === 'riemann' ? 'מצוירות רק הנקודות עד מכנה 40: סופית רבות, לא כולן.' : 'מצוירת רק דגימה סופית של הנקודות בכל שורה.'}
            </span>
          )}
        </>
      }
      controls={
        <>
          <WideSlider
            label="n: מספר הקטעים השווים בחלוקה"
            value={s.n}
            min={1}
            max={N_MAX}
            step={1}
            format={(v) => String(v)}
            onChange={(v) => userSet({ ...s, n: clampN(v), extra: [], last: null })}
          />
          <div class="group" role="group" aria-label="מה מציירים">
            {SHOWS.map((k) => (
              <Toggle key={k} label={SHOW_LABEL[k]} on={s.show === k} onChange={() => userSet({ ...s, show: k })} />
            ))}
          </div>
          {s.show === 'riemann' && (
            <div class="group" role="group" aria-label="נקודות הדגימה">
              {TAGS.map((k) => (
                <Toggle
                  key={k}
                  label={TAG_LABEL[k]}
                  on={s.tag === k}
                  onChange={() => userSet({ ...s, tag: k, seed: k === 'random' && s.tag === 'random' ? s.seed + 1 : s.seed })}
                />
              ))}
            </div>
          )}
          {props.allowRefine && (
            <div class="group">
              <button type="button" class="toggle" onClick={bisectWidest}>
                חצו את הקטע הרחב ביותר
              </button>
            </div>
          )}
        </>
      }
    />
  );
}

/** a legend chip: the rectangle drawn as the figure draws it */
function Swatch(p: { kind: 'lower' | 'upper' | 'gap' | 'riemann'; children: string }) {
  const base = { display: 'inline-block', width: '18px', height: '12px', verticalAlign: '-1px', marginInlineEnd: '6px', boxSizing: 'border-box' as const };
  const style =
    p.kind === 'lower'
      ? { ...base, background: 'var(--delta-band)', border: '1.5px solid var(--delta)' }
      : p.kind === 'upper'
        ? { ...base, border: '2px solid var(--eps)' }
        : p.kind === 'gap'
          ? { ...base, background: 'repeating-linear-gradient(135deg, var(--eps) 0 1px, transparent 1px 5px)' }
          : { ...base, background: 'var(--accent-soft)', border: '1.5px solid var(--curve-2)' };
  return (
    <span>
      <span style={style} aria-hidden="true" />
      {p.children}
    </span>
  );
}

function taskLabel(id: string, target: number | undefined): string {
  const eps = target === undefined ? ltr('ε') : ltr(String(target));
  switch (id) {
    case 'refine-up':
      return 'הוסיפו נקודת חלוקה בלחיצה על הציר, וראו שהסכום התחתון עלה או שהעליון ירד.';
    case 'gap-below':
      return `הגדילו את ${ltr('n')} או הוסיפו נקודות חלוקה עד שהפער ${ltr('U − L')} קטן מ-${eps}.`;
    case 'dirichlet-gap':
      return `בפונקציית דיריכלה, העלו את ${ltr('n')} ל-${ltr('16')} ומעלה, וראו שהפער ${ltr('U − L')} נשאר ${ltr('1')}.`;
    case 'tags-agree':
      return `במצב סכום רימן, מצאו חלוקה שבה הסכומים עם נקודות דגימה שמאליות, ימניות ואמצעיות קרובים זה לזה בפחות מ-${eps}.`;
    default:
      return id;
  }
}
