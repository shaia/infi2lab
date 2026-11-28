/**
 * PartialFractions: lesson 2.3's figure. The graph of a rational function f (ink, thick), a dashed vertical line at each
 * real pole, and below the plot one chip per term of its partial-fraction decomposition (a plain-text label and a swatch
 * of the term's dash pattern). A checked term is drawn as its own curve (each term a different dash pattern, in the
 * series colours `curve2` / ink-2, never the semantic limit / ε / δ colours); the sum of the checked terms is drawn on
 * top of f in the limit (green) colour, dashed: with every term checked it lies exactly on f. The decompositions are
 * exact (src/math/measure.ts, recomputed with sympy): rep has A = −1, B = 3/2, C = 1, D = −1/2.
 *
 * Use:   <Spread figure={PartialFractions} figureProps={{ preset: 'rep', presets: ['x2m1', 'rep'], checked: [],
 *                                                         tasks: ['all-terms', 'pole-term'] }}>
 *        <Step fig="fig-2-3a" set={{ preset: 'rep', checked: [1] }}>
 *
 * PROPS (all optional except `preset`; `id` is added by the Spread)
 *   preset   'x2m1' | 'rep' | 'cube1' | 'quadsq' | 'improper'
 *   presets  the presets offered as chips (none or one: no chips).
 *   checked  the indices of the terms drawn (0-based, in the order of the term chips). Default none.
 *   tasks    task ids below.
 * STEP KEYS  preset, checked (as the props). A step never ticks a task. The cursor x is not a step key.
 * TERMS      x2m1: [1/(2(x−1)), −1/(2(x+1))]; rep: [−1/(x−1), 3/(2(x−1)²), (2x−1)/(2(x²+1))];
 *            cube1: [1/(3(x+1)), (2−x)/(3(x²−x+1))]; quadsq: [x/(x²+1)², 1/(x²+1)²];
 *            improper: [x, 1/(2(x−1)), 1/(2(x+1))].
 * CONTROLS   term chips (toggle), preset chips when `presets` has several, a slider for the cursor x (dir="ltr"; the
 *   canvas follows the pointer too), ← → move the cursor (Shift: ×10), reset ↺ "איפוס". Readouts carry data-readout =
 *   "decomposition" | "sum" | "cursor" | "dominant"; numbers are in [data-value] with the double in [data-num];
 *   "sum" has data-checked (the count of checked terms) and data-all ("true" / "false"); "dominant" is present only
 *   when the cursor is within 0.15 of a pole, with data-term (the index of the dominant term, the one of the largest
 *   |g(x)| at the cursor) and data-pole.
 * TASKS (ticked only by the learner's own action, never by a text step nor in the exact state the last step produced)
 *   all-terms   the learner checked every term (the sum then covers f).
 *   pole-term   preset rep, and the learner moved the cursor within 0.15 of the pole x = 1 while the read-out named the
 *               term 3/(2(x−1)²) (index 1, kind 'linear-power') as dominant.
 * Nothing moves by itself, so there is no animation for motionAllowed() to gate; the canvas loop honours it.
 */

import { useEffect, useRef, useState } from 'preact/hooks';
import {
  RATIONAL_IDS,
  RATIONAL_PRESETS,
  dominantTerm,
  nearestPole,
  termsSum,
  type RationalId,
} from '~/math/measure';
import { markTask } from '~/progress/store';
import { subscribeSteps, type StepState } from '~/ui/steps';
import { useFigureCanvas, type FrameInfo, type View } from './core/canvas';
import { withAlpha } from './core/ink';
import { drawAxes, insetBox, makePlot, niceTicks } from './core/plot';
import { decimal, ltr, useNarrow } from './core/riemann-draw';
import { M, MathText } from './core/MathText';
import SimShell, { Toggle, WideSlider, type TaskDef } from './core/SimShell';
import { Eq, Ref } from './measure/Eq';
import { MINUS, clampInt, dot, gridPalette, label, strokeCurve, vline, zeroLines } from './measure/common';

const K = 300;
const NEAR = 0.15;
/** the dash pattern of term i (0 = solid is kept for the first term) */
const DASHES: number[][] = [[], [9, 4], [2, 4], [11, 3, 2, 3]];
const dashOf = (i: number) => DASHES[i % DASHES.length];

const isId = (v: unknown): v is RationalId => typeof v === 'string' && (RATIONAL_IDS as string[]).includes(v);

interface State {
  preset: RationalId;
  checked: number[];
  k: number;
}

