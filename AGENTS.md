Read docs/design.md before each task. It is authoritative. References are docs/*.webp. Run npm test and npm run build. Regenerate table constants with node scripts/balance.mjs after design edits.
GAME RULES
- Pillars: always a clear next goal; every problem is visible on the map; every number can be clicked to see its causes; the city keeps creating new problems as it grows; the player never waits.
- All UI text in Thai (Noto Sans Thai), strings in src/i18n/th.ts. Currency THB.
- Time: 1 in-game hour = 1 real second at 1x. Speeds pause, 1x, 3x (default), 10x. Auto-drop to 1x on fire, flood, or when cash will go negative within 3 days. Button "fast-forward until I can afford this". Smooth day/night at every speed.
- Instant building: everything the player builds is finished instantly (build animation 1 s max). Private buildings appear in zones 2-3 s after demand exists at 3x. Undo up to 10 actions with full refund. No timers anywhere.
- Money: normal mode starts with 100,000,000 THB and one district; neighbouring districts are bought one at a time with rising prices. Taxes and rents arrive every in-game day; land tax every April. No game over from bankruptcy (forced emergency loan and popularity loss instead).
- Systems to build across phases (details in docs/design.md): zones and building tiers, city-owned rentals and land value, taxes incl. locked hotel tax, banking and credit rating, import/export, farming and industry chains, utilities incl. drainage capacity in mm/h, services with travel-time coverage, crime and justice (icons and statistics only, no violent imagery, courts independent), traffic with lights and rush hours, public transport, tourism with beach and island, festivals and world-class events with fictional names, calendar with readiness bars, citizens with income classes and groups, happiness, complaint app, 9 advisors, City Balance Index, weekly news from 3 fictional papers, analytics, 7 city levels, random events.
- Satire in the news mocks only the city and the player's decisions, never real people, parties, religions or groups.
- Controls: mouse+keyboard on desktop; on touch, tap to select then tap a confirm button (no drag-to-build). Buttons 44 px or larger. Portrait and landscape. Bottom tool drawer on mobile, side panels on desktop.
- Save: autosave to localStorage every in-game day; export/import a save file or code to move between PC and phone. PWA installable and playable offline.

VISUAL TARGET
Semi-realistic 3D Bangkok seen from a drone, matching docs: Yaowarat-style gate with tuk-tuks; central park lake with skyline; business district with elevated rail over a jammed avenue; elevated station with a curved roof; a mall beside the skytrain; riverside towers lit gold at a purple sunset; a convenience store at night with parked motorbikes and a street-food cart. Bright hazy daylight, warm sunsets, neon nights, rain reflections, flood water on streets, PM2.5 haze. Bangkok details: tangled overhead cables, Thai shop signs, spirit houses, red-white kerbs, Thai flags on lamp posts, red-cream buses, yellow-green taxis, tuk-tuks, long-tail boats, temple roofs. Fictional names for every shop, mall, bank, hotel and brand; landmarks may echo real shapes but are not copies; do not imitate any existing game's logo or font. Assets: procedural buildings plus CC0 models only (for example Kenney, Quaternius, Poly Haven), credited in CREDITS.md.

CODING RULES
- Modules: src/sim, src/render, src/ui, src/config, src/i18n. Simulation runs in a Web Worker with a fixed tick, separate from rendering.
- Rendering: instanced meshes, LOD, frustum culling, quality presets low/medium/high (mobile defaults to medium), vehicles as dots at far zoom, battery-saver mode.
- Pure functions for simulation with Vitest tests for economy, happiness and traffic capacity. No magic numbers outside balance.ts.
- The game must stay playable after every task. Update CHANGELOG.md. One pull request per task.
