import { trafficText as t } from "../i18n/th";
import { traffic as k, time, cityRules as r } from "../config/balance";
import type { City, Tool } from "../sim/city";
import { plan, summary, colorOf } from "../sim/traffic";

const row = (label: string, value: string) =>
  '<div class="row"><span>' + label + "</span><b>" + value + "</b></div>";
const meter = (n: number) =>
  '<meter min="0" max="100" value="' + Math.round(n) + '"></meter> ' + Math.round(n) + "%";
const money = (n: number) => "฿" + n.toLocaleString("th-TH");
const pad = (n: number) => String(Math.floor(n)).padStart(2, "0");

// Traffic panel: live load, commute time, mode shares and the worst junctions with
// signal controls. Redraws only while no control inside it has focus.
export function trafficPanel(
  send: (data: unknown) => void,
  select: (tool: Tool) => void,
  focus: (x: number, z: number) => void,
  close: () => void,
) {
  return function draw(city: City, hour: number, storm: boolean) {
    const box = document.getElementById("data");
    if (!box || box.contains(document.activeElement)) return;
    const p = plan(city),
      s = summary(city, p, hour, storm),
      h = hour % time.day;
    const status = s.rush ? t.rush : s.factor > 0.5 ? t.busy : t.calm;
    let html =
      row(
        t.now,
        pad(h) + ":" + pad((h % 1) * time.minutes) + " · " + status,
      ) +
      row(t.load, meter(s.factor * 100)) +
      row(
        t.commute,
        s.minutes.toFixed(1) + " " + t.minute + " (" + t.free + " " + s.free.toFixed(1) + ")",
      ) +
      row(t.red, String(s.red) + " " + t.tiles) +
      row(t.accidents, s.accidents.toFixed(1)) +
      (storm ? "<p>" + t.rain + "</p>" : "") +
      '<label class="row"><span>' +
        t.fare +
        '</span><input type="number" id="fare" min="' +
        k.fare.min +
        '" max="' +
        k.fare.max +
        '" value="' +
        (city.fare ?? k.fare.start) +
        '"></label>' +
      "<h3>" + t.policies + "</h3>" +
      (["busLane", "flex", "noParking", "truckBan"] as const)
        .map(
          (p) =>
            '<label class="row"><span>' +
            t[p] +
            (k.policies[p].cost ? " (" + t.perDay + " " + money(k.policies[p].cost) + ")" : "") +
            '</span><input type="checkbox" data-policy="' +
            p +
            '"' +
            (city.policies?.includes(p) ? " checked" : "") +
            "></label>",
        )
        .join("") +
      "<h3>" + t.modes + "</h3>" +
      (["car", "bus", "win", "boat"] as const)
        .map((m) => row(t[m], meter(s.shares[m] * 100)))
        .join("") +
      (s.shares.bus + s.shares.win < 0.01 ? "<p>" + t.needs + "</p>" : "") +
      "<p>" + t.legend + "</p>" +
      "<h3>" + t.worst + "</h3>";
    const list = s.junctions.slice(0, 6);
    if (!list.length) html += "<p>" + t.none + "</p>";
    list.forEach((j, i) => {
      html +=
        '<div class="junction"><div class="row"><span><i class="dot" style="background:' +
        colorOf(j.ratio) +
        '"></i> ' +
        t.junction +
        " " +
        (i + 1) +
        " · " +
        Math.round(j.ratio * 100) +
        '%</span><button data-go="' +
        j.x +
        "," +
        j.z +
        '">' +
        t.go +
        "</button></div>";
      if (!j.signal)
        html +=
          "<p>" +
          t.nolight +
          '</p><button data-light="' +
          j.x +
          "," +
          j.z +
          '">' +
          t.signal +
          " · " +
          money(r.prices.signal) +
          "</button>";
      else {
        const c = city.cells[j.x + "," + j.z],
          auto = c.green === undefined;
        html +=
          '<label class="row"><span>' +
          t.green +
          '</span><input type="number" min="' +
          k.greenMin +
          '" max="' +
          k.greenMax +
          '" value="' +
          (auto ? j.green : c.green) +
          '" data-green="' +
          j.x +
          "," +
          j.z +
          '"' +
          (auto ? " disabled" : "") +
          '></label><label class="row"><span>' +
          t.auto +
          '</span><input type="checkbox" data-auto="' +
          j.x +
          "," +
          j.z +
          '"' +
          (auto ? " checked" : "") +
          '></label><label class="row"><span>' +
          t.officer +
          " (" +
          t.officerCost +
          " " +
          money(k.dutyDaily) +
          ')</span><input type="checkbox" data-duty="' +
          j.x +
          "," +
          j.z +
          '"' +
          (c.duty ? " checked" : "") +
          "></label>";
      }
      html += "</div>";
    });
    box.innerHTML = html;
    box.querySelectorAll<HTMLInputElement>("[data-policy]").forEach(
      (e) => (e.onchange = () => send({ policy: [e.dataset.policy, e.checked] })),
    );
    const fare = box.querySelector<HTMLInputElement>("#fare");
    if (fare) fare.onchange = () => send({ fare: +fare.value });
    const at = (v: string) => v.split(",").map(Number) as [number, number];
    box.querySelectorAll<HTMLElement>("[data-go]").forEach(
      (e) =>
        (e.onclick = () => {
          const [x, z] = at(e.dataset.go!);
          close();
          focus(x + 0.5, z + 0.5);
        }),
    );
    box.querySelectorAll<HTMLElement>("[data-light]").forEach(
      (e) =>
        (e.onclick = () => {
          const [x, z] = at(e.dataset.light!);
          close();
          focus(x + 0.5, z + 0.5);
          select("signal");
        }),
    );
    box.querySelectorAll<HTMLInputElement>("[data-green]").forEach(
      (e) =>
        (e.onchange = () => {
          const [x, z] = at(e.dataset.green!);
          send({ junction: [x, z, { green: +e.value }] });
        }),
    );
    box.querySelectorAll<HTMLInputElement>("[data-auto]").forEach(
      (e) =>
        (e.onchange = () => {
          const [x, z] = at(e.dataset.auto!);
          send({ junction: [x, z, { green: e.checked ? null : k.greenAuto }] });
        }),
    );
    box.querySelectorAll<HTMLInputElement>("[data-duty]").forEach(
      (e) =>
        (e.onchange = () => {
          const [x, z] = at(e.dataset.duty!);
          send({ junction: [x, z, { duty: e.checked }] });
        }),
    );
  };
}
