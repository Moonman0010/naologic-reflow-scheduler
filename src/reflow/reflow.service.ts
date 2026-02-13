import { ReflowInput, ReflowResult, WorkOrderDoc, Interval, Explanation, Change } from "./types";
import { topoSortOrThrow } from "./dag";
import { addWorkingMinutes, snapToNextWorkingInstant } from "./constraint-checker";
import { dt, iso, minutesBetween, clampMinIso, maxDateIso } from "../utils/date-utils";
import { mergeIntervals } from "../utils/interval-utils";

// @upgrade: Add a final validation pass that checks the resulting schedule for:
// - dependency violations
// - overlaps per work center
// - work scheduled outside shifts
// - work scheduled inside maintenance blocks
// This would provide stronger correctness guarantees and easier debugging at scale.

type WCState = {
  reserved: Interval[];  // intervals occupied by already-scheduled orders + fixed maintenance work orders
  blocks: Interval[];    // maintenance windows + fixed maintenance
  nextAvailableIso: string;
};

export class ReflowService {
  reflow(input: ReflowInput): ReflowResult {
    const wcById = new Map(input.workCenters.map(wc => [wc.docId, wc]));
    const woById = new Map(input.workOrders.map(wo => [wo.docId, structuredClone(wo)]));

    // Build edges for topo sort
    const nodes = input.workOrders.map(w => w.docId);
    const edges: Array<{ from: string; to: string }> = [];
    for (const wo of input.workOrders) {
      for (const p of wo.data.dependsOnWorkOrderIds || []) edges.push({ from: p, to: wo.docId });
    }

    // @upgrade: Add priority rules (due date, critical jobs, manual overrides).
    // Current scheduling order is purely topological and earliest-feasible.
    const topoOrder = topoSortOrThrow(nodes, edges);

    // Initialize per work center state
    const wcState = new Map<string, WCState>();
    for (const wc of input.workCenters) {
      const fixedMaint = input.workOrders
        .filter(w => w.data.workCenterId === wc.docId && w.data.isMaintenance)
        .map(w => ({ start: w.data.startDate, end: w.data.endDate, reason: "Fixed maintenance work order" }));

      const mw = wc.data.maintenanceWindows.map(m => ({
        start: m.startDate,
        end: m.endDate,
        reason: m.reason ?? "Maintenance window",
      }));

      const blocks = mergeIntervals([...mw, ...fixedMaint]).sort((a, b) => dt(a.start).toMillis() - dt(b.start).toMillis());
      const reserved = mergeIntervals([...fixedMaint]).sort((a, b) => dt(a.start).toMillis() - dt(b.start).toMillis());

      const nextAvailableIso = reserved.length ? reserved[reserved.length - 1].end : "1970-01-01T00:00:00Z";
      wcState.set(wc.docId, { blocks, reserved, nextAvailableIso });
    }

    const explanations: Explanation[] = [];
    const changes: Change[] = [];

    const overlapsReserved = (startIso: string, endIso: string, reserved: Interval[]) => {
      const s = dt(startIso), e = dt(endIso);
      return reserved.some(r => dt(r.start) < e && s < dt(r.end));
    };

    for (const woId of topoOrder) {
      const wo = woById.get(woId)!;
      const wc = wcById.get(wo.data.workCenterId);
      if (!wc) throw new Error(`Unknown workCenterId for workOrder ${woId}: ${wo.data.workCenterId}`);
      const st = wcState.get(wc.docId)!;

      if (wo.data.isMaintenance) {
        // Fixed maintenance stays as-is
        explanations.push({ workOrderId: woId, reasons: ["Fixed: isMaintenance=true (cannot be rescheduled)."] });
        continue;
      }

      const reasons: string[] = [];

      // Dependency ready time
      const parentIds = wo.data.dependsOnWorkOrderIds || [];
      let depReadyIso: string | null = null;
      if (parentIds.length) {
        const parentEnds = parentIds.map(pid => {
          const p = woById.get(pid);
          if (!p) throw new Error(`workOrder ${woId} depends on missing parent ${pid}`);
          return p.data.endDate;
        });
        depReadyIso = maxDateIso(parentEnds);
      }

      // Work center ready time
      const wcReadyIso = st.nextAvailableIso;

      // Candidate start is max(originalStart, depReady, wcReady)
      let candidateStart = wo.data.startDate;
      candidateStart = clampMinIso(candidateStart, wcReadyIso);
      if (depReadyIso) candidateStart = clampMinIso(candidateStart, depReadyIso);

      if (depReadyIso && dt(wo.data.startDate) < dt(depReadyIso)) reasons.push("Delayed by dependencies (parents finish later).");
      const depMillis = depReadyIso ? dt(depReadyIso).toMillis() : -Infinity;
      const wcMillis = dt(wcReadyIso).toMillis();

      if (dt(wo.data.startDate) < dt(wcReadyIso) && wcMillis > depMillis) {
        reasons.push("Delayed by work center conflict (previous order occupies line).");
      }

      // Snap to next working time (shift + blocks)
      let finalStart = iso(snapToNextWorkingInstant(dt(candidateStart), wc.data.shifts, st.blocks));
      if (finalStart !== candidateStart) reasons.push("Adjusted to next valid shift time / outside maintenance blocks.");

      // Compute end with working minutes
      let finalEnd = addWorkingMinutes(finalStart, wo.data.durationMinutes, wc.data.shifts, st.blocks).endIso;

      // Ensure no overlap with already reserved intervals; if overlap, push start forward and retry
      // @upgrade: Optimize overlap detection using an interval tree or balanced structure.
      // Current approach scans reserved intervals linearly, which is fine for small schedules
      // but becomes O(N^2) at scale.
      for (let guard = 0; guard < 1000; guard++) {
        if (!overlapsReserved(finalStart, finalEnd, st.reserved)) break;

        // Move start to the end of the earliest overlapping reserved interval
        const overlap = st.reserved
          .filter(r => dt(r.start) < dt(finalEnd) && dt(finalStart) < dt(r.end))
          .sort((a, b) => dt(a.start).toMillis() - dt(b.start).toMillis())[0];

        if (!overlap) break;

        reasons.push("Adjusted to avoid overlap with fixed/reserved intervals.");
        finalStart = iso(dt(overlap.end));
        finalStart = iso(snapToNextWorkingInstant(dt(finalStart), wc.data.shifts, st.blocks));
        finalEnd = addWorkingMinutes(finalStart, wo.data.durationMinutes, wc.data.shifts, st.blocks).endIso;
      }

      const oldStart = wo.data.startDate;
      const oldEnd = wo.data.endDate;

      wo.data.startDate = finalStart;
      wo.data.endDate = finalEnd;

      // Reserve this order on the WC
      st.reserved = mergeIntervals([...st.reserved, { start: finalStart, end: finalEnd, reason: `WO ${wo.data.workOrderNumber}` }])
        .sort((a, b) => dt(a.start).toMillis() - dt(b.start).toMillis());
      st.nextAvailableIso = st.reserved[st.reserved.length - 1].end;

      if (oldStart !== finalStart || oldEnd !== finalEnd) {
        changes.push({
          workOrderId: woId,
          oldStart,
          oldEnd,
          newStart: finalStart,
          newEnd: finalEnd,
          deltaMinutes: minutesBetween(oldEnd, finalEnd),
        });
        reasons.push("Original schedule violated shift/maintenance calendar; recomputed using working-time rules.");
      }

      explanations.push({
        workOrderId: woId,
        reasons: reasons.length ? reasons : ["No change needed; already valid under current constraints."],
      });
    }
    // @upgrade: Preserve original input ordering in output while still using topo ordering internally.
    // Currently output is returned in scheduling order for easier debugging.
    return {
      updatedWorkOrders: topoOrder.map(id => woById.get(id)!),
      changes,
      explanations,
    };
  }
}
