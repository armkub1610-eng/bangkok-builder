import { tourismText as t } from "../i18n/th";
import { tourism as k } from "../config/balance";
import type { City, stats as statsFn } from "../sim/city";
import { festivals } from "../sim/tourism";
import type { report as reportFn } from "../sim/services";

const money = (n: number) => "฿" + Math.round(n).toLocaleString("th-TH");
const row = (a: string, b: string) => '<div class="row"><span>' + a + "</span><b>" + b + "</b></div>";
export function drawTourism(city: City, info: ReturnType<typeof reportFn>, m: ReturnType<typeof statsFn>) {
  const box = document.getElementById("data");
  if (!box) return;
  const v = m.trip;
  let html = "";
  if (!v.arrivals) html += "<p>" + t.needAttraction + "</p>";
  html +=
    row(t.arrivals, String(v.arrivals)) +
    row(t.served, String(v.served)) +
    (v.arrivals > v.served ? row(t.lost, String(v.arrivals - v.served)) : "") +
    row(t.rooms, String(v.rooms)) +
    row(t.rating, "★ " + v.rating.toFixed(1)) +
    "<p>" + (v.season ? t.season : t.offSeason) + "</p>" +
    row(t.income, money(v.income)) +
    row(t.hotelTax, money(v.hotelTax)) +
    ((city.hotel ?? 0) > k.taxSoft ? "<p>" + t.taxHigh + "</p>" : "") +
    row(t.year, (city.tourists ?? 0).toLocaleString("th-TH")) +
    "<h3>" + t.festivals + "</h3>";
  for (const f of festivals(city, info)) {
    const pct = Math.round(f.readiness * 100);
    html += '<div class="junction"><div class="row"><span>' + t.names[f.key] + "</span><b>" +
      (f.left ? t.left + " " + f.left + " " + t.days : t.today) + "</b></div>" +
      row(t.ready, '<meter min="0" max="100" value="' + pct + '"></meter> ' + pct + "%") +
      "<small>" + money(f.revenue) + "</small></div>";
  }
  box.innerHTML = html;
}
