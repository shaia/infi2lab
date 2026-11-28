/**
 * SubstitutionMap: chapter 2's figure of the change of variable (lessons 2.1, 2.4). Two stacked panels. Top: the source
 * integrand g(x) = f(φ(x))·φ′(x) on [a, b] with its signed area (positive: green, filled, hatched "/"; negative: warm, hatched
 * "\"). Bottom: the outer function f on the u-interval [min φ, max φ] with the area between φ(a) and φ(b), counted with the
 * orientation from φ(a) to φ(b) (so a negative f over a leftward image is a positive area). A slice [x, x + h] of the top
 * panel and its image [φ(x), φ(x + h)] in the bottom panel are outlined in the δ (cool) colour and joined by two dashed
 * connectors; the start of the slice is a filled disc, its end a hollow one, in both panels; when the image runs right to left
 * an arrow under it shows the direction. Every number is an exact closed form (src/math/techniques.ts, F(φ(x + h)) − F(φ(x))):
 * the slice integral above and below are the same number by theorem 2.1.5, the figure shows that they are.
 *
 * Use:   <Spread figure={SubstitutionMap} figureProps={{ preset: 'xex2', x: 0.4, h: 0.1, tasks: ['slice-match'] }}>
 *        <Step fig="fig-2-1a" set={{ preset: 'x2fold', x: -0.8, h: 0.3 }}>
 *
 * PROPS (all optional except `preset`; `id` is added by the Spread)
 *   preset      'xex2' | 'tan' | 'x2fold' | 'sqrtsub' | 'semicircle'. xex2: φ(x) = x², f = e^u on [0, 1]. tan: φ = cos x,
 *               f = −1/u on [0, π/3] (the target runs from 1 down to ½). x2fold: φ = x², f = cos u on [−1, 2] (φ is not
 *               injective: the image runs left while x < 0). sqrtsub: the inverse substitution x = t², source variable t on
 *               [1, √3], f = 1/(√x(1 + x)) on [1, 3]. semicircle: x = sin θ on [0, π/2], f = √(1 − x²) on [0, 1].
 *   presets     the presets offered as chips (none or one: no chips).
 *   x           the start of the slice (a value of the source variable), snapped to 1/240 of the width of [a, b] and clamped to
 *               [a, b − h]. Default: 30% of the way along the allowed range.
 *   h           the width of the slice, in the source variable. Default (b − a)/12; clamped to [(b − a)/240, b − a].
 *   showSlice   draw the slice, its image and the connectors. Default true.
 *   tasks       task ids below.
 * STEP KEYS  preset, x, h, showSlice (as the props; a step with `preset` resets x and h to their defaults first, then applies
 *   its own x and h). A step never ticks a task.
 * CONTROLS   slider x (dir="ltr"), preset chips when `presets` has several, the chip "הפרוסה" (showSlice), dragging in the top
 *   panel moves the slice (its centre follows the pointer), ← → (Shift: ×10) move it, reset ↺ "איפוס". Readouts carry
 *   data-readout = "slice-src" | "slice-tgt" | "total-src" | "total-tgt" | "phi" | "dphi" | "dir"; the number is in [data-value]
 *   with its double in [data-num] ("dir" has [data-dir] = "right" | "left"). "slice-src" and "slice-tgt" are the same exact
 *   number; "total-src" and "total-tgt" likewise. Without a slice only "total-src" and "total-tgt" are shown.
 * TASKS (ticked only by the learner's own action, never by a text step nor in the exact state the last step produced)
 *   slice-match  the learner moved the slice to at least three different positions (the read-out always matches: the task is
 *                that they looked).
 *   fold-back    preset x2fold: the learner put the slice inside [−1, 0) and inside (0, 1] (in either order: both orders show
 *                that the image covers the same u-interval in opposite directions).
 * Nothing moves by itself, so there is no animation for motionAllowed() to gate; the canvas loop honours it.
 */

