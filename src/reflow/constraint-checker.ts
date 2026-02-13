import { DateTime } from "luxon";
import { Shift, Interval } from "./types";
import { dt, iso } from "../utils/date-utils";
import { intersectingBlock, nextBlockStartingAfter } from "../utils/interval-utils";

function shiftsForDay(shifts: Shift[], dow0Sun: number) {
  return shifts.filter(s => s.dayOfWeek === dow0Sun).sort((a, b) => a.startHour - b.startHour);
}

// @upgrade: Support overnight shifts (ex: startHour=22, endHour=6).
// Current implementation assumes shifts are same-day where endHour > startHour.
// Overnight support could be implemented by splitting into two intervals:
// [startHour -> 24:00] and [00:00 -> endHour] on the next day.
function dayShiftIntervals(day: DateTime, shifts: Shift[]): Array<{ start: DateTime; end: DateTime }> {
  // Luxon weekday: Mon=1..Sun=7. Convert to 0..6 where Sun=0.
  const dow0Sun = day.weekday % 7;
  const sForDay = shiftsForDay(shifts, dow0Sun);

  // @upgrade: handle overnight shifts (endHour < startHour)
  return sForDay.map(s => ({
    start: day.set({ hour: s.startHour, minute: 0, second: 0, millisecond: 0 }),
    end: day.set({ hour: s.endHour, minute: 0, second: 0, millisecond: 0 }),
  }));
}

/**
 * Move forward to the next instant that:
 * - is within a shift interval, AND
 * - is not inside a blocked interval (maintenance window or fixed maintenance WO)
 */
// @upgrade: Improve performance by precomputing shift intervals for a date range
// instead of recomputing dayShiftIntervals() repeatedly during scheduling.
export function snapToNextWorkingInstant(
  start: DateTime,
  shifts: Shift[],
  blocks: Interval[],
): DateTime {
  let t = start;

  // @upgrade: Replace guard-based loop safety with a configurable "time horizon" limit
// (ex: fail if schedule extends beyond N days) for clearer impossible-schedule errors.
  for (let guard = 0; guard < 5000; guard++) {
    const b = intersectingBlock(t, blocks);
    if (b) {
      t = dt(b.end);
      continue;
    }

    const day = t.startOf("day");
    const intervals = dayShiftIntervals(day, shifts);

    let moved = false;
    for (const si of intervals) {
      if (t < si.start) {
        t = si.start;
        moved = true;
        break;
      }
      if (si.start <= t && t < si.end) {
        return t;
      }
    }
    if (moved) continue;

    // No shift time left today -> next day
    t = day.plus({ days: 1 }).startOf("day");
  }

  throw new Error("snapToNextWorkingInstant: exceeded guard; check shift definitions.");
}

/**
 * Advance time by counting only working minutes:
 * - minutes inside shifts count
 * - minutes outside shifts do not count (pause/resume)
 * - minutes inside blocks do not count (pause/resume)
 */
export function addWorkingMinutes(
  startIso: string,
  durationMinutes: number,
  shifts: Shift[],
  blocks: Interval[],
): { endIso: string } {
  let remaining = durationMinutes;
  let t = snapToNextWorkingInstant(dt(startIso), shifts, blocks);

  // @upgrade: Replace guard-based safety with explicit "no available shift time" detection.
  // Example: if a work center has no shifts defined, fail immediately with a clear error.
  for (let guard = 0; guard < 200000; guard++) {
    const b = intersectingBlock(t, blocks);
    if (b) {
      t = dt(b.end);
      t = snapToNextWorkingInstant(t, shifts, blocks);
      continue;
    }

    const day = t.startOf("day");
    const shiftIntervals = dayShiftIntervals(day, shifts);

    const curShift = shiftIntervals.find(si => si.start <= t && t < si.end);
    if (!curShift) {
      t = snapToNextWorkingInstant(t, shifts, blocks);
      continue;
    }

    const nb = nextBlockStartingAfter(t, blocks);
    const nextBoundary = nb
      ? (dt(nb.start) < curShift.end ? dt(nb.start) : curShift.end)
      : curShift.end;

    const availableMinutes = Math.floor(nextBoundary.diff(t, "minutes").minutes);
    if (availableMinutes <= 0) {
      t = nextBoundary;
      t = snapToNextWorkingInstant(t, shifts, blocks);
      continue;
    }

    const used = Math.min(availableMinutes, remaining);
    t = t.plus({ minutes: used });
    remaining -= used;

    if (remaining === 0) {
      return { endIso: iso(t) };
    }

    t = snapToNextWorkingInstant(t, shifts, blocks);
  }

  throw new Error("addWorkingMinutes: exceeded guard; schedule may be impossible.");
}
