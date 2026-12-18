import * as T from "three";
import { civicText as t, ui } from "../i18n/th";
import { weights, services as b, cityRules as r } from "../config/balance";
import type { City, Tool } from "../sim/city";
import {
  state,
  report,
  personal,
  complaintStats,
  duration,
  type Issue,
  type Resident,
} from "../sim/services";
const groups: Tool[][] = [
  ["water", "solar", "gas", "plant"],
  [
    "fire",
    "clinic",
    "police",
    "park",
    "school",
    "secondary",
    "flat",
    "hospital",
    "station",
    "brigade",
    "avenue",
    "boulevard",
    "expressway",
    "depot",
  ],
  ["walk", "lamp", "cctv", "buried", "pipe"],
  ["bin", "truck", "transfer", "recycle", "burn", "dump", "sewage"],
  ["pump", "pond", "levee", "tunnel"],
];
const remedy: Record<Issue, Tool> = {
  wire: "buried",
  walk: "walk",
  waste: "bin",
  dark: "lamp",
  flood: "pump",
  sewage: "sewage",
  water: "plant",
  power: "solar",
};
const row = (label: string, value: string | number) =>
  '<div class="row"><span>' + label + "</span><b>" + value + "</b></div>";
const bar = (n: number) =>
  '<meter min="0" max="100" value="' + n + '"></meter> ' + n + "%";
const btn = (key: string, label: string, disabled = false) =>
  '<button data-action="' +
  key +
  '" ' +
  (disabled ? "disabled" : "") +
  ">" +
  label +
  "</button>";
