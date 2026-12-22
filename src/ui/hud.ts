import { thumb } from "../render/thumbs";
import { transit } from "../render/transit";
import { civicPanel } from "./civic";
import { civicText as ct, trafficText as tt } from "../i18n/th";
import { trafficPanel } from "./traffic";
import { territory } from "../render/territory";
import { isOpen } from "../sim/territory";
import { scorecard, kpis, passMark, electionIn, lastYear, retryFine } from "../sim/governor";
import { governorText as gt } from "../i18n/th";
import { financePanel } from "./finance";
import { insightPanel } from "./insight";
import { analyticsPanel } from "./analytics";
import { drawTourism } from "./tourism";
import { drawSafety } from "./safety";
import { drawTrade } from "./trade";
import { drawMedals, ending } from "./medals";
import { tradeText as td, medalText as md } from "../i18n/th";
import { safetyText as sf } from "../i18n/th";
import { tourismText as tr } from "../i18n/th";
import { heatView } from "../render/heat";
import { heat as heatData } from "../sim/progress";
import { analyticsText as at } from "../i18n/th";
import { progress as progressTable } from "../config/balance";
const progressNames = progressTable.names;
import { insightText as it } from "../i18n/th";
import { infoHtml, legendHtml, nameOf } from "./info";
import { categories, levelOf, locked } from "./menu";
import { menuText as mt } from "../i18n/th";
import { frontage, type Resident } from "../sim/services";
import { buildingText as bt } from "../i18n/th";
import { financeText as ft } from "../i18n/th";
import { trafficView } from "../render/traffic";
import { plan as trafficPlan } from "../sim/traffic";
import { overlay, report, state as civicOf } from "../sim/services";
import {cityAudio} from '../render/audio'
import {weather} from "../render/weather";
import {installButton} from "./install"
import * as T from "three";
import { th, ui as t } from "../i18n/th";
import { cityRules as r, time, traffic, view } from "../config/balance";
import {
  create,
  key,
  date,
  quote,
  valid,
  stage,
  stats,
  type City,
  type Tool,
  type Point,
  type Plan,
} from "../sim/city";
import { buildings } from "../render/buildings";
import "./style.css";
const el = <E extends HTMLElement = HTMLElement>(id: string) =>
  document.getElementById(id) as E;
const button = (id: string, text: string) =>
  '<button id="' + id + '">' + text + "</button>";
const money = (n: number) => "฿" + n.toLocaleString("th-TH");
const options = (labels: string[]) =>
  labels.map((s, i) => '<option value="' + i + '">' + s + "</option>").join("");
