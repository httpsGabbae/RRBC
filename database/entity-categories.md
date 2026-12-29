# Phase 3 — Entity Categories & Taxonomy

- **Active Build Baseline:** `27754565` (`2026-12-29`)
- **Cross-Reference:** Populates `entity_categories` and `entity_types` in the Phase 4 relational schema and maps directly to Phase 2 `GAME-DERIVED` assemblies documented in [06-game-data-structures.md](file:///d:/RobRun_Companion/research/06-game-data-structures.md).

| Code | Category Name | Scope | Mapped Phase 2 `GAME-DERIVED` Namespaces |
| --- | --- | --- | --- |
| `CAT-WORLD` | World & Navigation | Global Desert State, 10 Districts, Looty Bay, 4 City Districts, Hubs | `Game.Realm.Map`, `Game.Realm.Sectors`, `Models.References.Realm.*`, `LocationDescription` |
| `CAT-LOOTYBAY` | Looty Bay Buildings & POIs | Robbable structures, interiors, hiding spots, security devices, containers | `LocationBuildingDescription`, `HideObjectDescription`, `SecurityPanelDescription`, `FirstAidCabinetDescription`, `RustlingBushesTriggerZonesSpatialStruct` |
| `CAT-KEYS` | Keys & Locks | Barter ID cards, legendary keycards, room/safe keys, Yacht Key, target locks | `KeyItemTypeViewDescription`, `AccessEntityDescription`, `DoorDescription`, `SafeDoor` |
| `CAT-CARGO` | Cargo, Workbenches & Events | Cargo types, 5+ workbench systems, world events, 7-day wipe | `CargoDescription`, `CargoOpenWorkbench*`, `CargoChargeWorkbench*`, `CargoProductionWorkbench*`, `CargoExchangeWorkbench*`, `MoneyWorkbench*`, `LocationEventDescription` |
| `CAT-ITEMS` | Items & Equipment | 17 weapons, heist tools, decoders, gadgets, meds, armor, economy items | `WeaponDescription`, `InventoryItemDescription`, `Game.Battle.ItemType.*` (`37` types) |
| `CAT-VEHICLES` | Vehicles & Transport | 10 car models, Romanov R8 helicopter, 6 car upgrade modules | `CarDescription`, `Models.References.Car.Upgrades.*`, `HelicopterDescription`, `vehicle-*` bundles |
| `CAT-BASES` | Bases & Settlements | Land plot titles (L1–L3), settlement titles (L1–L3), infrastructure buffs, defenses | `PlotSchemeDescription`, `MainBuildingDescription`, `OutbuildingDescription`, `CompoundWallDescription`, `DefenseBlockModuleSlotTypeDescription` |
| `CAT-CLANS` | Clans & Territories | Shadow Governor, conquest points, 5% land tax rules | `Models.References.Clan.*`, `Models.References.ClanBattle.*`, `Game.Battle.Taxes` |
| `CAT-NPCS` | NPCs & Services | Lenny/Larry, Suspicious Door, Fence, Smuggler, Launderer, Tattoo Master, Vigilant NPC | `NPCDescription`, `BarterTraderDescription`, `CharacterLaunderer`, `BuyerEntity`, `HubTrader`, `VigilantNPC` |
| `CAT-MISSIONS` | Progression & Missions | Shipments tree, Grand Heists, Contracts, Collections, Battle Pass, Jail Time, Codex | `VendorTreeNodeDescription`, `GrandHeistDescription`, `ContractDescription`, `CollectionTableDescription`, `BattlePassDescription`, `CodexDescription` |
| `CAT-MECHANICS` | Gameplay Mechanics | Criminal Mode, Notoriety, Surrender vs Death, Raid Block, Stealth, Casino, Radio | `PlayerRoleDescription`, `DetentionPointsActionTypeDescription`, `RouletteBetDescription`, `RadioStationDescription` |
| `CAT-VERSIONS` | Updates & Version History | Early Access launch, Steam builds, patches, superseded baselines | `appmanifest_4262460.acf`, SteamDB, Steam News |