import { useEffect, useRef, useState } from 'preact/hooks';
import { SUBST_IDS, SUBST_PRESETS, sliceValue, substTotal, type SubstId, type SubstPreset } from '~/math/techniques';
import { markTask } from '~/progress/store';
import { subscribeSteps, type StepState } from '~/ui/steps';
import { useFigureCanvas, type FrameInfo, type View } from './core/canvas';
import { withAlpha } from './core/ink';
import { drawAxes, drawCurve, insetBox, makePlot, niceTicks, type Plot } from './core/plot';
import { decimal, ltr, useNarrow } from './core/riemann-draw';
import { M, MathText } from './core/MathText';
import SimShell, { Toggle, WideSlider, type TaskDef } from './core/SimShell';
import { arrowH, dot, label, shadeSigned, yWindow, zeroLine } from './techniques-draw';

/** the slider has K + 1 positions: x = a + (b − a)·k/K */
const K = 240;

const isId = (v: unknown): v is SubstId => typeof v === 'string' && (SUBST_IDS as string[]).includes(v);

const TICKS: Record<SubstId, { x: { v: number; t: string }[]; u: { v: number; t: string }[] }> = {
  xex2: { x: [{ v: 0, t: '0' }, { v: 0.5, t: '½' }, { v: 1, t: '1' }], u: [{ v: 0, t: '0' }, { v: 0.5, t: '½' }, { v: 1, t: '1' }] },
  tan: {
    x: [{ v: 0, t: '0' }, { v: Math.PI / 6, t: 'π/6' }, { v: Math.PI / 3, t: 'π/3' }],
    u: [{ v: 0.5, t: '½' }, { v: 0.75, t: '¾' }, { v: 1, t: '1' }],
  },
  x2fold: {
    x: [{ v: -1, t: '−1' }, { v: 0, t: '0' }, { v: 1, t: '1' }, { v: 2, t: '2' }],
    u: [{ v: 0, t: '0' }, { v: 1, t: '1' }, { v: 2, t: '2' }, { v: 3, t: '3' }, { v: 4, t: '4' }],
  },
  sqrtsub: {
    x: [{ v: 1, t: '1' }, { v: 1.5, t: '1.5' }, { v: Math.sqrt(3), t: '√3' }],
    u: [{ v: 1, t: '1' }, { v: 2, t: '2' }, { v: 3, t: '3' }],
  },
  semicircle: {
    x: [{ v: 0, t: '0' }, { v: Math.PI / 4, t: 'π/4' }, { v: Math.PI / 2, t: 'π/2' }],
    u: [{ v: 0, t: '0' }, { v: 0.5, t: '½' }, { v: 1, t: '1' }],
  },
};

interface State {
  preset: SubstId;
  /** slice start: x = a + (b − a)·k/K */
  k: number;
  h: number;
  showSlice: boolean;
}

export interface SubstitutionMapProps {
  id: string;
  preset: SubstId;
  presets?: SubstId[];
  x?: number;
  h?: number;
  showSlice?: boolean;
  tasks?: string[];
}

const width = (p: SubstPreset) => p.b - p.a;
const clampH = (p: SubstPreset, h: number) => Math.max(width(p) / K, Math.min(width(p), h));
const kMaxOf = (p: SubstPreset, h: number) => Math.max(0, Math.floor((K * (width(p) - h)) / width(p) + 1e-9));
const clampK = (p: SubstPreset, h: number, k: number) => Math.max(0, Math.min(kMaxOf(p, h), Math.round(k)));
const kOf = (p: SubstPreset, h: number, x: number) => clampK(p, h, ((x - p.a) / width(p)) * K);
const xOf = (p: SubstPreset, k: number) => p.a + (width(p) * k) / K;
const defaultH = (p: SubstPreset) => width(p) / 12;
const defaultK = (p: SubstPreset, h: number) => clampK(p, h, 0.3 * kMaxOf(p, h));

function fresh(props: SubstitutionMapProps): State {
  const preset = isId(props.preset) ? props.preset : 'xex2';
  const p = SUBST_PRESETS[preset];
  const h = clampH(p, typeof props.h === 'number' ? props.h : defaultH(p));
  return {
    preset,
    h,
    k: typeof props.x === 'number' ? kOf(p, h, props.x) : defaultK(p, h),
    showSlice: props.showSlice ?? true,
  };
}

