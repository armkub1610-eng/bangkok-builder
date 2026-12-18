import { safety as k, cityRules as r, trade as tradeCfg } from "../config/balance";
import type { City } from "./city";
import { informal } from "./trade";
import type { report as reportFn } from "./services";

type Info = ReturnType<typeof reportFn>;
export type Justice = {
  backlog: number;
  inmates: number;
  probation: number;
  reoffend: number;
  incidents: number;
  arrests: number;
  solved: number;
  rate: number;
};
export const emptyJustice = (): Justice => ({ backlog: 0, inmates: 0, probation: 0, reoffend: k.reoffendBase, incidents: 0, arrests: 0, solved: 0, rate: 0 });
const count = (s: City, kind: string) => Object.values(s.cells).filter((c) => c.kind === kind).length;
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));

// Crimes per 1,000 people per month: they come from city conditions, not from nowhere.
export function crimeRate(s: City, info: Info) {
  const people = info.people.reduce((n, p) => n + p.size, 0);
  if (!people) return 0;
  let risk = 0;
  for (const p of info.people)
    risk +=
      p.size *
      (k.base +
        (p.issues.includes("dark") ? k.dark : 0) +
        (p.access.school ? 0 : k.noSchool) +
        (p.access.police ? 0 : k.noPolice) +
        (p.burdened ? k.burden : 0));
  risk += informal(info.burdened) * tradeCfg.informal.crime;
  const cctv = clamp(count(s, "cctv") * k.cctvCut, 0, k.cctvMax),
    youth = clamp(count(s, "youth") * k.youthCut, 0, k.youthMax);
  return (risk / people) * (1 - cctv) * (1 - youth);
}
export const prisonCapacity = (s: City) => count(s, "prison") * k.prisonCap;
export const overcrowding = (s: City, j: Justice) =>
  prisonCapacity(s) ? j.inmates / prisonCapacity(s) : j.inmates > 0 ? 9.99 : 0;
export const courtCapacity = (s: City) =>
  count(s, "court") * k.court + count(s, "crimecourt") * k.crimecourt;

// One day of the pipeline: incident, police response, arrest, court, sentence, release.
export function dayOfJustice(s: City, info: Info, old = s.justice ?? emptyJustice()): Justice {
  const people = info.people.reduce((n, p) => n + p.size, 0),
    perMonth = (crimeRate(s, info) * people) / 1000,
    echo = 1 + old.reoffend * k.reoffendEcho * (old.inmates ? 1 : 0),
    mediate = clamp(count(s, "justicehub") * k.mediation, 0, k.mediationMax),
    incidents = (perMonth / k.month) * echo,
    cover = (info.coverage.police || 0) / r.percent,
    arrestRate = clamp(k.arrestBase + cover * k.arrestCover + clamp(count(s, "cctv") * 0.02, 0, k.arrestCctv), 0, 0.9),
    arrests = incidents * arrestRate,
    small = arrests * k.smallShare * (1 - mediate),
    cases = small + arrests * (1 - k.smallShare),
    capacity = courtCapacity(s),
    queue = old.backlog + cases,
    processed = Math.min(queue, capacity),
    backlog = queue - processed,
    toProbation = Math.min(processed * k.smallShare, count(s, "probation") * k.probation - old.probation),
    probation = Math.max(0, old.probation + Math.max(0, toProbation) - old.probation / k.release),
    toPrison = processed - Math.max(0, toProbation),
    released = old.inmates / k.release,
    inmates = Math.max(0, old.inmates + toPrison - released),
    crowd = prisonCapacity(s) ? inmates / prisonCapacity(s) : 0,
    reoffend = clamp(k.reoffendBase + (crowd > 1 ? k.reoffendCrowd : 0) - (count(s, "jobcenter") ? k.reoffendJob : 0), 0, 1);
  return { backlog, inmates, probation, reoffend, incidents, arrests, solved: processed, rate: crimeRate(s, info) };
}
// Safety part penalty: a stuck court backlog or a crowded prison make people feel unprotected.
export function justicePenalty(j: Justice | undefined, s: City) {
  if (!j) return 0;
  return Math.min(k.backlogMax, j.backlog * k.backlogPenalty) + (overcrowding(s, j) > 1 ? k.crowdPenalty : 0);
}
export const validJustice = (j: unknown) =>
  j === undefined ||
  (!!j && typeof j === "object" &&
    Object.values(j as Record<string, unknown>).length === 8 &&
    Object.values(j as Record<string, unknown>).every((n) => typeof n === "number" && Number.isFinite(n) && n >= 0 && n <= 1e9));
