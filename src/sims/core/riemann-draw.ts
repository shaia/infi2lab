/**
 * Drawing helpers shared by the chapter-1 figures (DarbouxSums, AccumulatedArea): the visible window of every
 * `src/math/riemann.ts` preset, the graph of a preset (pieces, marks, or a finite sample of dots for the Dirichlet and
 * Riemann functions), diagonal hatching, and number formatting for readouts. Colours come from the palette only.
 */

import { useEffect, useState } from 'preact/hooks';
import { asFraction, type Preset, type PresetId } from '~/math/riemann';
import type { Palette } from './canvas';
import type { Plot } from './plot';

export interface ViewWindow {
  /** visible range of the y axis */
  y: [number, number];
  yTicks: number[];
  /** x tick values and their text; default: round values inside [a, b] */
  xTicks?: { v: number; t: string }[];
}

export const WINDOW: Record<PresetId, ViewWindow> = {
  x2: { y: [-0.12, 1.12], yTicks: [0, 0.5, 1] },
  sqrt: { y: [-0.12, 1.12], yTicks: [0, 0.5, 1] },
  step: { y: [-0.15, 1.25], yTicks: [0, 1], xTicks: [{ v: 0, t: '0' }, { v: 0.5, t: '½' }, { v: 1, t: '1' }] },
  dirichlet: { y: [-0.15, 1.25], yTicks: [0, 1] },
  riemann: { y: [-0.1, 1.12], yTicks: [0, 0.5, 1] },
  sinrecip: { y: [-1.25, 1.25], yTicks: [-1, 0, 1] },
  sgn: { y: [-1.35, 1.35], yTicks: [-1, 0, 1] },
  exp: { y: [-0.25, 2.95], yTicks: [0, 1, 2] },
  sin: { y: [-0.15, 1.2], yTicks: [0, 0.5, 1], xTicks: [{ v: 0, t: '0' }, { v: Math.PI / 2, t: 'π/2' }, { v: Math.PI, t: 'π' }] },
  removable: { y: [-0.3, 3.45], yTicks: [0, 1, 2, 3] },
};

/** the x axis ticks of a preset: its own list, else steps of 1/4 (width ≤ 1) or 1/2 from a to b */
export function xTicksOf(id: PresetId, p: Preset): { v: number; t: string }[] {
  const w = WINDOW[id].xTicks;
  if (w) return w;
  const out: { v: number; t: string }[] = [];
  const step = p.b - p.a <= 1 ? 0.25 : 0.5;
  for (let v = p.a; v <= p.b + 1e-9; v += step) out.push({ v, t: fmtPlain(v) });
  return out;
}

/** LTR-isolated text (LRI … PDI) for formulas inside Hebrew */
export const ltr = (t: string) => `⁦${t}⁩`;

const MINUS = '−';
const signed = (s: string) => s.replace('-', MINUS);

/** a short decimal: up to `d` places, trailing zeros trimmed, minus sign U+2212 */
export function decimal(v: number, d = 4): string {
  if (!Number.isFinite(v)) return '∞';
  const t = v.toFixed(d);
  const trimmed = t.includes('.') ? t.replace(/\.?0+$/, '') : t;
  return signed(trimmed === '-0' ? '0' : trimmed);
}

const fmtPlain = (v: number) => signed(String(Number(v.toFixed(6))));

/** "p/q" or "p" for a fraction p/q */
export const fracText = (p: number, q: number) => signed(q === 1 ? String(p) : `${p}/${q}`);

/** an exact fraction when `v` is one with denominator ≤ maxDen, else null */
export function exactText(v: number, maxDen = 200000): string | null {
  const f = asFraction(v, maxDen);
  return f ? fracText(f.p, f.q) : null;
}

/** a readout number: the fraction (and its 4-place decimal) when exact is allowed and one exists, else 4 decimals */
export function sumText(v: number, exact: boolean): string {
  if (exact) {
    const f = asFraction(v, 200000);
    if (f) return f.q === 1 ? fracText(f.p, f.q) : `${fracText(f.p, f.q)} ≈ ${decimal(v)}`;
  }
  return decimal(v);
}

/** a number for a slider or a small readout: ½, ¼, 1/3 … when v is such a fraction, else 4 decimals */
export function smallText(v: number): string {
  const f = asFraction(v, 24);
  return f ? fracText(f.p, f.q) : decimal(v);
}

