/**
 * Small drawing helpers shared by the chapter-2 figures PartialFractions, HalfAngle and Measure (all in src/sims/).
 * Pure canvas code, colours always from the palette passed in.
 */

import type { Palette } from '../core/canvas';
import { withAlpha } from '../core/ink';
import type { Plot } from '../core/plot';

export const MINUS = '−';

/** a plot's abscissae for a curve: even samples plus a dense cluster around each pole, sorted */
function samples(plot: Plot, poles: readonly number[], lo?: number, hi?: number): number[] {
  const min = Math.max(plot.x.min, lo ?? -Infinity);
  const max = Math.min(plot.x.max, hi ?? Infinity);
  const n = Math.max(80, Math.ceil(plot.box.w * 1.5));
  const xs: number[] = [];
  for (let i = 0; i <= n; i++) xs.push(min + ((max - min) * i) / n);
  for (const q of poles) for (const d of [1e-4, 1e-3, 5e-3, 0.02]) xs.push(q - d, q + d);
  return xs.filter((x) => x >= min && x <= max).sort((a, b) => a - b);
}

export interface CurveOpts {
  color: string;
  width?: number;
  dash?: number[];
  /** abscissae where f is undefined and the curve must be broken (a vertical asymptote) */
  poles?: readonly number[];
  /** restrict the curve to [x0, x1] (default: the plot's whole window) */
  x0?: number;
  x1?: number;
}

/** a curve clipped to the plot box, broken at the poles and wherever f is not finite */
export function strokeCurve(ctx: CanvasRenderingContext2D, plot: Plot, f: (x: number) => number, o: CurveOpts) {
  const poles = o.poles ?? [];
  const xs = samples(plot, poles, o.x0, o.x1);
  const { box } = plot;
  ctx.save();
  ctx.beginPath();
  ctx.rect(box.x, box.y - 1, box.w, box.h + 2);
  ctx.clip();
  ctx.strokeStyle = o.color;
  ctx.lineWidth = o.width ?? 2.2;
  ctx.lineJoin = 'round';
  ctx.setLineDash(o.dash ?? []);
  ctx.beginPath();
  let started = false;
  for (let i = 0; i < xs.length; i++) {
    const x = xs[i];
    const y = f(x);
    const onPole = poles.some((q) => Math.abs(q - x) < 1e-12);
    if (!Number.isFinite(y) || onPole || Math.abs(y) > 1e7) {
      started = false;
      continue;
    }
    if (started) ctx.lineTo(plot.px(x), plot.py(y));
    else ctx.moveTo(plot.px(x), plot.py(y));
    started = true;
  }
  ctx.stroke();
  ctx.restore();
}

/** a filled disc, or a hollow one (paper inside, a ring outside) */
export function dot(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, paper: string, hollow = false) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 2 * Math.PI);
  if (hollow) {
    ctx.fillStyle = paper;
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.stroke();
  } else {
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = paper;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  ctx.restore();
}

/** LTR text in the canvas */
export function label(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, c: Palette, o: { color?: string; size?: number; align?: CanvasTextAlign; base?: CanvasTextBaseline; weight?: number } = {}) {
  ctx.save();
  ctx.font = `${o.weight ?? 600} ${o.size ?? 12}px ${c.fontUi}`;
  ctx.direction = 'ltr';
  ctx.textAlign = o.align ?? 'left';
  ctx.textBaseline = o.base ?? 'bottom';
  ctx.fillStyle = o.color ?? c.ink;
  ctx.fillText(text, x, y);
  ctx.restore();
}

/** a dashed vertical guide across the plot box */
export function vline(ctx: CanvasRenderingContext2D, plot: Plot, x: number, color: string, dash: number[] = [4, 4], width = 1.2) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.setLineDash(dash);
  ctx.beginPath();
  ctx.moveTo(plot.px(x), plot.box.y);
  ctx.lineTo(plot.px(x), plot.box.y + plot.box.h);
  ctx.stroke();
  ctx.restore();
}

/** the axis lines through the origin of a plot (where 0 is inside the window) */
export function zeroLines(ctx: CanvasRenderingContext2D, plot: Plot, color: string) {
  const { box, x, y } = plot;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.2;
  if (y.min < 0 && y.max > 0) {
    ctx.beginPath();
    ctx.moveTo(box.x, plot.py(0));
    ctx.lineTo(box.x + box.w, plot.py(0));
    ctx.stroke();
  }
  if (x.min < 0 && x.max > 0) {
    ctx.beginPath();
    ctx.moveTo(plot.px(0), box.y);
    ctx.lineTo(plot.px(0), box.y + box.h);
    ctx.stroke();
  }
  ctx.restore();
}

/** the palette with a faint grid colour, for drawAxes */
export const gridPalette = (c: Palette): Palette => ({ ...c, rule: withAlpha(c.ink3, 0.18) });

/** a clamp of an integer to [lo, hi] */
export const clampInt = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, Math.round(v)));
