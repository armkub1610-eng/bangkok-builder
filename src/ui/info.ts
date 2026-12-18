import { governorText as gt } from "../i18n/th";
import { buildingText as bt, civicText, ui } from "../i18n/th";
import { look, inspect, legend, type Look } from "../sim/inspect";
import { report, type Issue } from "../sim/services";
import type { City, Cell } from "../sim/city";

const money = (n: number) => "฿" + Math.round(n).toLocaleString("th-TH");
const row = (a: string, b: string) => '<div class="row"><span>' + a + "</span><b>" + b + "</b></div>";
// Small colour swatch drawn like the building: wall, roof and a height bar.
const swatch: Record<Look, [string, string, number]> = {
  wood: ["#b98a5c", "#e57142", 1],
  town: ["#f2c9c0", "#8d8f94", 2],
  shophouse: ["#ffd23f", "#ffc638", 3],
  flat: ["#b9c9d6", "#34576a", 5],
  shop: ["#b2e3f6", "#157f9c", 1],
  empty: ["#ffeeae", "#ffeeae", 0],
};
export const icon = (k: Look) => {
  const [wall, roof, floors] = swatch[k];
  return (
    '<svg class="icon" viewBox="0 0 28 28" aria-hidden="true"><rect x="5" y="' +
    (24 - Math.max(1, floors) * 3.6) +
    '" width="18" height="' +
    Math.max(1, floors) * 3.6 +
    '" fill="' + wall + '"/><path d="' +
    (k === "wood" ? "M3 12 L14 5 L25 12 Z" : "M3 " + (24 - floors * 3.6) + " h22 v-3 h-22 Z") +
    '" fill="' + roof + '"/></svg>'
  );
};
// Name shown on hover and in the panel for any building tile.
export function nameOf(c: Cell): string | undefined {
  const l = look(c);
  if (l) return bt.names[l];
  return (ui.tools as Record<string, string>)[c.kind];
}
export function infoHtml(city: City, c: Cell): string {
  if(c.kind==="flat"&&c.lot)c=city.cells[c.lot]??c
 const l = look(c);
  if (!l) return "<h3>" + (nameOf(c) ?? c.kind) + "</h3>";
  const i = inspect(city, c, report(city));
  if (!i) return "";
  let html =
    '<div class="row">' + icon(l) + "<h3>" + bt.names[l] + "</h3></div><p>" +
    bt.tierNames[l] + " · " + bt.hints[l] + "</p>";
  if(i.reason){const [why,action]=bt.vacancy[i.reason];return '<h3>'+bt.names.empty+'</h3><b>'+why+'</b><p>'+action+'</p>'}
  if (i.stall) html += "<p><b>" + gt.stall + ":</b> " + gt.needs[i.stall as keyof typeof gt.needs] + "</p>";
  if (i.people) html += row(bt.residents, i.people + " " + bt.person);
  else if (l !== "shop") html += row(bt.residents, bt.none);
  if (i.jobs) html += row(bt.jobs, String(i.jobs));
  if (i.people) html += row(bt.incomeTax, money(i.incomeTax));
  if (i.salesTax) html += row(bt.salesTax, money(i.salesTax));
  if (i.rent) html += row(bt.rent, money(i.rent));
  if (i.mood !== undefined) html += row(bt.happy, "☺ " + i.mood);
  if (i.burdened) html += "<p>⚠ " + bt.burden + "</p>";
  html += "<h3>" + bt.warn + "</h3>";
  if (!i.issues.length) html += "<p>" + bt.fine + "</p>";
  for (const k of i.issues as Issue[])
    html += "<p><b>! " + th_issue(k) + "</b><br>" + bt.fix + ": " + bt.fixes[k] + "</p>";
  return html;
}
const th_issue = (k: Issue) => civicText.issues[k];
export function legendHtml() {
  return (
    "<p>" + bt.legendNote + "</p>" +
    legend
      .map(
        (k) =>
          '<div class="row">' + icon(k) + "<span><b>" + bt.names[k] + "</b><br><small>" +
          bt.hints[k] + "</small></span></div>",
      )
      .join("")
  );
}
