# Phase 1 — Research Gaps, Unknowns & Phase 2 Blockers

- **Verification Date:** `2026-12-29`
- **Active Game Build Baseline:** Steam Build `27672270` (~`2026-12-25`)
- **Rule Applied:** Every unverified item below is explicitly flagged `unknown` or `null` until backed by primary evidence.

---

## 1. Unresolved Source, Naming & Licensing Gaps

| Gap ID | Category | Unknown / Open Question | Priority | Next Verification Step |
| --- | --- | --- | --- | --- |
| `GAP-SRC-01` | Prompt Source | Exact canonical URL for **`"UNOFFICIAL robrun"`** (`FAN-02`). Search did not resolve a unique standalone domain. | High | Confirm URL with user before auditing. |
| `GAP-SRC-02` | Prompt Source | Exact canonical URL for **`"ROB RUN Map Wiki"`** (`FAN-03`). Search did not resolve a unique standalone domain. | High | Confirm URL with user before auditing. |
| `GAP-SRC-03` | Source Audit | Manual page-by-page verification of `robots.txt`, Terms of Use, last-updated dates, and actual page counts for `robrun.city`, `robrun.pro`, `pro-robrun.ru`, `robvaultdb.com`, `robrun.info`, `robrundatabase.com`, `robrundb.com`, `robrunwiki.com`, `robrunmeta.com`, `robruncompanion.com`, and the exact Fandom ROB RUN subdomain slug. | Medium | Manual browser inspection (no automated scraping). |
| `GAP-SRC-04` | API / IP | MetaForge public API (`https://metaforge.app/api/...`): verify whether `rob-run` JSON endpoints are live, inspect exact schema fields, and confirm whether responses carry copyrightable Kefir assets (icons, descriptions). | Medium | Manual read of official MetaForge API documentation; assess legal clearance before any import. |
| `GAP-SRC-05` | Community Docs | Direct canonical URLs for player-maintained Google Sheets (item-value/route spreadsheets referenced on `r/robrun`), open Discord docs, and an authoritative YouTube creator/video index (`COM-03`, `COM-04`). | Medium | Manual community check (user-provided links or authenticated browsing). |
| `GAP-SRC-06` | Official Channels | Uninspected archive of official Discord (`discord.gg/robrun`), X/Twitter (`@ROBRUNGame`), and full Kefir Helpshift article list (`OFF-04`–`06`). | Medium | Manual authenticated review where relevant to contested facts. |
| `GAP-SRC-07` | Branding / Legal | Naming collision with existing **`robruncompanion.com`** and trademark considerations around `"ROB RUN"`. | High (before Phase 6) | Pick a distinct project/domain name and retain prominent unofficial disclaimer. |

---

## 2. World, Geography & Coordinate System Gaps

- **Global Desert State (10 Districts / ~510 Plots):** Need exact verified list of all 10 district names (only *Dustbowl* Level 1 and *Highlands* Level 3 were surfaced in summaries), tier assignments, tax rates, reservoir/harvest bonuses, district center coordinates, and plot counts totaling the reported ~510 plots.
- **Looty Bay Complete Structure Inventory:** Reported as "~28+" robbable structures across 3 islands / 4 districts. Need exact verified building names, floor counts (basements, upper floors, roofs), entry/exit points, hiding bushes/containers, security cameras, and security panels.
- **District Alias Conflict:** Resolve **`Palmside` vs. `Parkside`** directly against the in-game map label.
- **Other World Hubs:** Verify complete room/zone inventories for **Lenny's Motel**, **Sales Center & Hangars**, and **County Prison** (cells, yard, gym, task boards, tattoo master, escape routes).
- **Coordinate System Standard:** Under strict ToS-safe mode (no ripping map meshes/coordinates from game binaries), Phase 3/5 cannot assume internal Unity world coordinates exist or are legally extractable. A transparent local schematic coordinate grid (calibrated from player-observed reference screenshots/landmarks) must be defined before plotting any coordinates—never fabricated.

---

## 3. Entity & Mechanics Gaps (Mapped to the 12 Phase 3 Baseline Domains)

