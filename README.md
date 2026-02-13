# Naologic Production Schedule Reflow (TypeScript)

A production schedule reflow system for a manufacturing facility. When disruptions occur (delays, machine breakdowns),
the system reschedules work orders while respecting:

- Dependencies (A must finish before B)
- Work center conflicts (no overlaps on the same work center)
- Shift boundaries (work pauses outside shift hours, resumes next shift)
- Maintenance windows (blocked time)
- Maintenance work orders cannot be rescheduled

## Quick start

## Usage

### Install:

```bash
#install
npm install
#Run scenarios
npm run dev -- 1   # Delay Cascade (dependencies)
npm run dev -- 2   # Shift split (pause/resume outside shifts)
npm run dev -- 3   # Maintenance window + fixed maintenance work order
#Run tests:
npm test
```

## What it does

The reflow algorithm:

1. Builds a dependency DAG (cycle detection + topo sort)
2. Builds blocked intervals per work center:
   - maintenance windows
   - fixed maintenance work orders (isMaintenance=true)
3. Schedules work orders in topo order, finding the earliest feasible start time that respects:
   - parent completion times
   - work center availability (no overlap)
   - shift calendars (pause/resume)
   - maintenance blocks
4. Outputs updated work orders + changes + explanations

## Scenarios

- `data/scenario1-delay-cascade.ts` – delayed parent cascades into children
- `data/scenario2-shift-split.ts` – order spans shift boundary
- `data/scenario3-maintenance-conflict.ts` – skips a maintenance window + respects fixed maintenance WO

Switch scenarios by editing `src/index.ts`.

## Example Output

Scenario 2 (Shift Split):
X | wc-1 | 2026-02-16T16:00:00Z -> 2026-02-17T09:00:00Z

## Notes / Future improvements

See `@upgrade` comments in code for potential extensions:
overnight shifts, setup time, optimization metrics, interval trees, etc.


