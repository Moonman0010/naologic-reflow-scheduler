import { DateTime } from "luxon";
import { dt, iso } from "./date-utils";
import { Interval } from "../reflow/types";

export function overlaps(a: Interval, b: Interval): boolean {
  const as = dt(a.start), ae = dt(a.end);
  const bs = dt(b.start), be = dt(b.end);
  return as < be && bs < ae;
}

// @upgrade: Preserve multiple "reason" fields when merging intervals.
// Current merge keeps only one reason, which may lose useful debugging details.
export function mergeIntervals(intervals: Interval[]): Interval[] {
  if (intervals.length === 0) return [];
  const sorted = [...intervals].sort((x, y) => dt(x.start).toMillis() - dt(y.start).toMillis());

  const out: Interval[] = [];
  let cur = { ...sorted[0] };

  for (let i = 1; i < sorted.length; i++) {
    const next = sorted[i];
    if (dt(next.start) <= dt(cur.end)) {
      const end = dt(next.end) > dt(cur.end) ? next.end : cur.end;
      cur = { start: cur.start, end, reason: cur.reason ?? next.reason };
    } else {
      out.push(cur);
      cur = { ...next };
    }
  }
  out.push(cur);
  return out;
}

export function intersectingBlock(now: DateTime, blocks: Interval[]): Interval | null {
  const nIso = iso(now);
  for (const b of blocks) {
    if (dt(b.start) <= dt(nIso) && dt(nIso) < dt(b.end)) return b;
  }
  return null;
}

export function nextBlockStartingAfter(now: DateTime, blocks: Interval[]): Interval | null {
  for (const b of blocks) {
    if (dt(b.start) > now) return b;
  }
  return null;
}
