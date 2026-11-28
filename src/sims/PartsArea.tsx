/**
 * PartsArea: chapter 2's figure of integration by parts (lesson 2.2). The curve (u(t), v(t)), t ∈ [t₀, t₁], in the (u, v)
 * plane, both coordinates increasing. Region A between the curve and the u axis (area ∫ v du, cool/δ family, filled) and
 * region B between the curve and the v axis (area ∫ u dv, warm/ε family, hatched "\") tile the rectangle [0, u(t₁)] × [0, v(t₁)]
 * minus the rectangle [0, u(t₀)] × [0, v(t₀)] (dashed): A + B = u(t₁)v(t₁) − u(t₀)v(t₀), the formula of integration by parts.
 * The handle at t₁ sits on the curve (dragging anywhere moves it to the nearest point of the curve); the part of the curve
 * beyond t₁ is faint and dashed. All four numbers are exact closed forms (src/math/techniques.ts), never sums of slices.
 * In every preset the integral ∫ u dv is the one the lesson wants and ∫ v du the one it already knows how to compute.
 *
 * Use:   <Spread figure={PartsArea} figureProps={{ preset: 'xex', t1: 1, tasks: ['drag-end'] }}>
 *        <Step fig="fig-2-2a" set={{ preset: 'lnx', t1: 2 }}>
 *
 * PROPS (all optional except `preset`; `id` is added by the Spread)
 *   preset   'xex' (u = t, v = eᵗ, t ∈ [0, t₁ ≤ 1.5]) | 'lnx' (u = ln t, v = t, t ∈ [1, t₁ ≤ e²]) |
 *            'arcsin' (u = arcsin t, v = t, t ∈ [0, t₁ ≤ 0.95]).
 *   presets  the presets offered as chips (none or one: no chips).
 *   t1       the end of the curve, snapped to 1/200 of [t₀, t1Max] and clamped to it. Default 60% of the way.
 *   tasks    task ids below.
 * STEP KEYS  preset, t1 (a step with `preset` resets t1 to the default first, then applies its own t1). A step never ticks a task.
 * CONTROLS   slider t₁ (dir="ltr"), preset chips when `presets` has several, dragging on the canvas and ← → (Shift: ×10) move
 *   t₁, reset ↺ "איפוס". Readouts carry data-readout = "vdu" | "udv" | "sum" | "bracket"; the number is in [data-value] with its
 *   double in [data-num]. "udv" is tagged "זה האינטגרל שרצינו", "vdu" "וזה האינטגרל שאנחנו יודעים לחשב".
 * TASKS (ticked only by the learner's own action, never by a text step nor in the exact state the last step produced)
 *   drag-end  the learner moved t₁ to at least three different positions.
 * Nothing moves by itself, so there is no animation for motionAllowed() to gate; the canvas loop honours it.
 */

import { useEffect, useRef, useState } from 'preact/hooks';
import { PARTS_IDS, PARTS_PRESETS, partsBracket, type PartsId, type PartsPreset } from '~/math/techniques';
import { markTask } from '~/progress/store';
import { subscribeSteps, type StepState } from '~/ui/steps';
import { useFigureCanvas, type FrameInfo, type View } from './core/canvas';
import { withAlpha } from './core/ink';
import { drawAxes, insetBox, makePlot, niceTicks, type Plot } from './core/plot';
import { decimal, hatch, ltr, useNarrow } from './core/riemann-draw';
import { M, MathText } from './core/MathText';
import SimShell, { Toggle, WideSlider, type TaskDef } from './core/SimShell';
import { dot, label } from './techniques-draw';

/** the slider has K + 1 positions: t₁ = t₀ + (t1Max − t₀)·k/K */
const K = 200;

const isId = (v: unknown): v is PartsId => typeof v === 'string' && (PARTS_IDS as string[]).includes(v);
const clampK = (k: number) => Math.max(0, Math.min(K, Math.round(k)));
const kOf = (p: PartsPreset, t1: number) => clampK(((t1 - p.t0) / (p.t1Max - p.t0)) * K);
const tOf = (p: PartsPreset, k: number) => p.t0 + ((p.t1Max - p.t0) * k) / K;

