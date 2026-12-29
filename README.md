# ROB RUN — Game Intelligence Database & Companion (Research Workspace)

> **Unofficial Fan Research Disclaimer:** This repository is an unofficial, non-commercial personal/open-source fan research workspace. It is **not** affiliated with, endorsed by, sponsored by, or officially connected to **AP KEFIR LTD (Kefir)**, **Valve Corporation (Steam)**, or **Epic Online Services (Easy Anti-Cheat)**. All game names, trademarks, and underlying copyrighted content belong to their respective owners.
>
> **Naming Collision Notice:** A third-party fan website already exists at `robruncompanion.com`. Before any public launch or open-source publication, choose a distinct public project name and domain to avoid confusion with both `robruncompanion.com` and Kefir's `ROB RUN` trademark.

---

## 1. Mission & Core Mandate

Build a centralized, searchable, version-aware, provenance-backed relational knowledge base and external companion app for **ROB RUN** (by Kefir)—going beyond a standalone interactive map.

**Research-First Mandate:** No frontend UI, backend code, mock databases, database schemas, or invented coordinates are created until Phases 1–3 validate what actually exists.

---

## 2. Phased Roadmap & Current Status

| Phase | Scope | Status | Deliverables / Notes |
| --- | --- | --- | --- |
| **Phase 1** | Ecosystem Audit | **Complete** (awaiting review) | [01-existing-resources.md](file:///d:/RobRun_Companion/research/01-existing-resources.md), [02-source-comparison.md](file:///d:/RobRun_Companion/research/02-source-comparison.md), [03-research-gaps.md](file:///d:/RobRun_Companion/research/03-research-gaps.md) |
| **Phase 2** | Game File Investigation | **Complete** (Strict ToS-Safe Metadata Audit) | [04-game-file-analysis.md](file:///d:/RobRun_Companion/research/04-game-file-analysis.md), [05-asset-inventory.md](file:///d:/RobRun_Companion/research/05-asset-inventory.md), [06-game-data-structures.md](file:///d:/RobRun_Companion/research/06-game-data-structures.md) — plain-text metadata only; no binaries unpacked. |
| **Phase 3** | Master Entity Inventory | **Complete** | [master-entity-inventory.csv](file:///d:/RobRun_Companion/database/master-entity-inventory.csv), [entity-categories.md](file:///d:/RobRun_Companion/database/entity-categories.md), [entity-relationships.md](file:///d:/RobRun_Companion/database/entity-relationships.md), [unknown-entities.md](file:///d:/RobRun_Companion/database/unknown-entities.md) |
| **Phase 4** | Relational Knowledge Database | **Complete** (22 Tables, 0 FK Violations) | [rob_run_relational_knowledge_schema.sql](file:///d:/RobRun_Companion/database/schema/rob_run_relational_knowledge_schema.sql), `database/exports/rob_run_knowledge_prototype.sqlite`, `database/exports/normalized_knowledge_database.json` |
| **Phase 5** | Map Architecture | **Complete** (Original SVG Schematic) | [schematic_map_architecture.md](file:///d:/RobRun_Companion/documentation/schematic_map_architecture.md), [schematic_world_and_looty_bay_layers.json](file:///d:/RobRun_Companion/data/maps/schematic_world_and_looty_bay_layers.json) |
| **Phase 6** | Companion Application | **Complete** (100% TypeScript, Vercel-Ready) | `frontend/` (React + Vite + Tailwind CSS), `api/*.ts` (Vercel Serverless API), `backend/src/` (typed query & zero-PII validator), [vercel_deployment_guide.md](file:///d:/RobRun_Companion/documentation/vercel_deployment_guide.md) |

## Quickstart & Deployment
- **Local dev (UI + `/api/*`):** `npm run dev` → `http://localhost:5173`
- **Rebuild & validate DB:** `npm run build:db && npm run validate:db && npm test`
- **Typecheck & production build:** `npm run typecheck && npm run build`
- **Publish to Vercel:** `vercel --prod` (configured via [vercel.json](file:///d:/RobRun_Companion/vercel.json))

---

## 3. Verified Game & Build Baseline (as of `2026-12-29`)

| Field | Verified Value | Source / Confidence |
| --- | --- | --- |
| **Title** | ROB RUN | Steam Store / `appmanifest_4262460.acf` (`OFFICIAL` / `GAME-DERIVED`) |
| **Developer / Publisher** | AP KEFIR LTD (Kefir) | Steam Store / `app.info` (`OFFICIAL` / `GAME-DERIVED`) |
| **Steam App ID** | `4262460` | Steam Store / `appmanifest_4262460.acf` (`OFFICIAL` / `GAME-DERIVED`) |
| **Early Access Launch** | `2026-11-04` (Windows PC) | Steam Store / Patch Chronology (`OFFICIAL`) |
| **Engine** | Unity **`6000.3.29f1`** (URP, IL2CPP, Addressables `2.10.3`) | `ROB RUN.exe` / `settings.json` / `Player.log` (`GAME-DERIVED`) |
| **Anti-Cheat** | Easy Anti-Cheat (EAC) via Epic Online Services | Steam Store / `EasyAntiCheat\Settings.json` (`OFFICIAL` / `GAME-DERIVED`) |
| **Active Verified Steam Build** | **`27754565`** (`2026-12-29`, Depot `4262461`, Manifest `4903333225383946873`) | Local `appmanifest_4262460.acf` (`GAME-DERIVED`) |
| **Prior Reference Builds** | `27672270` (~`2026-12-25`, Phase 1 SteamDB snapshot); **`26509119`** (`2026-11-07`, outdated manifest-only update, no official patch notes) | SteamDB (`COMMUNITY-VERIFIED`) |

---

## 4. Hard Rules & Mandatory Confidence Tiers

1. **Zero Fabrication:** Never invent entities, spawn points, loot probabilities, map coordinates, or extracted file schemas. Use explicit `null` or `unknown`.
2. **Evidence & Provenance:** Every record must link to a source (`Source ID`, canonical URL or local path, title, original observation, screenshot reference or `null`, applicable game version/build, and verification date).
3. **Side-by-Side Conflict Preservation:** Conflicting claims are preserved with competing source citations rather than silently overwritten.
4. **Mandatory Confidence Tiers:**
   - `OFFICIAL` — Developer announcements, patch notes, official Help Center/Steam pages, publisher Terms.
   - `GAME-DERIVED` — Extracted from accessible, legally permitted local client metadata/files (none used in Phase 1).
   - `COMMUNITY-VERIFIED` — Independently observed and corroborated by multiple sources/players (including SteamDB telemetry mirroring official Steam depots).
   - `COMMUNITY-REPORTED` — Single or uncorroborated player/guide report.
   - `UNVERIFIED` — Insufficient evidence, unresolved domain, or login-gated/uninspected resource.

---

## 5. Legal, ToS & Privacy Guardrails (Summary)

> *Preliminary research only — not binding legal advice. Seek review from a licensed attorney before publishing, distributing assets, or performing technical extraction.*

- **Jurisdiction & Distribution:** Philippines + global web users; **non-commercial personal or open-source fan research**.
- **Contractual & Anti-Circumvention Boundaries:**
  - **Kefir Terms & Conditions** (`kefirgames.com`) grant personal non-commercial use only and prohibit reverse-engineering, decompiling, asset reproduction, unauthorized emulation, and automated data-mining/extraction tools without written consent.
  - **Steam Subscriber Agreement (Section 3)** similarly restricts reverse-engineering, decompiling, copying, or distributing content without written consent except as permitted by applicable law.
  - **Philippines IP Code (RA 8293, as amended by RA 10372):** Section 185.1 fair-use decompilation applies narrowly to software interoperability (not ripping art/assets). Section 171.12 addresses technological access measures. Original compilations of data are protected.
  - **Global Baselines:** **US DMCA § 1201** (anti-circumvention / asset takedowns) and **EU Database Directive (96/9/EC)** (Art. 3 copyright & Art. 7 *sui generis* database rights; contractual scraping limits).
- **Phase 2 Strict ToS-Safe Mode:** No binary decompilation, decryption, anti-cheat bypass, memory reading, or proprietary asset ripping. Only readable non-protected metadata/logs may be inspected if locally installed.
- **Data & Visual Sourcing Policy:** Manual cited synthesis only—**no automated scraping or bulk copying** of third-party fan databases. Future maps and icons (Phase 5–6) should use **original schematic/vector art** rather than Kefir's copyrighted assets.
- **Privacy Posture (RA 10173 & GDPR):** Future Phase 6 community submissions are planned as **anonymous or GitHub-PR-based** to avoid collecting or storing user personal information (PII).

---

## 6. Directory Layout

```text
RobRun_Companion/
├── research/        # 01–03 Phase 1 reports (+ 04–06 after Phase 2) and sources/
├── database/        # schema/, migrations/, imports/, exports/ (no schema until Phase 4)
├── data/            # maps/, locations/, items/, vehicles/, npcs/, missions/, mechanics/, assets/
├── scripts/         # extraction/, normalization/, validation/, reporting/
├── backend/         # Strictly empty until Phase 6
├── frontend/        # Strictly empty until Phase 6
├── tests/
├── documentation/
└── README.md
```
#   R R B C  
 