# Phase 3 — Entity Relationship Graph Catalog

- **Active Build Baseline:** `27754565` (`2026-12-29`)
- **Rule:** Every edge is typed, directional, provenance-tagged, and preserves conflicts explicitly.

## Edge Type Definitions
- `LOCATED_IN` — Entity resides inside a building, district, hub, or region.
- `BELONGS_TO` — District/hub belongs to a parent world region or tier group.
- `UNLOCKS` — Key/keycard/ID card unlocks a specific target lock (never assumed without evidence).
- `BARTERED_AT` — Item/key obtained via barter at a trader or door station.
- `REQUIRES` — Target lock, barter, or vehicle purchase requires another item, tool, or location tier.
- `PROCESSED_AT` — Cargo processed at a specific workbench.
- `SOLD_TO` — Item/cargo/valuable sold to a specific NPC service.
- `CONTROLS` — Clan title/role controls a district.
- `BUFFS` — World infrastructure structure buffs adjacent settlements.
- `UPGRADES` — Upgrade module enhances a vehicle class or workbench.
- `MODIFIED_BY` — Game patch/build updates or deprecates an entity/mechanic.
- `CONFLICTS_WITH` — Two claims or aliases disagree without verified resolution.

## Core Verified Edges (Seeded Into Relational `relationships` Table)
| Source Entity | Edge Type | Target Entity | Confidence | Provenance |
| --- | --- | --- | --- | --- |
| `KEY-BANK-GOLD-VAULT` | `UNLOCKS` | `LOCK-BANK-GOLD-VAULT` | `COMMUNITY-VERIFIED` | `FAN-06;FAN-11` |
| `KEY-BANK-GOLD-VAULT` | `BARTERED_AT` | `NPC-SUSPICIOUS-DOOR-BARTER` | `COMMUNITY-VERIFIED` | `FAN-06;FAN-11` |
| `KEY-BANK-GOLD-VAULT` | `REQUIRES` | `KEY-DEPOSIT-BOX-SET` | `COMMUNITY-VERIFIED` | `FAN-06;FAN-11` |
| `LOCK-BANK-GOLD-VAULT` | `REQUIRES` | `ITM-BANK-DRILL` | `COMMUNITY-VERIFIED` | `FAN-06;FAN-11` |
| `LOCK-BANK-GOLD-VAULT` | `LOCATED_IN` | `BLD-LB-BANK` | `COMMUNITY-VERIFIED` | `FAN-06;FAN-11` |
| `ITM-BANK-DRILL` | `BARTERED_AT` | `NPC-SUSPICIOUS-DOOR-BARTER` | `COMMUNITY-VERIFIED` | `FAN-11` |
| `ITM-BANK-DRILL` | `REQUIRES` | `ITM-ACTION-CAMERA-II` | `COMMUNITY-REPORTED` | `FAN-11` |
| `ITM-BANK-DRILL` | `REQUIRES` | `ITM-USB-HACKING-TOOL` | `COMMUNITY-REPORTED` | `FAN-11` |
| `KEY-POLICE-ARMORY` | `UNLOCKS` | `LOCK-POLICE-ARMORY` | `COMMUNITY-VERIFIED` | `FAN-06;FAN-11` |
| `KEY-POLICE-ARMORY` | `BARTERED_AT` | `NPC-SUSPICIOUS-DOOR-BARTER` | `COMMUNITY-VERIFIED` | `FAN-06;FAN-11` |
| `KEY-POLICE-ARMORY` | `REQUIRES` | `ITM-EVIDENCE` | `COMMUNITY-VERIFIED` | `FAN-06;FAN-11` |
| `LOCK-POLICE-ARMORY` | `LOCATED_IN` | `BLD-LB-POLICESTATION` | `COMMUNITY-VERIFIED` | `FAN-06;FAN-11` |
| `KEY-GRAND-HOTEL` | `UNLOCKS` | `LOCK-GRAND-HOTEL-WAREHOUSE` | `COMMUNITY-VERIFIED` | `FAN-06;FAN-11` |
| `LOCK-GRAND-HOTEL-WAREHOUSE` | `LOCATED_IN` | `BLD-LB-GRANDHOTEL` | `COMMUNITY-VERIFIED` | `FAN-06;FAN-11` |
| `KEY-ART-GALLERY` | `UNLOCKS` | `LOCK-ART-GALLERY-VAULT` | `COMMUNITY-VERIFIED` | `FAN-11` |
| `LOCK-ART-GALLERY-VAULT` | `LOCATED_IN` | `BLD-LB-ARTGALLERY` | `COMMUNITY-VERIFIED` | `FAN-11` |
| `KEY-COTTAGE-3` | `UNLOCKS` | `LOCK-COTTAGE-3-ROOM` | `COMMUNITY-VERIFIED` | `FAN-06;FAN-11` |
| `LOCK-COTTAGE-3-ROOM` | `LOCATED_IN` | `BLD-LB-COTTAGE3` | `COMMUNITY-VERIFIED` | `FAN-06;FAN-11` |
| `KEY-STRIPCLUB-VIP` | `UNLOCKS` | `LOCK-STRIPCLUB-VIP` | `COMMUNITY-REPORTED` | `FAN-11` |
| `KEY-YACHT` | `SOLD_TO` | `NPC-FENCE` | `COMMUNITY-VERIFIED` | `FAN-06;FAN-11` |
| `CARGO-STANDARD-CONTRABAND` | `SOLD_TO` | `NPC-SMUGGLER` | `COMMUNITY-VERIFIED` | `COM-02` |
| `CARGO-STANDARD-CONTRABAND` | `PROCESSED_AT` | `WB-CARGO-OPEN` | `COMMUNITY-VERIFIED` | `COM-02` |
| `VEH-ROMANOV-R8` | `REQUIRES` | `BASE-LAND-PLOT-L3` | `COMMUNITY-VERIFIED` | `FAN-11` |
| `CLAN-SHADOW-GOVERNOR` | `CONTROLS` | `LOC-DIST-HIGHLANDS` | `COMMUNITY-VERIFIED` | `FAN-06` |
| `STRUCT-RESERVOIR` | `BUFFS` | `BASE-LAND-PLOT-L1` | `COMMUNITY-VERIFIED` | `FAN-11` |
| `MECH-POLICE-SEAT-CAPACITY` | `MODIFIED_BY` | `VER-2026-12-18-XMAS` | `COMMUNITY-VERIFIED` | `OFF-02;FAN-06` |
| `PROG-SHIPMENTS-TREE` | `MODIFIED_BY` | `VER-2026-11-17` | `OFFICIAL` | `OFF-02` |
| `PROG-JAIL-TIME-UNLOCKS` | `MODIFIED_BY` | `VER-2026-12-04` | `COMMUNITY-REPORTED` | `FAN-09;FAN-11` |
| `ITM-EVICTION-RIGHT` | `MODIFIED_BY` | `VER-2026-12-18-XMAS` | `COMMUNITY-VERIFIED` | `OFF-02;FAN-06` |
| `NPC-LENNY` | `LOCATED_IN` | `LOC-HUB-LENNYSMOTEL` | `COMMUNITY-VERIFIED` | `OFF-02;FAN-06` |
| `NPC-SUSPICIOUS-DOOR-BARTER` | `LOCATED_IN` | `LOC-HUB-LENNYSMOTEL` | `COMMUNITY-VERIFIED` | `FAN-11` |
| `NPC-TATTOO-MASTER` | `LOCATED_IN` | `LOC-HUB-PRISON` | `COMMUNITY-REPORTED` | `FAN-06` |
| `WPN-LMG` | `LOCATED_IN` | `BLD-LB-POLICESTATION` | `COMMUNITY-REPORTED` | `COM-03` |
| `UPG-CAR-TURBO` | `UPGRADES` | `VEH-LONGHORN-TITAN` | `GAME-DERIVED` | `LOCAL-PHASE2` |
| `WB-CRYPTO` | `REQUIRES` | `ITM-VIDEO-CARD` | `UNVERIFIED` | `LOCAL-PHASE2` |

*(Full graph including all `BELONGS_TO` / `LOCATED_IN` building-to-district edges and all 6 car upgrades is materialized in `database/exports/normalized_knowledge_database.json` and `rob_run_knowledge_prototype.sqlite`.)*
