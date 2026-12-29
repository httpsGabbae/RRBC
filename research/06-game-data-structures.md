# Phase 2 — Game Data Structures & Architectural Taxonomy

- **Audit Phase:** Phase 2 — Game File Investigation
- **Source Files Read (Plain-Text Only):**
  - `D:\Steam\steamapps\common\Rob Run\ROB RUN_Data\StreamingAssets\aa\AddressablesLink\link.xml` (`254,314` B)
  - `D:\Steam\steamapps\common\Rob Run\ROB RUN_Data\ScriptingAssemblies.json` (`8,225` B)
  - `D:\Steam\steamapps\common\Rob Run\ROB RUN_Data\RuntimeInitializeOnLoads.json` (`10,555` B)
- **Confidence Tier:** `GAME-DERIVED` (type/namespace/assembly names only)
- **Active Game Build ID:** **`27754565`** (`2026-12-29`)
- **Screenshot Ref:** `null`

> **Zero-Schema-Fabrication Disclaimer:** Unity's `link.xml` preserves **assembly, namespace, and class/enum names only** to prevent code stripping during IL2CPP builds. It does **not** expose internal class fields, property types, serialized wire schemas, enum numeric values, or JSON/binary record layouts. Every internal field schema remains **`unknown`** under Strict ToS-Safe Mode.

---

## 1. Assembly & Linker Type Summary

### Linker Type Counts (`link.xml`)
| Assembly | Preserved Type Count | Primary Role |
| --- | ---: | --- |
| `Game` | `1,046` | Battle/gameplay entities, UI, inventory, maps, markers, prison, laptop, clan battles, vendor tree |
| `Global` | `959` | Global UI, SkinCenter (`152`), Clans (`70`), ItemType views (`37`), Settings, BattlePass, Codex, Reputation, Tattoo |
| `Models` | `132` | Reference description blueprints (`Models.References.*`) + `RealmOccupancy` |
| `Core` | `5` | Core utilities & `Utils.Builder.Scripts` |
| Unity / Middleware Assemblies (`32` assemblies) | `305` | Cinemachine (`41`), CoreModule (`40`), URP (`38`), Core RP (`31`), UI (`27`), Localization (`23`), TMP (`22`), Wwise, HBAO, InputSystem, etc. |

### Notable Custom Assemblies (`ScriptingAssemblies.json`)
- **Game Modules:** `Bootstrap.dll`, `Client.dll`, `Core.dll`, `Game.dll`, `Global.dll`, `Models.dll`, `Steam.dll`, `Assembly-CSharp.dll`, `Assembly-CSharp-firstpass.dll`, `CustomLogger.dll`, `Domain_Reload.dll`, `MemoryDetailsTool.dll`, `TextMeshProInitializer.dll`.
- **Kefir Shared Framework:** `Kefir.Common.DescriptionCore.dll`, `Kefir.Common.ReactCore.dll`, `Kefir.Common.ReactCoreExtensions.dll`, `Kefir.Framework.Analytics.dll`, `Kefir.Framework.Async.dll`, `Kefir.Framework.Cluster.dll`, `Kefir.Framework.Compiler.dll`, `Kefir.Framework.Core.dll`, `Kefir.Framework.Ecs.dll`, `Kefir.Framework.ENetCS.dll`, `Kefir.Framework.Http.dll`, `Kefir.Framework.Logger.dll`, `Kefir.Framework.MessagePack.dll`, `Kefir.Framework.Metrics.dll`, `Kefir.Framework.Network.Client.dll`, `Kefir.Framework.Network.dll`, `Kefir.Framework.Network.Server.dll`, `Kefir.Framework.Option.dll`, `Kefir.Framework.Protos.dll`, `Kefir.Framework.Replication.dll`, `Kefir.Framework.Rpc.dll`, `Kefir.Framework.Services.Authorization.dll`, `Kefir.Framework.Services.Payments.dll`, `Kefir.Framework.TestAutomation.dll`, `Kefir.Framework.UnityHttp.dll`, `Kefir.Framework.UnityLogger.dll`, `Kefir.Framework.Utility.dll`, `Kefir.Framework.Value.dll`, `Kefir.Tools.InspectorAttributes.dll`, `Kefir.Unity.GitCli.dll`, `Kefir.Unity.UiToolkitExtensions.dll`.

