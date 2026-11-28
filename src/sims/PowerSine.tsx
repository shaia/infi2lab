/**
 * PowerSine: chapter 2's figure of the Wallis integrals (lessons 2.2, 2.6). Wₙ = ∫₀^{π/2} sinⁿ x dx is an exact rational
 * (times π for even n), from src/math/techniques.ts (bigints; never a numerical integral).
 *
 * Mode `power`: the graph of sinⁿ x on [0, π/2] (ink) with the area Wₙ shaded (green, filled, hatched "/"), and, faint and
 * dashed with different dash patterns, sinⁿ⁻¹ (long dashes) and sinⁿ⁻² (dots) when `showPrev`. The shrinking area shows
 * Wₙ → 0; the near-equal neighbours show Wₙ/Wₙ₋₁ → 1. Read-out: Wₙ exactly (e.g. "35π/256" with its decimal; the decimal alone
 * when the fraction has more than 12 digits), Wₙ/Wₙ₋₁, and n·Wₙ·Wₙ₋₁, which is π/2 for every n ≥ 1 (verified exactly in bigints).
 *
 * Mode `wallis`: the partial products Pₙ = ∏ₖ₌₁ⁿ (2k)²/((2k − 1)(2k + 1)) against k = 1 … n (filled points, the current one
 * larger) with the line y = π/2 (limit, green), and below it a small panel: the bracket 1 < W₂ₙ/W₂ₙ₊₁ < (2n + 1)/(2n) as a
 * δ (cool) band, drawn to scale on the fixed axis [0.97, 1.53], with hollow ends (the endpoints are not attained) and the actual ratio W₂ₙ/W₂ₙ₊₁ = (π/2)/Pₙ inside it as a filled
 * point; the band shrinks as n grows, which is why Pₙ → π/2. Read-out: Pₙ (the exact fraction while both parts have at most
 * 9 digits), π/2 − Pₙ, and W₂ₙ/W₂ₙ₊₁. The points of Pₙ are exact values of finitely many n: the plot is evidence, the limit is
 * the theorem of the lesson.
 *
 * Use:   <Spread figure={PowerSine} figureProps={{ mode: 'power', n: 8, showPrev: true, tasks: ['shrink', 'ratio-near-one'] }}>
 *        <Step fig="fig-2-2b" set={{ mode: 'wallis', n: 20 }}>
 *
 * PROPS (all optional; `id` is added by the Spread)
 *   mode      'power' | 'wallis'. Default 'power'.
 *   n         power: 0 … 60 (default 8); wallis: 1 … 200 (default 10). Out-of-range values are clamped.
 *   showPrev  power mode: draw sinⁿ⁻¹ and sinⁿ⁻² faintly. Default true.
 *   tasks     task ids below.
 * STEP KEYS  mode, n, showPrev. A step with `mode` clamps n into the new mode's range first (then applies its own n). A step
 *   never ticks a task.
 * CONTROLS   slider n (dir="ltr"), the chip "הפונקציות הקודמות" (showPrev, power mode), dragging on the canvas and ← → (Shift:
 *   ×10) move n, reset ↺ "איפוס". Readouts carry data-readout = power: "W" | "ratio" | "identity"; wallis: "P" | "gap" | "ratio";
 *   the number is in [data-value] with its double in [data-num] ("ratio" at n = 0 has no [data-num]: Wₙ₋₁ does not exist).
 * TASKS (ticked only by the learner's own action, never by a text step nor in the exact state the last step produced)
 *   shrink          power: the learner raised n to at least 20.
 *   ratio-near-one  power: after the learner's move Wₙ/Wₙ₋₁ > 0.98. The least such n is 25 (W₂₅/W₂₄ = 0.98020…; W₂₄/W₂₃ = 0.97939…).
 *   wallis-close    wallis: after the learner's move |Pₙ − π/2| < 0.01. The least such n is 39 (P₃₉ = 1.56089…, π/2 = 1.57080…).
 * Nothing moves by itself, so there is no animation for motionAllowed() to gate; the canvas loop honours it.
 */

