# Phase 3 — Unknown, Unverified & Sealed-Bundle Entities Ledger

- **Active Build Baseline:** `27754565` (`2026-12-29`)
- **Purpose:** Transparently track every gap where evidence does not yet exist or resides inside sealed `.bundle` archives / server-authoritative backend tables. Zero fabricated entries are allowed.

| Unknown Area | Status | Reason / Blocker |
| --- | --- | --- |
| **~10 Remaining Looty Bay Robbable Buildings** | `unknown` | Community guides report `~28` robbable buildings total; `18` named buildings are verified in `master-entity-inventory.csv`. Remaining ~10 (e.g., individual convenience stores, unnamed mansions) require verified in-game observation or cleared sources. |
| **Exact `510` Desert Settlement Records** | `unknown` | All `10` district names & 3 tier pricing bands are verified; individual settlement IDs, adjacency buffs (e.g., Highlands #23/#29 cited in guides), and tax history require verified map observations. |
| **Full `173` Shipments Unlock Nodes** | `unknown` | Tree size (`173`) and Lenny context-menu entry are verified; individual node names, prerequisites, and dollar costs are sealed in `scriptableobjects_assets_all.bundle`. |
| **Full `~495+` Item Catalog & Exact Drop Rates** | `unknown` | Item types (`37` views) and `17` weapon slugs are `GAME-DERIVED`. Exact drop probabilities, container spawn weights, and full valuables/drugs/base-part catalogs are unavailable under Strict ToS-Safe Mode and partly server-authoritative. |
| **Exact Unity World Coordinates (`x, y, z`)** | `null` | All Phase 5 schematic maps strictly use `SCHEMATIC_TOPOLOGY_V1` coordinates marked `is_extracted_game_coordinate: false`. |
| **270 Bare Hash-Named Bundles & `location-settlement2`** | `unknown` | Indexed only by binary `catalog.bin` (not parsed). `location-settlement2` display name and live availability remain `unknown`. |
| **Build `27754565` Exact Changelog** | `unknown` | Installed locally on `2026-12-29` with no standalone public Steam News entry identified yet (vs. `27672270` Dec 25). |
| **Missing Mask IDs (`8, 30, 35, 40, 46–53`)** | `unknown` | Absent from `character-mask-*` bundle numbering (`43` present). Cannot assume whether cut, renamed, or packed inside hash bundles. |
| **Live Status of `CargoCharge`, `CargoProduction`, `CargoExchange`, `CryptoWorkbench`, `Roulette`, `Helicopter`** | `UNVERIFIED` | Confirmed structurally in Build `27754565` `link.xml` / bundles (`GAME-DERIVED`); live gameplay activation on public servers requires verification. |
| **Unresolved Conflicts (`Lenny`/`Larry`, `Palmside`/`Parkside`, Smuggler vs. Workbench)** | `CONFLICT` | Preserved side-by-side pending direct in-game screenshot verification. |
| **Unresolved Prompt Source Names (`"UNOFFICIAL robrun"`, `"ROB RUN Map Wiki"`)** | `UNVERIFIED` | User confirmed `None` for additional URLs; retained as unresolved labels rather than guessing domains. |
