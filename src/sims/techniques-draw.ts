/**
 * Drawing helpers shared by the chapter-2 figures SubstitutionMap, PartsArea, PowerSine and LogFactorial: signed-area
 * shading in the analysis colour code (positive: green family, filled and hatched "/"; negative: warm family, hatched "\"),
 * arrows, and canvas text kept LTR. Colours come from the palette only.
 */

import type { Palette } from './core/canvas';
import { withAlpha } from './core/ink';
import type { Plot } from './core/plot';
import { hatch } from './core/riemann-draw';

/**
 * The region between the graph of `fn` and the x axis over [x0, x1] (x0 < x1), clipped to the plot box. A part of the region
 * is "positive" when sign(fn)·orient > 0: green, filled, hatched "/"; "negative": warm, hatched "\". `orient` is −1 for the
 * target panel of a substitution whose image runs right to left (the oriented integral flips the sign of the area).
 */
export function shadeSigned(ctx: CanvasRenderingContext2D, plot: Plot, fn: (x: number) => number, x0: number, x1: number, orient: 1 | -1, c: Palette) {
  const { box, px, py } = plot;
  const xa = px(x0);
  const xb = px(x1);
  const cols = Math.max(2, Math.ceil(Math.abs(xb - xa)));
  const ts: number[] = [];
  const vs: number[] = [];
  for (let i = 0; i <= cols; i++) {
    const t = x0 + ((x1 - x0) * i) / cols;
    ts.push(t);
    vs.push(fn(t));
  }
  const region = (sign: 1 | -1) => () => {
    ctx.moveTo(xa, py(0));
    for (let i = 0; i <= cols; i++) {
      const v = vs[i];
      ctx.lineTo(px(ts[i]), py(Math.sign(v) * orient === sign ? v : 0));
    }
    ctx.lineTo(xb, py(0));
    ctx.closePath();
  };
  ctx.save();
  ctx.beginPath();
  ctx.rect(box.x, box.y, box.w, box.h);
  ctx.clip();
  for (const sign of [1, -1] as const) {
    if (!vs.some((v) => Math.sign(v) * orient === sign)) continue;
    const col = sign === 1 ? c.limit : c.eps;
    ctx.beginPath();
    region(sign)();
    ctx.fillStyle = withAlpha(col, sign === 1 ? 0.22 : 0.26);
    ctx.fill();
    hatch(ctx, region(sign), box, col, sign === 1 ? 1 : -1, sign === 1 ? 6 : 4, 1);
  }
  ctx.restore();
}

/** the horizontal axis y = 0 of a panel, in the second ink */
export function zeroLine(ctx: CanvasRenderingContext2D, plot: Plot, c: Palette) {
  const { box, py } = plot;
  ctx.save();
  ctx.strokeStyle = c.ink2;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(box.x, py(0));
  ctx.lineTo(box.x + box.w, py(0));
  ctx.stroke();
  ctx.restore();
}

/** a short LTR label at a screen position */
export function label(ctx: CanvasRenderingContext2D, c: Palette, text: string, x: number, y: number, opts: { align?: CanvasTextAlign; base?: CanvasTextBaseline; color?: string; size?: number } = {}) {
  ctx.save();
  ctx.font = `600 ${opts.size ?? 12}px ${c.fontUi}`;
  ctx.direction = 'ltr';
  ctx.textAlign = opts.align ?? 'left';
  ctx.textBaseline = opts.base ?? 'bottom';
  ctx.fillStyle = opts.color ?? c.ink;
  ctx.fillText(text, x, y);
  ctx.restore();
}

/** an arrow from (x0, y) to (x1, y) with a head at x1 */
export function arrowH(ctx: CanvasRenderingContext2D, x0: number, x1: number, y: number, color: string, width = 2) {
  const dir = x1 >= x0 ? 1 : -1;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x0, y);
  ctx.lineTo(x1 - dir * 5, y);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x1, y);
  ctx.lineTo(x1 - dir * 9, y - 5);
  ctx.lineTo(x1 - dir * 9, y + 5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** a filled or hollow disc */
export function dot(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, paper: string, filled: boolean) {
  ctx.save();
  ctx.lineWidth = 2;
  ctx.strokeStyle = color;
  ctx.fillStyle = filled ? color : paper;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 2 * Math.PI);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

/** round the y window of a panel to include 0, padded by `pad` of its height */
export function yWindow(values: number[], pad = 0.12): [number, number] {
  let lo = 0;
  let hi = 0;
  for (const v of values) {
    if (!Number.isFinite(v)) continue;
    lo = Math.min(lo, v);
    hi = Math.max(hi, v);
  }
  const span = hi - lo || 1;
  return [lo - pad * span, hi + pad * span];
}
