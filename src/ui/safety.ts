import { safetyText as t, ui } from "../i18n/th";
import { events as e, cityRules as r } from "../config/balance";
import type { City, stats as statsFn } from "../sim/city";
import type { report as reportFn } from "../sim/services";
import { courtCapacity, crimeRate, emptyJustice, overcrowding, prisonCapacity } from "../sim/justice";
import { active, isPrepared } from "../sim/events";

const money = (n: number) => "฿" + Math.round(n).toLocaleString("th-TH");
const row = (a: string, b: string) => '<div class="row"><span>' + a + "</span><b>" + b + "</b></div>";
export function drawSafety(city: City, info: ReturnType<typeof reportFn>, m: ReturnType<typeof statsFn>, send: (d: unknown) => void) {
  const box = document.getElementById("data");
  if (!box || box.contains(document.activeElement)) return;
  const j = city.justice ?? emptyJustice(),
    crowd = overcrowding(city, j);
  let html =
    row(t.crime, crimeRate(city, info).toFixed(1)) +
    row(t.incidents, j.incidents.toFixed(2)) +
    row(t.arrests, j.arrests.toFixed(2)) +
    row(t.response, Math.round(info.coverage.police || 0) + "%") +
    row(t.backlog, String(Math.round(j.backlog))) +
    row(t.courts, String(courtCapacity(city))) +
    row(t.inmates, j.inmates.toFixed(0) + " / " + prisonCapacity(city)) +
    row(t.prison, prisonCapacity(city) || j.inmates ? Math.round(crowd * 100) + "%" : t.none) +
    row(t.probation, j.probation.toFixed(0)) +
    row(t.reoffend, Math.round(j.reoffend * 100) + "%") +
    row(t.feeling, String(Math.round(info.parts[4])));
  if (crowd > 1) html += "<p>⚠ " + t.overCrowded + "</p>";
  if (j.backlog > 10) html += "<p>⚠ " + t.stuck + "</p>";
  html += "<h3>" + t.events + "</h3><p>" + t.prepHelp + "</p>";
  const now = new Set(active(city).map((a) => a.kind));
  for (const kind of Object.keys(e.kinds).filter((x) => !e.kinds[x].good)) {
    const prepared = isPrepared(city, kind);
    html += '<div class="junction"><div class="row"><span>' + t.names[kind] + "</span><b>" +
      (now.has(kind) ? t.active : "") + "</b></div><small>" + t.help[kind] + "</small><br>" +
      '<button data-prep="' + kind + '"' + (prepared ? " disabled" : "") + ">" +
      (prepared ? t.prepared : t.prepare + " · " + (city.mode === r.free ? "฿0" : money(e.kinds[kind].prep))) + "</button></div>";
  }
  html += "<h3>" + t.log + "</h3>" + ((city.eventLog ?? []).slice(-6).reverse().map((l) => row("วันที่ " + l.day, t.names[l.kind])).join("") || "<p>" + t.none + "</p>");
  box.innerHTML = html;
  box.querySelectorAll<HTMLButtonElement>("[data-prep]").forEach((b) => (b.onclick = () => send({ prep: b.dataset.prep })));
}
void ui;
void ({} as ReturnType<typeof statsFn>);
