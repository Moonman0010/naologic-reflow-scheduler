import { WorkCenterDoc, WorkOrderDoc } from "../src/reflow/types";

export const workCenters: WorkCenterDoc[] = [
  {
    docId: "wc-2",
    docType: "workCenter",
    data: {
      name: "Extrusion Line 2",
      shifts: [
        { dayOfWeek: 1, startHour: 8, endHour: 17 },
        { dayOfWeek: 2, startHour: 8, endHour: 17 },
        { dayOfWeek: 3, startHour: 8, endHour: 17 },
        { dayOfWeek: 4, startHour: 8, endHour: 17 },
        { dayOfWeek: 5, startHour: 8, endHour: 17 },
      ],
      maintenanceWindows: [
        {
          startDate: "2026-02-17T12:00:00Z",
          endDate: "2026-02-17T14:00:00Z",
          reason: "Planned line inspection",
        },
      ],
    },
  },
];

export const workOrders: WorkOrderDoc[] = [
  // Fixed maintenance work order (cannot be moved)
  {
    docId: "wo-m1",
    docType: "workOrder",
    data: {
      workOrderNumber: "M1",
      manufacturingOrderId: "mo-3",
      workCenterId: "wc-2",
      startDate: "2026-02-17T09:00:00Z",
      endDate: "2026-02-17T10:00:00Z",
      durationMinutes: 60,
      isMaintenance: true,
      dependsOnWorkOrderIds: [],
    },
  },
  // Production that would collide with maintenance window (12:00-14:00)
  {
    docId: "wo-p1",
    docType: "workOrder",
    data: {
      workOrderNumber: "P1",
      manufacturingOrderId: "mo-3",
      workCenterId: "wc-2",
      startDate: "2026-02-17T10:00:00Z",
      endDate: "2026-02-17T15:00:00Z",
      durationMinutes: 240, // 4 hours of working time
      isMaintenance: false,
      dependsOnWorkOrderIds: [],
    },
  },
];
