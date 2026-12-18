import { insightText as t, ui } from "../i18n/th";
import { insight as k, cityRules as r } from "../config/balance";
import type { City, Tool } from "../sim/city";
import type { report as reportFn } from "../sim/services";
import type { Resident } from "../sim/services";
import { advice, balanceIndex, top } from "../sim/insight";
import type { stats } from "../sim/city";

const money = (n: number) => "฿" + n.toLocaleString("th-TH");
const row = (a: string, b: string) => '<div class="row"><span>' + a + "</span><b>" + b + "</b></div>";
export function insightPanel(suggest: (tool: Tool, at: Resident | undefined) => void) {
  let list: ReturnType<typeof advice> = [];
  return function draw(city: City, info: ReturnType<typeof reportFn>, m: ReturnType<typeof stats>) {
    const box = document.getElementById("data");
    if (!box) return;
    const bal = balanceIndex(city, info, m);
    list = advice(city, info, m);
    const best = top(list);
    let html =
      row(t.index, '<meter min="0" max="100" value="' + bal.index + '"></meter> ' + bal.index) +
      Object.entries(bal.parts).map(([p, v]) => row(t.parts[p as keyof typeof t.parts], String(Math.round(v)))).join("") +
      "<p>" + t.livable + "</p>" + row(t.streak, (city.livable ?? 0) + " / " + k.streak) +
      "<h3>" + t.top + "</h3><p>" + t.topHelp + "</p>";
    if (!best.length) html += "<p>" + t.none + "</p>";
    best.forEach((a, i) => {
      html += '<div class="junction"><b>' + t.names[a.advisor as keyof typeof t.names] + "</b><p>" +
        t.say[a.key as keyof typeof t.say] + " · " + a.people + " " + ui.people + "</p>" +
        a.tools.map((tool) => '<button data-do="' + i + ":" + tool + '">' + ui.tools[tool] + " · " +
          (city.mode === r.free ? "0" : money(r.prices[tool])) + "</button>").join("") + "</div>";
    });
    html += "<h3>" + t.advisors + "</h3>" + k.advisors.map((n) =>
      row(t.names[n as keyof typeof t.names], list.filter((a) => a.advisor === n).length + " " + t.items)).join("");
    html += "<h3>" + t.news + "</h3>";
    const news = (city.news ?? []).slice(-9).reverse();
    html += news.length ? news.map((n) => '<p><small>' + k.papers[n.paper] + " · วันที่ " + n.day + "</small><br>" + n.text + "</p>").join("") : "<p>" + t.noNews + "</p>";
    box.innerHTML = html;
    box.querySelectorAll<HTMLButtonElement>("[data-do]").forEach((b) => (b.onclick = () => {
      const [i, tool] = b.dataset.do!.split(":");
      suggest(tool as Tool, best[+i].at);
    }));
  };
}
