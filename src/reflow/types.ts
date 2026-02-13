export type Doc<T extends string, D> = {
  docId: string;
  docType: T;
  data: D;
};

export type Shift = {
  dayOfWeek: number; // 0-6 (Sunday=0)
  startHour: number; // 0-23
  endHour: number;   // 0-23 (assume endHour > startHour; @upgrade handle overnight shifts)
};

export type MaintenanceWindow = {
  startDate: string; // ISO UTC
  endDate: string;   // ISO UTC
  reason?: string;
};

export type WorkCenterDoc = Doc<
  "workCenter",
  {
    name: string;
    shifts: Shift[];
    maintenanceWindows: MaintenanceWindow[];
  }
>;

export type WorkOrderDoc = Doc<
  "workOrder",
  {
    workOrderNumber: string;
    manufacturingOrderId: string;
    workCenterId: string;

    startDate: string; // ISO UTC
    endDate: string;   // ISO UTC
    // @upgrade: Add setupTimeMinutes?: number.
    // Setup time should count as working time and be scheduled before production begins.
    durationMinutes: number;

    isMaintenance: boolean; // if true, cannot be rescheduled
    dependsOnWorkOrderIds: string[]; // all parents must complete before this starts
  }
>;

export type ManufacturingOrderDoc = Doc<
  "manufacturingOrder",
  {
    manufacturingOrderNumber: string;
    itemId: string;
    quantity: number;
    dueDate: string; // ISO UTC
  }
>;

export type Interval = { start: string; end: string; reason?: string };

export type ReflowInput = {
  workOrders: WorkOrderDoc[];
  workCenters: WorkCenterDoc[];
  manufacturingOrders?: ManufacturingOrderDoc[];
};

export type Change = {
  workOrderId: string;
  oldStart: string;
  oldEnd: string;
  newStart: string;
  newEnd: string;
  deltaMinutes: number; // (newEnd - oldEnd) in minutes
};

export type Explanation = {
  workOrderId: string;
  reasons: string[];
};

export type ReflowResult = {
  updatedWorkOrders: WorkOrderDoc[];
  changes: Change[];
  explanations: Explanation[];
};
