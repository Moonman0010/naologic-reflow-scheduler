import { DateTime } from "luxon";

export const dt = (iso: string) => DateTime.fromISO(iso, { zone: "utc" });
export const iso = (d: DateTime) => {
  const v = d.toUTC().toISO({ suppressMilliseconds: true });
  if (!v) throw new Error("Failed to convert DateTime to ISO string");
  return v;
};

export const minutesBetween = (aIso: string, bIso: string) =>
  Math.round(dt(bIso).diff(dt(aIso), "minutes").minutes);

export const maxDateIso = (isos: string[]) =>
  isos.reduce((max, cur) => (dt(cur) > dt(max) ? cur : max), isos[0]);

export const clampMinIso = (a: string, b: string) => (dt(a) >= dt(b) ? a : b);
