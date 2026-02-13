import { ReflowService } from "./reflow/reflow.service";

import * as s1 from "../data/scenario1-delay-cascade";
import * as s2 from "../data/scenario2-shift-split";
import * as s3 from "../data/scenario3-maintenance-conflict";

type Scenario = {
  name: string;
  workCenters: any[];
  workOrders: any[];
};

const scenarios: Record<string, Scenario> = {
  "1": { name: "Scenario 1: Delay Cascade", workCenters: s1.workCenters, workOrders: s1.workOrders },
  "2": { name: "Scenario 2: Shift Split", workCenters: s2.workCenters, workOrders: s2.workOrders },
  "3": { name: "Scenario 3: Maintenance Conflict", workCenters: s3.workCenters, workOrders: s3.workOrders },
};

const scenarioKey = process.argv[2] ?? "1";
const scenario = scenarios[scenarioKey];

if (!scenario) {
  console.error(`Unknown scenario "${scenarioKey}". Use 1, 2, or 3.`);
  process.exit(1);
}

console.log(`\n=== ${scenario.name} ===\n`);

const svc = new ReflowService();
const res = svc.reflow({ workCenters: scenario.workCenters, workOrders: scenario.workOrders });

console.log("UPDATED WORK ORDERS:");
for (const wo of res.updatedWorkOrders) {
  console.log(`${wo.data.workOrderNumber} | ${wo.data.workCenterId} | ${wo.data.startDate} -> ${wo.data.endDate}`);
}

console.log("\nCHANGES:");
console.log(JSON.stringify(res.changes, null, 2));

console.log("\nEXPLANATIONS:");
console.log(JSON.stringify(res.explanations, null, 2));

console.log("\nRun another scenario:");
console.log("  npm run dev -- 1");
console.log("  npm run dev -- 2");
console.log("  npm run dev -- 3");