function applyStep(prev: State, st: StepState): State {
  const next = { ...prev };
  if (isId(st.preset)) {
    const p = SUBST_PRESETS[st.preset];
    next.preset = st.preset;
    next.h = defaultH(p);
    next.k = defaultK(p, next.h);
  }
  const p = SUBST_PRESETS[next.preset];
  if (typeof st.h === 'number') next.h = clampH(p, st.h);
  if (typeof st.x === 'number') next.k = kOf(p, next.h, st.x);
  else next.k = clampK(p, next.h, next.k);
  if (typeof st.showSlice === 'boolean') next.showSlice = st.showSlice;
  return next;
}

const keyOf = (s: State) => `${s.preset}|${s.k}|${s.h}|${s.showSlice}`;

interface Derived {
  p: SubstPreset;
  x: number;
  x1: number;
  ux: number;
  u1: number;
  slice: number;
  total: number;
  phiX: number;
  dphiX: number;
  /** the image of the slice runs from left to right */
  right: boolean;
  /** the orientation of the whole target integral, sign(φ(b) − φ(a)) */
  orient: 1 | -1;
}

function derive(s: State): Derived {
  const p = SUBST_PRESETS[s.preset];
  const x = xOf(p, s.k);
  const x1 = Math.min(p.b, x + s.h);
  const ux = p.phi(x);
  const u1 = p.phi(x1);
  return {
    p,
    x,
    x1,
    ux,
    u1,
    slice: sliceValue(p, x, x1 - x),
    total: substTotal(p),
    phiX: ux,
    dphiX: p.dphi(x),
    right: u1 >= ux,
    orient: p.phi(p.b) >= p.phi(p.a) ? 1 : -1,
  };
}

/** the two panels: top (source), bottom (target) */
function geometry(view: View, id: SubstId): { top: Plot; bot: Plot } {
  const p = SUBST_PRESETS[id];
  const narrow = view.w < 420;
  const l = narrow ? 38 : 46;
  const topPad = 24;
  const bottom = 24;
  const gap = 42;
  const hAvail = view.h - topPad - bottom - gap;
  const hTop = hAvail / 2;
  const hBot = hAvail - hTop;
  const xpad = 0.04 * width(p);
  const [ulo, uhi] = p.uRange;
  const upad = 0.06 * (uhi - ulo);
  const ticks = TICKS[id];
  const axisX = (min: number, max: number, t: { v: number; t: string }[]) => ({
    min,
    max,
    ticks: t.map((q) => q.v),
    format: (v: number) => t.find((q) => Math.abs(q.v - v) < 1e-9)?.t ?? '',
  });
  const sample = (fn: (v: number) => number, a: number, b: number) => Array.from({ length: 201 }, (_, i) => fn(a + ((b - a) * i) / 200));
  const [gLo, gHi] = yWindow(sample(p.g, p.a, p.b));
  const [fLo, fHi] = yWindow(sample(p.f, ulo, uhi));
  const topBox = insetBox({ x: 0, y: topPad, w: view.w, h: hTop }, { l, r: 14, t: 0, b: 0 });
  const botBox = insetBox({ x: 0, y: topPad + hTop + gap, w: view.w, h: hBot }, { l, r: 14, t: 0, b: 0 });
  return {
    top: makePlot(topBox, axisX(p.a - xpad, p.b + xpad, ticks.x), { min: gLo, max: gHi, ticks: niceTicks(gLo, gHi, 3), format: (v) => decimal(v, 2) }),
    bot: makePlot(botBox, axisX(ulo - upad, uhi + upad, ticks.u), { min: fLo, max: fHi, ticks: niceTicks(fLo, fHi, 3), format: (v) => decimal(v, 2) }),
  };
}

