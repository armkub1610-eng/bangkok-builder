import { analyticsText as t, ui } from "../i18n/th";
import { progress as p, cityRules as r, time } from "../config/balance";
import type { City, stats as statsFn } from "../sim/city";
import type { report as reportFn } from "../sim/services";
import { calendar, districtReport, levelGoal, labour, growth } from "../sim/progress";
import { balanceIndex } from "../sim/insight";
import { district } from "../sim/land";
import { th } from "../i18n/th";

const row = (a: string, b: string) => '<div class="row"><span>' + a + "</span><b>" + b + "</b></div>";
const money = (n: number) => "฿" + Math.round(n).toLocaleString("th-TH");
function chart(values: number[], color: string) {
  if (values.length < 2) return "";
  const lo = Math.min(...values), hi = Math.max(...values), span = Math.max(1, hi - lo);
  const pts = values.map((v, i) => ((i / (values.length - 1)) * 200).toFixed(1) + "," + (38 - ((v - lo) / span) * 34).toFixed(1)).join(" ");
  return '<svg viewBox="0 0 200 42" class="chart"><polyline fill="none" stroke="' + color + '" stroke-width="2" points="' + pts + '"/></svg>';
}
export function analyticsPanel(setHeat: (layer: string) => void, current: () => string) {
  return function draw(name: "analytics" | "calendar", city: City, info: ReturnType<typeof reportFn>, m: ReturnType<typeof statsFn>) {
    const box = document.getElementById("data");
    if (!box) return;
    let html = "";
    if (name === "calendar") {
      html += "<h3>" + t.calendar + "</h3>" + calendar(city).map((e) => row(t.events[e.key as keyof typeof t.events], t.days + " " + e.left)).join("");
    } else {
      const g = levelGoal(city, info, m);
      html += "<h3>" + t.level + " " + city.level + " · " + p.names[city.level - 1] + "</h3>";
      if (!g) html += "<p>" + t.max + "</p>";
      else
        html += "<p>→ " + g.name + "</p>" + (city.level >= 3
          ? row(t.goalPeople, m.people.toLocaleString("th-TH") + " / " + g.goal.people.toLocaleString("th-TH")) +
            (g.goal.pillars ? row(t.goalPillars + " " + g.goal.pillars, String(g.pillars)) : "") +
            (g.goal.tourists ? row(t.goalTourists, g.tourists.toLocaleString("th-TH") + " / " + g.goal.tourists.toLocaleString("th-TH")) : "") +
            (g.ready ? "<p>" + t.ready + "</p>" : "")
          : "");
      html += "<h3>" + t.heat + "</h3><p>" + t.heatHelp + "</p>" +
        p.layers.map((l) => '<button data-layer="' + l + '"' + (current() === l ? ' class="on"' : "") + ">" + t.layers[l as keyof typeof t.layers] + "</button>").join("");
      const dr = districtReport(city, info, district);
      html += "<h3>" + t.districts + "</h3>" + (dr.length ? dr.map((d) => row(th.areas[d.district % th.areas.length] ?? String(d.district), d.people + " " + ui.people + " · ☺ " + d.mood)).join("") : "<p>-</p>");
      const h = city.history ?? [];
      const work = labour(m.people, m.shops),
        rate = growth(h, m.output, Math.floor(city.hour / time.day));
      html += "<h3>" + t.economy + "</h3>" +
        row(t.unemployment, work.unemployment.toLocaleString("th-TH") + "%") +
        row(t.jobs, work.jobs.toLocaleString("th-TH") + " / " + work.workforce.toLocaleString("th-TH")) +
        (m.retail ? row(t.retailJobs, (m.retail * r.shopJobs).toLocaleString("th-TH")) : "") +
        row(t.output, money(m.output)) +
        row(rate && rate.days < r.days ? t.growthSince + " " + rate.days + " " + t.growthDays : t.growth, rate === undefined ? t.growthWait : (rate.rate > 0 ? "+" : "") + rate.rate.toLocaleString("th-TH") + "%") +
        (h.filter((x) => x.output !== undefined).length > 1 ? chart(h.filter((x) => x.output !== undefined).map((x) => x.output!), "#c9a0ff") : "");
      html += "<h3>" + t.history + "</h3>" + (h.length < 2 ? "<p>" + t.noHistory + "</p>" :
        "<small>" + t.people + "</small>" + chart(h.map((x) => x.people), "#94f5c2") +
        "<small>" + t.mood + "</small>" + chart(h.map((x) => x.mood), "#ffda81") +
        "<small>" + t.balance + "</small>" + chart(h.map((x) => x.index), "#7fb8ff") +
        "<small>฿</small>" + chart(h.map((x) => x.cash), "#ff9a8a"));
      html += "<h3>" + t.polls + "</h3>" + row(t.popularity, (city.popularity ?? balanceIndex(city, info, m).index) + "%") + chart(city.polls ?? [], "#ffda81") +
        "<p>" + t.election + "</p>" + (city.elections ?? []).map((e) => row("วันที่ " + e.day, (e.won ? t.won : t.lost) + " · " + e.popularity + "%")).join("");
    }
    box.innerHTML = html;
    box.querySelectorAll<HTMLButtonElement>("[data-layer]").forEach((b) => (b.onclick = () => { setHeat(b.dataset.layer!); draw(name, city, info, m); }));
  };
}
void r;
void money;
