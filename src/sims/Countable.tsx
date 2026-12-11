/**
 * Countable: chapter 8's figure of countability (lesson 8.1). One canvas, three modes. Everything shown is a finite prefix
 * (the figure says so on the canvas); the lesson proves what the infinite list does.
 *
 * MODE 'pairs'. A grid of the cells (m, n) of ℕ×ℕ, m to the right and n up (8×8; 6×6 at phone width). The diagonal walk is a
 * polyline (ink) through the first N cells: the listed cells are filled dots carrying their place, the others small hollow
 * dots, the N-th cell is double-ringed, and `target` (if given) is a dashed green ring. A cell outside the window is not drawn
 * and the figure says "המסלול ממשיך מחוץ לחלון". Clicking a cell shows its place (read-out `probe`).
 * MODE 'rationals'. The same grid read as p/q (p to the right, q up), walked in the same order, listing the reduced fractions:
 * a listed reduced cell is a filled dot (pointIn), a non-reduced cell the walk passed is a hollow crossed dot (pointOut);
 * the polyline goes from each listed rational to the next, skipping the hollow cells. N counts RATIONALS (1 … RATIONALS_MAX,
 * the last one inside the first 210 cells of the walk). Clicking a cell tells whether it is listed and at which place.
 * MODE 'diagonal'. A table of `rows` decimal expansions (8 digits each and "…"), the diagonal digits highlighted (warm), the
 * row of y below, built digit by digit by `rule`. Clicking a digit of the table (or the chips "ספרה k") raises it by 1 modulo
 * 10, and y follows. With the 'nine-minus' rule the figure tests whether the digits shown make y a number written
 * 0.d…d999…, equal to a terminating row (the "trap"); that test looks only at the digits shown, and says so.
 *
 * Use:   <Spread figure={Countable} figureProps={{ mode: 'pairs', N: 6, target: [3, 4], tasks: ['reach-pair'] }}>
 *        <Step fig="fig-8-1a" set={{ N: 18 }}>
 *
 * PROPS (all optional; `id` is added by the Spread)
 *   mode     'pairs' | 'rationals' | 'diagonal'. Default 'pairs'.
 *   N        pairs: 1 … 210; rationals: 1 … RATIONALS_MAX (the count of reduced cells among the first 210: 139). Default 6.
 *   target   [m, n] (pairs): the cell to reach, drawn with a dashed green ring; read-out `place-of-target`.
 *   preset   diagonal: 'bank-free' | 'trap' | 'thirds' (the digit tables of src/math/countable.ts). Default 'bank-free'.
 *   presets  the presets offered as chips (none or one: no chips).
 *   rule     diagonal: 'five-four' (5 unless the digit is 5, then 4) | 'nine-minus' (9 − d). Default 'five-four'.
 *   rows     diagonal: how many rows are shown, 3 … 8. Default 6.
 *   tasks    task ids below.
 * STEP KEYS  mode, N, target, preset, rule, rows. A step that gives `preset` first restores that preset's table (even when it
 *   is the current preset); a step changes nothing else about the table. Every key is clamped to its range. A step never ticks
 *   a task, and neither does the exact state the last step produced.
 * CONTROLS   sliders (dir="ltr"): N (pairs, rationals), rows (diagonal); preset chips; rule chips; "ספרה k" chips (diagonal:
 *   raise the k-th diagonal digit by 1 mod 10); a click on the canvas (a cell, or a digit); ← → move the slider (N, or rows),
 *   Shift ×10; reset ↺ "איפוס" returns to the props' state. Nothing moves by itself, so there is no animation for
 *   motionAllowed() to gate (the canvas loop honours it).
 * READ-OUTS  data-readout = key, the number in [data-value] with its double in [data-num]:
 *   pairs:     N; pair ("(m, n)", the N-th pair; data-num = N, data-m, data-n); place-of-target (only with `target`;
 *              data-num = place(target); data-reached "true" when the N-th pair is the target); probe (only after a click;
 *              the clicked cell's place; data-num = place, data-m, data-n).
 *   rationals: N; rational ("p/q", the N-th rational; data-num = p/q, data-p, data-q); skipped (the non-reduced cells the walk
 *              passed before the N-th rational; data-num = the count); probe (after a click: the place among the rationals,
 *              or "אינו מצומצם"; data-num = the rank, 0 for a non-reduced cell; data-p, data-q, data-reduced).
 *   diagonal:  y ("0.d1d2…dk…", k = rows; data-num = 0.d1…dk as a number); differs (for each n "y ≠ xₙ בספרה n"; data-num =
 *              the number of rows; data-collision "true" | "false"; with a collision the text is "y שווה ל-x₁, כי 0.4999… = 0.5"
 *              and data-collision-row = the 1-based row). The texts carry LRI/PDI characters around formulas: strip
 *              U+2066 and U+2069 before comparing text.
 * TASKS (ticked only by the learner's own action, never by a text step nor in the exact state the last step produced)
 *   reach-pair  pairs with a target: the learner moved N so that the N-th pair equals the target.
 *   skip-seen   rationals: the learner raised N so that at least one non-reduced cell was skipped (N ≥ 5: 2/2 is skipped).
 *   trap-rule   diagonal on preset 'trap': the learner switched the rule to 'nine-minus' and the collision appeared.
 *   flip-digit  diagonal with rule 'five-four': the learner changed a diagonal digit to 5 (y's digit there becomes 4).
 */

