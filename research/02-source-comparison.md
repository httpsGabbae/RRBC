# Phase 1 — Cross-Source Comparison, Duplicates & Conflicts

- **Verification Date:** `2026-12-29`
- **Active Build Baseline:** Steam Build `27672270` (~`2026-12-25`) vs. outdated prompt reference Build `26509119` (`2026-11-07`)
- **Cross-Reference:** Source IDs map directly to [01-existing-resources.md](file:///d:/RobRun_Companion/research/01-existing-resources.md).

---

## 1. Feature & Coverage Comparison Matrix

Legend: **Yes** = directly observed in search/summaries | **Partial** = limited/subset observed | **No** = not observed | **`unknown`** = not verifiable without direct manual page audit.

| Dimension | Official (`OFF-01`–`07`) | MetaForge (`FAN-06`) | Wikily (`FAN-04`) | `robrun.pro` / `.ru` (`FAN-05`) | RobRun City (`FAN-01`) | RobVaultDB (`FAN-07`) | `robrun.info` (`FAN-08`) | Fandom (`FAN-10`) | Community (`COM-01`, `02`, `FAN-11`) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **Global Desert Map** (10 districts, ~510 plots, Motel, Sales Center, Prison) | No (text mentions only) | **Yes** (2D/3D) | **Partial** (Settlement map) | `unknown` | **Partial** (referenced) | `unknown` | **Partial** (Base & Plot) | **Partial** (refs) | **Partial** (text guides) |
| **Looty Bay Map & Interiors** | No | **Yes** (2D/3D, POIs) | **Yes** (tiled map) | **Yes** (key/ATM/smuggler pins) | **Yes** (map advertised) | **Yes** (key filters) | **Yes** (interactive map) | **Partial** (basic refs) | **Partial** (text/video) |
| **Item Catalog & Stats** (~495+ items) | No | **Yes** (~495+, rarity, slot value) | **Partial** (weapons list, collections) | **Yes** (buy/sell/unlock) | **Yes** (items advertised) | **Yes** (prices, fence/laptop) | **Yes** (items DB) | **Partial** | **Partial** (selective tables) |
| **Keys, Keycards & Lock Links** (30+ keys, barters) | **Partial** (patch mentions) | **Yes** | **Partial** (safe keys on map) | **Yes** (spawns) | `unknown` | **Yes** (filters) | `unknown` | `unknown` | **Yes** (`etalongame`, `cfnboost`, Steam) |
| **Cargo, Events & Wipe Mechanics** | **Partial** (Dec 18 Gift Boxes, Valuable Cargo) | **Yes** (timers, events) | **Partial** (heists, wipes) | **Partial** (smuggler pins) | `unknown` | `unknown` | `unknown` | `unknown` | **Yes** (Smuggler vs. Workbench, `zap-hosting` wipe tracker) |
| **Calculators & Planners** | No | **Yes** (173 shipments, heist, jail) | **Yes** (grow room, raid/decoder) | **Yes** (shipments, fuse/decoder, grow/lab) | `unknown` | **Yes** (shipments, talent, jail) | **Yes** (planner, lab/grow) | No | **No** (links out to fan hubs) |
| **Update Frequency / Build Pinning** | **High** (authoritative patches, omits silent depot builds) | **High** (Dec 18 & 25 tracked; per-record pinning `unknown`) | `unknown` | `unknown` | `unknown` | `unknown` | `unknown` | Low / `unknown` | **Rolling** (mixed stale & fresh posts) |
| **Public API / Open Dataset** | No | **API Yes** (attribution + caching + `20 req/m` unkeyed; IP caveat) | No (restrictive ToS) | No / `unknown` | No / `unknown` | No / `unknown` | No / `unknown` | CC BY-SA prose? (`unknown`) | No |
| **Apparent Data Provenance** | Developer / Steam depot | Likely game-file + community (`unknown` mix) | `unknown` | `unknown` | Self-reports game-file extraction | `unknown` | `unknown` | Community-edited | Player observation / guides |

*Note on unresolved prompt targets:* `FAN-02` (`"UNOFFICIAL robrun"`) and `FAN-03` (`"ROB RUN Map Wiki"`) are omitted from the matrix because neither resolved to a unique verified domain.

---

## 2. Duplicates & Redundant Ecosystem Coverage

The ROB RUN fan ecosystem expanded rapidly after the `2026-11-04` Early Access launch (peak >549,000 concurrent players per SteamDB `OFF-07`), creating heavy duplication across **8+ overlapping database domains**:

- `metaforge.app/rob-run`, `robrun.city`, `robrun.pro` (`pro-robrun.ru`), `robvaultdb.com`, `robrun.info`, `robrundatabase.com`, `robrundb.com`, `robrunwiki.com`, and `robrunmeta.com`.
- **Repeated features cloned across nearly every site:** Looty Bay interactive map with safe/ATM/key filters, item price/rarity table, jail-time calculator, shipments unlock planner, and grow-room/raid calculators.
- **Structural risk of apparent duplication:** Multiple sites appear to mirror or independently compile the same underlying Early Access client tables without citing build IDs, exact extraction timestamps, or original observation evidence—meaning a single wrong assumption or outdated pre-December value can silently propagate across multiple wikis and appear "corroborated" when it is actually echoed.

---

## 3. Side-by-Side Conflicts & Discrepancies *(Preserved Without Overwriting)*

### Conflict 1 — NPC / Shipments Name: `Lenny` vs. `Larry`
| Claim | Supporting Sources | Game Version Context | Confidence Tier | Status |
| --- | --- | --- | --- | --- |
| Hub & Shipments belong to **Lenny** (*Lenny's Motel*, *Lenny's context menu*, *Lenny's Shipments Planner*) | `OFF-02` (Steam Nov 17 patch note explicitly states *"Shipments to Lenny's context menu"*), `FAN-05` (`robrun.pro`), `FAN-11` (`etalongame.com`) | Early Access (`2026-11-17` patch onward) | `OFFICIAL` (`OFF-02`) | **Unresolved naming discrepancy** — do not merge until verified in-game |
| Shipments unlock tree (173 shipments) belongs to **Larry** (*Larry's research tree*) | `FAN-06` (MetaForge summary) | Early Access (`2026-11`–`12`) | `COMMUNITY-REPORTED` | Likely typo or separate NPC (e.g., vendor vs. motel owner); needs direct in-game check |

### Conflict 2 — Central Looty Bay District Name: `Palmside` vs. `Parkside`
| Claim | Supporting Sources | Game Version Context | Confidence Tier | Status |
| --- | --- | --- | --- | --- |
| Middle district (Police Station & Art Gallery) is named **Palmside** | `FAN-11` (`games.gg`, `cfnboost.com`), `FAN-09` (`robrunmeta.com`) | Early Access (`2026-11`–`12`) | `COMMUNITY-VERIFIED` (multiple guides) | **Unresolved** — requires direct in-game map label check |
| Middle district is named **Parkside** | `FAN-11` (`timesaver.gg` / Fandom map summary) | Early Access (`2026-11`–`12`) | `COMMUNITY-REPORTED` | Likely typo or renamed Early Access label; preserve both aliases until verified |

### Conflict 3 — Cargo Profit Strategy: Smuggler Direct Sale vs. Cargo Workbench Processing
| Claim | Supporting Sources | Game Version Context | Confidence Tier | Status |
| --- | --- | --- | --- | --- |
| Sell sealed cargo/contraband directly to the **Smuggler** | Earlier Nov 2026 community guides (referenced in `COM-02` comparisons) | Early Early Access (`2026-11`) | `COMMUNITY-REPORTED` (possibly outdated) | **Patch-evolution conflict** |
| Open cargo on a **Cargo Workbench** at an owned base/plot for significantly higher profit (trade-off: time & raid risk) | Newer Steam Community guides (`COM-02`) | Post-update Early Access (`2026-11`–`12`, exact build `unknown`) | `COMMUNITY-REPORTED` | Verify exact payout formulas & build ID in Phase 3 |

### Conflict 4 — Police Vehicle Capacity, Matchmaking & Hiding Rules (Pre- vs. Post-Dec 2026)
| Claim | Supporting Sources | Game Version Context | Confidence Tier | Status |
| --- | --- | --- | --- | --- |
| Standard police cars seat **4 players**; unrestricted mixed-wipe matchmaking; voice chat usable anywhere | Pre-Dec 2026 guides & wikis lacking patch tags | Pre-`2026-12-04` / Pre-`2026-12-18` | `COMMUNITY-REPORTED` (outdated) | **Superseded by later patches** — preserved for historical version tracking |
| Police cruiser seating reduced **4 → 2** (`12-18`); jail time capped at **40 years/server** (`12-04`); voice chat blocked inside hiding containers (`12-04`); Solo 3-cop test (`12-10`) & mixed-mode reverted to **4 cops** with wipe-age limits (`12-11`) | `OFF-02` / `FAN-06` (`2026-12-18` update), `FAN-11` (`coe.gg`), `FAN-09` (`robruncompanion.com`) | `2026-12-04` to `2026-12-25` (Build `27672270`) | `COMMUNITY-VERIFIED` / `OFFICIAL` | Active baseline; flag older guides as deprecated for these mechanics |

### Conflict 5 — Game Build Baseline Freshness (`26509119` vs. `27672270`)
| Claim | Supporting Sources | Date | Confidence Tier | Status |
| --- | --- | --- | --- | --- |
| Prompt reference Build `26509119` | Initial project prompt / SteamDB (`OFF-07`) | `2026-11-07` | `COMMUNITY-VERIFIED` | **Outdated** — manifest-only update, no patch notes, >7 weeks old |
| Latest verified Steam Build `27672270` | SteamDB (`OFF-07`) / MetaForge (`FAN-06`) | ~`2026-12-25` | `COMMUNITY-VERIFIED` | **Active baseline** — at least 8 documented updates occurred between `26509119` and `27672270` |

### Conflict 6 — Key Acquisition Taxonomy (Fixed vs. Random vs. Barter)
| Claim | Supporting Sources | Game Version Context | Confidence Tier | Status |
| --- | --- | --- | --- | --- |
| Major ID cards (Bank Gold Vault Green ID Card, Police Armory Blue ID Card) are obtained via **barter** at Lenny's Motel "Suspicious Door"; Safe Keys drop **randomly** in cabinets/drawers/lockers; Yacht Key sells for $2,000,000 with no door lock | `FAN-06` (MetaForge), `FAN-11` (`etalongame.com`, `cfnboost.com`) | Early Access (`2026-11`–`12`) | `COMMUNITY-VERIFIED` (multiple guides) | **Partial agreement only** — drop probabilities and fixed-vs-random spawn rules for all 30+ keys remain unverified across sources |
| Broad wiki pins imply fixed spawn locations without distinguishing *fixed spawn* vs. *random spawn* vs. *confirmed occupied* vs. *empty observed* | Multiple fan map hubs | Early Access | `UNVERIFIED` | Must be rigorously separated in Phase 3 inventory |

---

## 4. Complementary Data & Strategic Differentiation

### What Existing Resources Already Do Well
- **Interactive visualization:** MetaForge (`FAN-06`), Wikily (`FAN-04`), and RobVaultDB (`FAN-07`) already deliver usable Looty Bay and Settlement maps.
- **Single-purpose calculators:** `robrun.pro` (`FAN-05`) and Wikily (`FAN-04`) cover raid decoder, grow-room, and shipment math.
- **Patch & wipe tracking:** `robruncompanion.com` (`FAN-09`), `coe.gg`, and `zap-hosting.com` (`FAN-11`) track rolling Early Access changes and 7-day Federal Raid cycles.

### Systemic Gaps Across All Audited Fan Sites
1. **No record-level build/version pinning:** Rapid Early Access patching (Nov–Dec 2026) silently invalidates unversioned numbers (police seats, jail cap, cargo payouts, barter costs).
2. **No evidence provenance or conflict preservation:** Conflicting claims (`Lenny` vs. `Larry`, `Palmside` vs. `Parkside`, Smuggler vs. Workbench) are overwritten or echoed uncritically.
3. **Weak relational modeling:** Maps plot flat pins rather than typed graph edges (`KEY → UNLOCKS → LOCK → LOCATED_IN → BUILDING → DISTRICT`, `MISSION → REQUIRES → ITEM/LOCATION`, `CARGO → PROCESSED_AT → WORKBENCH`).
4. **No spawn-observation rigor:** Sites conflate static guaranteed spawns, probabilistic container drops, single sightings, and empty checks.
5. **Legal & ToS fragility:** Several hubs openly depend on extracted client files or display copyrighted game art/tiles without confirmed permission from Kefir, leaving them exposed to takedowns or staleness under EAC/server-authoritative updates.

### Recommended Positioning for This Project
Rather than cloning another flat wiki or ripping assets, differentiate by building a **strictly ToS-safe, version-aware, provenance-backed relational intelligence database** that uses explicit confidence tiers, preserves conflicting claims side-by-side, models entity graphs cleanly, and uses original vector/schematic maps in later phases.