*(Note: Presence of `Mirabeau.MySql.Library.dll`, `MySql.Data.dll`, `Google.Apis.Drive.v3.dll`, and `Unity.GraphToolkit.*.Editor.dll` in `ScriptingAssemblies.json` reflects assemblies bundled/referenced in the build graph; their runtime role in client execution is `unknown`.)*

---

## 2. `Models` Domain Blueprint Catalog (`132` Preserved Types)

Mapped onto the 12 Phase 3 baseline domains (internal fields `unknown`):

| Phase 3 Domain | Verified `Models.References.*` / `Models.Models.*` Types |
| --- | --- |
| **1. World & Navigation** | `Models.Models.Realm.RealmOccupancy`, `RealmTypeDescription`, `SectorDescription`, `TierDescription`, `RegionClusterDescription`, `LocationDescription`, `PointOfInterestDescription` |
| **2. Looty Bay & Locations** | `LocationBuildingDescription`, `LocationEventDescription`, `ContainerDescription`, `ShelvingDescription`, `FirstAidCabinetDescription`, `FirstAidCabinetSlotDescription`, `HideObjectDescription`, `LootNodeDescription`, `LootObjectItemDescription`, `DamageZoneEffectDescription`, `BreakableColliderDescription`, `BreakableColliderHitTypeDescription` |
| **3. Keys, Locks & Security** | `AccessEntityDescription`, `DoorDescription`, `SecurityPanelDescription`, `DefenseBlockModuleSlotTypeDescription`, `DefenseModuleDamageZoneDescription` |
| **4. Cargo & Workbenches** | `CargoDescription`, `CargoChargeWorkbenchDescription` (+ `SpeedupUpgradeSlot`, `SpeedupUpgradeSlotType`, `Type`), `CargoExchangeWorkbenchDescription`, `CargoOpenWorkbenchDescription` (+ `AdditionalSlotUpgrade`, `AdditionalSlotUpgradeSlot`, `SpeedupUpgradeSlot`, `SpeedupUpgradeSlotType`, `CargoWorkbenchType`), `CargoProductionWorkbenchDescription` (+ `RecipeDescription`, `ResultWeightsUpgradeSlot`, `ResultWeightsUpgradeSlotType`), `MoneyWorkbenchSpeedupUpgradeSlotDescription` |
| **5. Items, Weapons & Gear** | `InventoryItemDescription`, `RarityItem`, `UsableItemDescription`, `ThrowableItemDescription`, `EquipSlotDescription`, `EquipSlotDelayDescription`, `WeaponBaseDescription`, `WeaponDescription`, `WeaponSkinDescription`, `GrenadeDescription`, `BlindedEffectDescription`, `AimModeDescription`, `CumulativeChargerDescription`, `StorageDescription` |
| **6. Vehicles & Transport** | `CarDescription`, `EcuCarUpgradeDescription`, `EngineCoolingCarUpgradeDescription`, `PoliceRadioCarUpgradeDescription`, `SteeringRackCarUpgradeDescription`, `SuspensionCarUpgradeDescription`, `TurbochargerCarUpgradeDescription`, `HelicopterDescription`, `VehicleSeatSlotDescription`, `VehicleSeatTypeDescription` |
| **7. Bases & Settlements** | `PlotSchemeDescription`, `PlotContainerDescription`, `PlotContainerContextDescription`, `SettlementBuildingDescription`, `MainBuildingDescription`, `OutbuildingDescription`, `OutbuildingSlotDescription`, `CompoundWallDescription` |
| **8. Clans & Territories** | `ClanEmblemDescription`, `ClanEnterTypeDescription`, `ClanLanguageDescription`, `ClanLogTypeDescription`, `ClanRankDescription`, `ClanBattleCompetitorsTeamsSizeDescription`, `ClanConquestObjectTypeDescription`, `PartyMemberSlotDescription` |
| **9. NPCs & Services** | `NPCDescription`, `BarterTraderDescription`, `VendorTreeNodeDescription`, `MailDescription`, `RadioStationDescription`, `ShopPackDescription`, `CryptoCoinsPackDescription`, `RouletteBetDescription`, `RouletteChipDescription` |
| **10. Progression & Missions** | `AchievementDescription`, `BattlePassDescription`, `BattlePassRandomItemDescription`, `CodexDescription`, `CollectionTableDescription`, `CollectionTableSlotDescription`, `CollectionTableUpgradeSlotDescription`, `ContractDescription`, `GrandHeistDescription`, `TattooDescription`, `TutorialStepDescription`, `UserTargetBattleDescription` |
| **11. Mechanics, Roles & Moderation** | `PlayerRoleDescription`, `CopCustomizeDescription`, `CopPresetDescription`, `PoliceBadgeDescription`, `DetentionPointsActionTypeDescription`, `DeathReasonDescription`, `BanReasonDescription`, `ReportReasonDescription`, `KinematicObjectMovementStateDescription` |
| **Character Customizer (`19` types)** | `CharacterBag`, `Beard`, `Body`, `EyeColor`, `FBody`, `FHair`, `FHead`, `FMakeup`, `FMakeupEyeColor`, `FMakeupLipColor`, `FMark`, `HairColor`, `Hair`, `Head`, `Keychain`, `Mark`, `Mask`, `Sex`, `SkinColor` (`Description` suffix) |
| **Emotions (`2` types)** | `EmotionDescription`, `EmotionSlotDescription` |