import { useEffect, useRef, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import {
  PRESETS,
  PRESET_IDS,
  RATIONALS_MAX,
  N_MAX,
  buildY,
  collision,
  pairAt,
  place,
  rationalsPrefix,
  skippedBefore,
  tableOf,
  type PresetId,
  type Rule,
} from '~/math/countable';
import { markTask } from '~/progress/store';
import { subscribeSteps, type StepState } from '~/ui/steps';
import { useFigureCanvas, type FrameInfo, type Palette } from './core/canvas';
import { withAlpha } from './core/ink';
import { ltr, useNarrow } from './core/riemann-draw';
import { M, MathText } from './core/MathText';
import SimShell, { Toggle, WideSlider, type TaskDef } from './core/SimShell';
import { dot, label } from './techniques-draw';

type Mode = 'pairs' | 'rationals' | 'diagonal';
type Target = [number, number];

const ROWS_MIN = 3;
const ROWS_MAX = 8;
const SUB = '₀₁₂₃₄₅₆₇₈₉';
const sub = (k: number) => SUB[k] ?? String(k);

const isMode = (v: unknown): v is Mode => v === 'pairs' || v === 'rationals' || v === 'diagonal';
const isPreset = (v: unknown): v is PresetId => typeof v === 'string' && (PRESET_IDS as readonly string[]).includes(v);
const isRule = (v: unknown): v is Rule => v === 'five-four' || v === 'nine-minus';
const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const isTarget = (v: unknown): v is Target => Array.isArray(v) && v.length === 2 && v.every((x) => Number.isInteger(x) && x >= 1);
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
const validTable = (t: unknown): t is number[][] =>
  Array.isArray(t) && t.length === 8 && t.every((r) => Array.isArray(r) && r.length === 8 && r.every((d) => Number.isInteger(d) && d >= 0 && d <= 9));

interface State {
  mode: Mode;
  N: number;
  target: Target | null;
  preset: PresetId;
  rule: Rule;
  rows: number;
  table: number[][];
}

export interface CountableProps {
  id: string;
  mode?: Mode;
  N?: number;
  target?: Target;
  preset?: string;
  presets?: string[];
  rule?: Rule;
  rows?: number;
  tasks?: string[];
}

const nMaxOf = (mode: Mode) => (mode === 'rationals' ? RATIONALS_MAX : N_MAX);

function norm(st: State): State {
  const next = { ...st };
  next.N = clamp(Math.round(next.N), 1, nMaxOf(next.mode));
  next.rows = clamp(Math.round(next.rows), ROWS_MIN, ROWS_MAX);
  if (!isRule(next.rule)) next.rule = 'five-four';
  if (!isPreset(next.preset)) next.preset = 'bank-free';
  if (!validTable(next.table)) next.table = tableOf(next.preset);
  if (next.target && !isTarget(next.target)) next.target = null;
  return next;
}

const fresh = (props: CountableProps): State => {
  const preset: PresetId = isPreset(props.preset) ? props.preset : 'bank-free';
  return norm({
    mode: isMode(props.mode) ? props.mode : 'pairs',
    N: num(props.N) ? props.N : 6,
    target: isTarget(props.target) ? props.target : null,
    preset,
    rule: isRule(props.rule) ? props.rule : 'five-four',
    rows: num(props.rows) ? props.rows : 6,
    table: tableOf(preset),
  });
};

function applyStep(prev: State, st: StepState): State {
  const next = { ...prev };
  if (isMode(st.mode)) next.mode = st.mode;
  if (num(st.N)) next.N = st.N;
  if (isTarget(st.target)) next.target = st.target;
  if (isPreset(st.preset)) {
    next.preset = st.preset;
    next.table = tableOf(st.preset);
  }
  if (isRule(st.rule)) next.rule = st.rule;
  if (num(st.rows)) next.rows = st.rows;
  return norm(next);
}

const keyOf = (s: State) =>
  `${s.mode}|${s.N}|${s.target?.join(',') ?? ''}|${s.preset}|${s.rule}|${s.rows}|${s.table.map((r) => r.join('')).join('/')}`;

// ----- derived numbers

interface Derived {
  pair: Target;
  targetPlace: number | null;
  reached: boolean;
  rational: { p: number; q: number } | null;
  skipped: number;
  y: number[];
  coll: ReturnType<typeof collision>;
  rowsShown: number[][];
}

function derive(s: State): Derived {
  const pair = s.mode === 'pairs' ? pairAt(s.N) : ([1, 1] as Target);
  const reached = !!s.target && s.mode === 'pairs' && pair[0] === s.target[0] && pair[1] === s.target[1];
  let rational: Derived['rational'] = null;
  let skipped = 0;
  if (s.mode === 'rationals') {
    const list = rationalsPrefix(s.N);
    const last = list[list.length - 1];
    rational = { p: last.p, q: last.q };
    skipped = skippedBefore(s.N);
  }
  const rowsShown = s.table.slice(0, s.rows);
  const y = buildY(rowsShown, s.rule);
  return {
    pair,
    targetPlace: s.target ? place(s.target[0], s.target[1]) : null,
    reached,
    rational,
    skipped,
    y,
    coll: s.rule === 'nine-minus' ? collision(rowsShown, y) : null,
    rowsShown,
  };
}

// ----- drawing helpers

/** a Hebrew label drawn right-to-left, anchored by its right edge */
function hlabel(ctx: CanvasRenderingContext2D, c: Palette, text: string, x: number, y: number, color?: string, plate = false) {
  ctx.save();
  ctx.font = `600 11px ${c.fontUi}`;
  ctx.direction = 'rtl';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'bottom';
  if (plate) {
    const w = ctx.measureText(text).width;
    ctx.fillStyle = withAlpha(c.paper, 0.85);
    ctx.fillRect(x - w - 3, y - 14, w + 6, 16);
  }
  ctx.fillStyle = color ?? c.ink;
  ctx.fillText(text, x, y);
  ctx.restore();
}

/** a Hebrew label drawn right-to-left whose LEFT edge is at x */
function hlabelLeft(ctx: CanvasRenderingContext2D, c: Palette, text: string, x: number, y: number, color?: string) {
  ctx.save();
  ctx.font = `600 11px ${c.fontUi}`;
  const w = ctx.measureText(text).width;
  ctx.restore();
  hlabel(ctx, c, text, x + w, y, color);
}

/** the ↺ and ⛶ buttons cover the top-right corner of the canvas: text in the top rows ends left of them */
const TOOLS_W = 96;

function centerText(ctx: CanvasRenderingContext2D, c: Palette, text: string, x: number, y: number, color: string, size = 12, weight = 600) {
  ctx.save();
  ctx.font = `${weight} ${size}px ${c.fontUi}`;
  ctx.direction = 'ltr';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.restore();
}

function ring(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, width: number, dash: number[] = []) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.setLineDash(dash);
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 2 * Math.PI);
  ctx.stroke();
  ctx.restore();
}

