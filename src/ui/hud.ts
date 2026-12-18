import { th } from "../i18n/th";
import { time, world } from "../config/balance";
import "./style.css";
export function hud(
  worker: Worker,
  reset: (island: boolean) => void,
  resize: (quality: number) => void,
) {
  const root = document.querySelector("main")!;
  const mobile = matchMedia("(pointer:coarse)").matches;
  root.innerHTML = `<header><strong>◈　${th.title}</strong><span id="clock"></span><nav>${time.speeds.map((s) => "<button>" + (s ? s + "×" : th.pause) + "</button>").join("")}</nav></header>
 <aside><small></small><h1></h1><div>${th.goal}</div><button id="go">${th.go}　↗</button><button id="back">${th.back}</button></aside>
 <footer><span>${mobile ? th.touch : th.help}</span><button id="settings">⚙　${th.settings}</button></footer>
 <section hidden>${th.quality.map((q) => "<button>" + q + "</button>").join("")}<button id="battery">${th.battery}</button></section>`;
  const el = (s: string) => root.querySelector<HTMLElement>(s)!;
  const speeds = [...root.querySelectorAll<HTMLButtonElement>("nav button")];
  let speed = time.normal,
    last = speed,
    battery = false;
  function play(s: number) {
    speed = s;
    if (s) last = s;
    worker.postMessage(s);
    speeds.forEach((b, i) => b.classList.toggle("on", time.speeds[i] === s));
  }
  speeds.forEach((b, i) => (b.onclick = () => play(time.speeds[i])));
  play(speed);
  window.addEventListener("keydown", (e) => {
    if (e.repeat) return;
    if (e.code === "Space") {
      e.preventDefault();
      play(speed ? 0 : last);
    }
    if (["Digit1", "Digit2", "Digit3"].includes(e.code))
      play(time.speeds[Number(e.code.slice(-1))]);
  });
  el("#go").onclick = () => reset(true);
  el("#back").onclick = () => reset(false);
  const panel = el("section");
  el("#settings").onclick = () => (panel.hidden = !panel.hidden);
  const presets = [
    ...panel.querySelectorAll<HTMLButtonElement>("button:not(#battery)"),
  ];
  presets.forEach(
    (b, i) =>
      (b.onclick = () => {
        resize(i);
        presets.forEach((p) => p.classList.toggle("on", p === b));
      }),
  );
  presets[1].click();
  el("#battery").onclick = () =>
    el("#battery").classList.toggle("on", (battery = !battery));
  const pad = (x: number) => String(Math.floor(x)).padStart(2, "0");
  return {
    saving: () => battery,
    update: (h: number, id: number, onIsland: boolean) => {
      el("#clock").textContent =
        th.day +
        " " +
        (1 + Math.floor(h / time.day)) +
        "　" +
        pad(h % time.day) +
        ":" +
        pad((h % 1) * time.minutes);
      el("h1").textContent = onIsland ? th.island : (th.areas[id] ?? th.locked);
      el("small").textContent = id === world.start ? th.open : th.locked;
    },
  };
}
