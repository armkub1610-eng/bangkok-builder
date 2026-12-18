import { tradeText as t } from "../i18n/th";
import { trade as cfg } from "../config/balance";
import type { City, stats as statsFn } from "../sim/city";
import { harvest } from "../sim/trade";

const money = (n: number) => "฿" + Math.round(n).toLocaleString("th-TH");
const row = (a: string, b: string) => '<div class="row"><span>' + a + "</span><b>" + b + "</b></div>";
export function drawTrade(city: City, m: ReturnType<typeof statsFn>, send: (d: unknown) => void) {
  const box = document.getElementById("data");
  if (!box) return;
  const x = m.trade;
  let html = "<p>" + t.help + "</p>" + row(t.baht, t[x.rate > 0 ? "strong" : x.rate < 0 ? "weak" : "flat"]);
  if (!x.port) html += "<p>⚠ " + t.noPort + "</p>";
  if (!Object.values(city.cells).some((c) => c.kind === "mill") && Object.values(city.cells).some((c) => c.kind === "farm")) html += "<p>⚠ " + t.noMill + "</p>";
  if (harvest(city.hour)) html += "<p>" + t.harvest + "</p>";
  for (const l of x.ledger)
    html += "<h3>" + t.items[l.item] + "</h3>" + row(t.made, l.made.toFixed(0)) + row(t.need, l.demand.toFixed(0)) +
      row(t.imported, l.imported.toFixed(0) + " · " + money(l.importCost)) + row(t.exported, l.exported.toFixed(0) + " · " + money(l.exportIncome));
  html += "<h3>" + t.balance + "</h3>" + row(t.importCost, money(-x.importCost)) + row(t.exportIncome, money(x.exportIncome)) +
    row(t.balance, money(x.balance)) + row(t.cityIncome, money(x.cityIncome));
  html += "<h3>" + t.ppp + "</h3><p>" + t.pppHelp + "</p>" +
    (city.ppp ? "<p>" + t.pppDone + "</p>" : '<button data-ppp ' + (city.level < 4 ? "disabled" : "") + ">" + t.pppDo + "</button>");
  box.innerHTML = html;
  box.querySelector<HTMLButtonElement>("[data-ppp]")?.addEventListener("click", () => send({ ppp: true }));
}
void cfg;