const money = (n: number) => "฿" + n.toLocaleString("th-TH");
export function civicPanel(
  send: (data: unknown) => void,
  select: (k: Tool) => void,
  open: (s: string) => void,
  focus: (x: number, z: number) => void,
  suggest: (k: Tool, p: Resident) => void = (k) => select(k),
) {
  let home = 0,
    person = 0,
    city: City,
    info: ReturnType<typeof report>,
    tab = "",
    category = 1;
  const pins = document.createElement("div");
  pins.id = "pins";
  document.querySelector("main")!.append(pins);
  let markers: { node: HTMLButtonElement; p: Resident }[] = [];
  function jump(p: Resident) {
    open("");
    focus(p.x + 0.5, p.z + 0.5);
  }
  function update(s: City, data: ReturnType<typeof report>) {
    city = s;
    info = data;
    const seen = new Set<string>();
    pins.replaceChildren();
    markers = [];
    for (const [k, p] of info.issues) {
      const key = p.x + "," + p.z;
      if (seen.has(key)) continue;
      seen.add(key);
      const node = document.createElement("button");
      node.textContent = "!";
      node.title = t.issues[k];
      node.setAttribute("aria-label", node.title);
      node.onclick = () => {
        home = info.people.indexOf(p);
        person = 0;
        open("reports");
      };
      pins.append(node);
      markers.push({ node, p });
    }
  }
  const v = new T.Vector3();
  function project(camera: T.Camera, hide: boolean) {
    pins.hidden = hide || !city || city.guide;
    if (pins.hidden) return;
    for (const { node, p } of markers) {
      v.set(p.x + 0.5, 2.1, p.z + 0.5).project(camera);
      node.hidden =
        v.z > 1 || v.z < 0 || Math.abs(v.x) > 1 || Math.abs(v.y) > 1;
      node.style.left = (1 + v.x) * 50 + "%";
      node.style.top = (1 - v.y) * 50 + "%";
    }
  }
  function draw(name: string) {
    if (!info || !["services", "reports", "citizens"].includes(name)) return;
    tab = name;
    const box = document.getElementById("data")!,
      scroll = box.parentElement!.scrollTop;
    const u = state(city),
      q = info.supply;
    const title = (s: string) => "<h3>" + s + "</h3>";
    const build = (k: Tool) => {
      const level = b.locks[k as keyof typeof b.locks] || 1,
        locked = level > city.level;
      return btn(
        "build:" + k,
        ui.tools[k] +
          " · " +
          (locked
            ? t.level + " " + level
            : money(city.mode === r.free ? 0 : r.prices[k])),
        locked,
      );
    };
    let html = "";
    if (name === "services") {
      html =
        title(t.supply) +
        row(t.water, q.water ? (q.count.plant ? t.local : t.buy) : t.missing) +
        row(
          t.power,
          q.power
            ? q.solar || q.count.gas || (q.count.burn && q.collect)
              ? t.local
              : t.buy
            : t.missing,
        ) +
        (q.leak ? t.leak : "") +
        btn("toggle:waterOff", (u.waterOff ? t.on : t.off) + t.water) +
        btn("toggle:powerOff", (u.powerOff ? t.on : t.off) + t.power) +
        row(t.drain, q.drain + " " + t.unit) +
        btn("toggle:storm", u.storm ? t.end : t.storm) +
        (q.flood ? t.flood : "") +
        title(t.coverage) +
        Object.keys(info.maps)
          .map((k) => row(ui.tools[k as Tool], bar(info.coverage[k] || 0)))
          .join("") +
        title(t.build) +
        '<div class="tabs">' +
        t.categories
          .map((v, i) => btn("tab:" + i, v, i === category))
          .join("") +
        "</div>" +
        "<p>" +
        [t.toggle, t.needs, t.grid, t.garbageHelp, t.drain][category] +
        "</p>" +
        groups[category].map(build).join("") +
        (category === 1 ? "<p>" + t.flat + "</p>" : "") +
        title(t.chain) +
        row(t.trash, u.waste) +
        row(t.fill, u.fill + " / " + (q.count.dump || 0) * b.fill) +
        (
          [
            "bin",
            "truck",
            "transfer",
            "recycle",
            "burn",
            "dump",
            "sewage",
          ] as Tool[]
        )
          .map((k) => row(ui.tools[k], q.count[k] || 0))
          .join("") +
        row(t.utilityFee, money(q.cost));
    } else if (name === "citizens") {
      html = title(t.districtScore + " · " + info.mood);
      html += "<p>" + t.scope + "</p>";
      const breakdown = (parts: number[]) =>
        parts
          .map((v, i) => row(t.parts[i] + " · " + weights[i] + "%", bar(v)))
          .join("");
      html += breakdown(info.parts);
      home = Math.min(home, Math.max(0, info.people.length - 1));
      const p = info.people[home];
      if (p) {
        person = Math.min(person, p.size - 1);
        const a = personal(p, person);
        html +=
          title(t.house + " " + (home + 1) + " / " + info.people.length) +
          btn("home:-1", "‹") +
          btn("jump", t.visit) +
          btn("home:1", "›") +
          title(t.person + " " + (person + 1) + " / " + p.size) +
          btn("person:-1", "‹") +
          btn("person:1", "›") +
          row(t.groups[a.group], t.classes[p.income]) +
          row(t.perMonth, b.income[p.income].toLocaleString("th-TH")) +
          row(ui.happy, a.mood) +
          breakdown(a.parts) +
          title(t.cause) +
          (p.issues.map((k) => t.issues[k]).join(" · ") || t.none) +
          title(t.access) +
          Object.keys(p.access)
            .filter((k) => p.access[k])
            .map((k) => ui.tools[k as Tool])
            .join(" · ");
      } else html += t.noPeople;
    } else {
      const cs = complaintStats(u, Object.keys(u.opened).length);
      html =
        row(t.resolved, cs.closed + " / " + cs.total + " · " + cs.share + "%") +
        row(t.duration, cs.closed ? duration(cs.average) : "-") +
        row(t.good, cs.satisfaction + "%") +
        "<p>" +
        t.repair +
        "</p>";
      if (!info.issues.size) html += t.none;
      for (const [k, p] of info.issues)
        html +=
          title(t.issues[k] + " · " + p.x + ", " + p.z) +
          btn("go:" + k, t.visit) +
          btn(
            "repair:" + k,
            ui.repair + " " + money(city.mode === r.free ? 0 : b.repair),
          ) +
          btn("fix:" + k, ui.tools[remedy[k]]);
      html +=
        title(t.wish) +
        Object.entries(info.votes)
          .sort((a, b) => b[1] - a[1])
          .map(([k, v]) => row(ui.tools[k as Tool], v + " " + t.votes))
          .join("");
    }
    box.innerHTML = html;
    box.parentElement!.scrollTop = scroll;
    box.onclick = (e) => {
      const action = (e.target as HTMLElement).closest("button")?.dataset
        .action;
      if (!action) return;
      const [op, value] = action.split(":");
      if (op === "build") {
        open("");
        select(value as Tool);
        return;
      }
      if (op === "fix") {
        open("");
        suggest(remedy[value as Issue], info.issues.get(value as Issue)!);
        return;
      }
      if (op === "toggle") {
        send({ toggle: value });
        return;
      }
      if (op === "repair") {
        send({ repair: value });
        return;
      }
      if (op === "go") {
        jump(info.issues.get(value as Issue)!);
        return;
      }
      if (op === "jump") {
        jump(info.people[home]);
        return;
      }
      if (op === "tab") category = +value;
      if (op === "home") {
        home = (home + Number(value) + info.people.length) % info.people.length;
        person = 0;
      }
      if (op === "person") {
        const n = info.people[home].size;
        person = (person + Number(value) + n) % n;
      }
      draw(tab);
    };
  }
  return { update, draw, project };
}
