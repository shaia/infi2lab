/**
 * PlaneSequence: lesson 7.1's figure. Convergence in ℝⁿ is convergence of every coordinate, and uniform convergence is
 * convergence in the sup-distance.
 *
 * Plane presets (spiral, zigzag, bounded). Upper panel: the plane [−1.1, 1.1]², the limit a (a green cross), the ε-ball
 * B(a, ε) (cool-warm: the ε colour, `epsBand` fill), and the terms x^(k). Terms with k ≤ N are small and grey (the
 * definition ignores them); the others are filled (`pointIn`) when ‖x^(k) − a‖ < ε and hollow rings (`pointOut`) when
 * not (shape, not only colour). Shadows (a toggle, on by default): the coordinates x₁^(k) are marked on a row under
 * the plane and x₂^(k) on a column beside it, each as a small dot (filled when |x_i^(k) − a_i| < ε, hollow otherwise),
 * with the interval (a_i − ε, a_i + ε) as a warm segment. Lower panel: k ↦ ‖x^(k) − a‖ (circles) on a log axis with
 * the line d = ε (warm, dashed), the coordinate gaps |x₁ − a₁| (small squares) and |x₂ − a₂| (small triangles), and N
 * (cool, dashed). In 'bounded' the sequence has no limit; `a` is the limit of the subsequence k = 4j, which the toggle
 * "תת-סדרה" outlines.
 *
 * Sup presets (sup-uniform, sup-moving). Upper panel: f (green) and f_n (ink, n = max(1, N)) on [0, 1], the band
 * f ± ε, and the point where |f_n − f| is largest, joined to f by a segment (filled when d_n < ε, a hollow ring when
 * not). Lower panel: k ↦ d_k = sup |f_k − f| on a log axis with the line ε, as in the plane.
 *
 * Every number comes from src/math/plane-sequence.ts (terms and closed forms, over the window k ≤ 60). The figure
 * gathers evidence over that window; it proves nothing beyond it: the caption must say so.
 *
 * ---------------------------------------------------------------------------------------------------------------
 * PROPS (all optional except `id`, which the .astro wrapper takes from the Spread)
 *   id        figure id (task ids are stored as `${id}:${task}`)
 *   preset    'spiral' | 'zigzag' | 'bounded' | 'sup-uniform' | 'sup-moving'. Default 'spiral'. The preset decides the
 *             mode (plane or sup).
 *   presets   the presets offered as chips (none or one: no chips).
 *   eps       ε ∈ [0.02, 1], two significant figures. Default 0.2.
 *   N         integer 0 … 59. Default 0. In the sup presets it is also the index n of the displayed f_n (n = max(1, N)).
 *   showSub   outline the subsequence k = 4j (preset bounded only). Default false.
 *   shadows   draw the coordinate shadows (plane presets). Default true.
 *   tasks     task ids below.
 * STEP KEYS  preset, eps, N, showSub, shadows. Unknown keys and values that do not fit are ignored. A step never ticks a
 *   task.
 * CONTROLS   preset chips, then sliders [ε] (logarithmic) and [N] (dir="ltr"), toggles "צללים על הצירים" (plane
 *   presets) and "תת-סדרה" (bounded). Keyboard on the canvas: ← → move N (Shift: ×10), ↓ ↑ narrow / widen ε. Dragging on
 *   the lower panel moves N. Reset ↺ restores the props' state. Nothing moves by itself.
 * READ-OUTS  data-readout = key; the number in data-num:
 *   preset    the sequence / functions as text.
 *   eps, N    the numbers.
 *   dist      plane: ‖x^(k) − a‖ at k = max(N, 1) (data-num); sup: d_n at n = max(N, 1) (data-num, data-at = the point
 *             where it is attained), "קטן מ-ε" or "לפחות ε".
 *   coords    plane: |x₁^(k) − a₁| and |x₂^(k) − a₂| at k = max(N, 1) (data-x, data-y).
 *   leastN    plane, preset that converges: the least N for the ball (data-num, "אין" when none in the window);
 *             sup: the least N with d_k < ε for every k > N in the window (data-num).
 *   coordN    plane, preset that converges: the least N of each coordinate (data-x, data-y).
 *   inside    plane: how many of the terms after N are in the ball (data-num = inside, data-total).
 *   sub       bounded: the least N of the subsequence k = 4j (data-num), shown when showSub is on.
 *
 * TASKS (ticked only by the learner's own move of ε, N or the subsequence toggle; never by a text step; never by
 * choosing a preset)
 *   inside-ball   spiral, ε ≤ 0.2, N moved to exactly the least N (9 at ε = 0.2): every later term is in the ball
 *   coordinates   zigzag, ε ≤ 0.05, N moved into [N_y, N_x): the y coordinate is inside (a₂ − ε, a₂ + ε) from N on, the
 *                 x coordinate is not yet (at ε = 0.05: N_y = 8, N_x = 18)
 *   subsequence   bounded, subsequence shown, ε ≤ 0.1, N ≥ the subsequence's least N (4 at ε = 0.09, 8 at ε = 0.045)
 *   sup-distance  sup-uniform, ε ≤ 0.05, N moved to exactly the least N with d_k < ε for k > N (⌊1/ε⌋; 20 at ε = 0.05)
 *   sup-no-N      sup-moving, ε ≤ 0.3, N ≥ 30 (d_n = 1/2 ≥ ε at every n: no N exists)
 * ---------------------------------------------------------------------------------------------------------------
 */

