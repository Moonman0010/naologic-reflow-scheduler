import { WorkCenterDoc, WorkOrderDoc } from "../src/reflow/types";

export const workCenters: WorkCenterDoc[] = [
  {
    docId: "wc-1",
    docType: "workCenter",
    data: {
      name: "Extrusion Line 1",
      shifts: [
        { dayOfWeek: 1, startHour: 8, endHour: 17 },
        { dayOfWeek: 2, startHour: 8, endHour: 17 },
        { dayOfWeek: 3, startHour: 8, endHour: 17 },
        { dayOfWeek: 4, startHour: 8, endHour: 17 },
        { dayOfWeek: 5, startHour: 8, endHour: 17 },
      ],
      maintenanceWindows: [],
    },
  },
];

// Delay cascade: A is longer than expected and pushes B and C via dependencies.
export const workOrders: WorkOrderDoc[] = [
  {
    docId: "wo-a",
    docType: "workOrder",
    data: {
      workOrderNumber: "A",
      manufacturingOrderId: "mo-1",
      workCenterId: "wc-1",
      startDate: "2026-02-16T08:00:00Z",
      endDate: "2026-02-16T10:00:00Z",
      durationMinutes: 180, // delayed from 120 -> 180
      isMaintenance: false,
      dependsOnWorkOrderIds: [],
    },
  },
  {
    docId: "wo-b",
    docType: "workOrder",
    data: {
      workOrderNumber: "B",
      manufacturingOrderId: "mo-1",
      workCenterId: "wc-1",
      startDate: "2026-02-16T10:00:00Z",
      endDate: "2026-02-16T11:00:00Z",
      durationMinutes: 60,
      isMaintenance: false,
      dependsOnWorkOrderIds: ["wo-a"],
    },
  },
  {
    docId: "wo-c",
    docType: "workOrder",
    data: {
      workOrderNumber: "C",
      manufacturingOrderId: "mo-1",
      workCenterId: "wc-1",
      startDate: "2026-02-16T11:00:00Z",
      endDate: "2026-02-16T12:00:00Z",
      durationMinutes: 60,
      isMaintenance: false,
      dependsOnWorkOrderIds: ["wo-b"],
    },
  },
];
