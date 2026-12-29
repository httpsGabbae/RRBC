# Phase 5 — Schematic Map Architecture

- **Active Build Baseline:** `27754565` (`2026-12-29`)
- **Design Constraint:** Dual-map parity with `Game.Realm.Map` / `Game.Realm.Sectors` and `Game.Battle.Map` / `Game.Battle.Markers` discovered in Phase 2 ([06-game-data-structures.md](file:///d:/RobRun_Companion/research/06-game-data-structures.md)), using **100% original SVG schematic vector art**.

## 1. Multi-Level Layer Hierarchy
1. **`MAP-DESERT-STATE` (Global Realm Survey):** 10 verified districts across Level I (outer ring), Level II (mid-ring), and Level III (Highlands center), 4 infrastructure buff markers, and clickable portals into Looty Bay and Desert Hubs.
2. **`MAP-LOOTY-BAY` (Coastal Heist City):** 3-island / 4-district schematic (Sunny Beach, Palmside/Parkside*, Downtown, Loraine Hills) plotting 18 verified named buildings with keyed-lock differentiation.
3. **`MAP-HUB-FACILITIES` (Standalone Scenes):** Conceptual layout covering `location-hub` (Lenny's Motel), `location-sectorcenter` (Sales Center), and `location-prison` (County Prison).

## 2. Coordinate Honesty Standard
Every map record carries:
- `coordinate_system: "SCHEMATIC_TOPOLOGY_V1"`
- `is_extracted_game_coordinate: false` (enforced by SQL `CHECK (is_extracted_game_coordinate = 0)`!)
- `verified_world_x: null`, `verified_world_y: null`

When legally permitted player-verified reference coordinates become available later, they populate `verified_world_x/y` cleanly without altering schematic view positions.

## 3. Extensible Library Choice & Versioning
- **Map Engine:** Native React + SVG interactive canvas with pan/zoom, layer toggles, confidence filtering, keyboard-accessible markers, and zero heavy tile-server dependencies (ideal for Vercel Edge/CDN delivery and fast localhost rendering).
- **Versioning:** Every map links via `game_version_id` to `game_versions` (`VER-27754565`).
