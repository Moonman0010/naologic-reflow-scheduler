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

// Shift split: 120 minutes starting Monday 16:00 means:
// - 60 minutes on Monday (16:00-17:00)
// - 60 minutes Tuesday (08:00-09:00) => end 09:00
export const workOrders: WorkOrderDoc[] = [
  {
    docId: "wo-x",
    docType: "workOrder",
    data: {
      workOrderNumber: "X",
      manufacturingOrderId: "mo-2",
      workCenterId: "wc-1",
      startDate: "2026-02-16T16:00:00Z",
      endDate: "2026-02-16T18:00:00Z",
      durationMinutes: 120,
      isMaintenance: false,
      dependsOnWorkOrderIds: [],
    },
  },
];