/** Diagonal lines over the region `path` draws (the path is built by the callback), clipped to it. dir: +1 "/", −1 "\". */
export function hatch(
  ctx: CanvasRenderingContext2D,
  path: () => void,
  box: { x: number; y: number; w: number; h: number },
  color: string,
  dir: 1 | -1,
  spacing = 5,
  width = 1,
) {
  ctx.save();
  ctx.beginPath();
  path();
  ctx.clip();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  const reach = box.h + box.w;
  for (let k = -box.h; k < reach; k += spacing) {
    const x0 = box.x + k;
    if (dir === 1) {
      ctx.moveTo(x0, box.y + box.h);
      ctx.lineTo(x0 + box.h, box.y);
    } else {
      ctx.moveTo(x0, box.y);
      ctx.lineTo(x0 + box.h, box.y + box.h);
    }
  }
  ctx.stroke();
  ctx.restore();
}

/** the points (p/q, 1/q), q ≤ 40, gcd(p, q) = 1, p = 0..q: Riemann's function at its nonzero values */
export const RIEMANN_DOTS: [number, number][] = (() => {
  const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
  const out: [number, number][] = [];
  for (let q = 1; q <= 40; q++) for (let p = 0; p <= q; p++) if (gcd(p, q) === 1) out.push([p / q, 1 / q]);
  return out;
})();

const disc = (ctx: CanvasRenderingContext2D, x: number, y: number, r: number) => {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 2 * Math.PI);
  ctx.fill();
};

/**
 * The graph of a preset in `plot`, in `c.curve`: formula pieces as curves (clipped to the plot box), marks as filled or
 * hollow discs (a jump, a removable point), the Dirichlet function as two rows of dots, Riemann's function as its dots
 * for denominators ≤ 40 plus the row of zeros. Only finitely many dots are drawn: the caption says so.
 */
export function drawGraph(ctx: CanvasRenderingContext2D, plot: Plot, p: Preset, c: Palette, width = 2.2) {
  const { box, px, py } = plot;
  ctx.save();
  ctx.beginPath();
  ctx.rect(box.x - 3, box.y - 3, box.w + 6, box.h + 6);
  ctx.clip();
  ctx.fillStyle = c.curve;
  ctx.strokeStyle = c.curve;
  if (p.kind === 'dirichlet') {
    for (let k = 0; k <= 48; k++) disc(ctx, px(k / 48), py(1), 2.1);
    for (let sx = px(0); sx <= px(1) + 0.5; sx += 4) disc(ctx, sx, py(0), 1.2);
  } else if (p.kind === 'riemann') {
    for (const [x, y] of RIEMANN_DOTS) disc(ctx, px(x), py(y), y === 1 ? 2.8 : 2);
    for (let sx = px(0); sx <= px(1) + 0.5; sx += 4) disc(ctx, sx, py(0), 1.2);
  } else {
    ctx.lineWidth = width;
    ctx.lineJoin = 'round';
    const oscillates = p.formula.startsWith('sin(1/x)');
    for (const piece of p.pieces) {
      const n = Math.max(2, Math.ceil(Math.abs(px(piece.x1) - px(piece.x0)) * (oscillates ? 4 : 2)));
      ctx.beginPath();
      for (let i = 0; i <= n; i++) {
        // sin(1/x) starts just right of 0: the value at x = 0 is a mark, not part of the curve
        const x = oscillates && i === 0 ? 1e-4 : piece.x0 + ((piece.x1 - piece.x0) * i) / n;
        const y = piece.f(x);
        if (i === 0) ctx.moveTo(px(x), py(y));
        else ctx.lineTo(px(x), py(y));
      }
      ctx.stroke();
    }
    for (const m of p.marks) {
      const x = px(m.x);
      const y = py(m.y);
      ctx.lineWidth = 2;
      if (m.filled) disc(ctx, x, y, 3.8);
      else {
        ctx.fillStyle = c.paper;
        ctx.beginPath();
        ctx.arc(x, y, 3.8, 0, 2 * Math.PI);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = c.curve;
      }
    }
  }
  ctx.restore();
}

/** true on a phone-width screen (≤ 520 px): the figures then take a taller stage. False on the server and at first render. */
export function useNarrow(): boolean {
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 520px)');
    const on = () => setNarrow(mq.matches);
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return narrow;
}