1. **World & Navigation:** Fast-travel/shortcut mechanics between Desert State, Looty Bay, Sales Center, and Prison; road/bridge/tunnel topology; world boundaries.
2. **Looty Bay:** Exact building-by-building container counts (cabinets, drawers, lockers, shelves, desks, safes), hiding spots (dumpsters/wardrobes vs. bushes), and security infrastructure.
3. **Keys & Locks:** Full verified catalog of 30+ keys/keycards/ID cards; explicit proof distinguishing buildings requiring keys from searchable-only buildings; complete color-coded Gas Station / convenience-store room mapping; fixed vs. random spawn classification; independent verification of **Yacht Key** ($2,000,000 sell value, no door lock); mask/Criminal Mode requirement verification; padlock UI behavior.
4. **Cargo & Events:** Complete list of cargo types; *Valuable Cargo* city event trigger rules and cooldowns; permanence vs. seasonal removal of Dec 18 Christmas Gift Boxes & gift-box cargo; exact cash payout difference between **Smuggler** (sealed) and **Cargo Workbench** (opened) across builds.
5. **Items & Equipment:** Verification of exact current item count (~495+ reported by MetaForge) as of Build `27672270`; complete attributes for weapons, ammo, armor/bags, tools, medical/consumables, grow-room/chem-lab drugs, valuables, collectibles, crafting mats, and base-building parts.
6. **Vehicles & Transport:** Complete vehicle roster (only Longhorn Titan & police cruisers directly named in Phase 1 summaries), seating counts (confirming Dec 18 police car `4 → 2` change across variants), spawn points, garages, parking terminals, trunk capacities, fuel/maintenance, and upgrade parts.
7. **Bases & Settlements:** Plot rental/tax costs, *Eviction Right* barter recipe and timer (re-introduced Dec 18 with increased cost/time), build/upgrade recipes, defense structures (barbed-wire damage rules), and raid mechanics (green/purple/gold decoders & fuses).
8. **Clans & Territories:** Clan creation/limits, conquest point locations and schedules, district control rules, exact reservoir harvest bonus percentages, and settlement owner anonymity rules (Dec 4 patch).
9. **NPCs & Services:** Resolution of **`Lenny` vs. `Larry`** naming conflict; full roster of traders, fences, smugglers, informants, money launderers, tattoo masters, and Debt Collectors' Van; exact barter recipes (including Action Camera II Level 3 Notoriety charge requirements).
10. **Progression & Missions:** Full verification of the reported 173 shipments tree; exact jail-time unlock thresholds under the Dec 4 **40-year per-server cap**; Battle Pass tiers/rewards; Prison task board missions; collection tables; Federal Raid wipe conversion formula (liquid wealth → jail time).
11. **Gameplay Mechanics & Server Authority:** Exact health/damage/armor formulas, Notoriety levels (including Dec 10 Solo/Mixed level 5 start bonus), alarm/camera/stealth detection ranges, arrest/surrender (`Q` key) vs. bank bribe vs. death loss rules, regional 7-day wipe schedules, and confirmation of which loot probabilities/spawn tables are **strictly server-authoritative** (unrecoverable from client files even in principle).
12. **Updates & Version History:** Full build-ID-to-changelog mapping between Build `26509119` (`2026-11-07`) and Build `27672270` (~`2026-12-25`), plus check whether any hotfixes or manifest updates shipped between `2026-12-25` and `2026-12-29`.

---

## 4. Phase 2 Execution Summary & Remaining Blockers

### Local Steam Installation & Phase 2 Status (`2026-12-29`)
- **Initial default-path check:** Not found in `C:\Program Files (x86)\Steam`, `D:\SteamLibrary`, or `E:\SteamLibrary`.
- **User-supplied path:** `D:\Steam\steamapps` — **found `ROB RUN` (`AppID 4262460`, Build `27754565`, updated `2026-12-29 18:59:04 +08:00`)** at `D:\Steam\steamapps\common\Rob Run`.
- **Phase 2 completed in Strict ToS-Safe Mode:**
  - [04-game-file-analysis.md](file:///d:/RobRun_Companion/research/04-game-file-analysis.md)
  - [05-asset-inventory.md](file:///d:/RobRun_Companion/research/05-asset-inventory.md)
  - [06-game-data-structures.md](file:///d:/RobRun_Companion/research/06-game-data-structures.md)
- **User confirmations recorded:** Extra URLs for `"UNOFFICIAL robrun"` / `"ROB RUN Map Wiki"` = **`None`** (kept `UNVERIFIED` rather than guessed); local in-game screenshots/verification available = **`nope`**.

### Resolved by Phase 2 (`GAME-DERIVED`, Build `27754565`)
- Exact active build (`27754565`), Unity version (`6000.3.29f1`), Addressables (`2.10.3`), build/catalog hashes, and anti-cheat/obfuscation stack (`EAC`, `IL2CPP`, `GUPS.Obfuscator.dll`).
- Complete filesystem inventory (`21` dirs, `528` files, `412` `.bundle` archives: `140` named + `272` hash-named) confirming **`0` loose JSON/CSV/XML/SQLite data tables or loose item/map images**.
- Domain taxonomy from plain-text `link.xml`: **`132` `Models` types**, **`37` `ItemType` view types**, **`17` weapon bundle slugs**, **`10` car bundle slugs + `vehicles-helicopters`**, **`43` numbered mask bundles**, **`6` localization locales**, **`5` workbench families**, and the **dual map architecture** (`Game.Realm.Map`/`Sectors` + `Game.Battle.Map`/`Markers` with height indicators).

### Still Blocked / Open Entering Phase 3
1. **Packed binary & server-authoritative data:** Exact localized display names, item prices, weapon stats, drop rates, spawn tables, key-to-door ID links, internal coordinates, and Build `27754565` changelog delta remain inaccessible under Strict ToS-Safe Mode (and partly server-authoritative).
2. **Unresolved Phase 1 conflicts (no in-game screenshots available):** `Lenny` vs. `Larry`, `Palmside` vs. `Parkside`, Smuggler vs. Cargo Workbench payouts, and exact live status of helicopters/newly discovered workbench types (`CargoCharge`, `CargoProduction`, `CargoExchange`, `CryptoWorkbench`).
3. **Deliverables held back pending Phase 3 approval:** `database/master-entity-inventory.csv`, `database/entity-categories.md`, `database/entity-relationships.md`, `database/unknown-entities.md` *(Phase 3)*, plus all Phase 4–6 schemas, maps, backend, and frontend code.