const root = document.querySelector("main")!;
export function launch(start: (s: City) => void) {
  try {
    const saved = JSON.parse(localStorage.getItem(r.saveKey) || "null");
    if (valid(saved)) {
      start(saved);
      return;
    }
  } catch {}
  root.innerHTML =
    '<div class="welcome"><article><small>◈ ' +
    th.title +
    "</small><h1>" +
    t.opening +
    '</h1><select id="site">' +
    options(t.starts) +
    '</select><select id="mode">' +
    options(t.modes) +
    '</select><select id="area">' +
    options(t.areaModes) +
    '</select><label><input type="checkbox" id="guide" checked> ' +
    t.guide +
    "</label>" +
    button("begin", t.start) +
    "</article></div>";
  el<HTMLSelectElement>("mode").value = "1";
  el("begin").onclick = () =>
    start(
      create(
        +el<HTMLSelectElement>("site").value,
        +el<HTMLSelectElement>("mode").value,
        el<HTMLInputElement>("guide").checked,
        el<HTMLSelectElement>("area").value === "0",
      ),
    );
}
function readPreference(k:string){try{return localStorage.getItem('bb-'+k)}catch{return null}}
 function storePreference(k:string,v:number){try{localStorage.setItem('bb-'+k,String(v))}catch{}}
 export function hud(
  worker: Worker,
  reset: (island: boolean) => void,
  resize: (q: number) => void,
  scene: T.Scene,
  camera: T.PerspectiveCamera,
  canvas: HTMLCanvasElement,
  initial: City,
  focus: (x: number, z: number) => void,photo:(on:boolean)=>void,
  turn: () => void,
  hold: (on: boolean) => void,
) {
  // Phones and tablets: tap to choose, tap again to adjust, then confirm.
  const coarse = () => matchMedia("(pointer: coarse)").matches,
    buzz = (ms: number) => { try { navigator.vibrate?.(ms); } catch {} };
  const audio=cityAudio();const atmosphere=weather(scene),shade=territory(scene);const models = buildings(scene),
    flow = trafficView(scene),
    rails = transit(scene),
    heatMap = heatView(scene),
    tools: Tool[] = [
      "demolish",
      "soi",
      "road",
      "home",
      "shop",
      "water",
      "police",
      "clinic",
      "signal",
      "win",
      "busstop",
      "pier",
    ];
  let city = initial,
    metrics = stats(city),
    speed = time.normal,
    last = speed,
    battery = readPreference('battery')==='1',
 quality=Number(readPreference('quality')??1),
    tool: Tool | undefined,
    plan: Plan | undefined,
    anchor: Point | undefined,
    menu = "",
    target = 0,
    toast = 0;
  const send = (d: unknown) => worker.postMessage(d);
  const cash = () => (city.mode === r.free ? t.unlimited : money(city.cash));
  root.innerHTML = `<header><b>◈ ${th.areas[r.starts[city.start][2]]}</b><span id="clock"></span><nav>${time.speeds.map((n) => button("speed" + n, n ? n + "×" : th.pause)).join("")}${button("speedCycle", "")}</nav>${button("cash", cash())}${button("pop", "")}${button("menu", "☰ <span>" + t.menu + "</span>")}</header>
 <aside><small id="step"></small><div id="goal"></div>${button("suggest", t.suggest)}${button("skip", t.skip)}</aside>
 <button hidden id="term"></button><div hidden id="verdict"></div>
 <section hidden id="panel"></section><section hidden id="drawer"></section><div id="toast" hidden></div><div id="tip" hidden></div>
 <div id="quote" hidden><img id="quoteThumb" alt="" hidden><div id="quoteText"><span id="price"></span><small id="hint"></small></div>${button("ok", "✓ " + t.confirm)}${button("fast", t.fast)}${button("cancel", t.cancel)}</div>
 <footer>${button("demolish", "<i>🧹</i> " + t.tools.demolish)}${button("undo", "↶ <span>" + t.undo + "</span>")}${button("center", "⌖")}${button("turn", "⟳")}${button("buildMenu", "<i>🏗</i> " + mt.title)}${button("infoMenu", "📊 <span>" + mt.info + "</span>")}${button("roadQuick", "<i>🛣</i> " + th.roadQuick)}${button("home", "<i>🏠</i> " + t.tools.home)}${button("shop", "<i>🏪</i> " + t.tools.shop)}</footer>
 <section hidden id="infoDrawer"><div class="row"><h3>${mt.info}</h3>${button("infoClose", "×")}</div><div class="grid">${["services", "reports", "citizens", "traffic", "finance", "advisors", "analytics", "calendar", "tourism", "safety", "trade", "medals", "legend"].map((k) => button(k, { services: ct.services, reports: ct.reports, citizens: ct.citizens, traffic: tt.title, finance: ft.title, advisors: it.title, analytics: at.title, calendar: at.calendar, tourism: tr.title, safety: sf.title, trade: td.title, medals: md.title, legend: bt.legend }[k]!)).join("")}</div></section>
 <div hidden id="spare">${tools
   .filter((k) => !["demolish", "home", "shop"].includes(k))
   .map((k) => button(k, t.tools[k]))
   .join("")}</div>`;
  // Bottom build drawer: one category at a time; levels lock items, nothing else does.
  let drawer = "",
    lastCategory = categories[0].id;
  const infoBox = el("infoDrawer");
  function closeInfo() {
    infoBox.hidden = true;
  }
  el("infoMenu").onclick = () => {
    panel("");
    drawer = "";
    el("drawer").hidden = true;
    infoBox.hidden = !infoBox.hidden;
  };
  el("infoClose").onclick = closeInfo;
  infoBox.addEventListener("click", (e) => {
    if ((e.target as HTMLElement).closest(".grid button")) closeInfo();
  });
  function showDrawer(id: string) {
    drawer = id;
    if (id) lastCategory = id;
    closeInfo();
    const box = el("drawer"),
      cat = categories.find((c) => c.id === drawer);
    box.hidden = !cat;
    if (!cat) return;
    box.innerHTML =
      '<div class="row"><div class="tabs">' +
      categories
        .map(
          (c) =>
            '<button data-cat="' + c.id + '"' + (c.id === drawer ? ' class="on"' : "") + "><i>" + th.menuIcon[c.id] + '</i><span class="long">' +
            mt[c.id as keyof typeof mt] + '</span><span class="short">' + th.menuShort[c.id] + "</span></button>",
        )
        .join("") +
      "</div>" + button("drawerClose", "×") + '</div><div class="grid">' +
      cat.tools
        .map((k) => {
          const lock = locked(k, city.level);
          return (
            '<button data-tool="' + k + '"' + (lock ? " disabled" : "") + ">" +
            '<img class="thumb" data-thumb="' + k + '" alt="" hidden>' +
            t.tools[k] + "<small>" +
            (lock
              ? mt.lock + " " + mt.level + " " + levelOf(k)
              : city.mode === r.free ? "" : money(r.prices[k])) +
            "</small></button>"
          );
        })
        .join("") + "</div>";
    el("drawerClose").onclick = () => showDrawer("");
    // Pictures of each building, drawn after the menu is on screen so opening it stays instant.
    requestAnimationFrame(() =>
      box.querySelectorAll<HTMLImageElement>("[data-thumb]").forEach((img) => {
        const url = thumb(img.dataset.thumb as Tool);
        if (url) {
          img.src = url;
          img.hidden = false;
        }
      }),
    );
    box.querySelectorAll<HTMLButtonElement>("[data-cat]").forEach(
      (b) => (b.onclick = () => showDrawer(b.dataset.cat!)),
    );
    box.querySelectorAll<HTMLButtonElement>("[data-tool]").forEach(
      (b) =>
        (b.onclick = () => {
          const k = b.dataset.tool as Tool;
          panel("");
          showDrawer("");
          select(k);
        }),
    );
  }
  el("buildMenu").onclick = () => {
    panel("");
    showDrawer(drawer ? "" : lastCategory);
  };
  // From a complaint: open the matching tool with the best nearby spot already chosen.
  function suggestAt(k: Tool, p: Resident) {
    const home = city.cells[key(p.x, p.z)];
    let spot: Point | undefined;
    if (overlay(k)) {
      const f = home && frontage(city, home)[0];
      if (f) spot = [f.x, f.z];
    } else {
      let best = Infinity;
      for (let dx = -9; dx <= 9; dx++)
        for (let dz = -9; dz <= 9; dz++) {
          const d = Math.hypot(dx, dz),
            at: Point = [p.x + dx, p.z + dz];
          if (d < best && !quote(city, { tool: k, a: at, b: at }).error) {
            best = d;
            spot = at;
          }
        }
    }
    select(k);
    if (!spot) return;
    plan = { tool: k, a: spot, b: spot };
    preview();
    focus(spot[0] + 0.5, spot[1] + 0.5);
  }
  const civic = civicPanel(send, select, panel, focus, suggestAt);
  let layer = "";
  const refreshHeat = () => heatMap.set(layer ? heatData(city, report(city), layer) : undefined);
  const drawAnalytics = analyticsPanel(
    (l) => {
      layer = layer === l ? "" : l;
      refreshHeat();
    },
    () => layer,
  );
  const drawAdvisors = insightPanel((k, at) => {
    panel("");
    if (at) suggestAt(k, at);
    else select(k);
  });
  civic.update(city, report(city));
  for (const k of ["services", "reports", "citizens", "traffic", "finance", "legend", "advisors", "analytics", "calendar", "tourism", "safety", "trade", "medals"])
    el(k).onclick = () => {
      select();
      panel(menu === k ? "" : k);
    };
  function notify(msg: string) {
    const box = el("toast");
    box.textContent = msg;
    box.hidden = false;
    clearTimeout(toast);
    toast = window.setTimeout(() => (box.hidden = true), 3600);
  }
  function preview() {
    const bar = el("quote");
    bar.hidden = !tool;
    tools.forEach((k) => el(k).classList.toggle("on", k === tool));
    el("roadQuick").classList.toggle("on", tool === "road");
    const q = plan && quote(city, plan);
    const removing = tool === "demolish";
    models.mark(q?.positions || [], !!q?.error, removing);
    const finger = coarse(),
      multi = !!tool && (overlay(tool) || [...traffic.roads, "home", "shop", "demolish"].includes(tool)),
      one = !!plan && plan.a.toString() === plan.b.toString();
    models.pin(finger && anchor && tool !== "water" ? anchor : undefined);
    // The first tap of a road often lands on an existing road: ask for the end, not an error.
    const starting = finger && multi && one && !removing && !!q && !!q.error;
    el("hint").textContent = starting ? th.tapEnd : !finger || !tool || tool === "water" || q?.error
      ? ""
      : !plan ? (multi ? th.tapStart : th.tapSpot) : multi ? (one ? th.tapMore : th.tapAdjust) : th.tapMove;
    el("cancel").textContent = finger && !plan && tool !== "water" ? th.done : t.cancel;
    const picture = el<HTMLImageElement>("quoteThumb");
    if (picture.dataset.tool !== (tool || "")) {
      picture.dataset.tool = tool || "";
      const url = tool && tool !== "demolish" ? thumb(tool) : "";
      picture.hidden = !url;
      if (url) picture.src = url;
    }
    bar.classList.toggle("removing", removing);
    el("ok").textContent = removing ? t.demolishConfirm : "✓ " + t.confirm;
    el("ok").hidden = !q || !!q.error || q.cost > city.cash;
    el("fast").hidden = !q || !!q.error || q.cost <= city.cash || !!target;
    if (removing) {
      el("price").textContent = !q
        ? t.removeHint
        : q.error
          ? t.notice[q.error as keyof typeof t.notice]
          : "label" in q
            ? [
                q.label === "area" ? t.removeArea : t.tools[q.label as Tool],
                q.positions.length + " " + t.tiles,
                traffic.roads.includes(q.label) ? t.removeRoad : "",
                q.displaced ? q.displaced + " " + t.moveOut : "",
                t.removeFree,
              ]
                .filter(Boolean)
                .join(" · ")
            : "";
      return;
    }
    el("price").textContent = tool
      ? t.tools[tool] +
        ((q && !starting) || !finger ? " · " : "") +
        (q
          ? q.error
            ? starting ? "" : t.notice[q.error as keyof typeof t.notice]
            : (target ? t.forward + " " : "") +
              (q.positions.length
                ? q.positions.length + " " + t.tiles + " · "
                : "") +
              money(q.cost)
          : overlay(tool) ||
              [...traffic.roads, "home", "shop"].includes(tool)
            ? (finger ? "" : t.plan)
            : finger ? "" : t.single)
      : "";
  }
  function select(k?: Tool) {
    if (target) send(time.normal);
    tool = k;
    anchor = undefined;
    hold(!!k && k !== "water" && (overlay(k) || [...traffic.roads, "home", "shop", "demolish"].includes(k)));
    plan = k === "water" ? { tool: k, a: [0, 0], b: [0, 0] } : undefined;
    preview();
  }
  tools.forEach((k) => {
    el(k).onclick = () => {
      panel("");
      showDrawer("");
      closeInfo();
      select(tool === k ? undefined : k);
    };
    el(k).title =
      k === "demolish" ? t.removeHint + " (B / Delete)" : money(r.prices[k]);
  });
  el("cancel").onclick = () => {
    if (target) send(time.normal);
    // On a phone the first press drops the current choice, the second leaves the tool.
    select(coarse() && plan && tool !== "water" ? tool : undefined);
  };
  el("ok").onclick = () => {
    const stay = coarse() && plan && tool !== "water" ? tool : undefined;
    if (plan) send({ plan });
    buzz(view.haptic.build);
    // Phones keep the tool in hand so the next tap builds again.
    select(stay);
  };
  el("turn").title = th.turn;
  el("turn").setAttribute("aria-label", th.turn);
  el("turn").onclick = turn;
  el("fast").onclick = () => {
    if (plan) send({ fast: quote(city, plan).cost });
  };
  el("undo").onclick = () => {
    select();
    send({ undo: true });
  };
  el("skip").onclick = () => send({ skip: true });
  el("center").title = t.center;
  el("center").onclick = () => reset(false);
  el("suggest").onclick = () => {
    const n = stage(city, metrics),
      [x, z] = r.starts[city.start];
    if (n === 4) {
      panel("fix");
      return;
    }
    const shops = Object.values(city.cells).some((c) => c.kind === "shop");
    const k: Tool =
      n === 0
        ? "soi"
        : n === 1
          ? !metrics.homes
            ? "home"
            : !shops
              ? "shop"
              : "water"
          : n === 2
            ? !metrics.police
              ? "police"
              : "clinic"
            : "signal";
    const offsets: Record<string, [number, number, number, number]> = {
      soi: [0, 0, 0, -4],
      road: [0, 0, 0, -4],
      home: [-6, -1, -1, -1],
      shop: [1, -1, r.starterShops, -1],
      police: [-2, 1, -2, 1],
      clinic: [2, 1, 2, 1],
      water: [0, 0, 0, 0],
      signal: [0, 0, 0, 0],
    };
    const [a, b, c, d] = offsets[k];
    reset(false);
    select(k);
    plan = { tool: k, a: [x + a, z + b], b: [x + c, z + d] };
    preview();
  };
  const ray = new T.Raycaster(),
    plane = new T.Plane(new T.Vector3(0, 1, 0), 0);
  function hit(e: PointerEvent): Point | undefined {
    ray.setFromCamera(
      new T.Vector2(
        (e.clientX / innerWidth) * 2 - 1,
        1 - (e.clientY / innerHeight) * 2,
      ),
      camera,
    );
    if (tool === "demolish") {
      const tile = models.pick(ray);
      if (tile) return tile;
    }
    const p = ray.ray.intersectPlane(plane, new T.Vector3());
    if (p && Math.max(Math.abs(p.x), Math.abs(p.z)) < 120)
      return [Math.floor(p.x), Math.floor(p.z)];
  }
  let down: Point | undefined, drag: Point | undefined;
  // Finger drawing: the tile under the finger when it landed, and whether a stroke has begun.
  let from: Point | undefined, stroke = false, queued = false;
  const strip = () => !!tool && (overlay(tool) || [...traffic.roads, "home", "shop", "demolish"].includes(tool));
  function pick(e: PointerEvent, end = false) {
    const p = hit(e);
    if (!p || !tool || tool === "water") return;
    const multi =
      overlay(tool) || [...traffic.roads, "home", "shop", "demolish"].includes(tool);
    plan = { tool, a: multi ? anchor || drag || p : p, b: p };
    // A finger keeps the start point: every later tap moves the end until confirm or cancel.
    if (end && e.pointerType !== "mouse") {
      anchor = multi ? anchor || p : undefined;
      buzz(view.haptic.tap);
    } else if (end)
      anchor =
        multi && !anchor && (!drag || drag.toString() === p.toString())
          ? p
          : undefined;
    preview();
  }
  canvas.addEventListener(
    "pointerdown",
    (e) => {
      if (root.hidden || !e.isPrimary) {
        down = undefined;
        return;
      }
      if (!tool || tool === "water" || e.button !== 0) return;
      down = [e.clientX, e.clientY];
      stroke = false;
      from = e.pointerType !== "mouse" && strip() ? hit(e) : undefined;
      if (e.pointerType === "mouse") {
        e.stopImmediatePropagation();
        canvas.setPointerCapture(e.pointerId);
        drag = hit(e);
        pick(e);
      }
    },
    true,
  );
  canvas.addEventListener(
    "pointermove",
    (e) => {
      if (!down) return;
      if (e.pointerType === "mouse" && drag) pick(e);
      else if (stroke || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 7) {
        if (!from || !tool || !e.isPrimary) {
          down = undefined;
          return;
        }
        // Drag with one finger: the stroke starts at the pin, or where the finger landed.
        if (!stroke) {
          stroke = true;
          // A drag from the end point adjusts it; a drag from anywhere else starts a new stroke.
          anchor = plan && anchor && from.toString() === plan.b.toString() ? anchor : from;
          buzz(view.haptic.tap);
        }
        const p = hit(e);
        if (!p || !anchor || (plan && plan.b.toString() === p.toString())) return;
        plan = { tool, a: anchor, b: p };
        if (queued) return;
        queued = true;
        requestAnimationFrame(() => {
          queued = false;
          preview();
        });
      }
    },
    true,
  );
  canvas.addEventListener(
    "pointerup",
    (e) => {
      if (down && e.isPrimary) pick(e, true);
      down = drag = from = undefined;
      stroke = false;
    },
    true,
  );
  canvas.addEventListener("pointercancel", () => {
    down = drag = from = undefined;
    stroke = false;
  });
  const row = (a: string, b: string) =>
    '<div class="row"><span>' + a + "</span><b>" + b + "</b></div>";
  const drawTraffic = trafficPanel(send, select, focus, () => panel("")),
    drawFinance = financePanel(send, select, focus, () => panel(""));
  // Tap a building (no tool selected) for its info panel; hover with a mouse for its name.
  let selected: Point | undefined, tapAt: [number, number] | undefined, tipBusy = false;
  const tip = el("tip");
  const rayAt = (e: PointerEvent) =>
    ray.setFromCamera(
      new T.Vector2((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2),
      camera,
    );
  function showBuilding() {
    const c = selected && city.cells[key(selected[0], selected[1])];
    if (!c) return;
    el("data").innerHTML = infoHtml(city, c);
  }
  canvas.addEventListener("pointerdown", (e) => {
    tapAt = !root.hidden && e.isPrimary && e.button === 0 && !tool ? [e.clientX, e.clientY] : undefined;
  });
  canvas.addEventListener("pointerup", (e) => {
    if (!tapAt || Math.hypot(e.clientX - tapAt[0], e.clientY - tapAt[1]) > 7) return;
    tapAt = undefined;
    if (tool) return;
    // A tap on the map closes an open menu sheet first.
    if (e.pointerType !== "mouse" && (drawer || !infoBox.hidden)) {
      showDrawer("");
      closeInfo();
      return;
    }
    rayAt(e);
    const tile = models.pick(ray),
      c = tile && city.cells[key(tile[0], tile[1])];
    if (!c || !nameOf(c)) {
      if (menu === "building" || (menu && e.pointerType !== "mouse")) panel("");
      return;
    }
    selected = tile;
    panel("building");
    showBuilding();
  });
  canvas.addEventListener("pointermove", (e) => {
    if (root.hidden || e.pointerType !== "mouse" || e.buttons || tipBusy) return;
    tipBusy = true;
    requestAnimationFrame(() => {
      tipBusy = false;
      rayAt(e);
      const tile = tool ? undefined : models.pick(ray),
        c = tile && city.cells[key(tile[0], tile[1])],
        name = c && nameOf(c);
      tip.hidden = !name;
      if (name) {
        tip.textContent = name;
        tip.style.left = Math.min(innerWidth - 180, e.clientX + 14) + "px";
        tip.style.top = e.clientY + 16 + "px";
      }
    });
  });
  canvas.addEventListener("pointerleave", () => (tip.hidden = true));
  function details() {
    civic.draw(menu);
    if (menu === "advisors" && !el("data").contains(document.activeElement)) drawAdvisors(city, report(city), metrics);
    if (menu === "analytics" || menu === "calendar") drawAnalytics(menu, city, report(city), metrics);
    if (menu === "tourism") drawTourism(city, report(city), metrics, send);
    if (menu === "safety") drawSafety(city, report(city), metrics, send);
    if (menu === "trade") drawTrade(city, metrics, send);
    if (menu === "medals") drawMedals(city);
    ending(city, metrics);
    if (layer) refreshHeat();
    if (menu === "legend") el("data").innerHTML = legendHtml();
    if (menu === "building") showBuilding();
    if (menu === "traffic")
      drawTraffic(city, vhour, !!civicOf(city).storm);
    if (menu === "finance") drawFinance(city, metrics);
    const m = metrics;
    if (menu === "cash")
      el("data").innerHTML = [
        [t.money, cash()],
        [t.income, money(m.income)],
        [t.sales, money(m.business)],
        [tt.fares, money(m.fares)],
        [ft.assets, money(m.rent)],
        [tr.title, money(m.tourism)],
        [td.title, money(m.trade.cityIncome)],
        [ft.assets + " (รถไฟฟ้า)", money(m.railFare)],
        [t.cost, money(-m.upkeep)],
        [ft.interest, money(-m.interest)],
        [t.net, money(m.net)],
        [t.debt, money(city.debt)],
        [t.land, money(m.land)],
        [t.last, money(city.lastLand)],
      ]
        .map(([k, v]) => row(k, v))
        .join("");
    if (menu === "pop")
      el("data").innerHTML =
        t.zones
          .map((z, i) =>
            row(
              z,
              '<meter max="100" value="' +
                m.demand[i] +
                '"></meter> ' +
                m.demand[i] +
                "%",
            ),
          )
          .join("") +
        "<p>" +
        t.needs +
        "</p>" +
        t.tiers
          .map((name, i) => row(name, String([m.wood, m.town, m.mixed][i])))
          .join("") +
        "<p>" +
        t.info +
        "</p>" +
        t.details;
  }
  function panel(name: string) {
    menu = name;
    const p = el("panel");
    p.hidden = !name;
    p.scrollTop = 0;
    if (!name) return;
    p.innerHTML =
      button("close", "×") +
      "<h2>" +
      ({
        services: ct.services,
        reports: ct.reports,
        citizens: ct.citizens,
        traffic: tt.title,
        finance: ft.title,
        legend: bt.legendTitle,
        advisors: it.title,
        analytics: at.title,
        calendar: at.calendar,
        tourism: tr.title,
        safety: sf.title,
        trade: td.title,
        medals: md.title,
        building: bt.panel,
        cash: t.money,
        pop: t.demand,
        menu: t.manage,
        fix: t.steps[4],
      }[name] || "") +
      '</h2><div id="data"></div>';
    if (name === "cash") {
      for (const type of ["rates", "land"] as const) {
        p.insertAdjacentHTML(
          "beforeend",
          "<h3>" + (type === "rates" ? t.rates : t.annual) + "</h3>",
        );
        city[type].forEach((v, i) => {
          const label = document.createElement("label");
          label.className = "row";
          label.textContent = t.zones[i];
          const input = document.createElement("input");
          input.type = "number";
          input.min = "0";
          input.max = String(type === "rates" ? r.taxCap : r.landMax[i]);
          input.step = type === "rates" ? "1" : "0.01";
          input.value = String(v);
          input.onchange = () => {
            input.value = String(
              Math.max(0, Math.min(+input.max, +input.value)),
            );
            send({ rate: [type, i, +input.value] });
          };
          label.append(input);
          p.append(label);
        });
      }
    }
    if (name === "fix") {
      p.insertAdjacentHTML("beforeend", button("repair", t.repair));
      el("repair").onclick = () => {
        send({ fix: true });
        panel("");
      };
    }
    if (name === "menu") {
      p.insertAdjacentHTML(
        "beforeend",
        "<p>" +
          t.autosave +
          "</p>" +
          button("install",th.install)+button("export", t.export) +
          button("import", t.import) +
          '<input hidden id="file" type="file" accept=".json">' +
          button("new", t.new) +
          "<h3>" +
          th.settings +
          "</h3>" +
          th.quality.map((q, i) => button("q" + i, q)).join("") +
          button("photo",th.photo)+button("audio",audio.enabled?th.mute:th.sound)+button("battery", th.battery) + '<p id="fps"></p>' +
          button("island", th.go) +
          button("return", t.center) +
          (isOpen(city) ? "" : button("openmap", t.openMap)) +
          "<p>" +
          th.help +
          "</p><p>" +
          th.touch +
          "</p>",
      );
      const opener = document.getElementById("openmap");
      if (opener) opener.onclick = () => { if (confirm(t.openMapConfirm)) { send({ openmap: true }); panel(""); } };
      installButton(el('install'));el('audio').onclick=async(e)=>{const btn=e.currentTarget as HTMLElement;try{btn.textContent=await audio.toggle()?th.mute:th.sound}catch{notify(th.audioFailed)}}
 el("q"+quality).classList.add("on");el("battery").classList.toggle("on", battery);
      el("battery").onclick = () =>
        {
        el("battery").classList.toggle("on", (battery = !battery));
        flow.saver(battery);storePreference("battery",Number(battery));resize(battery?0:quality);
      };
      th.quality.forEach(
        (_, i) =>
          (el("q" + i).onclick = () => {
            quality=i;storePreference("quality",i);resize(battery?0:i);
            flow.quality(i);
            panel("");
          }),
      );
      el("photo").onclick=()=>{
        panel("");photo(true);root.hidden=true
        const close=document.createElement('button')
        close.textContent=th.exitPhoto
        close.style.cssText="position:fixed;right:12px;bottom:16px;z-index:100;min-height:44px"
        document.body.append(close)
        const leave=()=>{photo(false);root.hidden=false;close.remove();window.removeEventListener('keydown',esc)}
        const esc=(e:KeyboardEvent)=>{if(e.key==='Escape')leave()}
        window.addEventListener('keydown',esc);close.onclick=leave
      }
      el("island").onclick = () => {
        reset(true);
        panel("");
      };
      el("return").onclick = () => {
        reset(false);
        panel("");
      };
      el("new").onclick = () => {
        if (confirm(t.overwrite)) {
          localStorage.removeItem(r.saveKey);
          location.reload();
        }
      };
      el("export").onclick = () => {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(
          new Blob([JSON.stringify({ ...city, hour })], {
            type: "application/json",
          }),
        );
        a.download = "bangkok-builder.json";
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      };
      const file = el<HTMLInputElement>("file");
      el("import").onclick = () => file.click();
      file.onchange = async () => {
        try {
          const s = JSON.parse(await file.files![0].text());
          if (!valid(s)) throw Error();
          if (confirm(t.restore)) {
            localStorage.setItem(r.saveKey, JSON.stringify(s));
            location.reload();
          }
        } catch {
          notify(t.notice.invalid);
        }
      };
    }
    el("close").onclick = () => panel("");
    details();
  }
  for (const id of ["menu", "cash", "pop"])
    el(id).onclick = () => panel(menu === id ? "" : id);
  time.speeds.forEach((v) => (el("speed" + v).onclick = () => send(v)));
  // Phones get one speed button that steps through pause, 1x, 3x and 10x.
  el("speedCycle").onclick = () => send(time.speeds[(time.speeds.indexOf(speed) + 1) % time.speeds.length]);
  el("roadQuick").onclick = () => {
    panel("");
    showDrawer("");
    closeInfo();
    select(tool === "road" ? undefined : "road");
  };
  window.addEventListener("keydown", (e) => {
    if (e.target instanceof HTMLInputElement || e.repeat) return;
    if (
      (e.code === "KeyB" || e.code === "Delete") &&
      !e.ctrlKey &&
      !e.metaKey &&
      !e.altKey
    ) {
      e.preventDefault();
      panel("");
      select("demolish");
      return;
    }
    if (e.code === "Escape") {
      panel("");
      select();
    }
    if (e.ctrlKey && e.code === "KeyZ") {
      select();
      e.preventDefault();
      send({ undo: true });
    }
    if (e.code === "Space") {
      e.preventDefault();
      send(speed ? 0 : last);
    }
    if (["Digit1", "Digit2", "Digit3"].includes(e.code))
      send(time.speeds[+e.code.slice(-1)]);
  });
  let hour = city.hour,
    vhour = city.vhour ?? city.hour;
  worker.onmessage = ({ data: d }) => {
    if (d.hour !== undefined) {
      hour = d.hour;
      vhour = d.vhour ?? d.hour;
      return;
    }
    city = d.city;
    const info = report(city);
    metrics = stats(city, info);
    civic.update(city, info);
    el("reports").textContent = ct.reports + " " + info.issues.size;
    speed = d.speed;
    target = d.target;
    if (speed) last = speed;
    if (d.save)
      try {
        localStorage.setItem(r.saveKey, JSON.stringify(city));
      } catch {
        notify(t.notice.failed);
      }
    if (d.notice) notify(t.notice[d.notice as keyof typeof t.notice]);
    shade(city);atmosphere.set(city,info.supply.flood);models.update(city, info.supply.flood);
    flow.set(city, trafficPlan(city), !!civicOf(city).storm);
    rails.set(city);
    details();
    const n = stage(city, metrics);
    // Last year of the term: countdown and the six results. After the vote: the result and the choice.
    const dayNow = Math.floor(city.hour / time.day),
      strip = el("term"),
      showTerm = city.mode !== r.free && !city.verdict && lastYear(dayNow);
    strip.hidden = !showTerm;
    if (showTerm) {
      const card = scorecard(city, info, metrics);
      strip.innerHTML = gt.countdown.replace("{days}", String(electionIn(dayNow))).replace("{now}", String(card.approval)).replace("{need}", String(passMark(city.mode))) +
        "<span>" + kpis.map((k) => "<i" + (card.scores[k] < passMark(city.mode) ? ' class="low"' : "") + ">" + gt.kpi[k] + " " + card.scores[k] + "</i>").join("") + "</span>";
    }
    const box = el("verdict"),
      v = city.verdict,
      vid = v ? v.day + "" + v.won : "";
    if (vid !== box.dataset.id) {
      box.dataset.id = vid;
      box.hidden = !v;
      if (v) {
        if (speed) send(0);
        const fill = (s: string, m = 0) => s.replace("{now}", String(v.approval)).replace("{need}", String(v.need)).replace("{money}", money(m));
        box.innerHTML = "<article><h2>" + (v.won ? gt.wonTitle : gt.lostTitle) + "</h2><p>" + fill(v.won ? gt.wonText : gt.lostText, progressTable.poll.prize) + "</p>" +
          (v.won ? button("termAccept", gt.wonButton) : button("termRetry", fill(gt.retryButton, retryFine(city.cash))) + button("termSandbox", gt.sandboxButton)) + "</article>";
        for (const [id, choice] of [["termAccept", "accept"], ["termRetry", "retry"], ["termSandbox", "sandbox"]]) {
          const b = document.getElementById(id);
          if (b) b.onclick = () => send({ term: choice });
        }
      }
    }
    el("cash").textContent = cash();
    el("pop").textContent =
      metrics.people + " " + t.people + " · ☺ " + metrics.mood;
    el("step").textContent = city.guide
      ? t.tutorial + " " + (n + 1) + " / " + r.tutorialEnd
      : info.supply.water && info.supply.power
        ? t.connected
        : t.noWater;
    el("goal").textContent = city.guide
      ? t.steps[n]
      : city.level === 1
        ? t.goal
        : city.level === 2
          ? t.won
          : city.level === 3
            ? ct.next
            : at.goalPeople + " → " + (progressNames[city.level] ?? "") ;
    el("suggest").hidden = el("skip").hidden = !city.guide;
    el("suggest").textContent = n === 4 ? t.repair : t.suggest;
    el<HTMLButtonElement>("undo").disabled = !d.undo;
    time.speeds.forEach((v) =>
      el("speed" + v).classList.toggle("on", v === speed),
    );
    if (plan) preview();
  };
  if(![0,1,2].includes(quality))quality=1;resize(battery?0:quality);flow.saver(battery);
  flow.quality(quality);
  send({ init: city });
  const pad = (n: number) => String(Math.floor(n)).padStart(2, "0");
  const fmt = new Intl.DateTimeFormat("th-TH", {
    day: "numeric",
    month: "short",
    year: "2-digit",
    timeZone: "UTC",
  });
  let frameAt = 0,
    shown = 0,
    cycleText = "";
  return {
    sound:(distance:number)=>audio.frame(distance,atmosphere.wet,flow.count(),!speed),detail:models.frame,weather:atmosphere,saving: () => battery,
    update: () => {
      const now = performance.now();
      flow.frame(vhour, Math.min(100, now - (frameAt || now)), camera);
      rails.frame(vhour, quality, battery);
      shade.frame(camera.position.y);
      frameAt = now;
      if (menu === "traffic" && now - shown > 1500) {
        shown = now;
        drawTraffic(city, vhour, !!civicOf(city).storm);
      }
      if (menu === "finance" && now - shown > 3000) {
        shown = now;
        drawFinance(city, metrics);
      }
      civic.project(camera, !!tool);
      const h = vhour % time.day;
      el("clock").textContent =
        fmt.format(date(hour)) +
        " " +
        pad(h) +
        ":" +
        pad((h % 1) * time.minutes) +
        (r.rush.some(([a, b]) => h >= a && h < b) ? " • " + t.rush : "");
      const cycle = (speed ? "▶ " + speed + "×" : "⏸ " + th.pause) + "<small>" + fmt.format(date(hour)) + " " + pad(h) + ":00</small>";
      if (cycle !== cycleText) el("speedCycle").innerHTML = cycleText = cycle;
      return vhour;
    },
  };
}
