import { analyticsText as t, governorText as gt, ui } from "../i18n/th";
import { scorecard, grant, weakest, kpis, passMark, electionIn } from "../sim/governor";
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
      // Governor scorecard: six results, the weighted total, open letters and the yearly summary.
      const card = scorecard(city, info, m),
        gov = city.governor,
        arrow = (n: number) => (n > 0 ? " ▲" : n < 0 ? " ▼" : ""),
        bar = (v: number) => '<div class="meter"><i style="width:' + v + "%;background:" + (v < p.governor.low ? "#ff7a6b" : v < 50 ? "#ffda81" : "#94f5c2") + '"></i></div>';
      html += "<h3>" + gt.title + "</h3>" + row(gt.approval, card.approval + "%") + bar(card.approval) +
        kpis.map((k) =>
          "<details><summary>" + row(gt.kpi[k] + arrow(card.trend[k]), card.scores[k] + "%") + bar(card.scores[k]) + "</summary><small>" +
          gt.why[k] + " · " + gt.weight + " " + Math.round(p.governor.weights[k] * 100) + "%</small></details>").join("") +
        (card.bonus ? row(gt.bonus, "+" + card.bonus) : "");
      html += "<h3>" + gt.letters + "</h3>" + (card.letters.length
        ? card.letters.map((l) => row("✉ " + gt.kpi[l.kpi], card.scores[l.kpi] + "%") + "<small>" + gt.letterLine.replace("{low}", String(p.governor.low)).replace("{day}", String(l.day)) + "</small>").join("")
        : "<p>" + gt.noLetters + "</p>");
      const pay = grant(m.people, card.approval, labour(m.people, m.shops).unemployment, card.letters.length);
      html += "<h3>" + gt.year + "</h3>" + (gov?.year
        ? row(gt.yearDay, String(gov.year.day)) + row(gt.approval, gov.year.approval + "%" + (gov.prev ? " (" + gt.lastYear + " " + gov.prev.approval + "%)" : "")) +
          row(gt.grant, money(gov.year.grant)) + row(gt.grantRule, (gov.year.pct > 0 ? "+" : "") + gov.year.pct + "%") +
          kpis.map((k) => row(gt.kpi[k], gov.year!.scores[k] + "%" + (gov.prev ? " (" + gt.lastYear + " " + gov.prev.scores[k] + "%)" : ""))).join("")
        : "<p>" + gt.noYear + "</p>") +
        row(gt.nextGrant, money(pay.total) + " (" + (pay.pct > 0 ? "+" : "") + pay.pct + "%)") +
        row(gt.fix, weakest(card.scores).map((k) => gt.kpi[k]).join(" · "));
      html += "<h3>" + t.heat + "</h3><p>" + t.heatHelp + "</p>" +
        p.layers.map((l) => '<button data-layer="' + l + '"' + (current() === l ? ' class="on"' : "") + ">" + t.layers[l as keyof typeof t.layers] + "</button>").join("");
      // Labour against jobs in each district.
      html += "<h3>" + gt.work + "</h3><p>" + gt.workHelp + "</p>" + (card.work.length
        ? card.work.map((x) => {
            const top = Math.max(x.workforce, x.jobs, 1);
            return row(th.areas[x.district] ?? String(x.district), gt.workState[x.state]) +
              '<div class="meter pair"><i style="width:' + (100 * x.workforce) / top + '%;background:#8fd0ff"></i><i style="width:' + (100 * x.jobs) / top + "%;background:" + (x.state === "short" ? "#ff7a6b" : x.state === "idle" ? "#ffda81" : "#94f5c2") + '"></i></div><small>' +
              gt.workLine.replace("{w}", x.workforce.toLocaleString("th-TH")).replace("{j}", x.jobs.toLocaleString("th-TH")) + "</small>";
          }).join("")
        : "<p>" + gt.noWork + "</p>");
      if (city.mode !== r.free)
        html += "<p>" + gt.electionRule.replace("{need}", String(passMark(city.mode))) + "</p>" +
          row(gt.nextElection, electionIn(Math.floor(city.hour / time.day)) + " " + gt.days);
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
    // Keep opened explanations open when the panel refreshes.
    const open = [...box.querySelectorAll("details")].map((d) => d.open);
    box.innerHTML = html;
    box.querySelectorAll("details").forEach((d, i) => (d.open = !!open[i]));
    box.querySelectorAll<HTMLButtonElement>("[data-layer]").forEach((b) => (b.onclick = () => { setHeat(b.dataset.layer!); draw(name, city, info, m); }));
  };
}
void r;
void money;
