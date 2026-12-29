# Phase 1 — Existing ROB RUN Ecosystem Resources

- **Audit Phase:** Phase 1 — Ecosystem Audit
- **Verification Date:** `2026-12-29`
- **Active Game Build Baseline:** Steam Build `27672270` (~`2026-12-25`, Depot `4262461`)
- **Historical Reference Build:** Steam Build `26509119` (`2026-11-07`, Depot `4262461`, outdated manifest-only update with no official patch notes)
- **Compliance Mode:** Manual cited synthesis only — **no automated scraping, bulk copying, or binary decompilation performed**.
- **Phase 1 Confidence Tier Note:** Zero `GAME-DERIVED` records are present in this document. No local game files were extracted or inspected during Phase 1.

> **Disclaimer:** Legal, Terms of Service, and licensing notes below are preliminary research findings—not binding legal advice.

---

## Section A — Official Sources & Telemetry Mirror

### `OFF-01` — Steam Store Page (`ROB RUN`)
- **Title / Platform:** ROB RUN on Steam Store
- **Canonical URL / Domain:** `https://store.steampowered.com/app/4262460/ROB_RUN/`
- **Confidence Tier:** `OFFICIAL`
- **Applicable Game Version / Build:** Early Access (`2026-11-04` to current Build `27672270`)
- **Verification Date:** `2026-12-29`
- **Screenshot Ref:** `null`
- **Original Observation:** Official storefront listing for **ROB RUN** (AppID `4262460`), free-to-play online multiplayer crime sandbox developed and published by **Kefir**, released into Early Access on `2026-11-04` on Windows PC. Discloses Easy Anti-Cheat (EAC) usage.
- **Licensing / ToS Status:** Governed by the Steam Subscriber Agreement (Section 3 restricts reverse-engineering, decompiling, copying, and redistribution) and Kefir Terms & Conditions.
- **Limitations & Utility:** Authoritative anchor for official title, publisher, AppID, Early Access launch date, and anti-cheat disclosures. Does not publish granular entity tables, coordinates, or loot probabilities.

### `OFF-02` — Steam News & Official Patch Notes Hub
- **Title / Platform:** ROB RUN News Hub on Steam
- **Canonical URL / Domain:** `https://store.steampowered.com/news/app/4262460`
- **Confidence Tier:** `OFFICIAL`
- **Applicable Game Version / Build:** Early Access (`2026-11-04` to `2026-12-25`)
- **Verification Date:** `2026-12-29`
- **Screenshot Ref:** `null`
- **Original Observation:** Hosts developer announcements, anti-cheat updates (mass ban waves blocking 200,000+ accounts, HWID ban testing, restricted/veteran servers checking Secure Boot / TPM 2.0), and gameplay patches. Cross-referencing official Steam news with third-party patch chronologies yields the following verified timeline:

