# Phase 2 — Local Asset & Container Inventory (Strict ToS-Safe Mode)

- **Audit Phase:** Phase 2 — Game File Investigation
- **Source Location:** `D:\Steam\steamapps\common\Rob Run` (read-only filesystem metadata) & `%USERPROFILE%\AppData\LocalLow\Kefir\ROB RUN\` (structure/sizes only)
- **Confidence Tier:** `GAME-DERIVED` (directory listings, filenames, sizes, and plain-text config names only — zero archive unpacking or binary parsing)
- **Active Game Build ID:** **`27754565`** (`2026-12-29`, Depot `4262461`, Manifest `4903333225383946873`)
- **Verification Date:** `2026-12-29`
- **Screenshot Ref:** `null`

---

## 1. Install Tree Summary

- **Total Directories:** `21`
- **Total Files:** `528`
- **Total Recursive File Bytes:** `6,094,315,549` bytes (~`5.68 GiB`) *(Steam manifest `SizeOnDisk`: `6,094,315,534` B)*

### Top-Level Structure
| Name | Type | Bytes | Role |
| --- | --- | ---: | --- |
| `D3D12/` | Dir | — | Direct3D 12 runtime DLL (`1` file) |
| `EasyAntiCheat/` | Dir | — | EOS EAC bootstrapper configs, certificates, licenses, `19` locale `.cfg` files, `SplashScreen.png` |
| `Licenses/` | Dir | — | `19` third-party open-source/SDK license `.txt` files |
| `ROB RUN_Data/` | Dir | — | Core Unity data, IL2CPP metadata, plugins, resources, and Addressables bundles |
| `GameAssembly.dll` | File | `162,353,152` | Compiled IL2CPP native game assembly *(not inspected)* |
| `UnityPlayer.dll` | File | `36,832,680` | Unity `6000.3.29f1` runtime *(version header only)* |
| `start_protected_game.exe` | File | `3,993,896` | EAC-protected launcher |
| `sentry-native.dll` | File | `2,794,496` | Sentry crash reporting |
| `UnityCrashHandler64.exe` | File | `1,669,544` | Unity crash handler |
| `crashpad_handler.exe` | File | `998,968` | Sentry Crashpad handler |
| `crashpad_wer.dll` | File | `737,280` | Windows Error Reporting bridge |
| `ROB RUN.exe` | File | `677,432` | Game executable *(version header only)* |
| `baselib.dll` | File | `239,528` | Unity base native library |
| `fix_eac.bat` | File | `1,279` | EAC repair helper script |
| `install_script.vdf` | File | `880` | Steam install/firewall/EAC setup script |

### Complete File Extension Breakdown (`528` Files)
| Extension | File Count | Total MiB | Notes |
| --- | ---: | ---: | --- |
| `.bundle` | `412` | `5,442.29` | Unity Addressables compressed asset/scene bundles (~89.3% of install) |
| `.dll` | `30` | `227.22` | `GameAssembly.dll`, `UnityPlayer.dll`, `EOSSDK`, Wwise, ENet, Burst, libwebp, Steamworks |
| `.ress` | `3` | `86.28` | Unity streamed resource files (`globalgamemanagers.assets.resS`, `resources.assets.resS`, `sharedassets0.assets.resS`) |
| `.dat` | `12` | `32.33` | Includes `global-metadata.dat` (`33,350,388` B) & `il2cpp_data\Resources\` (`11` files) |
| `.exe` | `5` | `7.94` | Launcher, EAC, crash handlers |
| `<no-ext>` | `5` | `6.78` | `globalgamemanagers`, `level0`, `unity default resources`, `unity_builtin_extra`, `Cache\__info` |
| `.assets` | `3` | `5.81` | `globalgamemanagers.assets`, `resources.assets`, `sharedassets0.assets` |
| `.bin` | `2` | `2.44` | Includes `StreamingAssets\aa\catalog.bin` (`2,403,432` B — *not parsed*) |
| `.png` | `1` | `0.37` | Easy Anti-Cheat `SplashScreen.png` only (**`0` loose item/map PNGs**) |
| `.xml` | `1` | `0.24` | `AddressablesLink\link.xml` (`254,314` B) |
| `.cfg` | `19` | `0.20` | Easy Anti-Cheat localization configs |
| `.txt` | `24` | `0.06` | `19` `Licenses\*.txt`, `3` EAC licenses, `desc.txt`, `Steamworks.NET.txt` |
| `.json` | `4` | `0.02` | Engine/EAC/Addressables config JSON only (**`0` game-data JSON files**) |
| `.bat`, `.hash`, `.vdf`, `.config`, `.info`, `.cer`, `.conf` | `1` each (`7`) | `<0.01` | `fix_eac.bat`, `catalog.hash`, `install_script.vdf`, `boot.config`, `app.info`, EAC certs/conf |

---

## 2. Readable Plain-Text & Configuration Files Catalog

| Relative Path | Bytes | Role / Inspected Content |
| --- | ---: | --- |
| `ROB RUN_Data\app.info` | `13` | Developer (`Kefir`) and title (`ROB RUN`) |
| `ROB RUN_Data\boot.config` | `156` | Engine flags and `build-guid=b60ad321bce74b36ad1d3d577a9c4cc8` |
| `ROB RUN_Data\ScriptingAssemblies.json` | `8,225` | Loaded Unity/custom/middleware DLL list |
| `ROB RUN_Data\RuntimeInitializeOnLoads.json` | `10,555` | Startup hooks and spatial trigger structs |
| `ROB RUN_Data\StreamingAssets\aa\settings.json` | `865` | Addressables `2.10.3` config & `m_SettingsHash` |
| `ROB RUN_Data\StreamingAssets\aa\catalog.hash` | `32` | `9175cd6bab6128d2601bcc601f2254b1` |
| `ROB RUN_Data\StreamingAssets\aa\AddressablesLink\link.xml` | `254,314` | Preserved assembly/type names for IL2CPP stripping |
| `ROB RUN_Data\StreamingAssets\desc.txt` | `238` | Wwise Unity placeholder note |
| `ROB RUN_Data\Plugins\Steamworks.NET.txt` | `243` | Plugin notice |
| `EasyAntiCheat\Settings.json` | `380` | EAC product/sandbox/deployment config wrapping `ROB RUN.exe` |
| `install_script.vdf` | `880` | Steam EAC setup/uninstall and firewall entries |
| `Licenses\*.txt` (`19` files) | `43,537` | Third-party licenses (ENet, Protobuf, gRPC, MessagePack/CommunityToolkit, Sentry, Serilog, Steamworks.NET, Newtonsoft.Json, System.Text.Json, Wwise Vorbis, KdTree, UnityMeshSimplifier, FXAA, HBAO, Roboto/Libertinus fonts, etc.) |

---

## 3. Addressables Bundle Catalog (`412` `.bundle` Files — `5,442.29 MiB`)

Located at `ROB RUN_Data\StreamingAssets\aa\StandaloneWindows64\`.

| Group | Bundle Count | Total MiB | Accessibility |
| --- | ---: | ---: | --- |
| **Named Bundles** | `140` | `3,536.45` | Filenames readable; internal contents **sealed** |
| **Hash-Named Opaque Bundles** (32-hex) | `272` | `1,905.84` | Mapped only via binary `catalog.bin` (**sealed**) |
| **Total** | **`412`** | **`5,442.29`** | None unpacked under Strict ToS-Safe Mode |

### Top 10 Largest Bundles
| Bundle Filename | MiB |
| --- | ---: |
| `4d3749dc5bee93a06ec48849cb9ebc1b.bundle` | `566.83` |
| `d8949b3d976e170ea7f80f6631404c07.bundle` | `293.02` |
| `environment-materiallibrary-legacy_assets_all.bundle` | `231.61` |
| `shared-environment-desert_assets_all.bundle` | `218.91` |
| `shared-characters_assets_all.bundle` | `167.80` |
| `environment-props-legacy_assets_all.bundle` | `165.79` |
| `wwisedata_windows_assets_all.bundle` | `162.73` |
| `shared-environment-common_assets_all.bundle` | `136.91` |
| `location-settlement-data_assets_all.bundle` | `136.27` |
| `location-hub_standalone_scenes_all.bundle` | `128.69` |

### Complete List of All `140` Named Bundles (Verbatim)

#### A. Spaces (`8`), Locations (`10`) & Tutorial (`1`)
| Bundle Filename | Bytes | Bundle Filename | Bytes |
| --- | ---: | --- | ---: |
| `space-battle_assets_all.bundle` | `11,423,860` | `location-city-data_assets_all.bundle` | `13,254,841` |
| `space-battle_scenes_all.bundle` | `7,776` | `location-hub_standalone_scenes_all.bundle` | `134,943,833` |
| `space-global_assets_all.bundle` | `80,803,849` | `location-hub-data_assets_all.bundle` | `22,592,313` |
| `space-global_scenes_all.bundle` | `26,897,502` | `location-prison-data_assets_all.bundle` | `1,504,364` |
| `space-mainmenu_assets_all.bundle` | `422,744` | `location-prison-standalone_scenes_all.bundle` | `41,846,023` |
| `space-mainmenu_scenes_all.bundle` | `9,822,382` | `location-sectorcenter-data_assets_all.bundle` | `19,776,658` |
| `space-realm_assets_all.bundle` | `3,722,020` | `location-sectorcenter-standalone_scenes_all.bundle` | `120,198,026` |
| `space-realm_scenes_all.bundle` | `73,281,759` | `location-settlement-data_assets_all.bundle` | `142,887,659` |
| `tutorial_assets_all.bundle` | `89,068,349` | `location-settlement2-data_assets_all.bundle` | `18,830,794` |
| | | `location-settlement2-standalone_scenes_all.bundle` | `44,443,112` |

#### B. Weapons (`17` Bundles — `754.13 MiB`)
| Bundle Filename | Bytes | Bundle Filename | Bytes |
| --- | ---: | --- | ---: |
| `weapon-apscalar_assets_all.bundle` | `32,195,373` | `weapon-mc10_assets_all.bundle` | `90,633,896` |
| `weapon-cb45_assets_all.bundle` | `39,048,127` | `weapon-ordr12_assets_all.bundle` | `24,744,826` |
| `weapon-dp9_assets_all.bundle` | `16,408,017` | `weapon-pdw90_assets_all.bundle` | `63,394,634` |
| `weapon-drm14_assets_all.bundle` | `51,644,783` | `weapon-rc556_assets_all.bundle` | `83,599,070` |
| `weapon-harris500_assets_all.bundle` | `50,467,625` | `weapon-srreaper_assets_all.bundle` | `60,870,582` |
| `weapon-jp7_assets_all.bundle` | `41,609,604` | `weapon-starh_assets_all.bundle` | `21,464,871` |
| `weapon-kl545_assets_all.bundle` | `128,081,615` | `weapon-tag12k_assets_all.bundle` | `58,968,664` |
| `weapon-lbr44_assets_all.bundle` | `10,311,021` | `weapon-vulture50_assets_all.bundle` | `9,153,617` |
| `weapon-lmg_assets_all.bundle` | `8,161,931` | | |

*(Note: Bundle slugs are internal asset identifiers, NOT confirmed display names or weapon stats.)*

#### C. Vehicles (`12` Bundles — `10` Car Models + Cars Shared + Helicopters — `68.33 MiB`)
| Bundle Filename | Bytes | Bundle Filename | Bytes |
| --- | ---: | --- | ---: |
| `vehicle-car-buletti_soltempra_assets_all.bundle` | `9,523,029` | `vehicle-car-longhorn_van_assets_all.bundle` | `10,199,365` |
| `vehicle-car-fukurou_spark_assets_all.bundle` | `12,623,960` | `vehicle-car-longhorn_wild_assets_all.bundle` | `5,797,071` |
| `vehicle-car-fukurou_tensa_assets_all.bundle` | `4,716,144` | `vehicle-car-royal_e_assets_all.bundle` | `5,526,912` |
| `vehicle-car-longhorn_guard_assets_all.bundle` | `2,610,320` | `vehicle-car-royal_j_assets_all.bundle` | `5,508,581` |
| `vehicle-car-longhorn_outrider_assets_all.bundle` | `2,946,377` | `vehicle-cars_assets_all.bundle` | `1,944,519` |
| `vehicle-car-longhorn_titan_assets_all.bundle` | `4,913,516` | `vehicles-helicopters_assets_all.bundle` | `5,334,557` |

#### D. Environments, Shared Packs (`11`), NPCs (`1`), ScriptableObjects (`1`), Shaders/Inbuild (`2`)
| Bundle Filename | Bytes | Bundle Filename | Bytes |
| --- | ---: | --- | ---: |
| `environment_assets_all.bundle` | `1,395,659` | `shared-environment-desert_assets_all.bundle` | `229,543,197` |
| `environment-interactive_assets_all.bundle` | `19,681,687` | `shared-environment-plot_assets_all.bundle` | `22,147,125` |
| `environment-materiallibrary-legacy_assets_all.bundle` | `242,856,421` | `shared-environment-props_assets_all.bundle` | `114,182,609` |
| `environment-props-legacy_assets_all.bundle` | `173,844,423` | `shared-global_assets_all.bundle` | `60,658,669` |
| `shared-characters_assets_all.bundle` | `175,951,443` | `npc_assets_all.bundle` | `102,193,981` |
| `shared-environment-city_assets_all.bundle` | `10,329,334` | `scriptableobjects_assets_all.bundle` | `75,022,432` |
| `shared-environment-common_assets_all.bundle` | `143,558,962` | `shaders_assets_all.bundle` | `15,859,274` |
| | | `inbuild_assets_all.bundle` | `8,462,878` |

#### E. Localization (`8` Bundles — `6` Languages) & Wwise Audio (`9` Bundles)
| Bundle Filename | Bytes | Bundle Filename | Bytes |
| --- | ---: | --- | ---: |
| `localization-assets-shared_assets_all.bundle` | `91,655` | `wwisedata_scriptableobject_assets_all.bundle` | `99,296` |
| `localization-locales_assets_all.bundle` | `1,039` | `wwisedata_windows_assets_all.bundle` | `170,633,769` |
| `localization-string-tables-english(unitedstates)(en-us)_assets_all.bundle` | `152,964` | `wwisedata_windows_battle_assets_all.bundle` | `111,157,269` |
| `localization-string-tables-french(fr)_assets_all.bundle` | `154,971` | `wwisedata_windows_battle_localized_assets_all.bundle` | `14,694,040` |
| `localization-string-tables-german(de)_assets_all.bundle` | `156,130` | `wwisedata_windows_builtin_assets_all.bundle` | `2,433` |
| `localization-string-tables-portuguese(pt)_assets_all.bundle` | `148,120` | `wwisedata_windows_gamestart_assets_all.bundle` | `10,513,551` |
| `localization-string-tables-russian(russia)(ru-ru)_assets_all.bundle` | `171,378` | `wwisedata_windows_global_assets_all.bundle` | `22,653,942` |
| `localization-string-tables-spanish(es)_assets_all.bundle` | `149,684` | `wwisedata_windows_initbank_assets_all.bundle` | `2,139,185` |
| | | `wwisedata_windows_realm_assets_all.bundle` | `579` |

#### F. Character Customization (`60` Bundles — `249.38 MiB`)
- **Base / Facial (`4`):** `character_assets_.bundle` (`96,004,742` B), `character_assets_part3.bundle` (`14,810` B), `character-beards_assets_all.bundle` (`9,145,839` B), `character-marks_assets_all.bundle` (`463,981` B).
- **Female Hair (`6`):** `character-fhair-bob_assets_all.bundle` (`1,551,099` B), `character-fhair-mohawk_assets_all.bundle` (`834,078` B), `character-fhair-pixie_long_assets_all.bundle` (`1,685,470` B), `character-fhair-slick_back_assets_all.bundle` (`840,506` B), `character-fhair-slick_back_bun_assets_all.bundle` (`841,982` B), `character-fhair-wolfcut_short_assets_all.bundle` (`1,427,452` B).
- **Male Hair (`7`):** `character-hair-balding_comb_over_assets_all.bundle` (`1,617,386` B), `character-hair-classic_slick_back_assets_all.bundle` (`1,769,398` B), `character-hair-mohawk_assets_all.bundle` (`856,697` B), `character-hair-mop_top_assets_all.bundle` (`2,507,312` B), `character-hair-slicked_back_middle_part_assets_all.bundle` (`1,799,306` B), `character-hair-undercut_slick_back_assets_all.bundle` (`334,509` B), `character-hair-undercut_top_knot_assets_all.bundle` (`386,368` B).
- **Numbered Masks (`43` bundles — IDs `8, 30, 35, 40, 46–53` absent):**

| Bundle Filename | Bytes | Bundle Filename | Bytes | Bundle Filename | Bytes |
| --- | ---: | --- | ---: | --- | ---: |
| `character-mask-1_assets_all.bundle` | `8,277,991` | `character-mask-16_assets_all.bundle` | `4,321,807` | `character-mask-32_assets_all.bundle` | `1,866,635` |
| `character-mask-2_assets_all.bundle` | `5,206,111` | `character-mask-17_assets_all.bundle` | `2,123,716` | `character-mask-33_assets_all.bundle` | `1,650,061` |
| `character-mask-3_assets_all.bundle` | `6,747,965` | `character-mask-18_assets_all.bundle` | `1,970,423` | `character-mask-34_assets_all.bundle` | `1,955,838` |
| `character-mask-4_assets_all.bundle` | `1,733,215` | `character-mask-19_assets_all.bundle` | `1,771,408` | `character-mask-36_assets_all.bundle` | `2,730,822` |
| `character-mask-5_assets_all.bundle` | `2,840,305` | `character-mask-20_assets_all.bundle` | `3,098,874` | `character-mask-37_assets_all.bundle` | `1,673,197` |
| `character-mask-6_assets_all.bundle` | `8,192,274` | `character-mask-21_assets_all.bundle` | `2,292,199` | `character-mask-38_assets_all.bundle` | `3,385,029` |
| `character-mask-7_assets_all.bundle` | `1,850,581` | `character-mask-22_assets_all.bundle` | `1,852,207` | `character-mask-39_assets_all.bundle` | `3,517,385` |
| `character-mask-9_assets_all.bundle` | `6,721,090` | `character-mask-23_assets_all.bundle` | `1,531,749` | `character-mask-41_assets_all.bundle` | `2,335,436` |
| `character-mask-10_assets_all.bundle` | `4,081,469` | `character-mask-24_assets_all.bundle` | `4,745,013` | `character-mask-42_assets_all.bundle` | `2,101,400` |
| `character-mask-11_assets_all.bundle` | `2,080,485` | `character-mask-25_assets_all.bundle` | `3,333,239` | `character-mask-43_assets_all.bundle` | `3,618,745` |
| `character-mask-12_assets_all.bundle` | `2,175,170` | `character-mask-26_assets_all.bundle` | `6,203,352` | `character-mask-44_assets_all.bundle` | `4,320,072` |
| `character-mask-13_assets_all.bundle` | `1,997,727` | `character-mask-27_assets_all.bundle` | `7,076,045` | `character-mask-45_assets_all.bundle` | `2,045,162` |
| `character-mask-14_assets_all.bundle` | `1,507,588` | `character-mask-28_assets_all.bundle` | `1,740,718` | `character-mask-54_assets_all.bundle` | `2,039,280` |
| `character-mask-15_assets_all.bundle` | `2,710,739` | `character-mask-29_assets_all.bundle` | `1,843,898` | `character-mask-55_assets_all.bundle` | `4,011,758` |
| | | `character-mask-31_assets_all.bundle` | `2,139,503` | | |

### Special Suffixed Hash Bundles (`2` of the `272` Hash-Named Bundles)
- `979ebaa5a17ed2834a47fa1373510580_monoscripts.bundle` (`60,905` B)
- `979ebaa5a17ed2834a47fa1373510580_unitybuiltinassets.bundle` (`21,540` B)

*(The remaining `270` opaque bundles use bare 32-hex filenames and are indexed only in binary `catalog.bin`.)*

---

## 4. Asset Accessibility Matrix (Phase 2 Checklist Mapping)

| Requested Asset Class | Storage Location Observed | Accessible Under Strict ToS-Safe Mode? |
| --- | --- | --- |
| Map / world textures | Packed in `location-*`, `space-realm_*`, `shared-environment-*`, or hash `.bundle`s | **No** (sealed binary `.bundle`) |
| Building / interior layouts | Packed in `location-city-data`, `location-hub*`, `location-prison*`, `location-sectorcenter*`, `location-settlement*` | **No** (sealed binary `.bundle`) |
| Item icons & sprite atlases | Packed in `.bundle`s (`Content.SpriteAtlasContent` confirmed via `RuntimeInitializeOnLoads.json`) | **No** (`0` loose item icons on disk) |
| Object / NPC / weapon / vehicle models | Packed in `npc_*`, `weapon-*`, `vehicle-*`, `vehicles-helicopters_*`, `environment-*`, `shared-*` | **No** (filenames only; zero ripping) |
| Location IDs & coordinate systems | Internal serialized scenes & `scriptableobjects_assets_all.bundle` | **No** (not readable in plain text) |
| Structured registries (JSON/CSV/SQLite) | **None exist loose on disk**; packed in `scriptableobjects_assets_all.bundle` (`71.55 MiB`) | **No** (`0` loose data tables) |
| Spawn/loot/key-door logic tables | Partly sealed bundles + server-authoritative backend (`Kefir.Framework.Network.Server.dll`) | **No** (`unknown`) |

---

## 5. Runtime AppData Inventory (Redacted)

Observed under `%USERPROFILE%\AppData\LocalLow\Kefir\ROB RUN\` (structure & sizes only; binary saves untouched):

- `Player.log` (`627,651` B, `16,249` lines, `2026-12-28`) and `Player-prev.log` (`1,444,862` B, `2026-12-28`) — confirms Unity `6000.3.29f1`, D3D11 (`level 11.1`), and PhysX `4.1.2`.
- `Media\` — runtime-cached Wwise `.wem` audio files and `.wem.md5` checksums.
- `.sentry-native\` and `Sentry\` — Sentry session/installation telemetry directories.
- `player_prefs\player_prefs_steam_4262460_<steamid64>.dat` (`3,483` B) + `steam_autocloud.vdf` (`53` B).
- `settings\settings_steam_4262460_<steamid64>.dat` (`4,039` B) + `steam_autocloud.vdf` (`53` B).