export interface PartialFractionsProps {
  id: string;
  preset: RationalId;
  presets?: RationalId[];
  checked?: number[];
  tasks?: string[];
}

const xOf = (p: RationalId, k: number) => {
  const [x0, x1] = RATIONAL_PRESETS[p].window;
  return x0 + ((x1 - x0) * k) / K;
};
const kOf = (p: RationalId, x: number) => {
  const [x0, x1] = RATIONAL_PRESETS[p].window;
  return clampInt(((x - x0) / (x1 - x0)) * K, 0, K);
};
/** the cursor starts a little right of the window's middle and away from every pole */
const startK = (p: RationalId) => {
  const pr = RATIONAL_PRESETS[p];
  let k = kOf(p, (pr.window[0] + pr.window[1]) / 2);
  while (pr.poles.some((q) => Math.abs(xOf(p, k) - q) < 0.4) && k < K) k += 1;
  return k;
};

const cleanChecked = (p: RationalId, v: unknown): number[] => {
  const n = RATIONAL_PRESETS[p].terms.length;
  if (!Array.isArray(v)) return [];
  return [...new Set(v.filter((i): i is number => Number.isInteger(i) && i >= 0 && i < n))].sort((a, b) => a - b);
};

const fresh = (props: PartialFractionsProps): State => {
  const preset = isId(props.preset) ? props.preset : 'x2m1';
  return { preset, checked: cleanChecked(preset, props.checked), k: startK(preset) };
};

function applyStep(prev: State, st: StepState): State {
  const next = { ...prev };
  if (isId(st.preset) && st.preset !== prev.preset) {
    next.preset = st.preset;
    next.checked = [];
    next.k = startK(st.preset);
  }
  if ('checked' in st) next.checked = cleanChecked(next.preset, st.checked);
  return next;
}

const stepKeyOf = (s: State) => `${s.preset}|${s.checked.join(',')}`;

/** the decomposition as one plain-text line */
function decompositionText(p: RationalId): string {
  const terms = RATIONAL_PRESETS[p].terms;
  const parts = terms.map((t, i) => {
    if (i === 0) return t.label;
    return t.label.startsWith(MINUS) ? ` ${MINUS} ${t.label.slice(1)}` : ` + ${t.label}`;
  });
  return `${RATIONAL_PRESETS[p].label} = ${parts.join('')}`;
}

function geometry(view: View, p: RationalId) {
  const [x0, x1, y0, y1] = RATIONAL_PRESETS[p].window;
  const narrow = view.w < 420;
  const l = narrow ? 34 : 42;
  const box = insetBox({ x: 0, y: 20, w: view.w, h: view.h - 20 }, { l, r: 14, t: 0, b: 26 });
  return makePlot(
    box,
    { min: x0, max: x1, ticks: niceTicks(x0, x1, narrow ? 5 : 7), format: (v) => decimal(v, 1) },
    { min: y0, max: y1, ticks: niceTicks(y0, y1, 5), format: (v) => decimal(v, 1) },
  );
}