import { useEffect, useRef, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import { leastN, ratioNearOne, wallisClose, wallisIdentityHolds, wallisProduct, wallisProducts, wallisText, wallisValue } from '~/math/techniques';
import { markTask } from '~/progress/store';
import { subscribeSteps, type StepState } from '~/ui/steps';
import { useFigureCanvas, type FrameInfo, type View } from './core/canvas';
import { withAlpha } from './core/ink';
import { drawAxes, drawCurve, insetBox, makePlot, type Plot } from './core/plot';
import { decimal, ltr, useNarrow } from './core/riemann-draw';
import { M, MathText } from './core/MathText';
import SimShell, { Toggle, WideSlider, type TaskDef } from './core/SimShell';
import { dot, label, shadeSigned, zeroLine } from './techniques-draw';

type Mode = 'power' | 'wallis';

const RANGE: Record<Mode, [number, number]> = { power: [0, 60], wallis: [1, 200] };
const DEFAULT_N: Record<Mode, number> = { power: 8, wallis: 10 };
/** the least n of the two numeric tasks, computed from the model (documented in the header) */
export const RATIO_NEAR_ONE_N = leastN(ratioNearOne, 1, 60);
export const WALLIS_CLOSE_N = leastN(wallisClose, 1, 200);

/** the table P₀ … P₂₀₀, computed once */
const PRODUCTS = wallisProducts(200);

const isMode = (v: unknown): v is Mode => v === 'power' || v === 'wallis';
const clampN = (mode: Mode, n: number) => Math.max(RANGE[mode][0], Math.min(RANGE[mode][1], Math.round(n)));

const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const sup = (k: number) => String(k).replace(/\d/g, (d) => SUP[Number(d)]);
const SUB = '₀₁₂₃₄₅₆₇₈₉';
const sub = (k: number) => String(k).replace(/\d/g, (d) => SUB[Number(d)]);
const sinLabel = (k: number) => (k === 0 ? '1' : k === 1 ? 'sin x' : `sin${sup(k)} x`);

interface State {
  mode: Mode;
  n: number;
  showPrev: boolean;
}

export interface PowerSineProps {
  id: string;
  mode?: Mode;
  n?: number;
  showPrev?: boolean;
  tasks?: string[];
}

const fresh = (props: PowerSineProps): State => {
  const mode = isMode(props.mode) ? props.mode : 'power';
  return { mode, n: clampN(mode, typeof props.n === 'number' ? props.n : DEFAULT_N[mode]), showPrev: props.showPrev ?? true };
};

function applyStep(prev: State, st: StepState): State {
  const next = { ...prev };
  if (isMode(st.mode)) {
    next.mode = st.mode;
    next.n = clampN(next.mode, next.n);
  }
  if (typeof st.n === 'number') next.n = clampN(next.mode, st.n);
  if (typeof st.showPrev === 'boolean') next.showPrev = st.showPrev;
  return next;
}

const keyOf = (s: State) => `${s.mode}|${s.n}|${s.showPrev}`;

/** the exact fraction p/q (both parts of at most 9 digits) with its decimal, else the decimal */
function fractionText(p: bigint, q: bigint, v: number): string {
  if (p.toString().length > 9 || q.toString().length > 9) return decimal(v, 6);
  return `${p}/${q} ≈ ${decimal(v, 6)}`;
}

function geometryPower(view: View): Plot {
  const narrow = view.w < 420;
  const box = insetBox({ x: 0, y: 0, w: view.w, h: view.h }, { l: narrow ? 34 : 44, r: 14, t: 24, b: 28 });
  return makePlot(
    box,
    { min: -0.04 * (Math.PI / 2), max: 1.04 * (Math.PI / 2), ticks: [0, Math.PI / 4, Math.PI / 2], format: (v) => (v === 0 ? '0' : Math.abs(v - Math.PI / 4) < 1e-9 ? 'π/4' : 'π/2') },
    { min: -0.06, max: 1.1, ticks: [0, 0.5, 1], format: (v) => decimal(v, 1) },
  );
}

function geometryWallis(view: View, n: number): { main: Plot; band: Plot } {
  const narrow = view.w < 420;
  const l = narrow ? 38 : 46;
  const topPad = 24;
  const bottom = 26;
  const gap = 46;
  const avail = view.h - topPad - bottom - gap;
  const hMain = avail * 0.64;
  const hBand = avail - hMain;
  const mainBox = insetBox({ x: 0, y: topPad, w: view.w, h: hMain }, { l, r: 14, t: 0, b: 0 });
  const bandBox = insetBox({ x: 0, y: topPad + hMain + gap, w: view.w, h: hBand }, { l, r: 14, t: 0, b: 0 });
  return {
    main: makePlot(
      mainBox,
      { min: -6, max: 206, ticks: [0, 50, 100, 150, 200], format: (v) => String(v) },
      { min: 1.3, max: 1.6, ticks: [1.3, 1.4, 1.5, 1.6], format: (v) => decimal(v, 1) },
    ),
    band: makePlot(
      bandBox,
      { min: 0.97, max: 1.53, ticks: [1, 1.25, 1.5], format: (v) => decimal(v, 2) },
      { min: 0, max: 1, ticks: [], format: () => '' },
    ),
  };
}

export default function PowerSine(props: PowerSineProps) {
  const [s, setS] = useState<State>(() => fresh(props));
  const [live, setLive] = useState('');
  const stepKey = useRef<string | null>(null);
  const narrow = useNarrow();
  const dragging = useRef(false);
  const has = (t: string) => props.tasks?.includes(t) ?? false;

  const { mode, n } = s;
  const [nMin, nMax] = RANGE[mode];
  const tasks: TaskDef[] = (props.tasks ?? []).map((id) => ({ id, label: <MathText text={TASK_LABEL[id] ?? id} /> }));

  /** The learner's own change: the only path that can tick a task (see the header). */
  const userSet = (next: State) => {
    setS(next);
    if (keyOf(next) === stepKey.current) return;
    if (has('shrink') && next.mode === 'power' && next.n >= 20) markTask(`${props.id}:shrink`);
    if (has('ratio-near-one') && next.mode === 'power' && ratioNearOne(next.n)) markTask(`${props.id}:ratio-near-one`);
    if (has('wallis-close') && next.mode === 'wallis' && wallisClose(next.n)) markTask(`${props.id}:wallis-close`);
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
  const W = wallisValue(n);
  const Wtext = wallisText(n);
  const ratio = n >= 1 ? W / wallisValue(n - 1) : null;
  const ident = n >= 1 ? n * W * wallisValue(n - 1) : null;
  const identOk = n >= 1 && wallisIdentityHolds(n);
  const P = PRODUCTS[Math.min(n, 200)];
  const Pexact = wallisProduct(n);
  const Ptext = fractionText(Pexact.rational[0], Pexact.rational[1], P);
  const gap = Math.PI / 2 - P;
  const bandRatio = wallisValue(2 * n) / wallisValue(2 * n + 1);
  const WtextFull = Wtext === null ? decimal(W, 6) : Wtext === '1' ? '1' : `${Wtext} ≈ ${decimal(W, 6)}`;

  useEffect(() => {
    const id = setTimeout(() => {
      setLive(
        mode === 'power'
          ? `${ltr(`n = ${n}`)}: ${ltr(`W = ${WtextFull}`)}${ratio === null ? '' : `, ${ltr(`W/W₋₁ = ${decimal(ratio, 6)}`)}`}${identOk ? `, ${ltr('n·W·W₋₁ = π/2')}` : ''}.`
          : `${ltr(`n = ${n}`)}: ${ltr(`P = ${Ptext}`)}, ${ltr(`π/2 − P = ${decimal(gap, 6)}`)}, ${ltr(`W₂ₙ/W₂ₙ₊₁ = ${decimal(bandRatio, 6)}`)}.`,
      );
    }, 300);
    return () => clearTimeout(id);
  }, [s]);

  const draw = ({ ctx, view, palette: c }: FrameInfo) => {
    const grid = { ...c, rule: withAlpha(c.ink3, 0.18) };
    if (mode === 'power') {
      const plot = geometryPower(view);
      const { box } = plot;
      drawAxes(ctx, plot, grid);
      zeroLine(ctx, plot, c);
      const f = (k: number) => (x: number) => Math.sin(x) ** k;
      shadeSigned(ctx, plot, f(n), 0, Math.PI / 2, 1, c);
      if (s.showPrev) {
        if (n - 2 >= 0) drawCurve(ctx, plot, f(n - 2), { color: withAlpha(c.ink3, 0.9), width: 1.8, dash: [2, 4], samples: 200 });
        if (n - 1 >= 0) drawCurve(ctx, plot, f(n - 1), { color: withAlpha(c.ink2, 0.9), width: 1.8, dash: [8, 4], samples: 200 });
      }
      drawCurve(ctx, plot, f(n), { color: c.curve, width: 2.6, samples: 300 });
      label(ctx, c, `y = ${sinLabel(n)}`, box.x, box.y - 6);
      label(ctx, c, 'x', box.x + box.w, box.y + box.h - 4, { align: 'right' });
      return;
    }

    const { main, band } = geometryWallis(view, n);
    // ----- main panel: the points Pₖ and the line π/2
    drawAxes(ctx, main, grid);
    ctx.save();
    ctx.beginPath();
    ctx.rect(main.box.x, main.box.y - 2, main.box.w, main.box.h + 4);
    ctx.clip();
    ctx.strokeStyle = c.limit;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(main.box.x, main.py(Math.PI / 2));
    ctx.lineTo(main.box.x + main.box.w, main.py(Math.PI / 2));
    ctx.stroke();
    ctx.fillStyle = c.curve;
    const r = n > 100 ? 1.8 : 2.6;
    for (let k = 1; k <= n; k++) {
      ctx.beginPath();
      ctx.arc(main.px(k), main.py(PRODUCTS[k]), r, 0, 2 * Math.PI);
      ctx.fill();
    }
    ctx.restore();
    dot(ctx, main.px(n), main.py(P), 5.5, c.accent, c.paper, true);
    label(ctx, c, 'y = Pₖ', main.box.x, main.box.y - 6);
    label(ctx, c, 'π/2', main.box.x + 6, main.py(Math.PI / 2) - 4, { color: c.limit });
    label(ctx, c, 'k', main.box.x + main.box.w, main.box.y + main.box.h - 4, { align: 'right' });

    // ----- small panel: the bracket (1, (2n + 1)/(2n)) and the ratio inside it
    drawAxes(ctx, band, grid, { grid: false });
    const yc = band.box.y + band.box.h / 2;
    const w = 1 / (2 * n);
    const x0 = band.px(1);
    const x1 = Math.max(band.px(1 + w), x0 + 2);
    ctx.save();
    ctx.fillStyle = withAlpha(c.delta, 0.3);
    ctx.fillRect(x0, band.box.y + 4, x1 - x0, band.box.h - 8);
    ctx.strokeStyle = c.delta;
    ctx.lineWidth = 2;
    ctx.strokeRect(x0, band.box.y + 4, x1 - x0, band.box.h - 8);
    ctx.restore();
    dot(ctx, x0, yc, 4.5, c.delta, c.paper, false);
    dot(ctx, x1, yc, 4.5, c.delta, c.paper, false);
    dot(ctx, band.px(bandRatio), yc, 5.5, c.curve, c.paper, true);
    label(ctx, c, `W₂ₙ/W₂ₙ₊₁ ∈ (1, ${2 * n + 1}/${2 * n})`, band.box.x, band.box.y - 6);
    label(ctx, c, 'x', band.box.x + band.box.w, band.box.y + band.box.h - 4, { align: 'right' });
  };

  const { canvasRef, invalidate, viewRef } = useFigureCanvas(draw, { worldWidth: 1.2, worldHeight: 1, animate: false });
  useEffect(invalidate, [s]);

  /** wallis mode: dragging sets n from the pointer's x position in the main panel */
  const moveTo = (e: PointerEvent) => {
    if (mode !== 'wallis') return;
    const view = viewRef.current;
    if (!view) return;
    const canvas = e.currentTarget as HTMLCanvasElement;
    const { main } = geometryWallis(view, n);
    const sx = e.clientX - canvas.getBoundingClientRect().left;
    const k = clampN('wallis', main.x.min + ((sx - main.box.x) / main.box.w) * (main.x.max - main.x.min));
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
      userSet({ ...s, n: clampN(mode, s.n + step) });
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      e.preventDefault();
      userSet({ ...s, n: clampN(mode, s.n - step) });
    }
  };

  const reading = (name: string, lead: string, tex: string, text: string, num?: number) => (
    <span data-readout={name}>
      {lead}{' '}
      <b class="q">
        <M>
          {tex}
          <span data-value data-num={num === undefined ? undefined : String(num)}>
            {text}
          </span>
        </M>
      </b>
    </span>
  );

  return (
    <SimShell
      fig={props.id}
      label={
        mode === 'power'
          ? `איור חי: הגרף של ${sinLabel(n)} על הקטע מאפס עד π/2, והשטח מתחתיו, ${WtextFull}${s.showPrev ? '; בקווים מקווקווים החזקות הקודמות' : ''}.${ratio === null ? '' : ` היחס בין השטח לשטח של החזקה הקודמת ${decimal(ratio, 4)}.`} במקלדת: חצים משנים את n.`
          : `איור חי: המכפלות החלקיות P_k של וואליס עד k = ${n} מתקרבות אל הקו π/2; ${Ptext}. למטה: היחס W₂ₙ/W₂ₙ₊₁ = ${decimal(bandRatio, 6)} בין 1 ל-${2 * n + 1}/${2 * n}. במקלדת: חצים משנים את n.`
      }
      canvasRef={canvasRef}
      aspect={mode === 'power' ? (narrow ? 1.1 : 1.4) : narrow ? 0.9 : 1.1}
      live={live}
      tasks={tasks}
      cursor={mode === 'wallis' ? 'ew-resize' : 'default'}
      onKeyDown={onKeyDown}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onReset={() => {
        setS(fresh(props));
        setLive('האיור אופס.');
      }}
      readout={
        mode === 'power' ? (
          <>
            {reading('W', 'השטח', `W${sub(n)} = ∫₀^{π/2} ${sinLabel(n)} dx = `, WtextFull, W)}
            {ratio === null ? (
              <span data-readout="ratio">
                אין יחס ב-<M>n = 0</M>
              </span>
            ) : (
              reading('ratio', 'היחס', `W${sub(n)}/W${sub(n - 1)} = `, decimal(ratio, 6), ratio)
            )}
            {ident === null ? null : reading('identity', 'המכפלה', `n·W${sub(n)}·W${sub(n - 1)} = `, identOk ? 'π/2 ✓' : decimal(ident, 6), ident)}
            {s.showPrev && (
              <span data-readout="legend" style={{ display: 'inline-flex', flexWrap: 'wrap', gap: '4px 14px', alignItems: 'center' }}>
                <Swatch kind="now">
                  <M>{sinLabel(n)}</M>
                </Swatch>
                {n >= 1 && (
                  <Swatch kind="long">
                    <M>{sinLabel(n - 1)}</M>
                  </Swatch>
                )}
                {n >= 2 && (
                  <Swatch kind="dots">
                    <M>{sinLabel(n - 2)}</M>
                  </Swatch>
                )}
              </span>
            )}
          </>
        ) : (
          <>
            {reading('P', 'המכפלה החלקית', `P${sub(n)} = `, Ptext, P)}
            {reading('gap', 'ההפרש', `π/2 − P${sub(n)} = `, decimal(gap, 6), gap)}
            {reading('ratio', 'היחס', `W${sub(2 * n)}/W${sub(2 * n + 1)} = `, decimal(bandRatio, 6), bandRatio)}
          </>
        )
      }
      controls={
        <>
          <WideSlider
            label="n: החזקה (או מספר הגורמים במכפלה)"
            value={s.n}
            min={nMin}
            max={nMax}
            step={1}
            format={(v) => String(v)}
            onChange={(v) => userSet({ ...s, n: clampN(mode, v) })}
          />
          {mode === 'power' && (
            <div class="group">
              <Toggle label="החזקות הקודמות" on={s.showPrev} onChange={(v) => userSet({ ...s, showPrev: v })} />
            </div>
          )}
        </>
      }
    />
  );
}

/** a legend chip: the curve as the figure draws it */
function Swatch(p: { kind: 'now' | 'long' | 'dots'; children: ComponentChildren }) {
  const line =
    p.kind === 'now'
      ? { borderTop: '3px solid var(--curve)' }
      : p.kind === 'long'
        ? { borderTop: '2px dashed var(--ink-2)' }
        : { borderTop: '2px dotted var(--ink-3)' };
  return (
    <span>
      <span style={{ display: 'inline-block', width: '22px', verticalAlign: '3px', marginInlineEnd: '6px', ...line }} aria-hidden="true" />
      {p.children}
    </span>
  );
}

const TASK_LABEL: Record<string, string> = {
  shrink: `העלו את ${ltr('n')} ל-${ltr('20')} ומעלה, וראו שהשטח ${ltr('Wₙ')} מצטמצם לאפס.`,
  'ratio-near-one': `העלו את ${ltr('n')} עד שהיחס ${ltr('Wₙ/Wₙ₋₁')} גדול מ-${ltr('0.98')}, וראו שהגרפים של שתי חזקות סמוכות כמעט נעים זה על זה.`,
  'wallis-close': `העלו את ${ltr('n')} עד שהמכפלה החלקית ${ltr('Pₙ')} קרובה ל-${ltr('π/2')} בפחות מ-${ltr('0.01')}.`,
};
