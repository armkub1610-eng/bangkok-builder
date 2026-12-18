import { financeText as t, ui } from "../i18n/th";
import { finance as f, cityRules as r } from "../config/balance";
import type { City, Tool, stats as statsFn } from "../sim/city";
import { buyable, landPrice, isOpen } from "../sim/territory";
import { climate, loanLimit, loanRate, outstanding, rating, worn, renovationCost } from "../sim/economy";

type Metrics = ReturnType<typeof statsFn>;
const money = (n: number) => "฿" + Math.round(n).toLocaleString("th-TH");
const row = (a: string, b: string) =>
  '<div class="row"><span>' + a + "</span><b>" + b + "</b></div>";
const meter = (n: number) =>
  '<meter min="0" max="100" value="' + Math.round(n) + '"></meter> ' + Math.round(n) + "%";
const assets = ["market", "rowhouse", "socialflat", "parking"] as const;

// Finance panel: credit rating, loans, department budgets, city-owned rentals and taxes.
// It redraws only while no control inside it has focus so typing is never interrupted.
export function financePanel(
  send: (data: unknown) => void,
  select: (tool: Tool) => void,
  focus: (x: number, z: number) => void,
  close: () => void,
) {
  return function draw(city: City, m: Metrics) {
    const box = document.getElementById("data");
    if (!box || box.contains(document.activeElement)) return;
    const revenue = m.income + m.business + m.fares + m.rent,
      cost = m.upkeep + m.interest,
      grade = rating(city, revenue, cost, m.mood),
      weather = climate(city.hour),
      limit = loanLimit(revenue),
      owed = outstanding(city);
    let html =
      row(t.rating, "<b>" + grade.grade + "</b>") +
      "<p>" + t.ratingHelp + "</p>" +
      row(t.limit, money(limit)) +
      row(t.owed, money(owed)) +
      row(t.interest, money(m.interest)) +
      row(t.climate, weather.rate.toFixed(2) + "%") +
      "<h3>" + t.loans + "</h3>";
    const book = city.loanBook ?? [];
    book.forEach((l, i) => {
      html +=
        '<div class="junction"><div class="row"><span>' +
        t[l.kind as "short" | "project"] +
        "</span><b>" +
        money(l.principal) +
        '</b></div><div class="row"><span>' +
        t.rate + " " + l.rate + "% · " + t.left + " " + l.left + " " + t.days +
        '</span><button data-repay="' + i + '">' + t.repay + "</button></div></div>";
    });
    if (city.debt) html += "<p>" + t.emergency + " · " + money(city.debt) + "</p>";
    for (const kind of Object.keys(f.loans)) {
      const spec = f.loans[kind],
        room = Math.floor((limit - owed) / f.minLoan) * f.minLoan,
        open = city.level >= spec.level && spec.level <= 3;
      html +=
        '<div class="junction"><p>' +
        t[kind as "short" | "project" | "bond"] +
        (open ? " · " + t.rate + " " + loanRate(kind, grade.index, weather.shift) + "%" : " · " + t.locked) +
        "</p>" +
        (open
          ? '<label class="row"><span>฿</span><input type="number" min="' +
            f.minLoan + '" step="1000000" value="' + Math.max(f.minLoan, Math.min(10_000_000, room)) +
            '" data-amount="' + kind +
            '"></label><button data-borrow="' + kind + '"' + (room < f.minLoan ? " disabled" : "") + ">" +
            (room < f.minLoan ? t.noRoom : t.borrow) + "</button>"
          : "") +
        "</div>";
    }
    html += "<p>" + t.loanLimitNote + " · " + t.quick + "</p>";
    html += "<h3>" + t.budget + "</h3><p>" + t.budgetHelp + "</p>";
    for (const dept of f.budget.depts)
      html +=
        '<label class="row"><span>' + t[dept as "safety"] +
        '</span><input type="number" min="' + f.budget.min + '" max="' + f.budget.max +
        '" step="5" value="' + (city.budget?.[dept] ?? f.budget.start) +
        '" data-budget="' + dept + '"></label>';
    html += "<h3>" + t.assets + "</h3><p>" + t.assetsHelp + "</p>";
    for (const k of assets) {
      const level = 1,
        locked = city.level < (({ rowhouse: 2, socialflat: 2, parking: 3 } as Record<string, number>)[k] ?? level);
      html +=
        '<button data-build="' + k + '"' + (locked ? " disabled" : "") + ">" +
        ui.tools[k] + " · " + money(city.mode === r.free ? 0 : r.prices[k]) + "</button>";
    }
    html += "<h3>" + t.yourAssets + "</h3>";
    if (!m.leases.length) html += "<p>" + t.none + "</p>";
    for (const l of m.leases)
      html +=
        '<div class="junction"><div class="row"><span>' + ui.tools[l.cell.kind as "market"] +
        "</span><b>" + money(l.income) + " " + t.perDay + "</b></div>" +
        row(t.occupancy, meter(l.occ * 100)) +
        '<label class="row"><span>' + t.rent + ' %</span><input type="number" min="' + f.rentMin +
        '" max="' + f.rentMax + '" step="5" value="' + (l.cell.rent ?? r.percent) +
        '" data-rent="' + l.cell.x + "," + l.cell.z + '"></label><button data-go="' +
        l.cell.x + "," + l.cell.z + '">' + t.visit + "</button>" +
        (worn(l.cell) ? '<p>⚠ ' + t.worn + '</p><button data-renovate="' + l.cell.x + "," + l.cell.z + '">' + t.renovate + " " + money(renovationCost(l.cell)) + "</button>" : "") + "</div>";
    html += "<h3>" + t.tax + "</h3>" +
      row(t.sign, money(m.sign)) +
      '<label class="row"><span>' + t.billboard + '</span><input type="checkbox" data-billboards' +
      (city.billboards ? " checked" : "") + "></label>" +
      row(t.hotel, city.law ? (city.hotel ?? 0) + "%" : t.hotelLocked);
    if (!city.law)
      html += '<button data-law ' + (city.level < f.law.level ? "disabled" : "") + ">" +
        t.hotelBill + " · " + money(f.law.cost) + "</button>";
    else
      html += '<label class="row"><span>%</span><input type="number" min="0" max="' + f.law.max +
        '" step="0.5" value="' + (city.hotel ?? 0) + '" data-hotel></label><p>' + t.hotelNote + "</p>";
    const next = buyable(city),
      price = landPrice(city);
    html += "<h3>" + t.parcels + "</h3><p>" + t.parcelHelp + "</p>" +
      (isOpen(city) ? "<p>" + t.parcelOpen + "</p>" : next.length
        ? next.map((d) => '<button data-parcel="' + d + '"' + (city.cash < price ? " disabled" : "") + ">" + t.parcel + " " + (d + 1) + " · " + money(price) + "</button>").join("")
        : "<p>" + t.parcelDone + "</p>");
    html += "<h3>" + t.land + "</h3><p>" + t.landHelp + "</p>" +
      row(t.burden, String(m.burdened)) + "<p>" + t.burdenHelp + "</p>";
    box.innerHTML = html;
    const at = (v: string) => v.split(",").map(Number) as [number, number],
      all = <E extends HTMLElement>(q: string) => box.querySelectorAll<E>(q);
    all<HTMLButtonElement>("[data-parcel]").forEach((e) => (e.onclick = () => send({ buyland: +e.dataset.parcel! })));
    all("[data-repay]").forEach((e) => (e.onclick = () => send({ repay: +e.dataset.repay! })));
    all("[data-borrow]").forEach(
      (e) =>
        (e.onclick = () => {
          const kind = e.dataset.borrow!,
            input = box.querySelector<HTMLInputElement>('[data-amount="' + kind + '"]')!;
          send({ borrow: [kind, +input.value] });
        }),
    );
    all<HTMLInputElement>("[data-budget]").forEach(
      (e) => (e.onchange = () => send({ budget: [e.dataset.budget, +e.value] })),
    );
    all<HTMLButtonElement>("[data-renovate]").forEach((e) => (e.onclick = () => send({ renovate: e.dataset.renovate })));
    all<HTMLInputElement>("[data-rent]").forEach(
      (e) => (e.onchange = () => send({ rent: [...at(e.dataset.rent!), +e.value] })),
    );
    all("[data-build]").forEach(
      (e) =>
        (e.onclick = () => {
          close();
          select(e.dataset.build as Tool);
        }),
    );
    all("[data-go]").forEach(
      (e) =>
        (e.onclick = () => {
          const [x, z] = at(e.dataset.go!);
          close();
          focus(x + 0.5, z + 0.5);
        }),
    );
    box.querySelector<HTMLInputElement>("[data-billboards]")!.onchange = (e) =>
      send({ billboards: (e.target as HTMLInputElement).checked });
    const law = box.querySelector<HTMLElement>("[data-law]");
    if (law) law.onclick = () => send({ law: true });
    const hotel = box.querySelector<HTMLInputElement>("[data-hotel]");
    if (hotel) hotel.onchange = () => send({ hotel: +hotel.value });
  };
}