| Date | Build / Event | Key Documented Changes (Summary) | Confidence |
| --- | --- | --- | --- |
| `2026-11-04` | Early Access Launch | Public launch on Steam (Windows PC). Base business payouts increased; level 1 plots required formal titles. | `OFFICIAL` |
| `2026-11-07` | Build `26509119` (Depot `4262461`) | Manifest-only update; **no official patch notes published**. Now **outdated**. | `COMMUNITY-VERIFIED` (SteamDB) |
| `2026-11-17` | Patch | Profanity filter for character names; more prominent death-screen Report button; **Shipments added to Lenny's context menu**; Battle Pass/progress persists across region switches; Y-axis invert option; daily/total jail-time tracking limits; updated ban policies. | `OFFICIAL` |
| `2026-11-20` | Patch | Expanded cheat detection; network optimizations; online friends list indicator in server browser; pre-checks for vacant police slots before kit selection. | `OFFICIAL` |
| `2026-12-01` | Patch / Restricted Servers | Separate restricted servers with minimum account jail time / monetization tiers; hardware ban testing; Streamer Mode (OBS/Streamlabs). | `COMMUNITY-REPORTED` (corroborated across `coe.gg` & `robruncompanion.com`; exact Steam post text not directly archived here) |
| `2026-12-04` | Patch | Hard cap of **40 cumulative progression years** on Jail Time per server; voice chat blocked inside hiding containers (dumpsters/wardrobes); settlement owner nicknames hidden from non-allies/non-clanmates; enhanced Secure Boot / TPM 2.0 prompts. | `COMMUNITY-REPORTED` (corroborated across `coe.gg` & `robruncompanion.com`) |
| `2026-12-10` | Experimental Solo Mode Update | Temporary Solo mode variant in Looty Bay (3 cops, no party queue); mixed-mode solo players given Notoriety level 5 start bonus. | `COMMUNITY-REPORTED` (corroborated across `coe.gg` & `robruncompanion.com`) |
| `2026-12-11` | Hotfix | Limited matchmaking mixing between servers with vastly different wipe ages; mixed-mode police presence reverted to **4 cops**. | `COMMUNITY-REPORTED` (corroborated across `coe.gg` & `robruncompanion.com`) |
| `2026-12-18` | Christmas / December Update | Holiday decorations, openable gift boxes, gift-box cargo variants, *Valuable Cargo* high-value drop chance; police cruiser seating reduced **4 → 2**; movement speed tuned for consumables; cash/bank mixed payment options; barbed-wire fence damage; raid-block surrender & item-destruction restrictions; *Eviction Right* returned to barter with higher cost/time. | `COMMUNITY-VERIFIED` (Steam News / MetaForge / `robruncompanion.com`) |
| `2026-12-25` | Build `27672270` (Christmas Day Hotfix) | Minor backend fix following short restart for bug fixes and server stability. **Latest verified Steam build as of `2026-12-29`.** | `COMMUNITY-VERIFIED` (SteamDB / MetaForge) |

- **Licensing / ToS Status:** Official Valve/Kefir public announcements; facts and version dates may be cited with attribution. Do not copy full promotional articles verbatim.
- **Limitations & Utility:** Primary authoritative changelog source. Hotfixes and manifest-only builds frequently omit undocumented balance tweaks.

### `OFF-03` — Kefir Official Website & Terms and Conditions
- **Title / Platform:** Kefir Games Corporate Website & Terms
- **Canonical URL / Domain:** `https://kefirgames.com/`
- **Confidence Tier:** `OFFICIAL`
- **Applicable Game Version / Build:** All Kefir services (including ROB RUN Early Access)
- **Verification Date:** `2026-12-29`
- **Screenshot Ref:** `null`
- **Original Observation:** AP KEFIR LTD's standard Terms and Conditions grant users a limited, non-exclusive, revocable, non-transferable license strictly for personal, non-commercial use. Section 1 prohibits modifying, translating, reverse-engineering, reverse-compiling, decompiling, disassembling, creating derivative works, reproducing/copying assets, using automated data-gathering/data-mining tools (spiders, crawlers, bots, scripts), and creating/maintaining unauthorized connections or emulators without express written consent. No permissive Kefir Fan Content Policy was found during search.
- **Licensing / ToS Status:** Proprietary — all IP ("Kefir Content") retained by Kefir/licensors.
- **Limitations & Utility:** Defines the hard legal/contractual boundary for Phase 2 and asset handling across this project.

### `OFF-04` — Kefir ROB RUN Help Center (Helpshift)
- **Title / Platform:** Kefir Help Center — ROB RUN
- **Canonical URL / Domain:** `https://kefirgames.helpshift.com/hc/en/14-rob-run/`
- **Confidence Tier:** `OFFICIAL`
- **Applicable Game Version / Build:** Early Access (`2026-11` to `2026-12`)
- **Verification Date:** `2026-12-29`
- **Screenshot Ref:** `null`
- **Original Observation:** Official customer-support knowledge base containing ROB RUN links (Steam, Discord), ban policy references, and core rule documentation (including Federal Raid / weekly wipe framing).
- **Licensing / ToS Status:** Proprietary Kefir support portal.
- **Limitations & Utility:** High authority for support rules, wipe/ban policies, and official channel links; individual article catalog was not exhaustively enumerated in Phase 1 (`unknown`).