export default function SubstitutionMap(props: SubstitutionMapProps) {
  const [s, setS] = useState<State>(() => fresh(props));
  const [live, setLive] = useState('');
  const stepKey = useRef<string | null>(null);
  const narrow = useNarrow();
  const visited = useRef<Set<number>>(new Set());
  const seenNeg = useRef(false);
  const seenPos = useRef(false);
  const dragging = useRef(false);
  const has = (t: string) => props.tasks?.includes(t) ?? false;

  const d = derive(s);
  const { p } = d;
  const kMax = kMaxOf(p, s.h);
  const tasks: TaskDef[] = (props.tasks ?? []).map((id) => ({ id, label: <MathText text={TASK_LABEL[id] ?? id} /> }));

  /** The learner's own change: the only path that can tick a task (see the header). */
  const userSet = (next: State) => {
    const moved = next.k !== s.k || next.preset !== s.preset;
    setS(next);
    if (keyOf(next) === stepKey.current) return;
    if (has('slice-match') && moved) {
      visited.current.add(next.preset === s.preset ? next.k : -1 - next.k);
      if (visited.current.size >= 3) markTask(`${props.id}:slice-match`);
    }
    if (has('fold-back') && next.preset === 'x2fold' && next.showSlice) {
      const q = derive(next);
      if (q.x1 < -1e-12) seenNeg.current = true;
      if (q.x > 1e-12 && q.x1 <= 1 + 1e-9) seenPos.current = true;
      if (seenNeg.current && seenPos.current) markTask(`${props.id}:fold-back`);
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

  const sliceText = decimal(d.slice);
  const totalText = decimal(d.total);
  const xText = decimal(d.x, 3);
  const x1Text = decimal(d.x1, 3);
  const dirText = d.ux === d.u1 ? 'התמונה נקודה אחת' : d.right ? 'התמונה רצה משמאל לימין' : 'התמונה רצה מימין לשמאל';

  useEffect(() => {
    const id = setTimeout(() => {
      setLive(
        [
          `${p.label}.`,
          s.showSlice ? `${ltr(`הפרוסה [${xText}, ${x1Text}]`)}, ${dirText}, ${ltr(`האינטגרל עליה ${sliceText}`)}.` : '',
          `${ltr(`האינטגרל כולו ${totalText}`)}.`,
        ].join(' '),
      );
    }, 300);
    return () => clearTimeout(id);
  }, [s]);

  const draw = ({ ctx, view, palette: c }: FrameInfo) => {
    const { top, bot } = geometry(view, s.preset);
    const grid = { ...c, rule: withAlpha(c.ink3, 0.18) };
    const ph = (x: number) => p.phi(x);
    const uLo = Math.min(ph(p.a), ph(p.b));
    const uHi = Math.max(ph(p.a), ph(p.b));

    // ----- top panel: the source integrand
    drawAxes(ctx, top, grid);
    zeroLine(ctx, top, c);
    shadeSigned(ctx, top, p.g, p.a, p.b, 1, c);
    drawCurve(ctx, top, p.g, { color: c.curve, width: 2.4, samples: 300 });
    label(ctx, c, `y = ${p.sourceLabel}`, top.box.x, top.box.y - 6);
    label(ctx, c, p.sv, top.box.x + top.box.w, top.box.y + top.box.h - 4, { align: 'right' });

    // ----- bottom panel: the target function and the oriented area between φ(a) and φ(b)
    drawAxes(ctx, bot, grid);
    zeroLine(ctx, bot, c);
    shadeSigned(ctx, bot, p.f, uLo, uHi, d.orient, c);
    drawCurve(ctx, bot, p.f, { color: c.curve, width: 2.4, samples: 300 });
    label(ctx, c, `y = ${p.targetLabel}`, bot.box.x, bot.box.y - 6);
    label(ctx, c, p.tv, bot.box.x + bot.box.w, bot.box.y + bot.box.h - 4, { align: 'right' });
    // the orientation of the whole target integral: from φ(a) (filled) to φ(b) (hollow)
    dot(ctx, bot.px(ph(p.a)), bot.py(0), 4, c.ink, c.paper, true);
    dot(ctx, bot.px(ph(p.b)), bot.py(0), 4, c.ink, c.paper, false);

    if (!s.showSlice) return;

    // ----- the slice and its image, outlined in the δ colour
    const outline = (plot: Plot, fn: (v: number) => number, v0: number, v1: number) => {
      const lo = Math.min(v0, v1);
      const hi = Math.max(v0, v1);
      const cols = Math.max(2, Math.ceil(Math.abs(plot.px(hi) - plot.px(lo))));
      const path = () => {
        ctx.moveTo(plot.px(lo), plot.py(0));
        for (let i = 0; i <= cols; i++) {
          const t = lo + ((hi - lo) * i) / cols;
          ctx.lineTo(plot.px(t), plot.py(fn(t)));
        }
        ctx.lineTo(plot.px(hi), plot.py(0));
        ctx.closePath();
      };
      ctx.save();
      ctx.beginPath();
      ctx.rect(plot.box.x, plot.box.y, plot.box.w, plot.box.h);
      ctx.clip();
      ctx.beginPath();
      path();
      ctx.fillStyle = withAlpha(c.delta, 0.3);
      ctx.fill();
      ctx.strokeStyle = c.delta;
      ctx.lineWidth = 2.4;
      ctx.lineJoin = 'round';
      ctx.stroke();
      ctx.restore();
    };
    outline(top, p.g, d.x, d.x1);
    outline(bot, p.f, d.ux, d.u1);

    // the connectors from the ends of the slice to the ends of its image
    ctx.save();
    ctx.strokeStyle = c.delta;
    ctx.lineWidth = 1.2;
    ctx.setLineDash([4, 3]);
    for (const [xs, us] of [[d.x, d.ux], [d.x1, d.u1]]) {
      ctx.beginPath();
      ctx.moveTo(top.px(xs), top.box.y + top.box.h);
      ctx.lineTo(bot.px(us), bot.box.y);
      ctx.stroke();
    }
    ctx.restore();

    // start (filled) and end (hollow) of the slice and of its image
    dot(ctx, top.px(d.x), top.py(0), 4.2, c.delta, c.paper, true);
    dot(ctx, top.px(d.x1), top.py(0), 4.2, c.delta, c.paper, false);
    dot(ctx, bot.px(d.ux), bot.py(0), 4.2, c.delta, c.paper, true);
    dot(ctx, bot.px(d.u1), bot.py(0), 4.2, c.delta, c.paper, false);

    // the image runs right to left: an arrow under it
    if (d.u1 < d.ux - 1e-12) {
      const y = bot.box.y + bot.box.h - 12;
      const xa = bot.px(d.ux);
      const xb = Math.min(bot.px(d.u1), xa - 14);
      arrowH(ctx, xa, xb, y, c.delta, 2.4);
    }
  };

  const { canvasRef, invalidate, viewRef } = useFigureCanvas(draw, { worldWidth: 1.1, worldHeight: 1, animate: false });
  useEffect(invalidate, [s]);

  const moveTo = (e: PointerEvent) => {
    const view = viewRef.current;
    if (!view) return;
    const canvas = e.currentTarget as HTMLCanvasElement;
    const { top } = geometry(view, s.preset);
    const rect = canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    if (sy > top.box.y + top.box.h + 12) return;
    const xv = top.x.min + ((sx - top.box.x) / top.box.w) * (top.x.max - top.x.min);
    const k = kOf(p, s.h, xv - s.h / 2);
    if (k !== s.k || !s.showSlice) userSet({ ...s, k, showSlice: true });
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
      userSet({ ...s, k: clampK(p, s.h, s.k + step) });
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      e.preventDefault();
      userSet({ ...s, k: clampK(p, s.h, s.k - step) });
    }
  };

  const offered = props.presets ?? [];
  const num = (name: string, text: string, v: number, lead: string, tex: string) => (
    <span data-readout={name}>
      {lead}{' '}
      <b class="q">
        <M>
          {tex}
          <span data-value data-num={String(v)}>
            {text}
          </span>
        </M>
      </b>
    </span>
  );

  return (
    <SimShell
      fig={props.id}
      label={`איור חי: למעלה הגרף של ${p.sourceLabel} על הקטע [${decimal(p.a, 3)}, ${decimal(p.b, 3)}] עם השטח המסומן שלו; למטה הגרף של ${p.targetLabel} על התמונה של הקטע, ${decimal(p.uRange[0], 3)} עד ${decimal(p.uRange[1], 3)}, עם השטח בין הקצה הראשון לקצה האחרון. ${
        s.showSlice ? `פרוסה [${xText}, ${x1Text}] למעלה ותמונתה למטה מסומנות בכחול ומחוברות בקווים מקווקווים; ${dirText}; האינטגרל על הפרוסה ${sliceText} בשני הצדדים. ` : ''
      }האינטגרל כולו ${totalText} בשני הצדדים. במקלדת: חצים מזיזים את הפרוסה.`}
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
        visited.current.clear();
        seenNeg.current = false;
        seenPos.current = false;
        setLive('האיור אופס.');
      }}
      readout={
        <>
          {s.showSlice && (
            <>
              {num('slice-src', sliceText, d.slice, 'הפרוסה במקור', `∫ ${p.sourceLabel} d${p.sv} = `)}
              {num('slice-tgt', sliceText, d.slice, 'התמונה שלה', `∫ ${p.targetLabel} d${p.tv} = `)}
              <span data-readout="phi">
                <b class="q">
                  <M>
                    {`φ(${p.sv}) = ${p.phiLabel} = `}
                    <span data-value data-num={String(d.phiX)}>
                      {decimal(d.phiX)}
                    </span>
                  </M>
                </b>
                {', '}
                <b class="q">
                  <M>
                    {'φ′ = '}
                    <span data-dphi data-num={String(d.dphiX)}>
                      {decimal(d.dphiX)}
                    </span>
                  </M>
                </b>
              </span>
              <span data-readout="dir" data-dir={d.u1 >= d.ux ? 'right' : 'left'}>
                {dirText}
              </span>
            </>
          )}
          {num('total-src', totalText, d.total, 'כל האינטגרל במקור', `∫ ${p.sourceLabel} d${p.sv} = `)}
          {num('total-tgt', totalText, d.total, 'כל האינטגרל ביעד', `∫ ${p.targetLabel} d${p.tv} = `)}
        </>
      }
      controls={
        <>
          {offered.length > 1 && (
            <div class="group" role="group" aria-label="הדוגמה">
              {offered.filter(isId).map((id) => (
                <Toggle
                  key={id}
                  label={<bdi dir="ltr">{SUBST_PRESETS[id].label}</bdi>}
                  on={s.preset === id}
                  onChange={() => {
                    if (id === s.preset) return;
                    const q = SUBST_PRESETS[id];
                    const h = defaultH(q);
                    userSet({ ...s, preset: id, h, k: defaultK(q, h) });
                  }}
                />
              ))}
            </div>
          )}
          <WideSlider
            label={`${p.sv}: תחילת הפרוסה`}
            value={s.k}
            min={0}
            max={kMax}
            step={1}
            format={(v) => decimal(xOf(p, v), 3)}
            onChange={(v) => userSet({ ...s, k: clampK(p, s.h, v) })}
          />
          <div class="group">
            <Toggle label="הפרוסה" on={s.showSlice} onChange={(v) => userSet({ ...s, showSlice: v })} />
          </div>
        </>
      }
    />
  );
}

const TASK_LABEL: Record<string, string> = {
  'slice-match': 'גררו את הפרוסה לשלושה מקומות שונים, ובדקו שבכל אחד מהם האינטגרל למעלה שווה לאינטגרל של התמונה למטה.',
  'fold-back': `בדוגמה ${ltr('2x·cos(x²)')}: הציבו את הפרוסה בתוך ${ltr('[−1, 0)')} ואחר כך בתוך ${ltr('(0, 1]')}, וראו שהתמונה שלה מכסה את אותו קטע של ${ltr('u')} בשני כיוונים הפוכים.`,
};