type Geom =
  | { kind: 'grid'; x0: number; yBottom: number; cs: number; G: number }
  | { kind: 'table'; x0: number; y0: number; cw: number; rh: number; rows: number };

const TASK_LABEL = (id: string, target: Target | null): string => {
  switch (id) {
    case 'reach-pair':
      return target
        ? `הזיזו את ${ltr('N')} עד שהזוג ה-${ltr('N')} הוא ${ltr(`(${target[0]}, ${target[1]})`)}, וקראו את מקומו.`
        : `הזיזו את ${ltr('N')} עד שהזוג ה-${ltr('N')} הוא הזוג המסומן.`;
    case 'skip-seen':
      return `הגדילו את ${ltr('N')} עד שהמסלול מדלג על תא שאינו מצומצם (למשל ${ltr('2/2')}).`;
    case 'trap-rule':
      return `בטבלה "המלכודת" עברו לכלל ${ltr('9 − d')} וראו מה קורה ל-${ltr('y')}.`;
    case 'flip-digit':
      return `שנו ספרה באלכסון עד שתהיה ${ltr('5')}, וראו איזו ספרה מקבלת ${ltr('y')} במקומה.`;
    default:
      return id;
  }
};

export default function Countable(props: CountableProps) {
  const [s, setS] = useState<State>(() => fresh(props));
  const [probe, setProbe] = useState<Target | null>(null);
  const [live, setLive] = useState('');
  const stepKey = useRef<string | null>(null);
  const geom = useRef<Geom | null>(null);
  const narrow = useNarrow();
  const has = (t: string) => props.tasks?.includes(t) ?? false;

  const d = derive(s);
  const tasks: TaskDef[] = (props.tasks ?? []).map((id) => ({ id, label: <MathText text={TASK_LABEL(id, props.target ?? null)} /> }));

  const diag5 = (t: State) => t.table.slice(0, t.rows).map((r, i) => r[i] === 5);

  /** The learner's own change: the only path that can tick a task (see the header). */
  const userSet = (next: State) => {
    const changed = keyOf(next) !== keyOf(s);
    setS(next);
    if (!changed || keyOf(next) === stepKey.current) return;
    const q = derive(next);
    if (has('reach-pair') && next.mode === 'pairs' && q.reached) markTask(`${props.id}:reach-pair`);
    if (has('skip-seen') && next.mode === 'rationals' && next.N > s.N && q.skipped >= 1) markTask(`${props.id}:skip-seen`);
    if (has('trap-rule') && next.mode === 'diagonal' && next.preset === 'trap' && next.rule === 'nine-minus' && s.rule !== 'nine-minus' && q.coll) markTask(`${props.id}:trap-rule`);
    if (has('flip-digit') && next.mode === 'diagonal' && next.rule === 'five-four') {
      const before = diag5(s);
      if (diag5(next).some((on, i) => on && !before[i])) markTask(`${props.id}:flip-digit`);
    }
  };

  useEffect(
    () =>
      subscribeSteps(props.id, (st) => {
        setProbe(null);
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
      const parts: string[] = [];
      if (s.mode === 'pairs') {
        parts.push(`מוצגים ${s.N} המקומות הראשונים.`, `הזוג ה-${s.N}: ${ltr(`(${d.pair[0]}, ${d.pair[1]})`)}.`);
        if (d.targetPlace !== null) parts.push(`מקום ${ltr(`(${s.target![0]}, ${s.target![1]})`)}: ${d.targetPlace}.`);
      } else if (s.mode === 'rationals' && d.rational) {
        parts.push(`מוצגים ${s.N} השברים הראשונים.`, `השבר ה-${s.N}: ${ltr(`${d.rational.p}/${d.rational.q}`)}.`, `דילוגים על תאים לא מצומצמים: ${d.skipped}.`);
      } else {
        parts.push(`${s.rows} שורות.`, ltr(`y = 0.${d.y.join('')}…`));
        parts.push(d.coll ? `y שווה ל-${ltr(`x${sub(d.coll.row + 1)}`)}.` : 'y שונה מכל שורה.');
      }
      setLive(parts.join(' '));
    }, 300);
    return () => clearTimeout(id);
  }, [s]);

  // ----- drawing
  const draw = ({ ctx, view, palette: col }: FrameInfo) => {
    geom.current = null;
    if (s.mode === 'diagonal') drawTable(ctx, view.w, view.h, col);
    else drawGrid(ctx, view.w, view.h, col);
  };

  function drawGrid(ctx: CanvasRenderingContext2D, w: number, h: number, col: Palette) {
    const rat = s.mode === 'rationals';
    const G = w < 420 ? 6 : 8;
    const l = 34;
    const r = 12;
    const t = 26;
    const b = 34;
    const cs = Math.min((w - l - r) / G, (h - t - b) / G);
    if (!(cs >= 8)) return; // a transiently tiny canvas: nothing sensible to draw (and radii would go negative)
    const gridW = cs * G;
    const x0 = l + (w - l - r - gridW) / 2;
    const yTop = t + (h - t - b - gridW) / 2;
    const yBottom = yTop + gridW;
    const cx = (m: number) => x0 + (m - 0.5) * cs;
    const cy = (n: number) => yBottom - (n - 0.5) * cs;
    geom.current = { kind: 'grid', x0, yBottom, cs, G };
    const inside = (m: number, n: number) => m >= 1 && n >= 1 && m <= G && n <= G;
    const rr = Math.max(0, Math.min(13, cs * 0.3));

    // ----- grid lines and axes
    ctx.save();
    ctx.strokeStyle = withAlpha(col.ink3, 0.25);
    ctx.lineWidth = 1;
    for (let i = 0; i <= G; i++) {
      ctx.beginPath();
      ctx.moveTo(x0 + i * cs, yTop);
      ctx.lineTo(x0 + i * cs, yBottom);
      ctx.moveTo(x0, yTop + i * cs);
      ctx.lineTo(x0 + gridW, yTop + i * cs);
      ctx.stroke();
    }
    ctx.strokeStyle = col.ink2;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x0, yTop);
    ctx.lineTo(x0, yBottom);
    ctx.lineTo(x0 + gridW, yBottom);
    ctx.stroke();
    ctx.restore();
    for (let i = 1; i <= G; i++) {
      centerText(ctx, col, String(i), cx(i), yBottom + 12, col.ink2, 11);
      centerText(ctx, col, String(i), x0 - 12, cy(i), col.ink2, 11);
    }
    label(ctx, col, rat ? 'p' : 'm', x0 + gridW, yBottom + 32, { align: 'right', color: col.ink2 });
    label(ctx, col, rat ? 'q' : 'n', x0 - 24, yTop - 6, { align: 'center', color: col.ink2 });

    // ----- what is listed
    const ptsPath: [number, number][][] = [];
    let ringCell: Target | null = null;
    const listed = new Map<string, number>(); // "m,n" -> label number
    const passedHollow = new Set<string>();
    let outside = false;
    if (!rat) {
      let seg: [number, number][] = [];
      for (let k = 1; k <= s.N; k++) {
        const [m, n] = pairAt(k);
        if (inside(m, n)) {
          listed.set(`${m},${n}`, k);
          seg.push([cx(m), cy(n)]);
        } else {
          outside = true;
          if (seg.length) ptsPath.push(seg);
          seg = [];
        }
      }
      if (seg.length) ptsPath.push(seg);
      ringCell = d.pair;
    } else {
      const list = rationalsPrefix(s.N);
      let seg: [number, number][] = [];
      list.forEach((e, i) => {
        for (const c of e.skipped) if (inside(c.p, c.q)) passedHollow.add(`${c.p},${c.q}`);
        if (inside(e.p, e.q)) {
          listed.set(`${e.p},${e.q}`, i + 1);
          seg.push([cx(e.p), cy(e.q)]);
        } else {
          outside = true;
          if (seg.length) ptsPath.push(seg);
          seg = [];
        }
      });
      if (seg.length) ptsPath.push(seg);
      const last = list[list.length - 1];
      ringCell = [last.p, last.q];
    }

    // ----- the walk
    ctx.save();
    ctx.strokeStyle = col.curve;
    ctx.lineWidth = 2;
    ctx.lineJoin = 'round';
    for (const seg of ptsPath) {
      ctx.beginPath();
      seg.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
      ctx.stroke();
    }
    ctx.restore();

    // ----- the cells
    for (let m = 1; m <= G; m++) {
      for (let n = 1; n <= G; n++) {
        const key = `${m},${n}`;
        const x = cx(m);
        const y = cy(n);
        const lab = listed.get(key);
        if (!rat) {
          if (lab !== undefined) {
            dot(ctx, x, y, rr, col.curve, col.paper, true);
            centerText(ctx, col, String(lab), x, y, col.paper, lab > 99 ? 9 : 10.5);
          } else dot(ctx, x, y, 3, col.ink3, col.paper, false);
        } else {
          const reduced = gcd(m, n) === 1;
          if (lab !== undefined) {
            dot(ctx, x, y - 5, Math.min(7, rr), col.pointIn, col.paper, true);
            centerText(ctx, col, `${m}/${n}`, x, y + 9, col.ink, 10);
          } else if (passedHollow.has(key)) {
            const hr = Math.min(7, rr);
            dot(ctx, x, y - 5, hr, col.pointOut, col.paper, false);
            ctx.save();
            ctx.strokeStyle = col.pointOut;
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.moveTo(x - hr * 0.6, y - 5 - hr * 0.6);
            ctx.lineTo(x + hr * 0.6, y - 5 + hr * 0.6);
            ctx.moveTo(x - hr * 0.6, y - 5 + hr * 0.6);
            ctx.lineTo(x + hr * 0.6, y - 5 - hr * 0.6);
            ctx.stroke();
            ctx.restore();
            centerText(ctx, col, `${m}/${n}`, x, y + 9, col.ink2, 10);
          } else {
            dot(ctx, x, y, 3, reduced ? col.ink3 : withAlpha(col.ink3, 0.5), col.paper, false);
          }
        }
      }
    }

    // ----- the N-th cell, the target, the probe
    if (ringCell && inside(ringCell[0], ringCell[1])) {
      const [m, n] = ringCell;
      ring(ctx, cx(m), rat ? cy(n) - 5 : cy(n), (rat ? Math.min(7, rr) : rr) + 4, col.ink, 2.4);
      ring(ctx, cx(m), rat ? cy(n) - 5 : cy(n), (rat ? Math.min(7, rr) : rr) + 8, col.ink, 1);
    }
    if (!rat && s.target && inside(s.target[0], s.target[1])) {
      ring(ctx, cx(s.target[0]), cy(s.target[1]), rr + 12, col.limit, 2.4, [4, 3]);
    }
    if (probe && inside(probe[0], probe[1])) {
      ctx.save();
      ctx.strokeStyle = col.ink2;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([3, 3]);
      ctx.strokeRect(x0 + (probe[0] - 1) * cs + 2, yBottom - probe[1] * cs + 2, cs - 4, cs - 4);
      ctx.restore();
    }

    // ----- notes: a finite prefix, and the walk that leaves the window
    hlabel(ctx, col, rat ? `קטע סופי: ${s.N} שברים, חלון ${G}×${G}` : `קטע סופי: ${s.N} מקומות, חלון ${G}×${G}`, w - TOOLS_W, 14, col.ink3);
    if (outside) hlabelLeft(ctx, col, 'המסלול ממשיך מחוץ לחלון', 8, yBottom + 32, col.ink2);
  }

  function drawTable(ctx: CanvasRenderingContext2D, w: number, h: number, col: Palette) {
    const rows = s.rows;
    const nar = w < 420;
    const left = 8;
    const labelW = nar ? 50 : 64;
    const cw = Math.min(36, (w - left - labelW - 26) / 8);
    const x0 = left + labelW;
    const headerH = 24;
    const rh = Math.min(34, (h - headerH - 50) / (rows + 1.3));
    const fs = Math.min(15, cw * 0.55);
    geom.current = { kind: 'table', x0, y0: headerH, cw, rh, rows };
    hlabel(ctx, col, 'קטע סופי: 8 ספרות מכל מספר', w - TOOLS_W, 14, col.ink3);

    // ----- the rows
    for (let i = 0; i < rows; i++) {
      const yc = headerH + (i + 0.5) * rh;
      label(ctx, col, `x${sub(i + 1)} = 0.`, left, yc + 6, { color: col.ink2, size: 12 });
      for (let j = 0; j < 8; j++) {
        const xc = x0 + (j + 0.5) * cw;
        if (i === j) {
          ctx.save();
          ctx.fillStyle = col.epsBand;
          ctx.fillRect(x0 + j * cw + 1, headerH + i * rh + 1, cw - 2, rh - 2);
          ctx.strokeStyle = col.eps;
          ctx.lineWidth = 2;
          ctx.strokeRect(x0 + j * cw + 1, headerH + i * rh + 1, cw - 2, rh - 2);
          ctx.restore();
        }
        centerText(ctx, col, String(s.table[i][j]), xc, yc, col.ink, fs, i === j ? 800 : 600);
      }
      centerText(ctx, col, '…', x0 + 8 * cw + 10, yc, col.ink2, fs);
    }

    // ----- the row of y
    const yTopY = headerH + rows * rh + 8;
    ctx.save();
    ctx.strokeStyle = col.ink3;
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(left, yTopY - 4);
    ctx.lineTo(x0 + 8 * cw + 22, yTopY - 4);
    ctx.stroke();
    ctx.restore();
    const ycY = yTopY + rh * 0.5;
    label(ctx, col, 'y = 0.', left, ycY + 6, { color: col.curve, size: 13 });
    for (let i = 0; i < rows; i++) {
      const xc = x0 + (i + 0.5) * cw;
      ctx.save();
      ctx.strokeStyle = col.curve;
      ctx.lineWidth = 1.6;
      ctx.strokeRect(x0 + i * cw + 2, yTopY + 2, cw - 4, rh - 4);
      ctx.restore();
      centerText(ctx, col, String(d.y[i]), xc, ycY, col.curve, fs, 800);
    }
    centerText(ctx, col, '…', x0 + rows * cw + cw * 0.5, ycY, col.ink2, fs);

    // ----- the verdict, from the digits shown
    const note = d.coll ? `y שווה ל-x${sub(d.coll.row + 1)}, כי ${d.coll.nines} = ${d.coll.terminating}` : 'y שונה מכל שורה: בספרה n הוא שונה מ-xₙ';
    hlabel(ctx, col, note, w - 8, ycY + rh * 0.5 + 22, d.coll ? col.eps : col.ink, true);
    if (d.coll) hlabel(ctx, col, 'לפי הספרות המוצגות בלבד', w - 8, ycY + rh * 0.5 + 38, col.ink3);
  }

  const { canvasRef, invalidate } = useFigureCanvas(draw, { worldWidth: 1.1, worldHeight: 1, animate: false });
  useEffect(invalidate, [s, probe]);

  // ----- pointer: a cell of the grid, a digit of the table
  const onPointerDown = (e: PointerEvent) => {
    const g = geom.current;
    if (!g) return;
    if (g.kind === 'grid') {
      const m = Math.floor((e.offsetX - g.x0) / g.cs) + 1;
      const n = Math.floor((g.yBottom - e.offsetY) / g.cs) + 1;
      if (m >= 1 && n >= 1 && m <= g.G && n <= g.G) setProbe([m, n]);
    } else {
      const j = Math.floor((e.offsetX - g.x0) / g.cw);
      const i = Math.floor((e.offsetY - g.y0) / g.rh);
      if (j >= 0 && j < 8 && i >= 0 && i < g.rows) bump(i, j);
    }
  };

  /** raise the digit (i, j) of the table by 1 modulo 10 */
  const bump = (i: number, j: number) => {
    const table = s.table.map((r) => [...r]);
    table[i][j] = (table[i][j] + 1) % 10;
    userSet(norm({ ...s, table }));
  };

  const onKeyDown = (e: KeyboardEvent) => {
    const step = e.shiftKey ? 10 : 1;
    const dir = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : 0;
    if (!dir) return;
    e.preventDefault();
    userSet(norm(s.mode === 'diagonal' ? { ...s, rows: s.rows + dir * step } : { ...s, N: s.N + dir * step }));
  };

  // ----- read-outs
  const HEB = /[֐-׿]/;
  const ro = (name: string, lead: string, text: string, value?: number | null, extra: Record<string, string> = {}, tail?: ComponentChildren) => {
    const hebText = HEB.test(text);
    const body = (
      <>
        {lead && <MathText text={lead} />}{' '}
        <b class="q" style={hebText ? { whiteSpace: 'normal' } : undefined}>
          <span data-value data-num={value === undefined || value === null ? undefined : String(value)}>
            {hebText ? (
              <bdi dir="rtl">
                <MathText text={text} />
              </bdi>
            ) : (
              <M>{text}</M>
            )}
          </span>
        </b>
      </>
    );
    // "label = value" with no Hebrew in either: one LTR island, so the label stays left of its value
    return (
      <span data-readout={name} {...extra} style={hebText ? { minWidth: 0 } : undefined}>
        {lead && !HEB.test(lead) && !hebText ? <bdi dir="ltr">{body}</bdi> : body}
        {tail}
      </span>
    );
  };

  const probeRead = () => {
    if (!probe) return null;
    const [m, n] = probe;
    if (s.mode === 'pairs') {
      const k = place(m, n);
      return ro('probe', `התא ${ltr(`(${m}, ${n})`)}:`, `מקומו ${k}`, k, { 'data-m': String(m), 'data-n': String(n) });
    }
    const reduced = gcd(m, n) === 1;
    let rank = 0;
    if (reduced) {
      const k = place(m, n);
      for (let c = 1; c <= k; c++) {
        const [p, q] = pairAt(c);
        if (gcd(p, q) === 1) rank++;
      }
    }
    return ro('probe', `התא ${ltr(`${m}/${n}`)}:`, reduced ? `השבר ה-${rank} ברשימה` : 'אינו מצומצם: מדלגים עליו', rank, {
      'data-p': String(m),
      'data-q': String(n),
      'data-reduced': String(reduced),
    });
  };

  const yText = `0.${d.y.join('')}…`;
  const yNum = Number(`0.${d.y.join('')}`);
  const differsText = d.coll
    ? `${ltr('y')} שווה ל-${ltr(`x${sub(d.coll.row + 1)}`)}, כי ${ltr(`${d.coll.nines} = ${d.coll.terminating}`)}`
    : d.rowsShown.map((_, i) => `${ltr(`y ≠ x${sub(i + 1)}`)} בספרה ${i + 1}`).join(', ');

  const readout =
    s.mode === 'pairs' ? (
      <>
        {ro('N', '', `N = ${s.N}`, s.N)}
        {ro('pair', `הזוג ה-${ltr('N')}:`, `(${d.pair[0]}, ${d.pair[1]})`, s.N, { 'data-m': String(d.pair[0]), 'data-n': String(d.pair[1]) })}
        {s.target &&
          ro('place-of-target', `מקום הזוג ${ltr(`(${s.target[0]}, ${s.target[1]})`)}:`, String(d.targetPlace), d.targetPlace, { 'data-reached': String(d.reached) })}
        {probeRead()}
      </>
    ) : s.mode === 'rationals' && d.rational ? (
      <>
        {ro('N', '', `N = ${s.N}`, s.N)}
        {ro('rational', `השבר ה-${ltr('N')}:`, `${d.rational.p}/${d.rational.q}`, d.rational.p / d.rational.q, { 'data-p': String(d.rational.p), 'data-q': String(d.rational.q) })}
        {ro('skipped', 'תאים לא מצומצמים שהמסלול דילג עליהם:', String(d.skipped), d.skipped)}
        {probeRead()}
      </>
    ) : (
      <>
        {ro('y', ltr('y') + ' =', yText, yNum)}
        {ro('differs', '', differsText, d.rowsShown.length, {
          'data-collision': String(!!d.coll),
          ...(d.coll ? { 'data-collision-row': String(d.coll.row + 1) } : {}),
        })}
      </>
    );

  const offered = (props.presets ?? []).filter(isPreset);
  const nMax = nMaxOf(s.mode);

  return (
    <SimShell
      fig={props.id}
      label={`איור חי: ${
        s.mode === 'pairs'
          ? `סידור התאים של ${ltr('ℕ×ℕ')} לאורך אלכסונים, ${s.N} המקומות הראשונים, הזוג האחרון ${ltr(`(${d.pair[0]}, ${d.pair[1]})`)}`
          : s.mode === 'rationals' && d.rational
            ? `רשימת השברים החיוביים לאורך אלכסונים: ${s.N} הראשונים, האחרון ${ltr(`${d.rational.p}/${d.rational.q}`)}, דילוגים על ${d.skipped} תאים לא מצומצמים`
            : `טבלה של ${s.rows} פיתוחים עשרוניים והמספר ${ltr('y')} שנבנה מהאלכסון: ${ltr(yText)}`
      }. במקלדת: חצים מזיזים את ${s.mode === 'diagonal' ? 'מספר השורות' : 'N'}.`}
      canvasRef={canvasRef}
      aspect={s.mode === 'diagonal' ? (narrow ? 0.95 : 1.3) : narrow ? 1 : 1.1}
      live={live}
      tasks={tasks}
      cursor="pointer"
      onKeyDown={onKeyDown}
      onPointerDown={onPointerDown}
      onReset={() => {
        setS(fresh(props));
        setProbe(null);
        setLive('האיור אופס.');
      }}
      readout={readout}
      controls={
        <>
          {s.mode === 'diagonal' && offered.length > 1 && (
            <div class="group" role="group" aria-label="טבלת הספרות">
              {offered.map((id) => {
                const on = s.preset === id;
                return <Toggle key={id} label={PRESETS[id].label} on={on} onChange={() => !on && userSet(applyStep(s, { preset: id }))} />;
              })}
            </div>
          )}
          {s.mode === 'diagonal' && (
            <>
              <div class="group" role="group" aria-label="כלל האלכסון">
                <Toggle label={<bdi dir="ltr">5 / 4</bdi>} on={s.rule === 'five-four'} onChange={() => userSet(norm({ ...s, rule: 'five-four' }))} />
                <Toggle label={<bdi dir="ltr">9 − d</bdi>} on={s.rule === 'nine-minus'} onChange={() => userSet(norm({ ...s, rule: 'nine-minus' }))} />
              </div>
              <div class="group" role="group" aria-label="הגדלת ספרה באלכסון ב-1 (מחזורית, 0 עד 9)">
                {Array.from({ length: s.rows }, (_, i) => (
                  <Toggle key={i} label={`ספרה ${i + 1}`} on={false} onChange={() => bump(i, i)} />
                ))}
              </div>
              <WideSlider
                label="מספר השורות המוצגות"
                value={s.rows}
                min={ROWS_MIN}
                max={ROWS_MAX}
                step={1}
                format={(v) => String(v)}
                onChange={(v) => userSet(norm({ ...s, rows: v }))}
              />
            </>
          )}
          {s.mode !== 'diagonal' && (
            <WideSlider
              label={s.mode === 'pairs' ? 'N: כמה מקומות ברשימה' : 'N: כמה שברים ברשימה'}
              value={s.N}
              min={1}
              max={nMax}
              step={1}
              format={(v) => String(v)}
              onChange={(v) => userSet(norm({ ...s, N: v }))}
            />
          )}
        </>
      }
    />
  );
}