### Key Structural Discoveries
1. **Five Distinct Workbench Systems:** Alongside `CargoOpenWorkbench` (matches community *Cargo Workbench* claims), the codebase models **`CargoChargeWorkbench`**, **`CargoProductionWorkbench`** (with explicit `RecipeDescription` and `ResultWeightsUpgradeSlot`!), **`CargoExchangeWorkbench`**, and **`MoneyWorkbench`** — plus **`CryptoWorkbenchUpgradeItemTypeViewDescription`** in `Game.Battle.ItemType`. Phase 3 must account for all 5+ processing systems, not just one generic workbench.
2. **Helicopters Confirmed Structurally:** `HelicopterDescription`, `HelicopterItemTypeViewDescription`, `Game.Battle.Entities.Helicopter`, and `vehicles-helicopters_assets_all.bundle` corroborate helicopters as a real modeled vehicle class (exact live gameplay availability in Build `27754565` remains `unknown`).
3. **Car Upgrade Categories (`6` confirmed):** ECU, Engine Cooling, Police Radio, Steering Rack, Suspension, and Turbocharger.
4. **Casino / Social / Progression Systems:** `Roulette*`, `RadioStationDescription`, `GrandHeistDescription`, `ContractDescription`, `CodexDescription`, `CollectionTable*`, `TattooDescription`, and `CryptoCoinsPackDescription` confirm subsystems beyond basic heist looting.

---

## 3. Verified Item View Taxonomy (`Game.Battle.ItemType.*` — `37` Types)

All `37` preserved view-description classes in `Global` assembly under `Game.Battle.ItemType`:

