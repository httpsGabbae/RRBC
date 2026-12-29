# Phase 2 — Local Game File Analysis (Strict ToS-Safe Metadata Audit)

- **Audit Phase:** Phase 2 — Game File Investigation
- **Source Location:** Local Steam installation `D:\Steam\steamapps\appmanifest_4262460.acf` & `D:\Steam\steamapps\common\Rob Run`
- **Confidence Tier:** `GAME-DERIVED` (plain-text manifests, filesystem metadata, PE version info, and unencrypted config/linker XML only)
- **Active Game Build ID:** **`27754565`** (`TargetBuildID: 27754565`, Depot `4262461`, Manifest `4903333225383946873`)
- **Verification Date:** `2026-12-29`
- **Screenshot Ref:** `null`
- **Compliance Mode:** **Strict ToS-Safe Mode** (locked by project governance)

---

## 1. Audit Scope & Strict ToS-Safe Boundary

Under the project's locked legal and ToS guardrails (Kefir Terms & Conditions, Steam Subscriber Agreement Section 3, RA 8293/10372, US DMCA § 1201, and Easy Anti-Cheat protection), Phase 2 inspected **only** non-protected, human-readable metadata and directory listings.

| Category | Status | Items Covered |
| --- | --- | --- |
| **Inspected (`GAME-DERIVED`)** | Read-only | `appmanifest_4262460.acf` (PII redacted), `Get-ChildItem` directory/filename/size inventory (`21` dirs, `528` files), PE version headers (`ROB RUN.exe`, `UnityPlayer.dll`), `app.info`, `boot.config`, `install_script.vdf`, `EasyAntiCheat\Settings.json`, `StreamingAssets\desc.txt`, `StreamingAssets\aa\settings.json`, `StreamingAssets\aa\catalog.hash`, `ScriptingAssemblies.json`, `RuntimeInitializeOnLoads.json`, `StreamingAssets\aa\AddressablesLink\link.xml`, `Licenses\*.txt`, and sanitized `Player.log` startup header. |
| **Explicitly NOT Inspected** | Sealed / Prohibited | `GameAssembly.dll`, `ROB RUN.exe` code, `UnityPlayer.dll` code, `global-metadata.dat` (`33,350,388` B), `catalog.bin` (`2,403,432` B), all `412` `.bundle` archives (`5,442.29 MiB`), `.assets` / `.resS` binary files, Steam-cloud binary `player_prefs`/`settings` `.dat` files, runtime memory, and network traffic. |
| **Zero Side Effects** | Confirmed | No game files modified, unpacked, decrypted, decompiled, or copied; no EAC hooks touched; no assets ripped. |

**PII Redaction Note:** Local SteamID64 (`LastOwner` and cloud-save filenames), local Windows username (`%USERPROFILE%`), local GPU hardware identifiers, and IP addresses are intentionally redacted from all Phase 2 documents.

---

## 2. Verified Installation & Build Delta