import { useEffect, useRef, useState } from 'preact/hooks';
import {
  EPS_MAX,
  EPS_MIN,
  K_MAX,
  PLANE_PRESETS,
  SUP_PRESETS,
  describe as describeState,
  dist,
  fmtNum,
  gap,
  insideCount,
  isPlaneId,
  isSupId,
  leastN,
  leastNSup,
  type PresetId,
  type PlanePresetId,
  type SupPresetId,
} from '~/math/plane-sequence';
import { markTask } from '~/progress/store';
import { subscribeSteps } from '~/ui/steps';
import { useFigureCanvas, type FrameInfo } from './core/canvas';
import { withAlpha } from './core/ink';
import { drawAxes, insetBox, makePlot, type Box, type Plot } from './core/plot';
import SimShell, { Slider, Toggle, type TaskDef } from './core/SimShell';

/** a left-to-right island inside Hebrew text (U+2066 … U+2069), with no-break spaces so it never wraps */
const ltr = (s: string) => `⁦${s.replace(/ /g, ' ')}⁩`;

const TASK_LABEL: Record<string, string> = {
  'inside-ball': `בספירלה, עם ${ltr('ε ≤ 0.2')}: כוונו את N למספר הקטן ביותר כך שכל האיברים עם ${ltr('k > N')} בתוך הכדור.`,
  coordinates: `בזיגזג, עם ${ltr('ε ≤ 0.05')}: מצאו N כך שלכל ${ltr('k > N')} קואורדינטת y כבר בתוך ε מהגבול, וקואורדינטת x עדיין לא.`,
  subsequence: `בסדרה החסומה, עם ${ltr('ε ≤ 0.1')}: הציגו את התת-סדרה וכוונו את N כך שכל איברי התת-סדרה עם ${ltr('k > N')} בכדור.`,
  'sup-distance': `בפונקציות ${ltr('x + sin(nx)/n')}, עם ${ltr('ε ≤ 0.05')}: כוונו את N למספר הקטן ביותר כך שלכל ${ltr('k > N')} מרחק הסופרמום קטן מ-ε.`,
  'sup-no-N': `בפונקציות ${ltr('nx/(1 + n²x²)')}, עם ${ltr('ε ≤ 0.3')}: הגדילו את N ל-${ltr('30')} לפחות ובדקו אם מרחק הסופרמום קטן מ-ε.`,
};

const CHIP_LABEL: Record<PresetId, string> = {
  spiral: 'ספירלה',
  zigzag: 'זיגזג',
  bounded: 'חסומה',
  'sup-uniform': 'f_n ⇉ f',
  'sup-moving': 'מרחק קבוע',
};

const W = 1.1; // half-width of the plane window
const LOG_MIN = Math.log10(EPS_MIN);
const LOG_MAX = Math.log10(EPS_MAX);
const sig2 = (v: number) => Number(v.toPrecision(2));
const clampEps = (v: number) => Math.min(EPS_MAX, Math.max(EPS_MIN, sig2(v)));
const clampN = (v: number) => Math.min(K_MAX - 1, Math.max(0, Math.round(v)));
const Y_MIN = 1e-3;
const Y_MAX = 2;
const D_MIN = 1e-2;

interface State {
  preset: PresetId;
  eps: number;
  N: number;
  showSub: boolean;
  shadows: boolean;
}