- **Combat & Gear:** `Ammo`, `Armor`, `ArmorPlate`, `Backpack`, `Belt`, `Medicine`, `Consumable`, `PoliceBadge`, `PoliceRadio`, `CumulativeType`.
- **Tools, Heist & Economy:** `Key`, `Lockpick`, `BoltCutter`, `Cash`, `Sell`, `BillOfSale`, `VideoCard`, `RouletteChip`, `PlotBuildingDecoder`.
- **Vehicles:** `Car`, `CarUpgrade`, `Helicopter`.
- **Base / Plot Structures & Modules:** `MainBuilding`, `Outbuilding`, `CompoundWall`, `Furniture`, `PlotBuildingDefenseModule`, `PlotBuildingSpecialModule`.
- **Workbench & Table Upgrades (`9` types):** `CargoChargeWorkbenchSpeedupUpgradeSlotTypeViewDescription`, `CargoChargeWorkbenchSpeedupUpgradeSlotTypeViewDescriptions`, `CargoChargeWorkbenchUpgradeItemTypeViewDescription`, `CargoExchangeWorkbenchUpgradeItemTypeViewDescription`, `CargoOpenWorkbenchUpgradeItemTypeViewDescription`, `CargoProductionWorkbenchUpgradeItemTypeViewDescription`, `CollectionTableUpgradeItemTypeViewDescription`, `CryptoWorkbenchUpgradeItemTypeViewDescription`, `MoneyWorkbenchUpgradeItemTypeViewDescription`.

*(All names above end in `ItemTypeViewDescription` unless written in full.)*

---

## 4. Battle Entity Subsystems & Spatial Triggers

### `Game.Battle.Entities.*` Top Sub-Namespaces (`148` preserved types in `Game`)
| Subsystem | Types | Subsystem | Types |
| --- | ---: | --- | ---: |
| `Player` | `30` | `Helicopter` | `3` |
| `Plot` | `25` | `KinematicObjectsController` | `3` |
| `BattleCharacter` | `15` | `Npc` | `3` |
| `Building` | `14` | `Roulette` | `3` |
| `Trader` | `8` | `SafeDoor`, `VigilantNPC`, `FurnitureLoot`, `BuildingLoot`, `CollectionTable`, `Cargo`, `LocationDefenseBlock` | `2` each |
| `Grenade` | `6` | `PointOfInterest`, `WindowBlinds`, `Door`, `DefenseBlock`, `BuyerEntity`, `HubTrader`, `MetalDetector`, `RefillAmmo`, `SecurityAlarm`, `CharacterLaunderer` | `1` each |
| `Car` | `6` | | |
| `BreakableEffect`, `Shelving` | `4` each | | |

### Notable `Game.Battle.*` & `Game.Global.*` Functional Namespaces
- `Game.Battle.EntityModel` (`147`), `Game.Battle.Ui` (`55`), `Game.Battle.Inventory` (`49`), `Game.Battle.SettlementBuilder` (`25`), `Game.Battle.ClanBattle` (`18`), `Game.Battle.Equipment` (`17`), `Game.Battle.VendorTree` (`17`), `Game.Battle.Prison` (`13`), `Game.Battle.Laptop` (`12`), `Game.Battle.CarUpgrades` (`11`), `Game.Battle.Achievement` (`8`), `Game.Battle.Taxes` (`8`), `Game.Battle.SendMail` (`7`), `Game.Battle.DeathDialog` (`7`), `Game.Battle.KillLogs` (`4`), `Game.Battle.Payment` (`5`), `Game.Battle.TrafficLights` (`5`), `Game.Battle.Trunk` (`5`), `Game.Battle.BreakableCollider` (`6`), `Game.Global.SkinCenter` (`152`), `Game.Global.Clan` (`70`), `Game.Global.BattlePass` (`22`), `Game.Global.Codex` (`13`), `Game.Global.Reputation` (`12`), `Game.Global.Tattoo` (`11`), `Game.Global.LandOwnership` (`6`).

### Spatial Trigger Structs & Startup Hooks (`RuntimeInitializeOnLoads.json`)
- `Game.Locations.HidingObjectsTriggerZonesSpatialStruct`
- `Game.Locations.RustlingBushesTriggerZonesSpatialStruct`
- `Game.Locations.DamageZones.DamageZonesTriggerZonesSpatialStruct` (aligns with Dec 18 barbed-wire damage zones)
- `Game.Battle.Locations.BreakableEffects.BreakableEffectTriggerZonesSpatialStruct`
- `Game.Battle.Entities.Plot.CashZoneSpatialStruct`
- `Content.SpriteAtlasContent` (confirms atlas-based UI sprite management)
- `Game.Global.ModalDialog.BadNameValidationRules` (aligns with Nov 17 profanity filter)