### `OFF-05` — Official ROB RUN Discord Server
- **Title / Platform:** Official Discord (`robrun`, backup `kefirgames`)
- **Canonical URL / Domain:** `https://discord.gg/robrun` (backup: `https://discord.gg/kefirgames`)
- **Confidence Tier:** `UNVERIFIED` (link `OFFICIAL` via Helpshift; internal channel contents not audited)
- **Applicable Game Version / Build:** `unknown`
- **Verification Date:** `2026-12-29`
- **Screenshot Ref:** `null`
- **Original Observation:** Official invite links confirmed via Kefir's Help Center (`OFF-04`). Internal channels, FAQs, bug-report threads, and announcement archives are login-gated and were not inspected.
- **Licensing / ToS Status:** Governed by Discord ToS and Kefir server rules; do not scrape or redistribute private user messages.
- **Limitations & Utility:** Potentially rich source for real-time hotfix notes and dev Q&A, but requires manual authenticated browsing to verify specific claims.

### `OFF-06` — Official X (Twitter) Account
- **Title / Platform:** `@ROBRUNGame` on X / Twitter
- **Canonical URL / Domain:** `https://twitter.com/ROBRUNGame`
- **Confidence Tier:** `UNVERIFIED` (account existence referenced via community directories; post archive not audited)
- **Applicable Game Version / Build:** `unknown`
- **Verification Date:** `2026-12-29`
- **Screenshot Ref:** `null`
- **Original Observation:** Listed in third-party game directories as ROB RUN's official X/Twitter handle. Full post chronology and exact announcements were not directly inspected in Phase 1.
- **Licensing / ToS Status:** X/Twitter Terms of Service; official posts belong to Kefir.
- **Limitations & Utility:** Secondary alert channel for downtime notices and teasers; confirm directly before citing specific posts.

### `OFF-07` — SteamDB Tracker (App `4262460`)
- **Title / Platform:** SteamDB — ROB RUN
- **Canonical URL / Domain:** `https://steamdb.info/app/4262460/` and `https://steamdb.info/app/4262460/patchnotes/`
- **Confidence Tier:** `COMMUNITY-VERIFIED` (third-party telemetry mirroring official Steam depot/manifest metadata)
- **Applicable Game Version / Build:** Early Access (`2026-11-04` to Build `27672270` ~`2026-12-25`)
- **Verification Date:** `2026-12-29`
- **Screenshot Ref:** `null`
- **Original Observation:** Identifies Steam AppID `4262460`, main Depot `4262461`, Unity Engine, Easy Anti-Cheat / Epic Online Services SDK, peak concurrent players (>549,000 in Nov 2026), outdated Build `26509119` (`2026-11-07`, manifest-only, no patch notes), and latest verified Build `27672270` (~`2026-12-25`).
- **Licensing / ToS Status:** Third-party non-affiliated tracking database; cite factual build IDs/dates manually without automated scraping.
- **Limitations & Utility:** Essential backbone for objective version tracking and detecting silent depot updates without developer changelogs. Does not expose server-side rules or in-game entity catalogs.

---

## Section B — Named Baseline Fan Databases & Wikis (Prompt-Specified)

### `FAN-01` — RobRun City
- **Title / Platform:** *ROB RUN Wiki & Database (Robrun Wiki) – Map, Items, Guides*
- **Canonical URL / Domain:** `https://robrun.city`
- **Confidence Tier:** `COMMUNITY-REPORTED` (third-party fan database; claims game-file provenance without independently auditable citations)
- **Applicable Game Version / Build:** `unknown` (exact build tags per page not directly verified)
- **Verification Date:** `2026-12-29`
- **Screenshot Ref:** `null`
- **Original Observation:** Independent, non-affiliated fan wiki and database for ROB RUN that explicitly states it is not affiliated with Kefir and indicates data is compiled from game files. Covers Looty Bay and the surrounding desert state with maps, item listings, guides, and gameplay utilities.
- **Licensing / ToS Status:** No open-data license confirmed (`unknown`). Self-reported reliance on extracted game files raises Kefir ToS / copyright exposure. Manual cited reference only; do not scrape or copy assets/tables.
- **Limitations & Utility:** High conceptual overlap with our target catalog; however, lack of build-level timestamps, record provenance, and explicit open licensing prevents direct ingestion. Exact page/item count strictly on `robrun.city` (vs. companion hubs) remains `unknown` pending manual site walkthrough.

