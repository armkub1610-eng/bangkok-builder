import { insight as k, cityRules as r, time } from "../config/balance";
import type { City, Tool } from "./city";
import { stats } from "./city";
import { report, type Issue, type Resident } from "./services";

type Stats = ReturnType<typeof stats>;
type Info = ReturnType<typeof report>;

// Advisor actions: people affected x severity x urgency / cost, best first.
export type Advice = {
  advisor: string;
  key: string;
  people: number;
  severity: number;
  urgency: number;
  cost: number;
  score: number;
  tools: Tool[];
  at?: Resident;
};
const remedies: Record<Issue, { advisor: string; tools: Tool[] }> = {
  water: { advisor: "utilities", tools: ["plant"] },
  power: { advisor: "utilities", tools: ["solar", "gas"] },
  sewage: { advisor: "utilities", tools: ["sewage"] },
  waste: { advisor: "waste", tools: ["bin", "transfer", "dump"] },
  flood: { advisor: "environment", tools: ["pipe", "pump", "pond"] },
  wire: { advisor: "environment", tools: ["buried"] },
  dark: { advisor: "safety", tools: ["lamp"] },
  walk: { advisor: "safety", tools: ["walk"] },
};
const cheapest = (tools: Tool[]) =>
  [...tools].sort((a, b) => r.prices[a] - r.prices[b]);
const make = (
  advisor: string,
  key: string,
  people: number,
  severity: number,
  urgency: number,
  tools: Tool[],
  at?: Resident,
): Advice => {
  const options = cheapest(tools),
    cost = Math.max(k.costFloor, r.prices[options[0]] || 0);
  return {
    advisor,
    key,
    people,
    severity,
    urgency,
    cost,
    score: (people * severity * urgency) / (cost / k.costFloor),
    tools: options,
    at,
  };
};
export function advice(s: City, info = report(s), m = stats(s, info)): Advice[] {
  const out: Advice[] = [],
    count = (f: (p: Resident) => boolean) =>
      info.people.filter(f).reduce((n, p) => n + p.size, 0);
  for (const [issue, at] of info.issues) {
    const rem = remedies[issue],
      people = count((p) => p.issues.includes(issue));
    out.push(make(rem.advisor, issue, people, 0.8, k.urgency[issue], rem.tools, at));
  }
  const lacking: [string, string, Tool[]][] = [
    ["safety", "police", ["police", "station"]],
    ["safety", "fire", ["fire", "brigade"]],
    ["health", "clinic", ["clinic", "hospital"]],
    ["education", "school", ["school", "secondary"]],
  ];
  for (const [advisor, name, tools] of lacking) {
    const people = count((p) => !p.access[name]);
    if (people) out.push(make(advisor, "no_" + name, people, k.severity.coverage, k.urgency.coverage, tools, info.people.find((p) => !p.access[name])));
  }
  if (m.burdened)
    out.push(make("housing", "rent", m.burdened, k.severity.rent, k.urgency.rent, ["socialflat", "rowhouse"]));
  if (m.net < 0)
    out.push(make("finance", "deficit", m.people, k.severity.deficit, k.urgency.deficit, ["market"]));
  if (m.people >= k.busPeople && !Object.values(s.cells).some((c) => c.kind === "busstop"))
    out.push(make("traffic", "transit", m.people, k.severity.transit, k.urgency.transit, ["busstop", "win"]));
  return out.sort((a, b) => b.score - a.score);
}
export const top = (list: Advice[]) => list.slice(0, k.top);

// City Balance Index (0 to 100): peace, happiness, sustainable revenue and environment.
export function balanceIndex(s: City, info = report(s), m = stats(s, info)) {
  const clamp = (n: number) => Math.max(0, Math.min(100, n)),
    gross = Math.max(1, m.income + m.business + m.fares + m.rent),
    parts = {
      peace: clamp(info.parts[4]),
      happiness: clamp(m.mood),
      revenue: clamp(r.percent / 2 + (m.net / gross) * k.revenueSpan),
      environment: clamp(info.parts[3]),
    };
  const values = Object.values(parts);
  return {
    parts,
    index: Math.round(values.reduce((a, b) => a + b, 0) / values.length),
  };
}
// Livable City: the index stays at or above the threshold for a streak of days, paying a bonus.
export function livable(days: number, index: number) {
  const next = index >= k.livable ? days + 1 : 0;
  return next >= k.streak ? { days: 0, paid: true } : { days: next, paid: false };
}

// Weekly news: 3 fictional papers, built from the week's real numbers. The jokes tease the city
// and the player's decisions only.
export type News = { day: number; paper: number; text: string };
export function weeklyNews(
  s: City,
  day: number,
  info = report(s),
  m = stats(s, info),
  before = m.people,
): News[] {
  const grew = m.people - before,
    bad = [...info.issues.keys()],
    worst = bad[0],
    idx = balanceIndex(s, info, m).index,
    lines: string[] = [
      grew > 0
        ? "ประชากรเพิ่ม " + grew + " คนในสัปดาห์นี้ รวมเป็น " + m.people + " คน"
        : grew < 0
          ? "ประชากรลดลง " + -grew + " คน ป้ายขายบ้านเริ่มขึ้นเต็มซอย"
          : "ประชากรทรงตัวที่ " + m.people + " คน เมืองกำลังนิ่งหรือกำลังพักหายใจ",
      m.net >= 0
        ? "คลังเมืองเหลือเก็บวันละ ฿" + Math.round(m.net).toLocaleString("th-TH") + " ผู้ว่าฯ ยิ้มได้ครึ่งหน้า"
        : "คลังเมืองขาดทุนวันละ ฿" + Math.round(-m.net).toLocaleString("th-TH") + " สมุดบัญชีขอพักร้อน",
      worst
        ? bad.length + " เรื่องร้องเรียนค้างอยู่ ชาวบ้านบ่นเรื่อง" + ISSUE[worst] + "มากที่สุด"
        : "สัปดาห์นี้ไม่มีเรื่องร้องเรียนค้าง ชาวเมืองสงสัยว่าแอปฟ้องเมืองเสีย",
      "ดัชนีสมดุลเมือง " + idx + " จาก 100 ความสุขเฉลี่ย " + m.mood,
    ],
    pick = (i: number) => lines[(day / k.newsEvery + i) % lines.length];
  return k.papers.map((_, paper) => ({ day, paper, text: pick(paper) }));
}
const ISSUE: Record<Issue, string> = {
  water: "น้ำไม่ไหล",
  power: "ไฟดับ",
  waste: "ขยะ",
  wire: "สายไฟรก",
  walk: "ทางเท้า",
  dark: "ไฟถนน",
  sewage: "น้ำเสีย",
  flood: "น้ำท่วม",
};
export const keep = (old: News[] | undefined, fresh: News[]) =>
  [...(old ?? []), ...fresh].slice(-k.newsKeep * 3);
export const weekDay = (hour: number) => Math.floor(hour / time.day);
export function validInsight(s: { livable?: unknown; news?: unknown }) {
  const okNews =
    s.news === undefined ||
    (Array.isArray(s.news) &&
      s.news.length <= 200 &&
      s.news.every(
        (n) =>
          n &&
          Number.isFinite(n.day) &&
          Number.isInteger(n.paper) &&
          n.paper >= 0 &&
          n.paper < k.papers.length &&
          typeof n.text === "string" &&
          n.text.length < 400,
      ));
  return okNews && (s.livable === undefined || (Number.isInteger(s.livable) && (s.livable as number) >= 0));
}