---

## 5. Verified Dual Map & Marker Architecture

Plain-text `link.xml` confirms two distinct map layers relevant to Phase 5 design:

1. **Global / Realm Map (`Game.Realm.Map` — `35` types & `Game.Realm.Sectors` — `19` types):**
   - Grid/cell architecture: `RealmGridView`, `RealmCell`, `RealmBuildingCell`, `RealmWorldCell`, `RealmBurnCellsView`, `RealmSectorCenterView`, `RealmSectorRoadView` (with `RoadConquestState` / `RoadZoomState`), `RealmSectorMarkerView` (`BurningState`, `HasClanState`), `RealmInfoSettlementOwnerView`, `RealmInfoPopulationView`, `RealmInfoPartyBonusView`, `LocationCity`, `SoloModeTab`.
2. **Local / Battle Map & 3D World Markers (`Game.Battle.Map` — `29` types & `Game.Battle.Markers` — `37` types):**
   - 2D views: `MinimapView`, `MapMarkerView`, `VehicleMapMarkerView`, `LocationEventMapMarkerView`, `MapDistrictNameView`, `DistrictNameView`, `MapCollectionPanelView`, `MapEventPanelView`, `MapObjectivesPanelView`, `MapObjectInfoPanelView`.
   - **Elevation support:** **`MarkerHeightIndicatorView`** and **`HeightDifference`** confirm multi-elevation / multi-floor marker indicators are native to the game map.
   - 3D world-space markers: `BreachMarker3DView`, `CargoWorkbenchMarker3DView`, `IconBlockRaidMarker3DView`, `VehicleMarker3DView`, `TimerMarker3DView`, `SoundMarkerView`, `ScreamMarkerView`, `CapturePointMarkerView`.

---

## 6. Spawn, Loot & Logic Reference Verdict

| Concept | Structurally Confirmed (`GAME-DERIVED`) | Actual Values / Tables Accessible Locally? |
| --- | --- | --- |
| **Loot & Containers** | `LootNodeDescription`, `LootObjectItemDescription`, `ContainerDescription`, `PlotContainerDescription`, `ShelvingDescription`, `FirstAidCabinetDescription`, `BuildingLoot`, `FurnitureLoot`, `CashZoneSpatialStruct` | **No** (`unknown` — packed in sealed bundles &/or server-authoritative) |
| **Keys, Doors & Security** | `KeyItemTypeViewDescription`, `LockpickItemTypeViewDescription`, `BoltCutterItemTypeViewDescription`, `AccessEntityDescription`, `DoorDescription`, `SafeDoor`, `SecurityPanelDescription`, `SecurityAlarm`, `MetalDetector`, `WindowBlinds` | **No** (`unknown` — exact key-to-door ID links not visible in plain-text metadata) |
| **Fixed vs. Random Spawns & Probabilities** | `BattlePassRandomItemDescription`, `CargoProductionWorkbenchResultWeightsUpgradeSlotDescription` | **No** (`unknown` — drop weights & respawn timers inaccessible under Strict ToS-Safe Mode and likely server-controlled) |
| **Hiding & Stealth** | `HideObjectDescription`, `HidingObjectsTriggerZonesSpatialStruct`, `RustlingBushesTriggerZonesSpatialStruct`, `SoundMarkerView`, `ScreamMarkerView` | **No** (`unknown` — detection radii & exact placement coordinates unavailable) |
| **Economy / Wipe Logic** | `MoneyWorkbench*`, `CharacterLaunderer`, `BuyerEntity`, `HubTrader`, `BarterTraderDescription`, `VendorTreeNodeDescription`, `Game.Battle.Taxes`, `DetentionPointsActionTypeDescription` | **No** (`unknown` — formulas/costs not visible in `link.xml`) |