### `FAN-02` — "UNOFFICIAL robrun" *(Unresolved Standalone Domain)*
- **Title / Platform:** `"UNOFFICIAL robrun"` (as named in initial prompt)
- **Canonical URL / Domain:** `unknown`
- **Confidence Tier:** `UNVERIFIED`
- **Applicable Game Version / Build:** `unknown`
- **Verification Date:** `2026-12-29`
- **Screenshot Ref:** `null`
- **Original Observation:** Web searches for `"UNOFFICIAL robrun"` / `"unofficial rob run"` did not resolve to a single uniquely verified standalone domain. Instead, unofficial fan branding overlaps across multiple active sites (`robrun.pro`, `robrun.info`, `robrunwiki.com`, `robrun.city`, `robvaultdb.com`), all displaying unofficial/non-affiliated disclaimers.
- **Licensing / ToS Status:** `unknown`
- **Limitations & Utility:** Cannot fabricate a URL mapping. Logged in [03-research-gaps.md](file:///d:/RobRun_Companion/research/03-research-gaps.md) for user confirmation of the exact site URL if a specific portal was intended.

### `FAN-03` — "ROB RUN Map Wiki" *(Unresolved Standalone Domain)*
- **Title / Platform:** `"ROB RUN Map Wiki"` (as named in initial prompt)
- **Canonical URL / Domain:** `unknown`
- **Confidence Tier:** `UNVERIFIED`
- **Applicable Game Version / Build:** `unknown`
- **Verification Date:** `2026-12-29`
- **Screenshot Ref:** `null`
- **Original Observation:** Did not resolve to a single distinct domain carrying the exact name `"ROB RUN Map Wiki"`. Interactive map wiki functionality is distributed across `metaforge.app/rob-run`, `wikily.gg/rob-run`, `robrun.city`, `robrun.info`, `robrun.pro`, `robrundb.com`, and Fandom's ROB RUN Wiki.
- **Licensing / ToS Status:** `unknown`
- **Limitations & Utility:** Cannot guess or conflate with another domain. Logged in [03-research-gaps.md](file:///d:/RobRun_Companion/research/03-research-gaps.md) for user URL confirmation.

### `FAN-04` — Wikily ROB RUN
- **Title / Platform:** Wikily — ROB RUN Wiki (operated by NX Software)
- **Canonical URL / Domain:** `https://wikily.gg/rob-run`
- **Confidence Tier:** `COMMUNITY-REPORTED` (structured fan wiki; some pages lack build stamps)
- **Applicable Game Version / Build:** Early Access (`2026-11` onward; exact per-page build `unknown`)
- **Verification Date:** `2026-12-29`
- **Screenshot Ref:** `null`
- **Original Observation:** Observed indexed paths and content categories including:
  - Guides & info: `/en/beginners-guide`, `/en/game-settings`, `/en/battle-pass`, `/en/collections`, Grand Heists guide, jail-time unlocks & wipes.
  - Maps: Looty Bay interactive tiled map (`/en/loot-map`, jewelry/alcohol/cash/gold/safes/safe keys/ATMs/shops/banks/hotels) and Settlement tiled map (rental plots, parking terminals, Debt Collectors' Van).
  - Item/combat stats: Weapons List (damage, fire rate, magazine capacity, range) and trailer stats.
  - Tools: Weed Farm / Grow Room calculator, raid/decoder planning tools, and companion app/overlay preview.
- **Licensing / ToS Status:** Proprietary personal-use Terms of Service (NX Software): revocable, non-exclusive, non-transferable personal access only. Standard privacy policy covers accounts/IPs/interaction logs. **No open dataset license; do not scrape or copy tables, images, or map tiles.**
- **Limitations & Utility:** Strong reference for cross-checking weapon stat fields, collection tables, and Grow Room variables manually. No public JSON API identified (`unknown`).

### `FAN-05` — `robrun.pro` & Sibling `pro-robrun.ru`
- **Title / Platform:** *ROB RUN Wiki — guides, items, map, shipment planner* (`robrun.pro`) / *Pro ROB RUN* (`pro-robrun.ru`)
- **Canonical URL / Domain:** `https://robrun.pro` and `https://pro-robrun.ru`
- **Confidence Tier:** `COMMUNITY-REPORTED`
- **Applicable Game Version / Build:** Early Access (`unknown` exact per-page build tags)
- **Verification Date:** `2026-12-29`
- **Screenshot Ref:** `null`
- **Original Observation:** Unofficial fan wiki/tool hub (non-affiliated disclaimer) featuring an item database (weapons, gear, valuables, drugs, base-building parts with rarity, buy/sell, and unlock prices), Looty Bay interactive map (building layouts, key/keycard spawns, smuggler spots, ATMs), Lenny's Shipments Planner, Fuse & Decoder raid calculator, and Grow Room / Chemical Lab calculators. Uses standard cookies, analytics, and ad networks (e.g., Google AdSense).
- **Licensing / ToS Status:** No open dataset license or public API confirmed (`unknown`). Editorial/compiled content cannot be scraped or bulk-copied.
- **Limitations & Utility:** Very useful manually for identifying calculator inputs (decoders, fuses, shipment costs, grow timers). Exact ownership/sync relationship between `robrun.pro` (EN) and `pro-robrun.ru` (RU) is `unknown`.

---

## Section C — Additional Discovered Fan Databases, Wikis & Guide Hubs

### `FAN-06` — MetaForge ROB RUN
- **Title / Platform:** MetaForge — ROB RUN Companion, Maps, Database & Public API
- **Canonical URL / Domain:** `https://metaforge.app/rob-run` (API base documented at `https://metaforge.app/api/...`)
- **Confidence Tier:** `COMMUNITY-VERIFIED` (widely referenced across Steam guides, Reddit, and YouTube; some individual labels conflict with official notes—see `02-source-comparison.md`)
- **Applicable Game Version / Build:** Early Access through December 2026 updates (notes Dec 18 & Dec 25 updates)
- **Verification Date:** `2026-12-29`
- **Screenshot Ref:** `null`
- **Original Observation:** Most feature-complete ecosystem hub discovered:
  - **Interactive Maps (2D & 3D):** Looty Bay (three islands, ATMs, safes, loot, conquest points), Sales Center, Lenny's Motel, County Prison (cell blocks, yard, gym, task boards, tattoo masters), and global Settlements/State map (10 desert districts, ~510 rentable plots, taxes, district centers).
  - **Item Database:** ~495+ cataloged items across rarities (Common, Uncommon, Epic, Legendary, Exotic), slot values, icons, sell prices, and descriptions covering weapons, armor/bags, keys/tools, valuables/electronics, drugs/medicine, vehicles/car upgrades, and base building.
  - **Planners & Trackers:** Shipments unlock tree (173 shipments; referred to as *Larry's* tree in MetaForge summaries—see naming conflict), heist planner, jail-time calculator, server status/clan timers, patch notes, and leaks.
  - **Public API Documentation:** MetaForge documents a free JSON API (`https://metaforge.app/api/...`) requiring visible attribution linking to `metaforge.app`, local caching, and a custom `User-Agent` header with project name + contact info. Rate limits: `20 req/min` per IP without key, or isolated limit via `X-API-Key` (`HTTP 429` + `Retry-After` when exceeded).
- **Licensing / ToS Status:** MetaForge API allows developer use under attribution/caching/rate-limit rules, **but** exact `rob-run` API endpoint paths and upstream copyright status of game-extracted icons/descriptions remain uninspected (`unknown`). Do **not** blindly import Kefir-owned icons/descriptions via MetaForge API without clearing IP/licensing first.
- **Limitations & Utility:** Strongest benchmark for feature completeness and world scope (proving ROB RUN spans far beyond Looty Bay). Record-level provenance and version-diffing are still limited compared to our target architecture.

### `FAN-07` — RobVaultDB
- **Title / Platform:** RobVaultDB
- **Canonical URL / Domain:** `https://robvaultdb.com`
- **Confidence Tier:** `COMMUNITY-REPORTED`
- **Applicable Game Version / Build:** `unknown`
- **Verification Date:** `2026-12-29`
- **Screenshot Ref:** `null`
- **Original Observation:** Community database and toolkit promoted on `r/robrun`, offering interactive maps (key/keycard filters), searchable item catalog and pricing (including fence/laptop values), crafting/production guides, tier lists, shipment trackers, talent tree planners, and a jail-time calculator.
- **Licensing / ToS Status:** No open-data license or public API confirmed (`unknown`).
- **Limitations & Utility:** Useful secondary cross-check for pricing, talent trees, and key-filter taxonomy. Update cadence and data sourcing method are `unknown`.

### `FAN-08` — ROB RUN Info
- **Title / Platform:** *ROB RUN Info — game wiki: items, map, planner*
- **Canonical URL / Domain:** `https://robrun.info`
- **Confidence Tier:** `COMMUNITY-REPORTED`
- **Applicable Game Version / Build:** `unknown`
- **Verification Date:** `2026-12-29`
- **Screenshot Ref:** `null`
- **Original Observation:** Unofficial fan wiki with item listings, interactive map, Base & Plot guides, Q&A pages, and Grow Room/Chemical Lab tools. Explicitly states Kefir owns all game IP while the site claims ownership only over its original code, layout, and compiled structure.
- **Licensing / ToS Status:** Proprietary site code/compilation; no open dataset license confirmed (`unknown`).
- **Limitations & Utility:** Confirms structural categories (Base & Plot, Q&A) and non-affiliation conventions. Overlapping feature set with `robrun.pro` and `robrun.city`.

### `FAN-09` — Secondary Fan Database & Companion Domains
- **Title / Platform:** `robrundatabase.com`, `robrundb.com`, `robrunwiki.com`, `robrunmeta.com`, `robruncompanion.com`
- **Canonical URL / Domain:** `https://robrundatabase.com`, `https://robrundb.com`, `https://robrunwiki.com`, `https://robrunmeta.com`, `https://robruncompanion.com`
- **Confidence Tier:** `COMMUNITY-REPORTED` (search-indexed existence & snippets only; not individually audited page-by-page)
- **Applicable Game Version / Build:** Early Access (`robruncompanion.com` reflects Nov 4 – Dec 18, 2026 patch history; others `unknown`)
- **Verification Date:** `2026-12-29`
- **Screenshot Ref:** `null`
- **Original Observation:** Ecosystem has fragmented rapidly since launch into multiple overlapping database/wiki sites offering similar Looty Bay maps, item tables, money-laundering/jail calculators, and patch trackers. **`robruncompanion.com` directly collides with the local folder/working title `RobRun_Companion`.**
- **Licensing / ToS Status:** `unknown` across all five domains; assume proprietary until verified.
- **Limitations & Utility:** `robruncompanion.com` is helpful for patch chronology cross-checking (manual only). Individual accuracy, maintenance status, and possible shared templates across these domains remain `unknown`.

### `FAN-10` — ROB RUN Wiki on Fandom
- **Title / Platform:** ROB RUN Wiki (Fandom)
- **Canonical URL / Domain:** `fandom.com` (exact ROB RUN subdomain slug not independently verified directly in this turn — `unknown`)
- **Confidence Tier:** `COMMUNITY-REPORTED`
- **Applicable Game Version / Build:** `unknown`
- **Verification Date:** `2026-12-29`
- **Screenshot Ref:** `null`
- **Original Observation:** Basic community wiki pages and map references exist on Fandom, with notably thinner technical depth than MetaForge, RobVaultDB, Wikily, or `robrun.pro`.
- **Licensing / ToS Status:** Fandom communities typically publish original prose under CC BY-SA, **but** the specific wiki's license footer was not directly inspected (`unknown`). Game images/names remain Kefir's IP.
- **Limitations & Utility:** Low current coverage; confirm exact URL and license notice manually before any reuse or citation.

### `FAN-11` — Editorial Guide Sites & Server Wipe Trackers
- **Title / Platform:** `games.gg`, `timesaver.gg`, `etalongame.com`, `cfnboost.com`, `coe.gg`, `zap-hosting.com`
- **Canonical URL / Domain:** `https://games.gg`, `https://timesaver.gg`, `https://etalongame.com`, `https://cfnboost.com`, `https://coe.gg`, `https://zap-hosting.com`
- **Confidence Tier:** `COMMUNITY-REPORTED` (elevated to `COMMUNITY-VERIFIED` only for facts independently corroborated across multiple sources or official notes)
- **Applicable Game Version / Build:** Mixed Early Access (`2026-11` to `2026-12`; some guides omit patch tags)
- **Verification Date:** `2026-12-29`
- **Screenshot Ref:** `null`
- **Original Observation:**
  - `games.gg`: Global/Looty Bay map breakdowns (district tiers, reservoir clan bonuses), jail-time unlocks, and anti-cheat coverage.
  - `etalongame.com` & `cfnboost.com`: Detailed Looty Bay key/ID-card walkthroughs, color-coded Gas Station room keys, Yacht Key ($2,000,000 direct sell value, no lock), and Lenny's Motel "Suspicious Door" barters (Green ID Card for Deposit Box Keys; Blue Police Armory ID Card for 20 Evidence; Bank Drill for Action Camera II + 2 USB Hacking Tools + $50,000).
  - `timesaver.gg`: World layout & `robrun.info` overviews.
  - `coe.gg`: Detailed Dec 1–11 patch notes digest.
  - `zap-hosting.com`: Unofficial 7-day Federal Raid wipe countdown & regional server tracker.
- **Licensing / ToS Status:** Copyrighted editorial content — summarize facts manually with citations; never copy prose verbatim.
- **Limitations & Utility:** High practical detail on mechanics and barters, but prone to silent staleness when Early Access patches shift costs, seating capacities, or payouts.

---

## Section D — Community Channels

### `COM-01` — Reddit (`r/robrun`)
- **Title / Platform:** `r/robrun` subreddit
- **Canonical URL / Domain:** `https://www.reddit.com/r/robrun/`
- **Confidence Tier:** `COMMUNITY-REPORTED` (single posts) / `COMMUNITY-VERIFIED` (corroborated player reports)
- **Applicable Game Version / Build:** Rolling Early Access (`2026-11` to `2026-12`)
- **Verification Date:** `2026-12-29`
- **Screenshot Ref:** `null`
- **Original Observation:** Primary community forum where players share extraction tactics (e.g., solo trunk-storage runs with Longhorn Titan, selling cargo in small batches to avoid campers), route discussions, fan database launches (`RobVaultDB`, `robrun.pro`), and references to item-value sheets.
- **Licensing / ToS Status:** Reddit Terms of Service; user posts retain author copyright. Do not scrape or redistribute user identities/handles.
- **Limitations & Utility:** Strong early-warning signal for undocumented patch shifts, exploits/bugs, and newly discovered spawns. High noise; requires multi-report corroboration.

### `COM-02` — Steam Community Guides & Discussions (`4262460`)
- **Title / Platform:** ROB RUN Steam Community Hub & Guides
- **Canonical URL / Domain:** `https://steamcommunity.com/app/4262460/` and `https://steamcommunity.com/app/4262460/guides/`
- **Confidence Tier:** `COMMUNITY-REPORTED` / `COMMUNITY-VERIFIED` (when corroborated)
- **Applicable Game Version / Build:** Rolling Early Access (guide publish dates vary)
- **Verification Date:** `2026-12-29`
- **Screenshot Ref:** `null`
- **Original Observation:** Active repository of player-written guides covering Looty Bay key/lock strict matching (room keys do not open safes), district Sales Center bonuses for plot owners, Smuggler vs. Cargo Workbench economics, arrest/surrender (`Q` key) vs. death gear loss, bank bribes, and references to `robrun.pro` calculators.
- **Licensing / ToS Status:** Steam Subscriber Agreement; summarize factual claims with attribution rather than copying guides.
- **Limitations & Utility:** High signal-to-noise for practical mechanics; older Nov 2026 guides frequently reflect pre-December mechanics without warning.

### `COM-03` — YouTube Guides & Coverage
- **Title / Platform:** YouTube (`youtube.com` search coverage for ROB RUN)
- **Canonical URL / Domain:** `unknown` (no vetted authoritative creator roster compiled in Phase 1)
- **Confidence Tier:** `UNVERIFIED` (presence confirmed; individual videos not transcribed or timestamp-verified)
- **Applicable Game Version / Build:** `unknown`
- **Verification Date:** `2026-12-29`
- **Screenshot Ref:** `null`
- **Original Observation:** Multiple video guides exist demonstrating interactive maps (MetaForge), key/door runs, cargo/smuggler loops, jail-time calculators, and update/leak roundups.
- **Licensing / ToS Status:** Standard YouTube copyrights; link as external references only.
- **Limitations & Utility:** Useful visual verification of interiors and door/safe locations during Phase 3 once specific videos are audited and pinned to build dates.

### `COM-04` — Community Spreadsheets & Public Discord Docs
- **Title / Platform:** Player-maintained Google Sheets / public Discord documentation
- **Canonical URL / Domain:** `unknown`
- **Confidence Tier:** `UNVERIFIED`
- **Applicable Game Version / Build:** `unknown`
- **Verification Date:** `2026-12-29`
- **Screenshot Ref:** `null`
- **Original Observation:** Reddit threads reference item-value spreadsheets and route tables, but no canonical public Google Sheets URL or open Discord documentation portal was directly verified during Phase 1 search.
- **Licensing / ToS Status:** `unknown`
- **Limitations & Utility:** Logged as an explicit discovery gap in [03-research-gaps.md](file:///d:/RobRun_Companion/research/03-research-gaps.md).

---

## Section E — Excluded / High-Risk Sources (Strict ToS, Anti-Cheat & Security Boundaries)

These resources were observed during ecosystem discovery and are **explicitly excluded** from inspection, ingestion, linking as data dependencies, or operational use:

| Source ID | Resource / Domain | Reason for Exclusion | Confidence |
| --- | --- | --- | --- |
| `EXC-01` | `github.com/InsideExploit/rob-run-sdk` | Public IL2CPP binary dump (C# classes, method offsets, string literals). **Excluded** under strict ToS-safe posture: derived from reverse-engineering/decompilation prohibited by Kefir Terms & Steam SSA Section 3. | `COMMUNITY-REPORTED` |
| `EXC-02` | `robrunemulator.com` | Commercial HWID-bound third-party emulator/helper software. **Excluded**: Kefir Terms prohibit unauthorized emulation/connections; carries account-ban and security risks. | `COMMUNITY-REPORTED` |
| `EXC-03` | `ByteFogTweezers/RobRun-Grow-Helper...`, `InfiltratorVice2/ROBRUN-CHEAT`, `thebestdev0212/Robrun-cheat`, `surchcheats.com` | Automation/macro, trainer, ESP, or cheat repositories/sites. **Excluded**: violates Kefir Terms, triggers kernel-level Easy Anti-Cheat / HWID bans, and introduces malware/security hazards. | `COMMUNITY-REPORTED` |
