# Changelog

## Phase 4 (partial) · 2026-12-18

- Added city-owned rentals: ตลาดสดของเมือง, ตึกแถวให้เช่า, คอนโดเคหะ, ที่จอดรถหลายชั้น with occupancy from nearby people and an editable rent of 50-150% of market. Yields match the design table.
- Added loans (short, project, bond locked until a later level), credit rating AAA to C, a loan limit of 3 times yearly income, early repayment with a 1% fee, daily interest, and interest on emergency debt.
- Added department budgets (50-150%) that change cost and happiness, with a council vote each 1 October that cuts budgets above 100% when happiness is under 40.
- Added land value from parks, dumps and floods, rent burden over 30% of income (blocks upgrades and slowly moves households out), sign tax with a billboard option, and a locked hotel tax with a bill to unlock it.
- Added quarterly central bank rate events that change loan rates and home demand.
- Added the การเงินเมือง panel. Old saves still load and all new fields are validated.
- Not built yet: farming and industry chains, imports and exports, trade balance screen, PPP concessions, baht exchange events, renovation of 20-year-old assets.

## Phase 3 part 2 · 2026-12-18

- Added river express: ท่าเรือ (5M, must touch a river, canal or sea tile). Riders between two piers skip the roads and pay a fare.
- Added expressway tolls (25 baht per car using an expressway), counted in the daily ticket and toll income row.
- Added traffic policies in the traffic panel: bus lane, flexible working hours, no roadside parking, each with a gain and a cost.
- Old saves still load. New optional save fields `policies` and `fare` are validated.
- Still not built: player-drawn bus routes, tuk-tuks and taxis (planned with tourism in Phase 6), bridges, U-turn rules, camera fines, congestion charge, Sunday walking street.

## Phase 3 (partial) · 2026-12-18

- Added 6-lane roads (5,000 vehicles/h), elevated expressways (8,000/h, drawn on pillars) and a bus depot. Buses now need a depot; bus fare is set in the traffic panel (8-25 baht) and daily ticket income appears in the money panel.

- Added commute simulation: homes route to the nearest shops by road travel time, with an hourly demand profile (rush 07:00-09:00 and 16:30-19:30) and 30% rain slowdown.
- Added road capacity by type, junction capacity loss without a signal, signal green split (automatic or manual 20-80%), traffic officer at rush hour, and expected accidents per junction.
- Added mode choice by time and cost across car, bus and motorbike taxi, with new ป้ายรถเมล์ and วินมอเตอร์ไซค์ tools.
- Added coloured congestion on roads, moving cars with red tail lights at night, and a Thai traffic panel with worst junctions and signal controls.
- Old saves still load. New optional cell fields `green` and `duty` are validated.
- Not yet built: player-drawn bus routes, river and canal boats, tuk-tuks and taxis, expressway tolls, bridges, U-turn rules, traffic policies.

## Demolition · 2026-12-18

- Added a Thai demolition tool with B/Delete shortcuts, footprint preview, displacement warning, confirmation and undo.

## Phase 2 · 2026-12-18

- Added travel-time coverage, eight-part happiness, household profiles and service construction.
- Added utilities, waste collection, road upgrades, drainage testing, issue pins, crews and resident requests.
- Added apartments, district progression, backward-compatible saves and simulation tests.

## Phase 1 · 2026-12-18

- Added starter districts, budgets, five guided tasks, road and zone previews, utilities and services.
- Simulated demand, household upgrades, daily and annual taxes, upkeep, automated fast-forward, level rewards and undo.
- Added daily local saves, JSON transfer and tests for tax dates, growth and all three starts.

## Phase 0 · 2026-12-18

- Added the Vite, strict TypeScript, Three.js and GitHub Pages foundation.
- Added a 25-district delta, two canals, mangroves, island, Phra Nakhon market, shrine and pier.
- Added drone gestures, Thai HUD, quality settings, fixed-step worker clock and day/night lighting.
- Added design-table extraction and Vitest checks for map, clock, tax, happiness and capacity.
