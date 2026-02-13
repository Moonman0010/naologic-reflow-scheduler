import { describe, it, expect } from "vitest";
import { ReflowService } from "../src/reflow/reflow.service";
import * as s1 from "../data/scenario1-delay-cascade";
import * as s2 from "../data/scenario2-shift-split";
import * as s3 from "../data/scenario3-maintenance-conflict";
import { dt } from "../src/utils/date-utils";

describe("ReflowService", () => {
  it("Scenario 1: cascades delays through dependencies", () => {
    const svc = new ReflowService();
    const res = svc.reflow({ workCenters: s1.workCenters, workOrders: s1.workOrders });

    const A = res.updatedWorkOrders.find(w => w.docId === "wo-a")!;
    const B = res.updatedWorkOrders.find(w => w.docId === "wo-b")!;
    const C = res.updatedWorkOrders.find(w => w.docId === "wo-c")!;

    expect(dt(A.data.endDate) <= dt(B.data.startDate)).toBe(true);
    expect(dt(B.data.endDate) <= dt(C.data.startDate)).toBe(true);
  });

  it("Scenario 2: splits across shift boundary", () => {
    const svc = new ReflowService();
    const res = svc.reflow({ workCenters: s2.workCenters, workOrders: s2.workOrders });

    const X = res.updatedWorkOrders.find(w => w.docId === "wo-x")!;
    expect(X.data.endDate).toBe("2026-02-17T09:00:00Z");
  });

  it("Scenario 3: skips maintenance window and respects fixed maintenance WO", () => {
    const svc = new ReflowService();
    const res = svc.reflow({ workCenters: s3.workCenters, workOrders: s3.workOrders });

    const M1 = res.updatedWorkOrders.find(w => w.docId === "wo-m1")!;
    const P1 = res.updatedWorkOrders.find(w => w.docId === "wo-p1")!;

    expect(M1.data.startDate).toBe("2026-02-17T09:00:00Z");
    expect(M1.data.endDate).toBe("2026-02-17T10:00:00Z");

    expect(dt(P1.data.endDate) > dt("2026-02-17T14:00:00Z")).toBe(true);
  });
});