export default function PartialFractions(props: PartialFractionsProps) {
  const [s, setS] = useState<State>(() => fresh(props));
  const [live, setLive] = useState('');
  const stepKey = useRef<string | null>(null);
  const narrow = useNarrow();
  const dragging = useRef(false);
  const has = (t: string) => props.tasks?.includes(t) ?? false;

  const pr = RATIONAL_PRESETS[s.preset];
  const x = xOf(s.preset, s.k);
  const near = nearestPole(pr, x);
  const nearPole = near !== null && near.dist <= NEAR ? near : null;
  const dom = nearPole ? dominantTerm(pr, x) : -1;
  const atPole = pr.poles.some((q) => Math.abs(q - x) < 1e-9);
  const fx = atPole ? NaN : pr.f(x);
  const allChecked = s.checked.length === pr.terms.length;
  const tasks: TaskDef[] = (props.tasks ?? []).map((id) => ({ id, label: <MathText text={TASK_LABEL[id] ?? id} /> }));

  /** The learner's own change: the only path that can tick a task (see the header). */
  const userSet = (next: State) => {
    setS(next);
    const q = RATIONAL_PRESETS[next.preset];
    if (has('all-terms') && next.checked.length === q.terms.length && stepKeyOf(next) !== stepKey.current) markTask(`${props.id}:all-terms`);
    if (has('pole-term') && next.preset === 'rep' && next.k !== s.k) {
      const xx = xOf(next.preset, next.k);
      const nr = nearestPole(q, xx);
      if (nr && nr.dist <= NEAR && q.terms[dominantTerm(q, xx)].kind === 'linear-power') markTask(`${props.id}:pole-term`);
    }
  };

  useEffect(
    () =>
      subscribeSteps(props.id, (st) => {
        setS((prev) => {
          const next = applyStep(prev, st);
          stepKey.current = stepKeyOf(next);
          return next;
        });
      }),
    [props.id],
  );

  const fText = atPole ? 'לא מוגדרת' : decimal(fx, 4);
  const decomp = decompositionText(s.preset);
  const domLabel = dom >= 0 ? pr.terms[dom].label : '';

  useEffect(() => {
    const id = setTimeout(() => {
      setLive(
        [
          `${pr.label}.`,
          s.checked.length ? `מסומנים ${s.checked.length} מתוך ${pr.terms.length} איברים.` : 'אין איברים מסומנים.',
          allChecked ? 'סכום האיברים המסומנים שווה ל-f.' : '',
          nearPole ? `ליד x = ${decimal(nearPole.pole)} האיבר הדומיננטי הוא ${ltr(domLabel)}.` : '',
        ].join(' '),
      );
    }, 300);
    return () => clearTimeout(id);
  }, [s]);

  const draw = ({ ctx, view, palette: c }: FrameInfo) => {
    const plot = geometry(view, s.preset);
    const { box } = plot;
    drawAxes(ctx, plot, gridPalette(c));
    zeroLines(ctx, plot, c.ink2);
    for (const q of pr.poles) vline(ctx, plot, q, c.ink2, [3, 5], 1.2);

    // the checked terms, each its own dash pattern
    s.checked.forEach((i) => {
      strokeCurve(ctx, plot, pr.terms[i].g, {
        color: i % 2 === 0 ? c.curve2 : c.ink2,
        width: 2,
        dash: dashOf(i),
        poles: pr.poles,
      });
    });
    // f: thick ink
    strokeCurve(ctx, plot, pr.f, { color: c.curve, width: 3.4, poles: pr.poles });
    // the sum of the checked terms: limit green, dashed, on top of f
    if (s.checked.length > 0) {
      strokeCurve(ctx, plot, (t) => termsSum(pr, s.checked, t), { color: c.limit, width: 2.4, dash: [7, 6], poles: pr.poles });
    }

    // the cursor
    vline(ctx, plot, x, withAlpha(c.ink, 0.45), [2, 3], 1);
    if (!atPole && Math.abs(fx) <= Math.max(Math.abs(plot.y.min), Math.abs(plot.y.max))) {
      const yy = plot.py(fx);
      if (yy >= box.y && yy <= box.y + box.h) dot(ctx, plot.px(x), yy, 4.6, c.curve, c.paper);
    }
    label(ctx, 'y = f(x)', box.x, box.y - 6, c);
    ctx.save();
    ctx.font = `600 11px ${c.fontUi}`;
    ctx.direction = 'ltr';
    // beside the dashed pole line (never on it, which hid the minus sign) and at the foot of the plot, clear of the
    // ↺/⛶ buttons in the top-right corner; a paper backing keeps it legible over a curve
    ctx.textAlign = 'left';
    ctx.textBaseline = 'bottom';
    for (const q of pr.poles) {
      const t = `x = ${decimal(q, 0)}`;
      const tx = plot.px(q) + 4;
      const ty = box.y + box.h - 3;
      ctx.fillStyle = withAlpha(c.paper, 0.85);
      ctx.fillRect(tx - 2, ty - 13, ctx.measureText(t).width + 4, 14);
      ctx.fillStyle = c.ink2;
      ctx.fillText(t, tx, ty);
    }
    ctx.restore();
  };

  const { canvasRef, invalidate, viewRef } = useFigureCanvas(draw, { worldWidth: 1.3, worldHeight: 1, animate: false });
  useEffect(invalidate, [s]);

  const moveTo = (e: PointerEvent) => {
    const view = viewRef.current;
    if (!view) return;
    const canvas = e.currentTarget as HTMLCanvasElement;
    const plot = geometry(view, s.preset);
    const sx = e.clientX - canvas.getBoundingClientRect().left;
    const xv = plot.x.min + ((sx - plot.box.x) / plot.box.w) * (plot.x.max - plot.x.min);
    const k = kOf(s.preset, xv);
    if (k !== s.k) userSet({ ...s, k });
  };
  const onPointerDown = (e: PointerEvent) => {
    dragging.current = true;
    (e.currentTarget as HTMLCanvasElement).setPointerCapture?.(e.pointerId);
    moveTo(e);
  };
  // hovering with a mouse follows the pointer too; a touch needs a press
  const onPointerMove = (e: PointerEvent) => {
    if (dragging.current || e.pointerType === 'mouse') moveTo(e);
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

  const toggleTerm = (i: number) => {
    const has_ = s.checked.includes(i);
    const checked = has_ ? s.checked.filter((j) => j !== i) : [...s.checked, i].sort((a, b) => a - b);
    userSet({ ...s, checked });
  };

  const offered = props.presets ?? [];
  return (
    <SimShell
      fig={props.id}
      label={`איור חי: הגרף של ${pr.label}, בקו עבה, וקווים אנכיים מקווקווים בקטבים${pr.poles.length ? ` ${pr.poles.map((q) => decimal(q, 0)).join(', ')}` : ' (אין קטבים ממשיים)'}. הפירוק לשברים חלקיים: ${decomp}. מסומנים ${s.checked.length} מתוך ${pr.terms.length} איברים; סכום האיברים המסומנים מצויר בירוק מקווקו. במקלדת: חצים מזיזים את המצביע.`}
      canvasRef={canvasRef}
      aspect={narrow ? 1.0 : 1.3}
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
        <>
          <span data-readout="decomposition">
            <b class="q">
              <Ref>{decomp}</Ref>
            </b>
          </span>
          <span data-readout="sum" data-checked={String(s.checked.length)} data-all={String(allChecked)}>
            {allChecked ? (
              <>
                סכום האיברים המסומנים = <M>f</M>: הקו הירוק המקווקו יושב בדיוק על הגרף.
              </>
            ) : (
              <>
                מסומנים {s.checked.length} מתוך {pr.terms.length} איברים.
              </>
            )}
          </span>
          <span data-readout="cursor">
            <Eq lhs="x = " num={String(x)}>{decimal(x, 3)}</Eq>
            {', '}
            <Eq lhs="f(x) = " num={String(fx)}>{fText}</Eq>
          </span>
          {nearPole && (
            <span data-readout="dominant" data-term={String(dom)} data-pole={String(nearPole.pole)}>
              ליד הקוטב <Ref>{`x = ${decimal(nearPole.pole, 0)}`}</Ref> האיבר הדומיננטי הוא <b class="q"><Ref>{domLabel}</Ref></b>
              {pr.terms[dom].kind === 'linear-power' ? ': הגורם הכפול גורם לאיבר מהחזקה השנייה לגבור על האיבר מהחזקה הראשונה.' : '.'}
            </span>
          )}
        </>
      }
      controls={
        <>
          {offered.length > 1 && (
            <div class="group" role="group" aria-label="הפונקציה">
              {offered.filter(isId).map((id) => (
                <Toggle
                  key={id}
                  label={<M>{RATIONAL_PRESETS[id].label}</M>}
                  on={s.preset === id}
                  onChange={() => id !== s.preset && userSet({ preset: id, checked: [], k: startK(id) })}
                />
              ))}
            </div>
          )}
          <div class="group" role="group" aria-label="איברי הפירוק">
            {pr.terms.map((t, i) => (
              <button
                key={`${s.preset}-${i}`}
                type="button"
                class={`toggle ${s.checked.includes(i) ? 'on' : ''}`}
                aria-pressed={s.checked.includes(i)}
                data-term={i}
                onClick={() => toggleTerm(i)}
              >
                <svg width="30" height="8" aria-hidden="true" style={{ marginInlineEnd: '6px', verticalAlign: 'middle' }}>
                  <line x1="0" x2="30" y1="4" y2="4" stroke="currentColor" stroke-width="2" stroke-dasharray={dashOf(i).join(' ') || undefined} />
                </svg>
                <M>{t.label}</M>
              </button>
            ))}
          </div>
          <WideSlider
            label="x: המצביע"
            value={s.k}
            min={0}
            max={K}
            step={1}
            format={(v) => decimal(xOf(s.preset, v), 2)}
            onChange={(v) => userSet({ ...s, k: clampInt(v, 0, K) })}
          />
        </>
      }
    />
  );
}

const TASK_LABEL: Record<string, string> = {
  'all-terms': 'סמנו את כל האיברים של הפירוק, וראו שסכומם (הקו הירוק המקווקו) יושב בדיוק על הגרף של f.',
  'pole-term': 'בפונקציה עם הגורם הכפול (x − 1)², קרבו את המצביע לקוטב x = 1 וראו איזה איבר גובר שם על האחרים.',
};