| Field | Verified Value | Provenance |
| --- | --- | --- |
| **Steam AppID / Name** | `4262460` / `ROB RUN` | `appmanifest_4262460.acf` (`GAME-DERIVED`) |
| **Developer (`app.info`)** | `Kefir` | `ROB RUN_Data\app.info` (`GAME-DERIVED`) |
| **Installed Build ID** | **`27754565`** (`TargetBuildID: 27754565`) | `appmanifest_4262460.acf` (`GAME-DERIVED`) |
| **LastUpdated** | Unix `1798541944` (`2026-12-29 18:59:04 +08:00`) | `appmanifest_4262460.acf` (`GAME-DERIVED`) |
| **Primary Depot / Manifest** | Depot `4262461` / Manifest `4903333225383946873` | `appmanifest_4262460.acf` (`GAME-DERIVED`) |
| **Shared Depot / Language** | `228989` → `228980` (Steamworks Shared) / `english` | `appmanifest_4262460.acf` (`GAME-DERIVED`) |
| **Disk Footprint** | `SizeOnDisk: 6,094,315,534` B (~`5.68 GiB`); recursive sum `6,094,315,549` B (`21` dirs, `528` files) | Filesystem / manifest (`GAME-DERIVED`) |
| **Unity Engine Version** | **`6000.3.29f1 (96d2fe17529c)`** (`FileVersion: 6000.3.29.9884414`) | `ROB RUN.exe`, `UnityPlayer.dll`, `Player.log` (`GAME-DERIVED`) |
| **Render Pipeline / Graphics** | Universal Render Pipeline (URP); Direct3D 11 (`level 11.1`) runtime; `D3D12/` folder also shipped | `ScriptingAssemblies.json`, `Player.log`, folder listing (`GAME-DERIVED`) |
| **Physics Engine** | PhysX `4.1.2` (Multi-Threaded) | `Player.log` (`GAME-DERIVED`) |
| **Addressables Version** | `2.10.3` (`m_DisableCatalogUpdateOnStart: true`, `m_IsLocalCatalogInBundle: false`) | `StreamingAssets\aa\settings.json` (`GAME-DERIVED`) |
| **`build-guid`** | `b60ad321bce74b36ad1d3d577a9c4cc8` | `ROB RUN_Data\boot.config` (`GAME-DERIVED`) |
| **`m_SettingsHash`** | `8a86e93b11313c8aa42e391e89864f06` | `StreamingAssets\aa\settings.json` (`GAME-DERIVED`) |
| **`catalog.hash`** | `9175cd6bab6128d2601bcc601f2254b1` | `StreamingAssets\aa\catalog.hash` (`GAME-DERIVED`) |

### Build Baseline Progression
| Build ID | Approximate Date | Source / Status | Notes |
| --- | --- | --- | --- |
| `26509119` | `2026-11-07` | SteamDB (`COMMUNITY-VERIFIED`) | **Outdated** prompt reference; manifest-only update, no official patch notes. |
| `27672270` | ~`2026-12-25` | SteamDB (`COMMUNITY-VERIFIED`) | **Superseded** Phase 1 baseline (Christmas Day hotfix). |
| **`27754565`** | **`2026-12-29`** | Local `appmanifest_4262460.acf` (`GAME-DERIVED`) | **Active verified build** (exact changelog not yet correlated against Steam News). |

---

## 3. Engine, Security & Client-Server Architecture

### Native Compilation, Anti-Cheat & Obfuscation
- **Easy Anti-Cheat (Epic Online Services):** Configured via `EasyAntiCheat\Settings.json` wrapping `ROB RUN.exe` through `start_protected_game.exe`, paired with `EOSSDK-Win64-Shipping.dll` (`19,921,848` B), `install_script.vdf`, and `fix_eac.bat`.
- **IL2CPP + Code Obfuscation:** Managed C# code is compiled ahead-of-time to native `GameAssembly.dll` (`162,353,152` B / ~`154.83 MiB`) with `global-metadata.dat` (`33,350,388` B / ~`31.81 MiB`). `ScriptingAssemblies.json` also lists **`GUPS.Obfuscator.dll`**, confirming build-time obfuscation is present in the project stack.

### Middleware & Networking Stack (from `Licenses\*.txt`, `Plugins\x86_64\`, and `ScriptingAssemblies.json`)
| Layer | Confirmed Libraries / Modules | Implications |
| --- | --- | --- |
| **Networking & Replication** | `ENet` (`enet.dll`, `Kefir.Framework.ENetCS.dll`), `Google.Protobuf`, `Grpc.Core.Api`, `MessagePack` (`Kefir.Framework.MessagePack.dll`, `MessagePackDLL.dll`), `Kefir.Framework.Replication.dll`, `Kefir.Framework.Rpc.dll`, `Kefir.Framework.Network.Client.dll`, `Kefir.Framework.Network.Server.dll`, `Kefir.Framework.Ecs.dll` | Dedicated client/server ECS replication architecture using binary RPC/Protobuf/MessagePack over ENet. |
| **Backend Services** | `Kefir.Framework.Services.Authorization.dll`, `Kefir.Framework.Services.Payments.dll`, `Steamworks.NET` (`steam_api64.dll`), `UnityWebRequest` | Account auth, economy/payments, and authoritative progression run through remote services. |
| **Audio** | **Wwise** (`AkUnitySoundEngine.dll`, `WwiseProjectDatabase.dll`, `CrankcaseAudioREVModelPlayer.dll`, `Tempest3dAudio.dll`, Vorbis decoder) | Soundbanks packed in `wwisedata_*` bundles; runtime-cached `.wem`/`.wem.md5` under AppData. |
| **Telemetry & Serialization** | `Sentry` (`sentry-native.dll`, `crashpad_handler.exe`), `Serilog`, `Newtonsoft.Json`, `System.Text.Json`, `GUPS.Serialization.Json.dll` | Crash reporting and runtime JSON tooling exist, though no loose game-data JSON ships on disk. |
| **Rendering, UI & Geometry** | `HBAO`, `FXAA 3.11`, `OccaSoftware` auto-exposure/motion blur, `libwebp`, `KdTree`, `UnityMeshSimplifier`, `Tripolygon.UModelerX.Runtime`, `Unity.Localization`, `Unity.Cinemachine`, `Unity.Splines`, `Unity.Burst` | Modern URP rendering, WebP image decoding, spatial acceleration (`KdTree`), and Unity Localization. |

