# Changelog

## Phone play: tap, adjust, confirm (mobile round 2) · 2026-12-22

- Build bar on phones: a full-width card above the bottom bar with the picture of the tool in hand, a step hint ("tap the start", "tap the end", "tap elsewhere to move it") and a large green confirm button.
- Finger drawing (owner's decision; AGENTS.md and docs/design.md updated): with a road, zone, overlay or demolish tool in hand, drag one finger to draw and use two fingers to move the map. A drag from the end point adjusts it; a drag from anywhere else starts a new stroke. Nothing is built before confirm. Single buildings are still placed by tap, and one finger still moves the map then.
- Tap flow (touch only): the first tap drops an orange pin, every later tap moves the end point until confirm; cancel drops the choice, a second press leaves the tool. After confirm the tool stays in hand so the next tap builds again. Starting a road on an existing road asks for the end point instead of showing an error.
- The chosen tiles pulse so they are easy to see in daylight.
- Panels on phones are bottom sheets that fit their content (62% of the screen at most). Before, tapping a building covered the whole map with an almost empty panel. A tap on the map closes an open sheet or menu.
- Build menu on phones: all 10 categories fit as icon tabs in two rows (no sideways scrolling), three building cards per row. Choosing a quick tool now closes the menu.
- Camera on touch: pinch only zooms; turning needs a clear twist and tilting needs both fingers sliding the same way, so a sloppy pinch no longer spins or tips the view. New round rotate button (45° per tap) for one-handed play.
- Sideways phones get the phone layout too: slim full-width bottom bar, tabs in one row, panels as a side sheet. Before, the round buttons were cut off.
- Room for the notch and the home indicator (safe-area insets); the toast moved under the top bar so it no longer covers the build bar. Short vibration on tap and on confirm where the browser supports it.
- Desktop mouse flow is unchanged. New values `view.gesture`, `view.haptic` and `visual.pin` in balance.ts; new strings in th.ts. No rule or save changes.
- Checked in headless Chrome with touch emulation at 390x844 and 844x390 (roads and zones by tap and by drag, single buildings, demolish selection, info sheets, simulated two-finger pinch, twist, tilt and pan); every visible button is 44 px or larger. Not checked on a real phone or tablet, in iOS Safari, or with a screen reader. Icons are still emoji, which look different per phone. No edge scrolling while drawing, and roads are one straight run per stroke.

## Every building, vehicle and prop redrawn as a real model (art round 5) · 2026-12-22

- New model kit in `src/render/kit`: each of the 100+ building kinds has its own shape, lot (paving, fence, parking, trees), people and night lighting instead of coloured boxes. All buildings share one material and one texture atlas, so a whole city is 3-4 draw calls.
- Homes, row houses, shophouses, flats, shops, malls, hostels, car parks, parks, trees and beaches have 3 versions each; office towers have 8 plus a height spread. Condos, hotels and tech offices have 3.
- Convenience store with an invented brand ("ดีเดย์ 24 ชม.", orange and teal stripes), lit shelves, parked motorbikes and a food cart. Every sign and brand is fictional; health buildings use a green cross.
- Services, justice, utilities, waste, farming, industry, ports, airports, tourism and transport all redrawn: e.g. fire station with truck bays and drill tower, water plant with clarifier tanks, landfill mound with a bulldozer, container cranes, Chinatown-style market gate, ferris wheel that turns, elevated stations with curved roofs.
- Elevated rail: piers with deck arms that join bends and junctions; stations turn to follow the line. Trains (4 liveries), long-tail boats and an express boat are real models.
- Traffic: cars in 5 colours, pickups, yellow-green and pink taxis, red-cream buses, tuk-tuks, motorbikes and trucks with headlights at night. Pedestrians walk the pavements of main roads and roads with footpaths.
- Streets: concrete power poles with transformers and sagging cable bundles (gone when cables are buried), new lamps, traffic lights, cameras and pavement trees.
- Build-menu pictures are rendered from the same models, with reflections and soft shadow, at 192 px.
- Removed the old Kenney / Quaternius / Poly Haven GLB models and their loader (no longer used); CREDITS.md updated.
- Dev only: `dev/models.html?kinds=...` renders labelled model sheets; `?cam=dx,dz,yaw,pitch,distance,height` frames a repeatable camera shot. Sheets and in-game shots are in `docs/screens/round-5/`.
- No rule, balance or save changes; old saves load. New visual values (`visual.kit`, `visual.towers`, `visual.thumb.light`) are in balance.ts.
- Checked in the dev build with a staged demo city (about 600 tiles): day, sunset and night at 1600x900 and 390x844, 59-60 FPS in headless Chrome on a desktop GPU. Not checked on a real phone, on the low preset, in rain or flood, or in a very large city. Models are above the skill's triangle budget at close zoom (2k-10k, up to 22k for 3-tile stations); far zoom uses a simpler version.
- Still different from the references: no real textures on walls and roads (flat colour with patterns), trees are blobby, people are blocky, no rain reflections on the new models.

## Elections by difficulty, growth order and labour balance (task I, part 2) · 2026-12-18

- Elections every 4 years are now decided by the governor scorecard total. Pass mark: easy 50%, normal 55%, hard 60%. Sandbox records the vote but is never stopped.
- After the vote the game pauses and shows the result. Win: serve again and collect the prize. Lose: department budgets reset, then choose to restart the term for a fine (10% of cash, at least 5,000,000 THB) or keep the city and play on in sandbox.
- In the last year of a term the HUD shows the days left, the total against the pass mark and the six results (red when under the mark).
- Growth order for homes: jobs before tier 2; clinic, police and school coverage before tier 3. It starts once the city has 150 residents, so the tutorial streets still grow on their own. A stalled home's info panel says what is missing.
- Labour balance per district in the analytics panel: workers against jobs (shops plus industry) with a state: short of workers, not enough jobs, or balanced. Industry jobs beyond the local workforce (15% slack) lower the income result and add pollution to the health and cleanliness results.
- New save field `verdict` (optional, validated); old saves load. 4 new tests.
- Limits: the labour shortage acts on the scorecard (so on approval, the grant and elections), not on tax or trade money. The city-wide employment result still counts shop jobs only. The stalled-home hint is in the building info panel, not in the empty-zone checklist. Part 3 (community products, seasons, event odds) is not started.
- Checked in the dev build on desktop: countdown strip, losing an election and restarting the term. Winning and the sandbox choice are covered by tests only. Not checked on a phone.

## Phone layout that is easier to play · 2026-12-18

- Bottom bar on phones: five large actions that fit without scrolling (build menu, road, homes, shops, demolish). Before, homes and shops were off-screen until the bar was scrolled.
- Undo, recentre and city data are round buttons on the right edge; undo shows only when there is something to undo.
- Top bar on phones is one row instead of two: one speed button that steps through pause, 1x, 3x, 10x and shows the date, then cash, people and the menu.
- On touch screens the build bar says "tap the start, then tap the end" instead of mentioning the mouse.
- Desktop layout is unchanged apart from icons on the bottom buttons. All phone buttons are 44 px or larger (checked at 375x812).
- Checked in a 375x812 emulated viewport on desktop. Not checked on a real phone, in landscape, or with real two-finger gestures. No change to frame rate or game rules.

## Build anywhere on the map · 2026-12-18

- New-game option "ขนาดพื้นที่": open map (default; all 25 districts, the coast and the island) or buy districts by city level (the old rules, as a challenge). Sandbox is always open.
- Settings has "เปิดทั้งแผนที่" for existing saves; it asks first and cannot be undone. Bought districts are kept.
- On the open map the dashed borders and the dim overlay are gone; district names show as faint labels when zoomed out.
- Every tool works on any land tile. Water tiles take only bridges, piers, ferries and marinas, and only beside land. The island takes every tool once a ferry or a bridge exists. Roads, power, water and service rules are unchanged.
- New save field `open` (optional, validated); old saves load and stay on their current rules. 5 new tests (a road in each of the 25 districts, water rules, island, mode switch, new-game choices).
- Not done: chunked terrain and building meshes, per-chunk LOD and culling. The simulation already loops only over built tiles, so empty districts cost nothing there.
- Not measured: frame rate. The test browser showed 3-5 frames a second for this build and for the previous live build alike, at low quality too, with an idle main thread, so it could not be used to measure. Not checked on a phone.

## Drag to demolish · 2026-12-18

- The demolish tool now clears an area: drag with the mouse, or on touch tap one corner and then the opposite corner, then confirm. The bar shows how many tiles go and how many residents must move.
- Empty land and the original main road are skipped; an apartment block is cleared whole; one undo restores the whole area. A single tap still removes one building as before.
- An area over 900 tiles is refused with a message (`cityRules.demolishMax`).
- Checked in the dev build on desktop (drag, confirm, undo). Not checked on a phone.
## Governor scorecard, complaint letters and the annual grant (task I, part 1) · 2026-12-18

- Governor scorecard in the analytics panel: six results from 0 to 100% with trend arrows (income per head 25%, employment 20%, safety 15%, health 15%, education 15%, cleanliness 10%) and the weighted total. Tap a result to see what it measures and how to raise it. Temples and parks add up to +5. It reads the same data as happiness.
- Complaint letters: a result under 25% for 7 days brings a letter (news and the scorecard). While the letter is open the result drops 1 point a day toward 0; it closes when the cause is fixed.
- Annual grant every January: 2,000 THB per resident, +5% for each target met (unemployment under 5%, total 60% or more, no open letters; up to +15%), and -5% when the total is under 40%. Sandbox records the year but pays nothing.
- Yearly summary in the same panel: last January's results against the year before, the grant received, what next year's grant would be today and the three weakest results.
- New save field `governor` (optional, validated); old saves load. 9 new tests.
- Not in this part: election thresholds by difficulty (the existing election still uses the old popularity score), growth order, community products, labour and pollution balance, seasons, event odds by difficulty, product sales in the summary. Letters do not yet appear inside the complaint app. Monthly asset maintenance was not added because upkeep is already charged daily.
- Checked in the dev build on desktop. Not checked on a phone; the January payment is covered by a test, not played through.

## Towers by type · 2026-12-18

- Each tall building type now has its own look instead of sharing one generator: luxury condos are white with a balcony and glass rail on every floor, a sky garden half-way up and a rooftop pool; hotels are warm-toned with a stepped lit crown, a tall blade sign, an entrance canopy with a taxi and flags; tech offices are low green-glass blocks with an atrium, solar panels and a dish; office towers keep their mixed glass and gain rooftop plant and a warning mast.
- Public housing is a slab block with access galleries, washing, a stair tower, roof tanks and a playground. The hostel is a bright three-storey block with bunk-room windows, bicycles and a roof terrace. The convention centre is a vaulted hall with a glass front, flags, a fountain and a coach.
- Screen: `docs/screens/round-4/towers-sheet.jpg`. Recognisability check with labels hidden: public housing, hostel and convention centre read correctly; condo, hotel and tech office are told apart from office towers but are small at menu size.
- Not done: people, moving parts, LOD levels. Not checked in a placed city, at night, on a phone, or for FPS.

## Roads, houses, townhouses and shops: distinct models and variants · 2026-12-18

- Roads now differ at a glance: the lane is narrow with patched asphalt, drain covers and potted plants and no centre line; the 2-lane road has a dashed yellow line; the 4-lane avenue has a double yellow line and dashed lane dividers; the 6-lane boulevard has a planted median with trees and double-arm lamps; the expressway stands on round piers with crash barriers, lamps and parking in the shade below. Kerbs are striped red and white.
- Road add-ons: the pavement is tiled on both sides with a tactile strip, trees in grates and benches; the street lamp is a tall pole with an arm and a flag; the traffic signal is a mast arm with a three-lamp head, a stop line and a zebra crossing. All follow the direction of the road.
- Tier 1 homes have 3 different houses (wooden stilt house, concrete bungalow with carport, two-storey modern house), each on a lot with a gate or path, a vehicle and trees. Tier 2 homes are terraces of three units in 3 styles (shared tiled roof, modern flat roof with tanks, a gable per unit). Shops and tier 3 shophouses get 3 rooftops each (flat with stair hut and washing, tiled roof with balconies or a living floor, roof terrace with pergola). Neighbouring tiles never use the same variant.
- The two CC0 office models are no longer placed on tier 2 homes.
- Building boxes limit raised from 30,000 to 60,000; past a budget the smallest parts are left out.
- Screens: `docs/screens/round-3/`. Recognisability check with labels hidden: all 20 pictures read correctly; the 2-lane and 4-lane roads are close at menu size.
- Not done: towers, people, moving parts, LOD levels, bus bays, toll booths. Not checked at night, on a phone, or for FPS; large cities now draw more boxes.

## Signature models, round 2: transport, farming, industry, justice, tourism · 2026-12-18

- 26 more building types have their own model and lot: drainage tunnel intake, levee, tour-coach station, airport, cargo airport, rice farm, orchid farm, shrimp farm, car-parts plant, river port, deep-sea port, rail yard, justice hub, youth sports ground, probation office, job-training workshop, temple (tiered roof and chedi), floating market, street-food street, backpacker street, boxing arena, theme park, beach shop, bungalows, resort and pool villa.
- Fixes from round 1: the sewage works has tall egg-shaped digesters, the transfer station has a truck on the ramp, the criminal court is a dark modern block (no longer a copy of the civil court), the textile mill shows dyed cloth and fabric rolls instead of a chimney.
- Recognisability check, labels hidden (`docs/screens/round-2/signature-sheet.jpg`): 29 of 32 read correctly. Weak: justice hub and probation office both read as "small government office"; the tunnel intake is not obvious.
- Still on older models: ferry, marina, bridge, sea wall, mangrove walk, beach, monorail and subway stations, pier, motorbike-taxi stand, bus stop. Roads, houses, shops and towers are the next categories in the art plan.
- Not done: one variant per type, no people, nothing rotates yet (ferris wheel, aerators), no LOD levels. Not checked at night, on a phone, or for FPS.

## Signature models for 31 city buildings · 2026-12-18

- Police box, police station, fire point, fire station, clinic, hospital, primary and secondary school, university, water plant, solar farm, gas power plant, sewage works, pump station, bin point, garbage-truck garage, transfer station, recycling plant, incinerator, landfill, bus depot, car park, fresh market, rental shophouses, both courts, prison, factory, textile mill, warehouse and rice mill no longer share one box with a coloured cap. Each has its own silhouette and its own lot (paving or grass, fence, trees, parked vehicles, flagpole). New file `src/render/signatures.ts`.
- Round parts are now possible: tanks, chimneys, silos, tree crowns and mounds use instanced cylinders and spheres.
- Chimneys on the power plant, incinerator and factories give off drifting smoke.
- Health buildings use a green cross, not a red one. Build-menu pictures pick up the new models automatically.
- Recognisability check, labels hidden (`docs/screens/round-1/signature-sheet.jpg`): 27 of 31 read correctly at a glance. Weak ones: sewage works (flat, reads as "some tanks"), transfer station, the two courts look alike, textile mill looks like the factory.
- Still on the old box: flood tunnel and levee, youth centre, justice hub, probation, job centre, car plant, ports, rail yard, cargo, boxing stadium, theme park, floating market, street-food and backpacker streets, beach buildings. One variant per type so far (the art guide asks for three). No people yet. Not checked on a phone; FPS not measured.

## Free-mode saves with negative cash load again · 2026-12-18

- A free-mode city whose cash had dropped below zero was rejected on load and the game went back to the start screen. Free mode now accepts any finite cash; other modes are unchanged.
- Added `docs/PROMPT-visual.md` (prompt for continuing the visual work) and in-game screenshots in `docs/progress/`.

## Convenience store, malls and economy figures · 2026-12-18

- New build category "ค้าปลีกและห้าง" with three buildings the player places directly: convenience store (฿2M), small mall (฿30M, city level 2) and medium mall (฿90M, city level 4). Each has its own look: striped fascia and parked motorbikes on the store; glass atrium, entrance canopy, advert screens and a lit rooftop sign on the malls; a glass corner tower on the medium mall. All names are invented.
- They trade and employ like 3, 14 and 36 small shops (`cityRules.retail`), so they raise jobs, housing demand and business tax through the existing formulas.
- Analytics panel has a new "เศรษฐกิจ" section: unemployment rate, jobs against workforce, jobs from retail, daily output and growth, with an output chart. Workforce is 62% of residents; jobs are shops × 12.
- Growth is the plain change in daily output against the sample a year back (or the oldest one in a younger city, labelled with the number of days), capped at ±999%. History samples now store output; old saves load unchanged and show "waiting for data" until the next weekly sample.
- Not done: each mall is one tile, the large mall from the reference image is not built, and unemployment does not yet feed happiness or crime.

## Pictures in the build menu · 2026-12-18

- Every button in the build menu now shows a small picture of the building it makes, drawn with the same code as the city so it always matches. Roads show a short stretch; add-ons (lamp, walkway, pipe) show on a road.
- Pictures are drawn once when a category is first opened and then kept.

## Trains on the rail and boats on the river · 2026-12-18

- Three-car trains now run on the elevated rail. Each connected line that joins at least two stations gets one train per 12 track tiles, shuttling end to end. Windows light up at night.
- Long-tail boats with striped canopies and orange-striped express boats run the river in both directions, with wakes. 4, 9 or 14 boats by quality preset; battery saver halves them.
- Both follow the visual clock, so they stop when the game is paused. Route finding is a pure function (`lines` in `src/sim/rail.ts`) with a test.
- Not done: trains do not stop at stations, branch lines only run trains on their longest route, boats pass under bridges without slowing.

## Billboards and LED screens · 2026-12-18

- One tower podium in three carries an LED screen and one tower in four a large billboard on its front or side wall. They are self-lit and glow at night.
- 12 adverts with invented brands and slogans (`th.ts adWords`), painted once into a shared atlas, so all screens are one draw call.
- Not done: screens do not change adverts over time, and there are no free-standing billboards beside roads.

## Night lights and neon · 2026-12-18

- Tower glass keeps a faint blue glow after dark instead of turning black between lit rooms.
- Lit rooms now vary: mostly warm, some cool white offices and a few blue TV glows.
- Neon: a tube under every shop sign, a glowing band on tower podiums, roof-line outlines on half the towers and a corner tube on a quarter. One tower in three carries a lit rooftop sign with a fictional name.
- Street lamps throw a warm pool on dry roads at night (medium and high quality); before, the road only lit up when wet.
- Values live in `balance.ts visual.night`. Not done: LED screens and billboards, neon in the low quality preset is unchanged (it is cheap, so it stays on).

## Aerial haze and reflective glass · 2026-12-18

- Distant towers now fade towards a pale horizon colour (aerial haze). The haze is thicker at sunset, in rain and on PM2.5 days, and eases off as the drone climbs so the whole-city view stays clear.
- Tower glass reflects the sky: glass is metallic and smooth, lit by the HDR sky already loaded on medium and high quality. On low quality there is no sky map, so glass stays flat.
- Values live in `balance.ts visual.haze` and `visual.glass`.
- Known: at night the glass is nearly black between lit windows.

## Tower variety · 2026-12-18

- Towers, hotels and offices no longer share one blue glass look. Each picks one of 7 facades from its position (blue, green, bronze, pale sky and charcoal glass, beige concrete grid, white residential), plus its own footprint, setbacks and crown (plant room, spire, stepped pyramid or helipad roof). Tower height now ranges from 12 to 27 storeys.
- Glass and frame layers are tinted per instance, so the variety adds no draw calls.
- Not done yet from the reference comparison: aerial haze, moving trains, river boats, stronger night windows and neon.

## Unique fictional shop names · 2026-12-18

- Every independent shop now has its own name built from Thai prefix, middle and suffix words (over 110,000 combinations), stable per position so saves always show the same sign. Roughly one shop in nine is a franchise of one of two fictional convenience chains, and a chain keeps the same name in every branch.
- Signs are drawn from one shared atlas texture, painted on first use, so the city still draws all signs in one call.
- Tests: name space size, rare repeats among neighbours, chains sharing a name.

## Buy land, more starting cash, tree tool · 2026-12-18

- The city now starts with one district and the player buys neighbouring districts one at a time from the finance panel. Price = 30 million x 1.55 per district already bought x (1 + 15% per city level), in balance `territory`. New land opens instantly; gold dashed edges on the map mark what can be bought and unowned districts are shaded. Old saves keep working (`owned` is optional and validated).
- Starting cash raised: easy 200 million, normal 100 million, hard 40 million (debt unchanged). Design doc and AGENTS.md updated.
- New tool "ปลูกต้นไม้" (30,000 THB) in the services menu: a small tree cell that raises land value like a park.
- Tests: land purchase rules, price growth and save validation.

## Bangkok street vehicles · 2026-12-18

- New vehicle kinds in the traffic: tuk-tuks and red-cream city buses, joining cars, taxis, motorbikes and trucks. Day and night mixes are in balance `traffic.vehicles.mix` and still sum to one.
- Near the camera each kind is drawn as a small low-poly model built in code (no downloaded files): motorbike with a rider in a vest, tuk-tuk with a striped canopy, yellow-green and pink taxis with a roof light, a red-cream bus with a window band and a white truck with a blue cab. Far vehicles stay as dots, and the low preset and battery saver keep using plain boxes.
- Tests: vehicle mix covers the new kinds.

## Bangkok streets and skyline preview · 2026-12-18

- Add street photo mode, five HDR skies, reflective surfaces, SSAO on high, compressed CC0 models, footsteps, shop interiors, rail roofs and tree occlusion. Include seven staged scene captures for comparison.

## Phase 8 QA and rendering fixes · 2026-12-18

- Fix development manifest paths and split renderer bundles. Align street lighting and parked bikes, add high-quality night bloom and document device and population limits.

## Calibrate first-city income and measure progression limits · 2026-12-18

- Benchmark three tutorial sites and park recovery at 3x. Separate mixed-use retail turnover. Twenty hours describes the calendar only. One buildable district cannot hold five million residents.

## Installable and offline Bangkok Builder · 2026-12-18

- Precache the complete revision, fonts, worker, split chunks, model textures and icons under the project scope. Add Thai install controls.

## Add synthesized street, rain and wind ambience · 2026-12-18

- Opt in from settings. Camera distance, actual traffic, rain, pause and page visibility drive the Web Audio graph.

## Persist quality presets and reduce battery load · 2026-12-18

- Scale shadow maps and pixel density, cull traffic and overlays, cap agents immediately and expose measured frame rate in settings.

## Instance CC0 vehicles, palms and pedestrians · 2026-12-18

- Use Kenney models near the camera with procedural fallback, far vehicle dots and bundled CC0 notices.

## Bangkok streets and civic silhouettes · 2026-12-18

- Model industrial, court, hospitality, elevated rail and waterfront profiles, illuminated windows, fictional Thai storefronts, flags, kerbs, spirit houses and carts.

## Visual sun, street glow and storm surfaces · 2026-12-18

- Follow visual time, add directional shadows, lamp halos, haze, rain, water and reflected highlights.

## Explain vacant lots · 2026-12-18

- Show one Thai action for each actual blocker, including access, utilities, jobs and taxes.

## Phase 6 last pieces: rail tracks, sea wall, venue festivals · 2026-12-18

- รางรถไฟฟ้า (฿500,000 per tile, level 4): a station now works only when track tiles join it to at least one other station. Unconnected stations earn no fares and add no land value. The finance numbers show how many trains run (one per 12 track tiles).
- เขื่อนกันคลื่น (฿6 million, level 3): a proper sea wall against beach erosion, in the tourism tab.
- Three new festivals that appear only when you own the venue: ศึกมวยชิงแชมป์โลก (needs a boxing stadium), เทศกาลดนตรีเกาะเทียน (needs a ferry or bridge), ประกวดนางงามนานาชาติ (needs the conference centre, level 5). Same readiness bars and 60/30 day alerts.
- Not built: trains drawn moving on the track (the count is a number only) and a separate island map.
- Tests added in src/sim/rail.test.ts.

## Phase 6 finished: beach, island, attractions, tour buses · 2026-12-18

- 6 more city attractions: ถนนสตรีทฟู้ดยามค่ำ, ตลาดนัดสุดสัปดาห์, ถนนแบ็กแพ็คเกอร์, สนามมวย, สวนสนุกและสวนน้ำ, ศูนย์ประชุมนานาชาติ.
- Sea and beach: ทางเดินไม้ป่าชายเลน, หาดทราย (place it on the coast or next to existing sand), ร้านค้าริมหาด, เรือเฟอร์รี่, สะพานข้ามทะเลไปเกาะ. Sand pulls tourists in proportion to beach cleanliness (the environment score) and is lost at one tile a year unless a mangrove walk or sea wall (levee) is within 3 tiles. News reports each loss.
- New lodging: บังกะโลริมหาด and รีสอร์ตริมหาด count rooms only within 2 tiles of sand; พูลวิลล่าบนเกาะเทียน can be built on the island and counts rooms once a ferry or bridge exists. A bridge brings +30% tourists but lowers the city's star rating by 0.3 for crowding.
- สถานีรถทัวร์นักท่องเที่ยว: +150 day-trip arrivals per station that spend money without needing rooms.
- เทศกาลดนตรีริมหาด: ฿20 million for 3 days of double tourist arrivals (button in the tourism panel once there is sand).
- New build errors in Thai: needs coast, needs beach, needs ferry.
- Not built: real rail tracks and trains (stations only), a sea wall tool separate from the levee, a separate island map for ferries to sail to, the island music festival with its own readiness bar.
- Tests: src/sim/beach.test.ts.

## Phase 5 finished: medals, challenges and the ending · 2026-12-18

- New เหรียญและฉากจบ panel with 13 medals, each paying ฿2 million: first 1,000 people, 50,000 people, 10 and 100 rail stations, no debt, a full year with no flood, 1 million tourists a year, balance index 70, low crime, clean air before winter, 5 more below.
- Challenge scenarios are medals you can earn in the game you are playing: recover from a flood (mood back above 55 within 60 days), turn a debt-ridden city around to a profit with no debt, and bring air quality up before the Nov-Feb haze season.
- The ending: reaching level 7 shows a trophy card with the city summary once. The button เล่นต่อไม่จำกัด closes it and the city keeps running with no limit.
- A medal and the ending are saved with the city; old saves load.
- Not built: a separate scenario menu that starts a ready-made broken city, and the world-expo landmark.
- Tests: src/sim/medals.test.ts.

## Phase 4 finished: university, river boats, renovation · 2026-12-18

- มหาวิทยาลัย (฿800 ล้าน, level 4) in the services tab. Car part factories and high-tech offices now need a university, not just a secondary school.
- River port boats: with a river port, rice, seafood, goods and cloth reach shops by boat, so truck traffic from those factories halves.
- Renovation: city-owned rentals older than 20 game years lose 30% of their tenants. A รีโนเวต button in the finance panel costs 30% of the build price and makes the building new again.
- Not built: boats drawn on the river for goods, and renovation of private buildings.
- Tests added in src/sim/trade.test.ts.

## Phase 4 complete: full production chains, 4 export channels, trucks, deals · 2026-12-18

- 13 industry buildings in เกษตรและอุตสาหกรรม: นาข้าว, ฟาร์มกล้วยไม้, บ่อกุ้งและกระชังปลา, โรงสี, โรงงาน, โรงงานสิ่งทอ, โรงงานชิ้นส่วนรถ, ออฟฟิศไฮเทค, คลังสินค้า, ท่าเรือแม่น้ำ, ลานรถไฟสินค้า, ท่าเรือน้ำลึก, สนามบินขนส่งสินค้า.
- 7 traded goods: rice, seafood, goods, cloth, orchids, car parts, digital services. Shops buy rice, seafood, goods and cloth; the rest is export only. Missing supply is imported at +20%.
- 4 export channels with their own capacity, fee per unit and the goods they can carry (river port, rail yard, deep-sea port, air cargo). Orchids fly, car parts go by rail or sea, digital services need no channel. Heavy goods also need a warehouse. Car parts and digital need a secondary school nearby city-wide, or they produce nothing.
- Trucks: every producer sends its output to the nearest shop street on real roads, so factories add to traffic. New policy จำกัดเวลารถบรรทุก cuts truck load by 60% and costs 5% business.
- ข้อตกลงเมืองพี่น้อง: pay ฿20 million for +30% seafood export income for 2 game years (level 4).
- ผังเมืองสีเขียว: protects farms from being sold to housing developers (otherwise one farm near 4 homes is sold each year, with a news item) at a daily tax cost.
- ชุมชนแออัด: households who cannot pay rent are counted as informal settlements and raise crime.
- Trade screen shows every item, the baht, the deal, green belt and PPP.
- Not built: boats on the river carrying goods (trucks only), the other Phase 4 renovation of old buildings, and a university (the secondary school stands in for it).
- Tests extended in src/sim/trade.test.ts.

## Phase 6 part 2: rail, airport, marina, world events · 2026-12-18

- New stations: สถานีรถไฟฟ้ายกระดับ and สถานีโมโนเรล (level 4), สถานีรถไฟใต้ดิน (level 5). Each lifts land value by 15% within 25 tiles and earns fares from the people living nearby (shown in the cash panel).
- สนามบินนานาชาติ (level 5) raises tourist arrivals by 50%. มารีน่า (level 5) is a new attraction.
- World-class events appear on the festival list at their city level, with readiness bars and the same 60 and 30 day alerts: คอนเสิร์ตระดับโลกริมน้ำ (level 5), กรังด์ปรีซ์ถนนเมืองกรุง (level 6), เวิลด์เอ็กโซจำลอง (level 7). Names are fictional.
- Not built yet: bus arrivals, beach nourishment and erosion, the island with ferry and bridge, real rail lines (stations only, no tracks, no trains), pay-per-airport-passenger.
- Tests: src/sim/rail.test.ts.

## Phase 4 part 2: production chains, trade, baht, PPP · 2026-12-18

- New เกษตรและอุตสาหกรรม build tab: นาข้าว, โรงสี (L2), โรงงาน, คลังสินค้า, ท่าเรือแม่น้ำ (L3). Farms make rice (a mill is needed or the rice loses half its value; the Nov-Dec harvest gives +30%; a flood destroys the crop). Factories make goods; a warehouse is needed to export them.
- Shops need rice and goods. What the city cannot supply is imported at +20% cost. The surplus is exported through a river port, which pays the city an export tax and a fee per unit. Local supply raises shop income up to +20%, and factories pollute (lower environment score and land value nearby).
- New ดุลการค้า screen: per item made, needed, imported, exported, costs and income, daily trade balance, and what the city earns.
- Baht exchange events each quarter (a pure function of the date): a strong baht makes imports cheaper and exports and tourists fewer; a weak baht does the opposite.
- PPP: from level 4 the city can hand its toll roads to a private company for 10 years of toll income paid up front, and stops collecting tolls.
- Numbers in balance `trade`. Old saves load.
- Not built yet: trucks and boats moving the goods on the roads (so no traffic effect yet), the other import channels (rail, deep sea port, air cargo), sister-city deals, fisheries, orchids, textiles, car parts, digital exports, green-belt zoning.
- Tests: src/sim/trade.test.ts.

## Phase 7: safety, justice and disasters · 2026-12-18

- Crime now comes from city conditions: dark streets, no school, no police coverage and rent burden raise it; CCTV and youth centres cut it. Only icons and numbers, no violent imagery.
- Justice pipeline each day: incidents, police response and arrests (coverage and CCTV), court capacity and backlog, probation, prison capacity and overcrowding, release and reoffending (a crowded prison raises it, a job training centre lowers it). A stuck backlog or crowded prison lowers the safety score.
- 7 new justice buildings in a ความปลอดภัยและศาล build tab: ศูนย์ยุติธรรมชุมชน (L2), ศูนย์เยาวชนและลานกีฬา (L2), ศาลแขวง (L3), สำนักงานคุมประพฤติ (L3), เรือนจำ (L4), ศูนย์ฝึกอาชีพผู้พ้นโทษ (L4), ศาลอาญา (L5). Prisons are not yet forced to be far from housing.
- New ความปลอดภัย panel with the safety numbers and a prepare button for each event.
- Random events, deterministic per save: about one small event every 2 weeks and 1 to 2 big ones a year, by season: heavy rain flood (Jul-Oct), PM2.5 haze (Dec-Mar), heat-wave blackout (Apr-May), fire, road sinkhole, burst pipe, economic slowdown. Paying for preparation in advance halves the damage or avoids it. Emergencies (flood, heat, fire) drop the game to 1x with a notice. News lists each event.
- Numbers are in balance `safety` and `events`. Old saves load; all new fields are optional and validated.
- Not built yet: river and sea surge, rail breakdowns, district-level crime numbers, safety policies (night patrol, tourist-scam crackdown), response time by distance.
- Tests: src/sim/safety.test.ts.

## Phase 6 part 1: tourism and festivals · 2026-12-18

- New tourism buildings in a ท่องเที่ยว build tab: วัดเก่าแก่, ตลาดน้ำ (level 2), ตึกชมวิว (level 5) as attractions, and โฮสเทล (level 2), โรงแรม (level 3), โรงแรม 5 ดาว (level 4) as lodging.
- Tourists per day come from attractions, high season (Nov to Feb, +50%), city star rating (1 to 5 from environment, safety and happiness; a 5-star hotel helps) and a hotel tax above 2% that lowers arrivals. Rooms cap how many can stay. They pay sales tax through spending, and the hotel tax finally pays the city. Income shows in the daily cash panel and the new ท่องเที่ยว panel.
- A trailing 365-day tourist count now feeds city level 5 to 7 conditions.
- Three yearly festivals with readiness bars (fictional names: งานสาดน้ำริมคลอง 13 Apr, ลอยกระทงเมืองแสง 15 Nov, นับถอยหลังปีใหม่ริมแม่น้ำ 31 Dec). Readiness comes from bins, police and clinic coverage and bus stops. News alerts at 60 and 30 days; on the day a ready city earns the revenue times readiness and an unready one gets a chaotic-festival headline.
- All numbers in balance `tourism`. Old saves load.
- Not built yet in Phase 6: airport and bus arrival modes, beach nourishment and erosion, the island with ferry and bridge, marina, world-class events table, elevated rail, monorail, subway and station land value.
- Tests: src/sim/tourism.test.ts.

## Phase 5 part 2: levels 4-7, analytics, polls, calendar · 2026-12-18

- City levels now go to 7 (ชุมชน, ตำบล, อำเภอ, เมือง, นคร, มหานคร, มหานครโลก). Levels 4 to 7 need population (50,000 / 250,000 / 1,000,000 / 5,000,000) plus a quality condition (all four balance pillars at 50 / 65 / 70, tourists per year 1M / 5M / 30M) and pay 200M / 1,000M / 3,000M baht. Tourists do not exist yet (Phase 6), so level 5 and above cannot be reached until then. All numbers are in balance `progress`.
- New วิเคราะห์ panel: progress to the next level, 12 heatmap layers drawn on the map (red bad, green good), district report, history charts (people, happiness, balance, cash; one sample per 7 days, last 104 kept), quarterly polls, popularity.
- Elections every 4 years: popularity 50 or more wins a 20 million baht prize, otherwise budgets reset to 100%. No game over.
- New ปฏิทิน panel with days left to land tax, the yearly budget, central bank rate days, the poll and the election.
- Old saves load (all new fields optional and validated).
- Not built yet: the ending scene and unlimited mode after level 7, achievements.
- Tests: src/sim/progress.test.ts.

## Tidy bottom bar · 2026-12-18

- The bottom bar is now short: รื้อถอน, ย้อนกลับ, กลับเขตเริ่มต้น, 🏗 ก่อสร้าง, 📊 ข้อมูลเมือง, บ้าน, ร้านค้า.
- 🏗 ก่อสร้าง opens one drawer with category tabs (ถนนและทางเท้า, สาธารณูปโภค, ขยะ, บริการเมือง, ขนส่งมวลชน, ที่อยู่และทรัพย์สิน). It remembers the last tab.
- 📊 ข้อมูลเมือง opens a drawer with บริการเมือง, ฟ้องเมือง, ประชาชน, จราจร, การเงินเมือง, ที่ปรึกษา and สัญลักษณ์. Opening one closes the drawer. Only one drawer is open at a time.

## Phase 5 part 1: advisors, balance index, weekly news · 2026-12-18

- New ที่ปรึกษา panel with 9 advisors (finance, utilities, waste, environment, safety, health, education, housing, traffic). The top 3 actions are ranked by people affected x severity x urgency / cost, each with options sorted by price and a one-tap button that opens the tool with the best spot chosen and the camera moved there.
- City Balance Index (0 to 100): peace, happiness, sustainable revenue, environment. Staying at 70 or more for 30 days in a row pays the Livable City bonus of 20 million baht.
- Weekly news every 7 in-game days from 3 fictional papers (ข่าวเช้าบางกอก, เสียงชาวซอย, เดอะซิตี้โพสต์จำลอง), built from the week's real population, cash flow, complaints and index. The jokes only tease the city and the player's decisions. The last 36 items are kept.
- All numbers are in balance `insight`. Old saves load: `livable`, `news` and `weekPeople` are optional and validated.
- Not built yet in Phase 5: the extra city levels 4 to 7 with conditions and rewards, the analytics screen (12 heatmaps, district reports, history charts, polls, elections) and the yearly calendar.
- Tests: src/sim/insight.test.ts.

## Build menu and complaint app · 2026-12-18

- New bottom build drawer with Thai categories: ถนนและทางเท้า, สาธารณูปโภค, ขยะ, บริการเมือง, ขนส่งมวลชน, ที่อยู่และทรัพย์สิน. Every buildable tool is listed in one place at all times. Items are locked only by city level (balance `services.locks`), shown with a lock icon and the level needed, never by complaints. It is a bottom sheet on phones and a centred sheet on desktop.
- Complaint app (ฟ้องเมือง): "ดูจุด" moves the camera, the fix button (for example "จุดทิ้งขยะ") closes the panel and opens the matching tool with the nearest valid spot already chosen and the camera moved there, "ส่งทีมซ่อม" stays a 72-hour temporary fix.
- A complaint now closes only when its real cause is gone. The repair team no longer counts as closing it, so it is not counted twice when the relief ends.
- Stats: average resolve time is in game hours and shown as days and hours. Satisfaction is the share of all complaints that were resolved, weighted by how fast (full credit within 24 hours, falling to 30% at 96 hours, never zero), so 7 of 11 resolved is no longer 0%. Weights are in balance (`satisfyFloor`, `satisfySlow`).
- Old saves load: the new `score` field is optional and old closed complaints get the floor weight.
- Not built: crossings (no crossing tool exists in the game yet).
- Tests: src/sim/complaints.test.ts.

## Readable buildings · 2026-12-18

- Each building tier has its own silhouette: wooden house (orange gabled roof, 1 floor), townhouse (2 floors, flat roof, balcony), shophouse (3 floors, shop front, striped awning, sign, rooftop tank), 5-floor apartment block (rooftop plant), small shop (one floor, striped awning, yellow sign).
- Tap or click a building (with no tool selected) to open a Thai info panel: type and tier, residents, jobs, income and sales tax per day, rent, happiness, and the reason for each "!" warning with a suggested fix.
- New legend button (สัญลักษณ์) lists every building type with an icon, Thai name and a short look hint.
- On desktop, hovering any building shows a tooltip with its name.
- Old saves load unchanged: only rendering and UI changed.
- Not built yet: mall, office and condo tower, because those building types do not exist in the game until a later phase; the legend says so.
- Tests: src/sim/inspect.test.ts.

## Two clocks and all-day traffic · 2026-12-18

- Split time into a visual clock (sun, lights, traffic, rush hours: 1 day = 12 real minutes at 1x, 4 at 3x, 72 seconds at 10x) and the economy calendar (date, taxes, rents, loans: unchanged, a year is about 48 minutes at 3x). The HUD shows the calendar date with the visual time of day. Both follow pause, 1x, 3x and 10x. All clock numbers are in `clock` in balance.ts.
- Old saves have no visual clock and start it from the calendar hour, so they still load. A new optional `vhour` field is validated.
- Traffic never empties: demand curve 15% at 01:00-05:00, 100% at 07:00-09:00 and 17:00-19:00, 50-70% in between (balance `traffic.profile`).
- Vehicles now drive a real trip from home to work or shop (and back in the evening), slow in jams, grow in at the start and shrink out on arrival instead of popping. Vehicle count scales with population.
- Taxis, delivery trucks and motorbikes take a larger share at night.
- Active vehicles are capped per quality preset (120, 300, 600), halved in battery saver, and far vehicles are drawn as dots. Mobile FPS has not been measured on a real phone.
- New tests for the demand curve, clock conversion and vehicle rules.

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
