/**
 * "formula = value" as one LTR-isolated, unbreakable unit inside a Hebrew read-out, so the bidi algorithm cannot
 * reorder the formula and its number. `num` is the double for the e2e specs ([data-value][data-num]).
 */

import type { ComponentChildren } from 'preact';

export function Eq(p: { lhs?: string; num?: string; children: ComponentChildren }) {
  return (
    <bdi dir="ltr" style={{ whiteSpace: 'nowrap', unicodeBidi: 'isolate' }}>
      <b class="q">
        {p.lhs}
        <span data-value data-num={p.num}>
          {p.children}
        </span>
      </b>
    </bdi>
  );
}

/** a pair "formula = value" with no data attributes, for a reference value next to the main one */
export const Ref = (p: { children: ComponentChildren }) => (
  <bdi dir="ltr" style={{ whiteSpace: 'nowrap', unicodeBidi: 'isolate' }}>
    {p.children}
  </bdi>
);

/** x as a clean multiple of π when it is one (0, π, −2π, π/2, 3π/2 …), else null */
export function piMultiple(v: number): string | null {
  const k2 = Math.round((2 * v) / Math.PI);
  if (Math.abs(v - (k2 * Math.PI) / 2) > 1e-9) return null;
  if (k2 === 0) return '0';
  const sign = k2 < 0 ? '−' : '';
  const a = Math.abs(k2);
  if (a % 2 === 0) return `${sign}${a / 2 === 1 ? '' : a / 2}π`;
  return `${sign}${a === 1 ? '' : a}π/2`;
}
