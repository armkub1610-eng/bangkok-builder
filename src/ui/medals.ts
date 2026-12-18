import { medalText as t } from "../i18n/th";
import { medals as k } from "../config/balance";
import type { City, stats as statsFn } from "../sim/city";

const row = (a: string, b: string) => '<div class="row"><span>' + a + "</span><b>" + b + "</b></div>";
export function drawMedals(city: City) {
  const box = document.getElementById("data");
  if (!box) return;
  const have = new Map((city.medals ?? []).map((m) => [m.key, m.day]));
  let html = "<p>" + t.help + "</p>";
  for (const key of k.order)
    html += row((have.has(key) ? "🏅 " : "◻ ") + t.names[key], have.has(key) ? t.have : t.locked);
  box.innerHTML = html;
}
// The ending: a trophy card shown once when the city reaches the top level. The city plays on.
export function ending(city: City, m: ReturnType<typeof statsFn>) {
  if (city.ended === undefined || localStorage.getItem("bb-ended")) return;
  localStorage.setItem("bb-ended", "1");
  const card = document.createElement("div");
  card.className = "ending";
  card.style.cssText = "position:fixed;inset:0;z-index:50;display:grid;place-items:center;background:rgba(10,10,30,.75);color:#fff;text-align:center;padding:24px";
  card.innerHTML =
    '<div style="max-width:420px"><div style="font-size:72px">' + t.trophy + "</div><h2>" + t.endTitle + "</h2><p>" + t.endBody +
    "</p><h3>" + t.endStats + "</h3>" + row("ประชากร", m.people.toLocaleString("th-TH")) +
    row("ความสุข", String(Math.round(m.mood))) + row(t.title, String((city.medals ?? []).length) + "/" + k.order.length) +
    '<button id="endKeep" style="min-height:44px;margin-top:16px;padding:0 24px">' + t.keep + "</button></div>";
  card.querySelector("#endKeep")!.addEventListener("click", () => card.remove());
  document.body.append(card);
}