interface State {
  preset: PartsId;
  k: number;
}

export interface PartsAreaProps {
  id: string;
  preset: PartsId;
  presets?: PartsId[];
  t1?: number;
  tasks?: string[];
}

const fresh = (props: PartsAreaProps): State => {
  const preset = isId(props.preset) ? props.preset : 'xex';
  const p = PARTS_PRESETS[preset];
  return { preset, k: typeof props.t1 === 'number' ? kOf(p, props.t1) : 120 };
};

function applyStep(prev: State, st: StepState): State {
  const next = { ...prev };
  if (isId(st.preset)) {
    next.preset = st.preset;
    next.k = 120;
  }
  if (typeof st.t1 === 'number') next.k = kOf(PARTS_PRESETS[next.preset], st.t1);
  return next;
}

const keyOf = (s: State) => `${s.preset}|${s.k}`;

function geometry(view: View, id: PartsId): Plot {
  const p = PARTS_PRESETS[id];
  const narrow = view.w < 420;
  const box = insetBox({ x: 0, y: 0, w: view.w, h: view.h }, { l: narrow ? 34 : 44, r: 14, t: 24, b: 28 });
  const uMax = p.u(p.t1Max);
  const vMax = p.v(p.t1Max);
  return makePlot(
    box,
    { min: -0.04 * uMax, max: 1.06 * uMax, ticks: niceTicks(0, uMax, 4), format: (v) => decimal(v, 2) },
    { min: -0.04 * vMax, max: 1.06 * vMax, ticks: niceTicks(0, vMax, 4), format: (v) => decimal(v, 2) },
  );
}