### Why Client Files Cannot Prove Server-Authoritative Mechanics
Presence of `Kefir.Framework.Network.Server.dll`, `Kefir.Framework.Replication.dll`, `Kefir.Framework.Rpc.dll`, and `Kefir.Framework.Services.Payments.dll` indicates core economy, authorization, and authoritative state replication are designed around a client-server boundary. Even if someone were permitted to unpack client bundles, **server-authoritative loot probabilities, dynamic spawn timers, regional wipe schedules, and backend payout multipliers may not reside in client files at all**.

---

## 4. Structured File Availability Verdict

- **Loose JSON / XML / YAML / CSV / SQLite game-data tables on disk:** **`0` found.**
  - The only `.json` files in the install tree (`4` files, `0.02 MiB`) are engine/middleware manifests (`ScriptingAssemblies.json`, `RuntimeInitializeOnLoads.json`, `EasyAntiCheat\Settings.json`, `StreamingAssets\aa\settings.json`).
  - The only `.xml` file (`0.24 MiB`) is Unity's Addressables linker preservation file (`link.xml`).
  - No `.csv`, `.yaml`, `.yml`, or `.sqlite`/`.db` files exist anywhere in `D:\Steam\steamapps\common\Rob Run`.
- **Where game definitions actually reside:** Packed inside binary **`scriptableobjects_assets_all.bundle`** (`71.55 MiB`), **`location-*-data_assets_all.bundle`**, **`localization-string-tables-*`**, and indexed by binary **`catalog.bin`** (`2.40 MiB`)—all sealed under Strict ToS-Safe Mode.

---

## 5. Implications for Phases 3–5

### What Phase 2 Successfully Unlocked (`GAME-DERIVED`)
- Exact active build baseline (**`27754565`**) and Unity version (`6000.3.29f1`).
- Confirmed entity/model taxonomy (`132` `Models` types, `37` `ItemType` views, `1,046` `Game` types, `959` `Global` types) — see [06-game-data-structures.md](file:///d:/RobRun_Companion/research/06-game-data-structures.md).
- Confirmed exact bundle-slug inventories: **`17` weapon bundles**, **`10` car models + `vehicles-helicopters`**, **`43` numbered masks**, **`6` localized languages**, **`5` workbench families**, and **`5` distinct location groups** (`city`, `hub`, `prison`, `sectorcenter`, `settlement`/`settlement2`) — see [05-asset-inventory.md](file:///d:/RobRun_Companion/research/05-asset-inventory.md).
- Confirmed dual map architecture (`Game.Realm.Map`/`Sectors` + `Game.Battle.Map`/`Markers`) including vertical elevation marker support (`MarkerHeightIndicatorView` / `HeightDifference`).

### What Remains Inaccessible Without Unpacking or Server Data
- Exact numeric item prices, damage/recoil stats, crafting/barter recipes, quest prerequisites, loot drop weights, respawn timers, internal Unity coordinates, key-to-lock ID bindings, and actual localized display names (`en-us` strings live inside a packed `.bundle`).
- For Phase 3, these attributes must remain sourced from corroborated public/community references (with explicit confidence tiers) or marked `unknown`/`null`.