export interface PlaneSequenceProps {
  id: string;
  preset?: PresetId;
  presets?: PresetId[];
  eps?: number;
  N?: number;
  showSub?: boolean;
  shadows?: boolean;
  tasks?: string[];
}

const validPreset = (v: unknown): v is PresetId => typeof v === 'string' && (isPlaneId(v) || isSupId(v));

function fresh(p: PlaneSequenceProps): State {
  return {
    preset: validPreset(p.preset) ? p.preset : 'spiral',
    eps: clampEps(typeof p.eps === 'number' ? p.eps : 0.2),
    N: clampN(typeof p.N === 'number' ? p.N : 0),
    showSub: p.showSub === true,
    shadows: p.shadows !== false,
  };
}

const Q = (p: { children: string }) => (
  <b class="q">
    <bdi dir="ltr">{p.children}</bdi>
  </b>
);
const num = (v: number) => (Number.isFinite(v) ? fmtNum(Number(v.toPrecision(3))) : '∞');

export default function PlaneSequence(props: PlaneSequenceProps) {
  const [s, setS] = useState<State>(() => fresh(props));
  const [live, setLive] = useState('');
  const lowRef = useRef<Plot | null>(null);
  const dragging = useRef(false);
  const tasks: TaskDef[] = (props.tasks ?? []).map((id) => ({ id, label: TASK_LABEL[id] ?? id }));
  const has = (t: string) => props.tasks?.includes(t) ?? false;

  const supMode = isSupId(s.preset);
  const PP = !isSupId(s.preset) ? PLANE_PRESETS[s.preset as PlanePresetId] : null;
  const SP = isSupId(s.preset) ? SUP_PRESETS[s.preset as SupPresetId] : null;
  const kNow = Math.max(1, s.N);

  /** The student's own change of ε, N or the subsequence toggle: the only way a task ticks. */
  const userSet = (patch: Partial<State>) => {
    const next = { ...s, ...patch };
    setS(next);
    const id = props.id;
    const touched = 'eps' in patch || 'N' in patch || 'showSub' in patch;
    if (!touched) return;
    if (has('inside-ball') && next.preset === 'spiral' && next.eps <= 0.2 + 1e-9 && next.N === leastN('spiral', next.eps, 'ball')) markTask(`${id}:inside-ball`);
    if (has('coordinates') && next.preset === 'zigzag' && next.eps <= 0.05 + 1e-9) {
      const ny = leastN('zigzag', next.eps, 'y');
      const nx = leastN('zigzag', next.eps, 'x');
      if (ny !== null && nx !== null && next.N >= ny && next.N < nx) markTask(`${id}:coordinates`);
    }
    if (has('subsequence') && next.preset === 'bounded' && next.showSub && next.eps <= 0.1 + 1e-9) {
      const ns = leastN('bounded', next.eps, 'sub');
      if (ns !== null && next.N >= ns) markTask(`${id}:subsequence`);
    }
    if (has('sup-distance') && next.preset === 'sup-uniform' && next.eps <= 0.05 + 1e-9 && next.N === leastNSup('sup-uniform', next.eps)) markTask(`${id}:sup-distance`);
    if (has('sup-no-N') && next.preset === 'sup-moving' && next.eps <= 0.3 + 1e-9 && next.N >= 30) markTask(`${id}:sup-no-N`);
  };

  useEffect(
    () =>
      subscribeSteps(props.id, (st) => {
        setS((prev) => {
          const next = { ...prev };
          if (validPreset(st.preset)) next.preset = st.preset;
          if (typeof st.eps === 'number') next.eps = clampEps(st.eps);
          if (typeof st.N === 'number') next.N = clampN(st.N);
          if (typeof st.showSub === 'boolean') next.showSub = st.showSub;
          if (typeof st.shadows === 'boolean') next.shadows = st.shadows;
          return next;
        });
      }),
    [props.id],
  );

  useEffect(() => {
    const t = setTimeout(() => setLive(describeState(s.preset, s.N, s.eps)), 300);
    return () => clearTimeout(t);
  }, [s]);

  const draw = ({ ctx, view, palette: p }: FrameInfo) => {
    const narrow = view.w < 420;
    const splitY = view.h * 0.62;
    const legendH = narrow ? 38 : 30;
    const toolsW = 2 * 34 + 6 + 8 + 8;
    const room = narrow ? Math.max(60, view.w - toolsW - 8) : undefined;
    const font = (px: number, weight = 600) => `${weight} ${px}px ${p.fontUi}`;

    ctx.save();
    ctx.direction = 'ltr';

    if (PP) {
      // ---------------- upper panel: the plane with the ε-ball, the terms and the shadows
      const pad = 22; // room for the shadow row and column
      const S = Math.max(40, Math.min(view.w - 2 * pad - 8, splitY - legendH - pad - 6));
      const box: Box = { x: (view.w - S) / 2 + 6, y: legendH + 2, w: S, h: S };
      const plot = makePlot(box, { min: -W, max: W }, { min: -W, max: W });
      const X = plot.px;
      const Y = plot.py;
      const a = PP.a;
      ctx.fillStyle = p.paper;
      ctx.strokeStyle = p.rule;
      ctx.lineWidth = 1;
      ctx.strokeRect(box.x, box.y, box.w, box.h);
      // axes through the origin
      ctx.setLineDash([3, 4]);
      ctx.strokeStyle = p.ink3;
      ctx.beginPath();
      ctx.moveTo(box.x, Y(0));
      ctx.lineTo(box.x + box.w, Y(0));
      ctx.moveTo(X(0), box.y);
      ctx.lineTo(X(0), box.y + box.h);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.save();
      ctx.beginPath();
      ctx.rect(box.x, box.y, box.w, box.h);
      ctx.clip();
      // the ε-ball
      const rpx = (S / (2 * W)) * s.eps;
      ctx.beginPath();
      ctx.arc(X(a[0]), Y(a[1]), rpx, 0, 2 * Math.PI);
      ctx.fillStyle = p.epsBand;
      ctx.fill();
      ctx.strokeStyle = p.eps;
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
      // the path through the terms, faint
      ctx.strokeStyle = withAlpha(p.ink3, 0.5);
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let k = 1; k <= K_MAX; k++) {
        const t = PP.term(k);
        if (k === 1) ctx.moveTo(X(t[0]), Y(t[1]));
        else ctx.lineTo(X(t[0]), Y(t[1]));
      }
      ctx.stroke();
      // the terms
      for (let k = 1; k <= K_MAX; k++) {
        const t = PP.term(k);
        const sx = X(t[0]);
        const sy = Y(t[1]);
        const d = dist(PP.id, k);
        ctx.beginPath();
        if (k <= s.N) {
          ctx.arc(sx, sy, 2.2, 0, 2 * Math.PI);
          ctx.fillStyle = p.ink3;
          ctx.fill();
        } else if (d < s.eps) {
          ctx.arc(sx, sy, 3.6, 0, 2 * Math.PI);
          ctx.fillStyle = p.pointIn;
          ctx.fill();
        } else {
          ctx.arc(sx, sy, 4.6, 0, 2 * Math.PI);
          ctx.fillStyle = p.paper;
          ctx.fill();
          ctx.strokeStyle = p.pointOut;
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      }
      // the subsequence k = 4j, outlined with a square
      if (PP.inSub && s.showSub) {
        ctx.strokeStyle = p.curve;
        ctx.lineWidth = 1.6;
        for (let k = 1; k <= K_MAX; k++) {
          if (!PP.inSub(k)) continue;
          const t = PP.term(k);
          ctx.strokeRect(X(t[0]) - 6.5, Y(t[1]) - 6.5, 13, 13);
        }
      }
      // the current term x^(k), k = max(N, 1), joined to a
      const tc = PP.term(kNow);
      ctx.strokeStyle = p.curve;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(X(a[0]), Y(a[1]));
      ctx.lineTo(X(tc[0]), Y(tc[1]));
      ctx.stroke();
      // the limit a: a green cross
      ctx.strokeStyle = p.limit;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(X(a[0]) - 7, Y(a[1]));
      ctx.lineTo(X(a[0]) + 7, Y(a[1]));
      ctx.moveTo(X(a[0]), Y(a[1]) - 7);
      ctx.lineTo(X(a[0]), Y(a[1]) + 7);
      ctx.stroke();
      ctx.restore();

      // the shadows: x₁ on a row under the plane, x₂ on a column left of it
      if (s.shadows) {
        const rowY = box.y + box.h + 11;
        const colX = box.x - 11;
        const seg = (x1: number, y1: number, x2: number, y2: number) => {
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();
        };
        ctx.strokeStyle = p.eps;
        ctx.lineWidth = 4;
        seg(X(Math.max(-W, a[0] - s.eps)), rowY, X(Math.min(W, a[0] + s.eps)), rowY);
        seg(colX, Y(Math.max(-W, a[1] - s.eps)), colX, Y(Math.min(W, a[1] + s.eps)));
        for (let k = 1; k <= K_MAX; k++) {
          const t = PP.term(k);
          for (const i of [0, 1] as const) {
            const sx = i === 0 ? X(t[i]) : colX;
            const sy = i === 0 ? rowY : Y(t[i]);
            ctx.beginPath();
            if (k <= s.N) {
              ctx.arc(sx, sy, 1.8, 0, 2 * Math.PI);
              ctx.fillStyle = p.ink3;
              ctx.fill();
            } else if (gap(PP.id, k, i) < s.eps) {
              ctx.arc(sx, sy, 2.8, 0, 2 * Math.PI);
              ctx.fillStyle = p.pointIn;
              ctx.fill();
            } else {
              ctx.arc(sx, sy, 3.8, 0, 2 * Math.PI);
              ctx.fillStyle = p.paper;
              ctx.fill();
              ctx.strokeStyle = p.pointOut;
              ctx.lineWidth = 1.8;
              ctx.stroke();
            }
          }
        }
        // guides from the current term to its shadows
        ctx.strokeStyle = withAlpha(p.curve, 0.5);
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 3]);
        seg(X(tc[0]), Y(tc[1]), X(tc[0]), rowY);
        seg(X(tc[0]), Y(tc[1]), colX, Y(tc[1]));
        ctx.setLineDash([]);
        ctx.font = font(narrow ? 10 : 11);
        ctx.fillStyle = p.ink2;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText('x₁', box.x + box.w + 4, rowY);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillText('x₂', colX, box.y - 2);
      }
    } else if (SP) {
      // ---------------- upper panel: f, f_n, the band and the worst point
      const yr = SP.id === 'sup-uniform' ? { min: -0.3, max: 1.4 } : { min: -0.3, max: 0.9 };
      const box = insetBox({ x: 0, y: legendH, w: view.w, h: splitY - legendH }, { l: narrow ? 40 : 46, r: 14, t: 6, b: 22 });
      const plot = makePlot(box, { min: 0, max: 1 }, { ...yr, ticks: [0, 0.5, 1] });
      drawAxes(ctx, plot, p);
      ctx.save();
      ctx.beginPath();
      ctx.rect(box.x, box.y - 2, box.w, box.h + 4);
      ctx.clip();
      const n = kNow;
      const M = 240;
      // the band f ± ε
      ctx.beginPath();
      for (let i = 0; i <= M; i++) {
        const x = i / M;
        const sx = plot.px(x);
        const sy = plot.py(SP.f(x) + s.eps);
        if (i) ctx.lineTo(sx, sy);
        else ctx.moveTo(sx, sy);
      }
      for (let i = M; i >= 0; i--) {
        const x = i / M;
        ctx.lineTo(plot.px(x), plot.py(SP.f(x) - s.eps));
      }
      ctx.closePath();
      ctx.fillStyle = p.epsBand;
      ctx.fill();
      ctx.strokeStyle = p.eps;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([6, 4]);
      for (const sg of [1, -1]) {
        ctx.beginPath();
        for (let i = 0; i <= M; i++) {
          const x = i / M;
          const sx = plot.px(x);
          const sy = plot.py(SP.f(x) + sg * s.eps);
          if (i) ctx.lineTo(sx, sy);
          else ctx.moveTo(sx, sy);
        }
        ctx.stroke();
      }
      ctx.setLineDash([]);
      // f
      ctx.strokeStyle = p.limit;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      for (let i = 0; i <= M; i++) {
        const x = i / M;
        if (i) ctx.lineTo(plot.px(x), plot.py(SP.f(x)));
        else ctx.moveTo(plot.px(x), plot.py(SP.f(x)));
      }
      ctx.stroke();
      // f_n, sampled finely enough for n ≤ 60
      ctx.strokeStyle = p.curve;
      ctx.lineWidth = 2.2;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      const M2 = Math.max(400, Math.round(box.w * 2));
      for (let i = 0; i <= M2; i++) {
        const x = i / M2;
        if (i) ctx.lineTo(plot.px(x), plot.py(SP.fn(n, x)));
        else ctx.moveTo(plot.px(x), plot.py(SP.fn(n, x)));
      }
      ctx.stroke();
      // the worst point
      const w = SP.d(n);
      const inside = w.d < s.eps;
      ctx.strokeStyle = inside ? p.delta : p.eps;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(plot.px(w.at), plot.py(SP.f(w.at)));
      ctx.lineTo(plot.px(w.at), plot.py(SP.fn(n, w.at)));
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(plot.px(w.at), plot.py(SP.fn(n, w.at)), inside ? 5 : 6.5, 0, 2 * Math.PI);
      if (inside) {
        ctx.fillStyle = p.pointIn;
        ctx.fill();
      } else {
        ctx.fillStyle = p.paper;
        ctx.fill();
        ctx.strokeStyle = p.pointOut;
        ctx.lineWidth = 2.4;
        ctx.stroke();
      }
      ctx.restore();
    }

    // legend, LTR
    ctx.font = font(narrow ? 11 : 13);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = p.curve;
    const l1 = PP ? `x⁽ᵏ⁾ = ${PP.formula}` : `fₙ = ${SP!.formula},  f = ${SP!.limitFormula}`;
    ctx.fillText(l1, 8, 14, room);
    ctx.fillStyle = p.eps;
    const l2 = PP
      ? `ε = ${num(s.eps)},  N = ${s.N},  ${PP.converges ? 'a' : 'a = lim x⁽⁴ʲ⁾'} = (${fmtNum(PP.a[0])}, ${fmtNum(PP.a[1])})`
      : `ε = ${num(s.eps)},  n = ${kNow}`;
    ctx.fillText(l2, 8, 31, room);

    // ---------------- lower panel: k ↦ distance, log axis
    const box2 = insetBox({ x: 0, y: splitY, w: view.w, h: view.h - splitY }, { l: narrow ? 40 : 46, r: 14, t: narrow ? 22 : 14, b: 24 });
    const yMin = SP ? D_MIN : Y_MIN;
    const plot2 = makePlot(box2, { min: 0, max: K_MAX, ticks: [0, 20, 40, 60] }, { min: yMin, max: Y_MAX, scale: 'log', ticks: narrow ? [yMin, 0.1, 1] : undefined });
    lowRef.current = plot2;
    drawAxes(ctx, plot2, p);
    ctx.save();
    ctx.beginPath();
    ctx.rect(box2.x, box2.y - 2, box2.w, box2.h + 4);
    ctx.clip();
    const clampY = (v: number) => Math.min(Y_MAX * 2, Math.max(yMin / 2, v));
    ctx.setLineDash([6, 4]);
    ctx.strokeStyle = p.eps;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(box2.x, plot2.py(s.eps));
    ctx.lineTo(box2.x + box2.w, plot2.py(s.eps));
    ctx.stroke();
    ctx.strokeStyle = p.delta;
    ctx.beginPath();
    ctx.moveTo(plot2.px(s.N), box2.y);
    ctx.lineTo(plot2.px(s.N), box2.y + box2.h);
    ctx.stroke();
    ctx.setLineDash([]);
    for (let k = 1; k <= K_MAX; k++) {
      const d = SP ? SP.d(k).d : dist(PP!.id, k);
      const sx = plot2.px(k);
      const sy = plot2.py(clampY(d));
      ctx.beginPath();
      if (k <= s.N) {
        ctx.arc(sx, sy, 2.2, 0, 2 * Math.PI);
        ctx.fillStyle = p.ink3;
        ctx.fill();
      } else if (d < s.eps) {
        ctx.arc(sx, sy, 3.4, 0, 2 * Math.PI);
        ctx.fillStyle = p.pointIn;
        ctx.fill();
      } else {
        ctx.arc(sx, sy, 4.4, 0, 2 * Math.PI);
        ctx.fillStyle = p.paper;
        ctx.fill();
        ctx.strokeStyle = p.pointOut;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      if (PP) {
        // the coordinate gaps: a small square for x₁, a small triangle for x₂ (outlines only)
        ctx.strokeStyle = p.ink2;
        ctx.lineWidth = 1.2;
        const g0 = plot2.py(clampY(gap(PP.id, k, 0)));
        ctx.strokeRect(sx - 2.2, g0 - 2.2, 4.4, 4.4);
        const g1 = plot2.py(clampY(gap(PP.id, k, 1)));
        ctx.beginPath();
        ctx.moveTo(sx, g1 - 3);
        ctx.lineTo(sx + 3, g1 + 2.4);
        ctx.lineTo(sx - 3, g1 + 2.4);
        ctx.closePath();
        ctx.stroke();
      }
    }
    ctx.restore();
    ctx.font = font(narrow ? 11 : 12);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = p.curve;
    const cap = SP ? 'dₖ = sup |fₖ − f|' : narrow ? '‖x⁽ᵏ⁾ − a‖  □ |x₁ − a₁|  △ |x₂ − a₂|' : '‖x⁽ᵏ⁾ − a‖   □ |x₁ − a₁|   △ |x₂ − a₂|';
    ctx.fillText(cap, narrow ? box2.x : box2.x + 8, narrow ? box2.y - 11 : box2.y + 10, box2.w - 10);
    ctx.textAlign = 'right';
    ctx.textBaseline = 'bottom';
    ctx.fillStyle = p.ink2;
    ctx.fillText('k', box2.x + box2.w, box2.y + box2.h - 3);
    ctx.restore();
  };

  const { canvasRef, invalidate } = useFigureCanvas(draw, { worldWidth: 1, worldHeight: 1, animate: false });
  useEffect(invalidate, [s]);

  const nFrom = (e: PointerEvent) => {
    const plot = lowRef.current;
    if (!plot) return;
    const f = (e.offsetX - plot.box.x) / plot.box.w;
    const n = clampN(f * K_MAX);
    if (n !== s.N) userSet({ N: n });
  };
  const onPointerDown = (e: PointerEvent) => {
    const plot = lowRef.current;
    if (!plot || e.offsetY < plot.box.y - 16) return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragging.current = true;
    nFrom(e);
  };
  const onPointerMove = (e: PointerEvent) => {
    if (dragging.current) nFrom(e);
  };
  const onPointerUp = () => {
    dragging.current = false;
  };
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      userSet({ N: clampN(s.N + (e.key === 'ArrowRight' ? 1 : -1) * (e.shiftKey ? 10 : 1)) });
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      userSet({ eps: clampEps(10 ** (Math.log10(s.eps) + (e.key === 'ArrowUp' ? 0.05 : -0.05))) });
    }
  };

  const offered = (props.presets ?? []).filter(validPreset);

  // ---------------- read-outs
  let dNow = 0;
  let atNow = 0;
  let gx = 0;
  let gy = 0;
  if (SP) {
    const w = SP.d(kNow);
    dNow = w.d;
    atNow = w.at;
  } else if (PP) {
    dNow = dist(PP.id, kNow);
    gx = gap(PP.id, kNow, 0);
    gy = gap(PP.id, kNow, 1);
  }
  const nBall = PP ? leastN(PP.id, s.eps, 'ball') : null;
  const nX = PP ? leastN(PP.id, s.eps, 'x') : null;
  const nY = PP ? leastN(PP.id, s.eps, 'y') : null;
  const nSub = PP?.inSub ? leastN(PP.id, s.eps, 'sub') : null;
  const nSup = SP ? leastNSup(SP.id, s.eps) : null;
  const cnt = PP ? insideCount(PP.id, s.N, s.eps) : null;
  const orNone = (v: number | null) => (v === null ? 'אין N בחלון' : String(v));

  const readout = (
    <>
      <span data-readout="preset">
        {PP ? (
          <>
            סדרה במישור: <Q>{`x⁽ᵏ⁾ = ${PP.formula}`}</Q>
          </>
        ) : (
          <>
            פונקציות על <Q>{'[0, 1]'}</Q>: <Q>{`fₙ = ${SP!.formula}`}</Q>, <Q>{`f = ${SP!.limitFormula}`}</Q>
          </>
        )}
      </span>
      <span data-readout="eps" data-num={String(s.eps)}>
        <Q>{`ε = ${num(s.eps)}`}</Q>
      </span>
      <span data-readout="N" data-num={String(s.N)}>
        <Q>{`${SP ? 'n' : 'N'} = ${s.N}`}</Q>
      </span>
      {PP && (
        <>
          <span data-readout="dist" data-num={String(dNow)}>
            <Q>{`‖x⁽${kNow}⁾ − a‖ = ${num(dNow)}`}</Q>
            {dNow < s.eps ? ' (קטן מ-ε)' : ' (לפחות ε)'}
          </span>
          <span data-readout="coords" data-x={String(gx)} data-y={String(gy)}>
            <Q>{`|x₁⁽${kNow}⁾ − a₁| = ${num(gx)}`}</Q>, <Q>{`|x₂⁽${kNow}⁾ − a₂| = ${num(gy)}`}</Q>
          </span>
          {PP.converges ? (
            <>
              <span data-readout="leastN" data-num={nBall === null ? '' : String(nBall)}>
                ה-N הקטן ביותר לכדור (בחלון של {K_MAX} איברים): <Q>{orNone(nBall)}</Q>
              </span>
              <span data-readout="coordN" data-x={nX === null ? '' : String(nX)} data-y={nY === null ? '' : String(nY)}>
                ה-N הקטן ביותר לכל קואורדינטה: <Q>{`x₁: ${orNone(nX)}`}</Q>, <Q>{`x₂: ${orNone(nY)}`}</Q>
              </span>
            </>
          ) : (
            <span data-readout="leastN" data-num="">
              לסדרה כולה אין N בחלון: האיברים ממשיכים לצאת מכל כדור סביב a.
            </span>
          )}
          {cnt && (
            <span data-readout="inside" data-num={String(cnt.inside)} data-total={String(cnt.total)}>
              מתוך <Q>{String(cnt.total)}</Q> האיברים אחרי N, בכדור: <Q>{String(cnt.inside)}</Q>
            </span>
          )}
          {PP.inSub && s.showSub && (
            <span data-readout="sub" data-num={nSub === null ? '' : String(nSub)}>
              התת-סדרה <Q>{PP.subText ?? ''}</Q> מתכנסת ל-a: ה-N הקטן ביותר שלה: <Q>{orNone(nSub)}</Q>
            </span>
          )}
        </>
      )}
      {SP && (
        <>
          <span data-readout="dist" data-num={String(dNow)} data-at={String(atNow)}>
            <Q>{`dₙ = sup |fₙ − f| = ${num(dNow)}`}</Q> בנקודה <Q>{`x = ${num(atNow)}`}</Q>
            {dNow < s.eps ? ' (קטן מ-ε)' : ' (לפחות ε)'}
          </span>
          <span data-readout="leastN" data-num={nSup === null ? '' : String(nSup)}>
            ה-N הקטן ביותר כך ש-dₖ {'<'} ε לכל k {'>'} N (בחלון): <Q>{orNone(nSup)}</Q>
          </span>
        </>
      )}
    </>
  );

  const controls = (
    <>
      {offered.length > 1 && (
        <div class="group" role="group" aria-label="הדוגמה">
          {offered.map((id) => (
            <Toggle key={id} label={<bdi dir="ltr">{CHIP_LABEL[id]}</bdi>} on={s.preset === id} onChange={() => userSet({ preset: id })} />
          ))}
        </div>
      )}
      <Slider label="ε" value={Math.log10(s.eps)} min={LOG_MIN} max={LOG_MAX} step={0.01} format={(v) => fmtNum(clampEps(10 ** v))} onChange={(v) => userSet({ eps: clampEps(10 ** v) })} />
      <Slider label={supMode ? 'n = N' : 'N'} value={s.N} min={0} max={K_MAX - 1} step={1} format={(v) => String(Math.round(v))} onChange={(v) => userSet({ N: clampN(v) })} />
      {PP && (
        <div class="group" role="group" aria-label="תצוגה">
          <Toggle label="צללים על הצירים" on={s.shadows} onChange={(v) => userSet({ shadows: v })} />
          {PP.inSub && <Toggle label="תת-סדרה" on={s.showSub} onChange={(v) => userSet({ showSub: v })} />}
        </div>
      )}
    </>
  );

  return (
    <SimShell
      fig={props.id}
      label={`איור חי: ${PP ? 'סדרה של נקודות במישור, כדור ε סביב הגבול וצללי הקואורדינטות על הצירים' : 'שתי פונקציות על קטע ומרחק הסופרמום ביניהן'}; למטה, המרחק כפונקציה של האינדקס. במקלדת: חצים ימינה ושמאלה משנים את N, למעלה ולמטה משנים את ε. ${describeState(s.preset, s.N, s.eps)}`}
      canvasRef={canvasRef}
      aspect={1}
      live={live}
      tasks={tasks}
      onKeyDown={onKeyDown}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      cursor="crosshair"
      onReset={() => {
        setS(fresh(props));
        setLive('האיור אופס.');
      }}
      readout={readout}
      controls={controls}
    />
  );
}