export default function PartsArea(props: PartsAreaProps) {
  const [s, setS] = useState<State>(() => fresh(props));
  const [live, setLive] = useState('');
  const stepKey = useRef<string | null>(null);
  const narrow = useNarrow();
  const visited = useRef<Set<number>>(new Set());
  const dragging = useRef(false);
  const has = (t: string) => props.tasks?.includes(t) ?? false;

  const p = PARTS_PRESETS[s.preset];
  const t1 = tOf(p, s.k);
  const vdu = p.intVdU(t1);
  const udv = p.intUdV(t1);
  const bracket = partsBracket(p, t1);
  const tasks: TaskDef[] = (props.tasks ?? []).map((id) => ({ id, label: <MathText text={TASK_LABEL[id] ?? id} /> }));

  /** The learner's own change: the only path that can tick a task (see the header). */
  const userSet = (next: State) => {
    const moved = next.k !== s.k || next.preset !== s.preset;
    setS(next);
    if (keyOf(next) === stepKey.current) return;
    if (has('drag-end') && moved && next.preset === s.preset) {
      visited.current.add(next.k);
      if (visited.current.size >= 3) markTask(`${props.id}:drag-end`);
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

  useEffect(() => {
    const id = setTimeout(() => {
      setLive(
        `${p.label}. ${ltr(`t₁ = ${decimal(t1, 3)}`)}: ${ltr(`∫v du = ${decimal(vdu)}`)}, ${ltr(`∫u dv = ${decimal(udv)}`)}, ${ltr(`[uv] = ${decimal(bracket)}`)}.`,
      );
    }, 300);
    return () => clearTimeout(id);
  }, [s]);

  const draw = ({ ctx, view, palette: c }: FrameInfo) => {
    const plot = geometry(view, s.preset);
    const { box, px, py } = plot;
    drawAxes(ctx, { ...plot }, { ...c, rule: withAlpha(c.ink3, 0.18) });
    const u0 = p.u(p.t0);
    const v0 = p.v(p.t0);
    const u1 = p.u(t1);
    const v1 = p.v(t1);
    const N = 160;
    const ts = Array.from({ length: N + 1 }, (_, i) => p.t0 + ((t1 - p.t0) * i) / N);

    ctx.save();
    ctx.beginPath();
    ctx.rect(box.x, box.y - 2, box.w + 2, box.h + 4);
    ctx.clip();

    if (t1 > p.t0 + 1e-12) {
      // region A: under the curve over [u₀, u₁]
      const pathA = () => {
        ctx.moveTo(px(u0), py(0));
        for (const t of ts) ctx.lineTo(px(p.u(t)), py(p.v(t)));
        ctx.lineTo(px(u1), py(0));
        ctx.closePath();
      };
      ctx.beginPath();
      pathA();
      ctx.fillStyle = withAlpha(c.delta, 0.34);
      ctx.fill();
      // region B: left of the curve over [v₀, v₁]
      const pathB = () => {
        ctx.moveTo(px(u0), py(v0));
        for (const t of ts) ctx.lineTo(px(p.u(t)), py(p.v(t)));
        ctx.lineTo(px(0), py(v1));
        ctx.lineTo(px(0), py(v0));
        ctx.closePath();
      };
      ctx.beginPath();
      pathB();
      ctx.fillStyle = withAlpha(c.eps, 0.14);
      ctx.fill();
      hatch(ctx, pathB, box, c.eps, -1, 5, 1.1);
    }

    // the rectangle [0, u₁] × [0, v₁] and, dashed, [0, u₀] × [0, v₀]
    ctx.strokeStyle = c.ink;
    ctx.lineWidth = 1.8;
    ctx.strokeRect(px(0), py(v1), px(u1) - px(0), py(0) - py(v1));
    if (u0 > 1e-12 && v0 > 1e-12) {
      ctx.setLineDash([5, 4]);
      ctx.lineWidth = 1.4;
      ctx.strokeRect(px(0), py(v0), px(u0) - px(0), py(0) - py(v0));
      ctx.setLineDash([]);
    }

    // the part of the curve beyond t₁: faint, dashed
    ctx.strokeStyle = withAlpha(c.ink3, 0.8);
    ctx.lineWidth = 1.6;
    ctx.setLineDash([3, 4]);
    ctx.beginPath();
    for (let i = 0; i <= 100; i++) {
      const t = t1 + ((p.t1Max - t1) * i) / 100;
      if (i === 0) ctx.moveTo(px(p.u(t)), py(p.v(t)));
      else ctx.lineTo(px(p.u(t)), py(p.v(t)));
    }
    ctx.stroke();
    ctx.setLineDash([]);

    // the curve up to t₁
    ctx.strokeStyle = c.curve;
    ctx.lineWidth = 2.6;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ts.forEach((t, i) => (i === 0 ? ctx.moveTo(px(p.u(t)), py(p.v(t))) : ctx.lineTo(px(p.u(t)), py(p.v(t)))));
    ctx.stroke();
    ctx.restore();

    // A and B in the middle of their regions, when the regions are big enough to hold a letter
    const tm = (p.t0 + t1) / 2;
    const um = p.u(tm);
    const vm = p.v(tm);
    if (Math.abs(px(u1) - px(u0)) > 30 && py(0) - py(vm) > 30) label(ctx, c, 'A', px(um), py(vm / 2) + 8, { align: 'center', size: 15 });
    if (px(um) - px(0) > 30 && Math.abs(py(v1) - py(v0)) > 30) label(ctx, c, 'B', px(um / 2), py(vm) + 8, { align: 'center', size: 15, color: c.eps });

    label(ctx, c, 'v', box.x + 6, box.y - 6);
    label(ctx, c, 'u', box.x + box.w, box.y + box.h - 4, { align: 'right' });
    label(ctx, c, p.curveLabel, box.x + 26, box.y - 6);

    // the handle at t₁
    ctx.save();
    ctx.strokeStyle = c.ink2;
    ctx.lineWidth = 1.2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(px(u1), py(0));
    ctx.lineTo(px(u1), py(v1));
    ctx.lineTo(px(0), py(v1));
    ctx.stroke();
    ctx.restore();
    dot(ctx, px(u1), py(v1), 6.5, c.accent, c.paper, true);
  };

  const { canvasRef, invalidate, viewRef } = useFigureCanvas(draw, { worldWidth: 1.2, worldHeight: 1, animate: false });
  useEffect(invalidate, [s]);

  /** move t₁ to the point of the whole curve nearest the pointer (in screen distance) */
  const moveTo = (e: PointerEvent) => {
    const view = viewRef.current;
    if (!view) return;
    const canvas = e.currentTarget as HTMLCanvasElement;
    const plot = geometry(view, s.preset);
    const rect = canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    let best = s.k;
    let bd = Infinity;
    for (let k = 0; k <= K; k++) {
      const t = tOf(p, k);
      const dd = (plot.px(p.u(t)) - sx) ** 2 + (plot.py(p.v(t)) - sy) ** 2;
      if (dd < bd) {
        bd = dd;
        best = k;
      }
    }
    if (best !== s.k) userSet({ ...s, k: best });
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
  const reading = (name: string, lead: string, tex: string, v: number, tag?: string) => (
    <span data-readout={name}>
      {lead}{' '}
      <b class="q">
        <M>
          {tex}
          <span data-value data-num={String(v)}>
            {decimal(v)}
          </span>
        </M>
      </b>
      {tag && <> — {tag}</>}
    </span>
  );

  return (
    <SimShell
      fig={props.id}
      label={`איור חי: העקומה (u(t), v(t)) עבור ${p.label}, ${p.curveLabel}, ממישור (u, v), מ-t = ${decimal(p.t0, 3)} עד t = ${decimal(t1, 3)}. השטח A מתחת לעקומה (כחול ממולא) הוא האינטגרל של v לפי u, ${decimal(vdu)}; השטח B משמאל לעקומה (כתום מקווקו) הוא האינטגרל של u לפי v, ${decimal(udv)}. יחד הם ממלאים את המלבן שבין הראשית לנקודה (u(t), v(t)) פחות המלבן של נקודת ההתחלה: ${decimal(bracket)}. במקלדת: חצים מזיזים את t.`}
      canvasRef={canvasRef}
      aspect={narrow ? 1 : 1.2}
      live={live}
      tasks={tasks}
      cursor="grab"
      onKeyDown={onKeyDown}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onReset={() => {
        setS(fresh(props));
        visited.current.clear();
        setLive('האיור אופס.');
      }}
      readout={
        <>
          {reading('vdu', 'שטח A', `∫ v du = ${p.vduLabel} = `, vdu, 'וזה האינטגרל שאנחנו יודעים לחשב')}
          {reading('udv', 'שטח B', `∫ u dv = ${p.udvLabel} = `, udv, 'זה האינטגרל שרצינו')}
          {reading('sum', 'הסכום A + B', '∫ v du + ∫ u dv = ', vdu + udv)}
          {reading('bracket', 'המלבן', '[uv] = u(t₁)v(t₁) − u(t₀)v(t₀) = ', bracket)}
        </>
      }
      controls={
        <>
          {offered.length > 1 && (
            <div class="group" role="group" aria-label="הדוגמה">
              {offered.filter(isId).map((id) => (
                <Toggle
                  key={id}
                  label={<bdi dir="ltr">{PARTS_PRESETS[id].label}</bdi>}
                  on={s.preset === id}
                  onChange={() => id !== s.preset && userSet({ preset: id, k: 120 })}
                />
              ))}
            </div>
          )}
          <WideSlider
            label="t₁: הקצה העליון של העקומה"
            value={s.k}
            min={0}
            max={K}
            step={1}
            format={(v) => decimal(tOf(p, v), 3)}
            onChange={(v) => userSet({ ...s, k: clampK(v) })}
          />
        </>
      }
    />
  );
}

const TASK_LABEL: Record<string, string> = {
  'drag-end': `הזיזו את הנקודה על העקומה לשלושה מקומות שונים, וראו שהסכום ${ltr('A + B')} תמיד שווה לשטח המלבן.`,
};
