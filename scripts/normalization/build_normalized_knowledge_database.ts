import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type {
  ConfidenceTier,
  KeyVaultEntry,
  MetaforgeArmorRecord,
  MetaforgeCatalogItem,
  MetaforgeDescriptionSegment,
  MetaforgeHeistRecord,
  MetaforgeItemShipmentMeta,
  MetaforgeRarityLabel,
  MetaforgeRealmBuildingSummary,
  MetaforgeRealmBuildingType,
  MetaforgeRealmConquest,
  MetaforgeRealmDistrictSummary,
  MetaforgeRealmHubLocation,
  MetaforgeRealmRoad,
  MetaforgeRealmTier,
  MetaforgeShipmentCategory,
  MetaforgeShipmentNode,
  MetaforgeWeaponRecord,
  NormalizedDatabaseSnapshot,
  SchematicMapLayerDefinition,
  SpawnClassification,
} from '../../backend/src/knowledge_database_types.ts';

const WORKSPACE_ROOT = process.cwd();
const SCHEMA_PATH = path.join(WORKSPACE_ROOT, 'database', 'schema', 'rob_run_relational_knowledge_schema.sql');
const CSV_PATH = path.join(WORKSPACE_ROOT, 'database', 'master-entity-inventory.csv');
const SQLITE_OUTPUT_PATH = path.join(WORKSPACE_ROOT, 'database', 'exports', 'rob_run_knowledge_prototype.sqlite');
const JSON_OUTPUT_PATH = path.join(WORKSPACE_ROOT, 'database', 'exports', 'normalized_knowledge_database.json');
const FRONTEND_SNAPSHOT_PATH = path.join(WORKSPACE_ROOT, 'frontend', 'src', 'generated', 'normalized_knowledge_database.json');

function parse_csv_line(csv_line: string): string[] {
  const parsed_values: string[] = [];
  let current_value = '';
  let inside_quotes = false;
  for (let character_index = 0; character_index < csv_line.length; character_index += 1) {
    const character = csv_line[character_index];
    if (character === '"') {
      if (inside_quotes && csv_line[character_index + 1] === '"') {
        current_value += '"';
        character_index += 1;
      } else {
        inside_quotes = !inside_quotes;
      }
    } else if (character === ',' && !inside_quotes) {
      parsed_values.push(current_value);
      current_value = '';
    } else {
      current_value += character;
    }
  }
  parsed_values.push(current_value);
  return parsed_values;
}

function read_csv_rows(csv_file_path: string): Record<string, string>[] {
  const raw_content = fs.readFileSync(csv_file_path, 'utf8').replace(/\r\n/g, '\n').trim();
  const lines = raw_content.split('\n');
  const headers = parse_csv_line(lines[0]);
  return lines.slice(1).filter(Boolean).map((line) => {
    const values = parse_csv_line(line);
    const row_object: Record<string, string> = {};
    for (let column_index = 0; column_index < headers.length; column_index += 1) {
      row_object[headers[column_index]] = values[column_index] ?? '';
    }
    return row_object;
  });
}

function read_json_file<T>(relative_path: string): T {
  const full_path = path.join(WORKSPACE_ROOT, relative_path);
  return JSON.parse(fs.readFileSync(full_path, 'utf8')) as T;
}

function map_version_tag_to_id(version_tag: string): string {
  const version_lookup: Record<string, string> = {
    '27754565': 'VER-27754565',
    '27672270': 'VER-27672270',
    '26509119': 'VER-26509119',
    'launch-2026-11-04': 'VER-2026-11-04-LAUNCH',
    'patch-2026-11-17': 'VER-2026-11-17',
    'patch-2026-11-20': 'VER-2026-11-20',
    'patch-2026-12-01': 'VER-2026-12-01',
    'patch-2026-12-04': 'VER-2026-12-04',
    'patch-2026-12-10': 'VER-2026-12-10',
    'patch-2026-12-11': 'VER-2026-12-11',
    'patch-2026-12-18': 'VER-2026-12-18-XMAS',
  };
  return version_lookup[version_tag] ?? 'VER-27754565';
}

function format_type_name(type_code: string): string {
  return type_code
    .split('_')
    .map((word) => (word ? word[0].toUpperCase() + word.slice(1) : ''))
    .join(' ');
}

function map_metaforge_rarity_to_label(rarity_number: number | null): MetaforgeRarityLabel {
  if (rarity_number === 1) return 'Common';
  if (rarity_number === 2) return 'Uncommon';
  if (rarity_number === 4) return 'Epic';
  if (rarity_number === 5) return 'Legendary';
  if (rarity_number === 6) return 'Exotic';
  return 'Unrated';
}

function parse_inventory_grid_slots(size_label: string | null): number | null {
  if (!size_label) return null;
  const dimension_match = size_label.match(/(\d+)\s*[×xX]\s*(\d+)/);
  if (!dimension_match) return null;
  const width_cells = Number(dimension_match[1]);
  const height_cells = Number(dimension_match[2]);
  if (!Number.isFinite(width_cells) || !Number.isFinite(height_cells) || width_cells <= 0 || height_cells <= 0) {
    return null;
  }
  return width_cells * height_cells;
}

function map_metaforge_category_to_entity_category(
  metaforge_category: string,
  metaforge_type: string | null
): string {
  if (metaforge_category === 'vehicles' || metaforge_category === 'car-upgrades') {
    return 'CAT-VEHICLES';
  }
  if (metaforge_category === 'base') {
    return 'CAT-BASES';
  }
  if (metaforge_category === 'keys-tools' && metaforge_type === 'Key') {
    return 'CAT-KEYS';
  }
  return 'CAT-ITEMS';
}

function normalize_type_code(raw_label: string): string {
  return raw_label
    .toLowerCase()
    .replaceAll('&', 'and')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

function run_build(): void {
  fs.mkdirSync(path.dirname(SQLITE_OUTPUT_PATH), { recursive: true });
  fs.mkdirSync(path.dirname(FRONTEND_SNAPSHOT_PATH), { recursive: true });
  if (fs.existsSync(SQLITE_OUTPUT_PATH)) {
    fs.unlinkSync(SQLITE_OUTPUT_PATH);
  }

  const database = new DatabaseSync(SQLITE_OUTPUT_PATH);
  const schema_sql = fs.readFileSync(SCHEMA_PATH, 'utf8');
  database.exec(schema_sql);
  database.exec('PRAGMA foreign_keys = ON;');

  const categories = [
    ['CAT-WORLD', 'World & Navigation', 'Global Desert State, 10 districts, Looty Bay, city districts, hubs.', 'Game.Realm.Map;Game.Realm.Sectors;LocationDescription'],
    ['CAT-LOOTYBAY', 'Looty Bay Buildings & POIs', 'Robbable buildings, interiors, hiding spots, security devices, containers.', 'LocationBuildingDescription;HideObjectDescription;SecurityPanelDescription'],
    ['CAT-KEYS', 'Keys & Locks', 'Barter ID cards, legendary keycards, room/safe keys, Yacht Key, target locks.', 'KeyItemTypeViewDescription;AccessEntityDescription;DoorDescription;SafeDoor'],
    ['CAT-CARGO', 'Cargo, Workbenches & Events', 'Cargo types, 5+ workbench families, rotating events, 7-day Federal Raid wipe.', 'CargoDescription;Cargo*Workbench*;MoneyWorkbench*;LocationEventDescription'],
    ['CAT-ITEMS', 'Items & Equipment', '17 weapon bundles, heist tools, decoders, gadgets, meds, armor, economy items.', 'WeaponDescription;InventoryItemDescription;Game.Battle.ItemType.*'],
    ['CAT-VEHICLES', 'Vehicles & Transport', '10 car models, Romanov R8 helicopter, 6 car upgrade modules.', 'CarDescription;Models.References.Car.Upgrades.*;HelicopterDescription'],
    ['CAT-BASES', 'Bases & Settlements', 'Land plot & settlement titles (L1-L3), infrastructure buffs, defenses.', 'PlotSchemeDescription;MainBuildingDescription;OutbuildingDescription'],
    ['CAT-CLANS', 'Clans & Territories', 'Shadow Governor, conquest points, 5% settlement tax rule.', 'Models.References.Clan*;ClanBattle*;Game.Battle.Taxes'],
    ['CAT-NPCS', 'NPCs & Services', 'Lenny/Larry, Suspicious Door, Fence, Smuggler, Launderer, Tattoo Master, Vigilant NPC.', 'NPCDescription;BarterTraderDescription;CharacterLaunderer;VigilantNPC'],
    ['CAT-MISSIONS', 'Progression & Missions', 'Shipments tree, Grand Heists, Contracts, Collections, Battle Pass, Jail Time, Codex.', 'VendorTreeNodeDescription;GrandHeistDescription;ContractDescription;CodexDescription'],
    ['CAT-MECHANICS', 'Gameplay Mechanics', 'Criminal Mode, Notoriety, Surrender vs Death, Raid Block, Stealth, Casino, Radio.', 'PlayerRoleDescription;DetentionPointsActionTypeDescription;Roulette*'],
    ['CAT-VERSIONS', 'Updates & Version History', 'Early Access launch, Steam builds, patches, superseded baselines.', 'appmanifest_4262460.acf;SteamDB;SteamNews'],
  ] as const;

  const insert_category = database.prepare(
    'INSERT INTO entity_categories (category_code, category_name, description, phase2_namespaces) VALUES (?, ?, ?, ?)'
  );
  for (const row of categories) {
    insert_category.run(row[0], row[1], row[2], row[3]);
  }

  const game_versions = [
    ['VER-2026-11-04-LAUNCH', null, '2026-11-04', 'Early Access Launch', 'HISTORICAL', 'Initial Steam Early Access launch on Windows PC (AppID 4262460).', 'OFFICIAL'],
    ['VER-26509119', '26509119', '2026-11-07', 'Build 26509119 (Outdated)', 'OUTDATED', 'Manifest-only Depot 4262461 update; no official patch notes.', 'COMMUNITY-VERIFIED'],
    ['VER-2026-11-17', null, '2026-11-17', 'Nov 17 2026 Patch', 'HISTORICAL', "Profanity filter, Report button, Shipments in Lenny's context menu, cross-region Battle Pass persistence, Y-axis invert.", 'OFFICIAL'],
    ['VER-2026-11-20', null, '2026-11-20', 'Nov 20 2026 Patch', 'HISTORICAL', 'Expanded cheat detection, network optimization, friend indicators, vacant police slot check.', 'OFFICIAL'],
    ['VER-2026-12-01', null, '2026-12-01', 'Dec 1 Restricted Servers', 'HISTORICAL', 'Restricted servers requiring jail time/monetization tiers, hardware ban tests, Streamer Mode.', 'COMMUNITY-REPORTED'],
    ['VER-2026-12-04', null, '2026-12-04', 'Dec 4 QoL & Anti-Cheat Patch', 'HISTORICAL', '40-year cumulative jail time server cap, voice chat blocked while hiding, owner nicknames hidden, Secure Boot/TPM prompts.', 'COMMUNITY-REPORTED'],
    ['VER-2026-12-10', null, '2026-12-10', 'Dec 10 Solo Mode Test', 'HISTORICAL', 'Temporary Looty Bay Solo mode (3 cops, no party); mixed-mode solo Notoriety Lv 5 start bonus.', 'COMMUNITY-REPORTED'],
    ['VER-2026-12-11', null, '2026-12-11', 'Dec 11 Matchmaking Hotfix', 'HISTORICAL', 'Wipe-age matchmaking limits; mixed-mode police presence reverted to 4 cops.', 'COMMUNITY-REPORTED'],
    ['VER-2026-12-18-XMAS', null, '2026-12-18', 'Dec 18 Christmas Update', 'HISTORICAL', 'Holiday decor, gift-box cargo & loot boxes, police car 4->2 seats, barbed wire, split payments, raid-block rules, Eviction Right.', 'COMMUNITY-VERIFIED'],
    ['VER-27672270', '27672270', '2026-12-25', 'Build 27672270 (Hotfix)', 'HISTORICAL', 'Christmas Day backend stability hotfix (Phase 1 baseline).', 'COMMUNITY-VERIFIED'],
    ['VER-27754565', '27754565', '2026-12-29', 'Build 27754565 (Active Local)', 'ACTIVE_BASELINE', 'Installed locally on 2026-12-29 (Depot 4262461, Manifest 4903333225383946873, Unity 6000.3.29f1).', 'GAME-DERIVED'],
  ] as const;

  const insert_version = database.prepare(
    'INSERT INTO game_versions (version_id, steam_build_id, release_date, version_label, status, changelog_summary, confidence_tier) VALUES (?, ?, ?, ?, ?, ?, ?)'
  );
  for (const row of game_versions) {
    insert_version.run(row[0], row[1], row[2], row[3], row[4], row[5], row[6]);
  }

  const sources = [
    ['OFF-01', 'ROB RUN on Steam Store', 'official_store', 'https://store.steampowered.com/app/4262460/ROB_RUN/', 'OFFICIAL', 'Proprietary (Steam SSA)', '2026-12-29', 'AppID 4262460, EA launch Nov 4 2026, EAC disclosure.'],
    ['OFF-02', 'Steam News & Patch Notes Hub', 'official_patch_notes', 'https://store.steampowered.com/news/app/4262460', 'OFFICIAL', 'Proprietary / factual citations', '2026-12-29', 'Developer patch announcements incl. Nov 17 Shipments in Lenny context menu & Dec 18 update.'],
    ['OFF-03', 'Kefir Official Website & Terms', 'official_terms', 'https://kefirgames.com/', 'OFFICIAL', 'Proprietary Terms & Conditions', '2026-12-29', 'Restricts reverse-engineering, scraping, asset ripping.'],
    ['OFF-04', 'Kefir ROB RUN Help Center', 'official_support', 'https://kefirgames.helpshift.com/hc/en/14-rob-run/', 'OFFICIAL', 'Proprietary', '2026-12-29', 'Ban policy, wipe rules, official Discord links.'],
    ['OFF-07', 'SteamDB App 4262460 Tracker', 'telemetry_mirror', 'https://steamdb.info/app/4262460/', 'COMMUNITY-VERIFIED', 'Third-party tracker (no scraping)', '2026-12-29', 'Confirms builds 26509119 & 27672270, Unity engine, EAC.'],
    ['LOCAL-PHASE2', 'Local Steam Install Metadata (Build 27754565)', 'local_metadata', null, 'GAME-DERIVED', 'Strict ToS-Safe plain-text metadata only', '2026-12-29', 'appmanifest_4262460.acf, link.xml, ScriptingAssemblies.json, 412 bundle filenames. Zero binary unpacking.'],
    ['FAN-01', 'RobRun City', 'fan_database', 'https://robrun.city', 'COMMUNITY-REPORTED', 'No open license confirmed', '2026-12-29', 'Manual reference only.'],
    ['FAN-04', 'Wikily ROB RUN', 'fan_wiki', 'https://wikily.gg/rob-run', 'COMMUNITY-REPORTED', 'NX Software personal-use ToS', '2026-12-29', 'Manual reference only (weapons list, settlement map, collections).'],
    ['FAN-05', 'robrun.pro / pro-robrun.ru', 'fan_wiki', 'https://robrun.pro', 'COMMUNITY-REPORTED', 'No open license confirmed', '2026-12-29', 'Manual reference only (calculators, Lenny shipments).'],
    ['FAN-06', 'MetaForge ROB RUN', 'fan_database', 'https://metaforge.app/rob-run', 'COMMUNITY-VERIFIED', 'Public API w/ attribution (IP caveat)', '2026-12-29', 'Manual reference only (10 districts, 495+ items, 173 shipments summary).'],
    ['FAN-07', 'RobVaultDB', 'fan_database', 'https://robvaultdb.com', 'COMMUNITY-REPORTED', 'No open license confirmed', '2026-12-29', 'Manual reference only.'],
    ['FAN-08', 'ROB RUN Info', 'fan_wiki', 'https://robrun.info', 'COMMUNITY-REPORTED', 'Proprietary site compilation', '2026-12-29', 'Manual reference only.'],
    ['FAN-09', 'Secondary Fan Domains (incl. robruncompanion.com)', 'fan_database', 'https://robruncompanion.com', 'COMMUNITY-REPORTED', 'Unknown / proprietary', '2026-12-29', 'Patch chronology & naming collision reference.'],
    ['FAN-11', 'Editorial Guides & Wipe Trackers', 'editorial_guides', 'https://games.gg', 'COMMUNITY-REPORTED', 'Copyrighted editorial prose (facts only)', '2026-12-29', 'Cross-checked synthesis across games.gg, etalongame.com, cfnboost.com, coe.gg, qrts.ru, boostbasegg.com.'],
    ['COM-01', 'Reddit r/robrun', 'community_forum', 'https://www.reddit.com/r/robrun/', 'COMMUNITY-REPORTED', 'Reddit ToS', '2026-12-29', 'Solo extraction & vehicle trunk reports.'],
    ['COM-02', 'Steam Community Guides (4262460)', 'community_guides', 'https://steamcommunity.com/app/4262460/guides/', 'COMMUNITY-VERIFIED', 'Steam SSA', '2026-12-29', 'Smuggler vs Workbench, Sales Center bonus, surrender rules.'],
    ['COM-03', 'YouTube Guide Ecosystem', 'community_video', null, 'UNVERIFIED', 'YouTube copyrights', '2026-12-29', 'General video corroboration; exact channel roster uncurated.'],
  ] as const;

  const insert_source = database.prepare(
    'INSERT INTO sources (source_id, title, source_kind, canonical_url, confidence_tier, licensing_status, verification_date, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
  );
  for (const row of sources) {
    insert_source.run(row[0], row[1], row[2], row[3], row[4], row[5], row[6], row[7]);
  }

  const csv_rows = read_csv_rows(CSV_PATH);
  const seen_type_codes = new Set<string>();
  const insert_type = database.prepare(
    'INSERT INTO entity_types (type_code, category_code, type_name, description) VALUES (?, ?, ?, ?)'
  );
  for (const row of csv_rows) {
    if (!seen_type_codes.has(row.entity_type)) {
      seen_type_codes.add(row.entity_type);
      insert_type.run(row.entity_type, row.category_code, format_type_name(row.entity_type), null);
    }
  }

  const insert_entity = database.prepare(
    'INSERT INTO entities (entity_id, canonical_name, aliases, category_code, type_code, parent_location_id, confidence_tier, game_version_id, verification_date, spawn_classification, verified_summary, unknown_fields, has_conflict) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
  );
  const insert_observation = database.prepare(
    'INSERT INTO observations (observation_id, entity_id, source_id, game_version_id, observed_at, confidence_tier, observation_text, is_conflicting_claim, conflict_group_key, screenshot_ref) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
  );
  const insert_entity_version = database.prepare(
    'INSERT INTO entity_versions (entity_version_id, entity_id, game_version_id, change_type, change_summary, source_id) VALUES (?, ?, ?, ?, ?, ?)'
  );

  const valid_source_ids = new Set<string>(sources.map((row) => row[0]));
  let observation_counter = 1;
  let version_counter = 1;

  for (const row of csv_rows) {
    const version_id = map_version_tag_to_id(row.game_version_tag);
    insert_entity.run(
      row.entity_id,
      row.canonical_name,
      row.aliases || null,
      row.category_code,
      row.entity_type,
      row.parent_location_id || null,
      row.confidence_tier,
      version_id,
      row.verification_date,
      row.spawn_classification,
      row.verified_summary,
      row.unknown_fields || null,
      row.conflict_flag === 'true' ? 1 : 0
    );

    const source_list = row.source_ids
      .split(';')
      .map((item) => item.trim())
      .filter((item) => valid_source_ids.has(item));
    for (const source_id of source_list) {
      insert_observation.run(
        `OBS-${String(observation_counter).padStart(4, '0')}`,
        row.entity_id,
        source_id,
        version_id,
        row.verification_date,
        row.confidence_tier,
        row.verified_summary,
        row.conflict_flag === 'true' ? 1 : 0,
        row.conflict_flag === 'true' ? `CONFLICT-${row.entity_id}` : null,
        null
      );
      observation_counter += 1;
    }

    const primary_source = source_list[0] ?? 'LOCAL-PHASE2';
    insert_entity_version.run(
      `EV-${String(version_counter).padStart(4, '0')}`,
      row.entity_id,
      version_id,
      row.conflict_flag === 'true' ? 'CONFLICT_FLAGGED' : 'STRUCTURALLY_VERIFIED',
      row.verified_summary,
      primary_source
    );
    version_counter += 1;
  }

  // Side-by-side explicit conflicting observations preserved without overwriting
  const extra_conflict_observations = [
    ['NPC-LENNY', 'OFF-02', 'VER-2026-11-17', 'OFFICIAL', "Official Nov 17 Steam patch explicitly references 'Shipments to Lenny's context menu'.", 'CONFLICT-LENNY-LARRY'],
    ['NPC-LENNY', 'FAN-06', 'VER-27672270', 'COMMUNITY-REPORTED', "MetaForge summary describes the 173-node research/shipments tree under the name 'Larry'.", 'CONFLICT-LENNY-LARRY'],
    ['LOC-LB-PALMSIDE', 'FAN-11', 'VER-27672270', 'COMMUNITY-VERIFIED', "Multiple guides (games.gg, cfnboost.com, robrunmeta.com) call the central island district 'Palmside'.", 'CONFLICT-PALMSIDE-PARKSIDE'],
    ['LOC-LB-PALMSIDE', 'FAN-11', 'VER-27672270', 'COMMUNITY-REPORTED', "Alternate summaries (timesaver.gg / Fandom map overview) refer to the central island as 'Parkside'.", 'CONFLICT-PALMSIDE-PARKSIDE'],
    ['CARGO-STANDARD-CONTRABAND', 'COM-02', 'VER-2026-11-04-LAUNCH', 'COMMUNITY-REPORTED', 'Earlier Nov 2026 guides advised selling sealed cargo directly to the Smuggler.', 'CONFLICT-CARGO-PAYOUT'],
    ['CARGO-STANDARD-CONTRABAND', 'COM-02', 'VER-27672270', 'COMMUNITY-REPORTED', 'Newer Steam Community guides report opening cargo on a base Cargo Open Workbench yields higher profit.', 'CONFLICT-CARGO-PAYOUT'],
    ['MECH-POLICE-SEAT-CAPACITY', 'FAN-09', 'VER-2026-11-04-LAUNCH', 'COMMUNITY-REPORTED', 'Pre-Dec 18 guides assume 4-seat standard police cars.', 'CONFLICT-POLICE-SEATS'],
    ['MECH-POLICE-SEAT-CAPACITY', 'OFF-02', 'VER-2026-12-18-XMAS', 'COMMUNITY-VERIFIED', 'Dec 18 Christmas Update reduced standard police car capacity from 4 seats to 2.', 'CONFLICT-POLICE-SEATS'],
  ] as const;
  for (const conflict_row of extra_conflict_observations) {
    insert_observation.run(
      `OBS-${String(observation_counter).padStart(4, '0')}`,
      conflict_row[0],
      conflict_row[1],
      conflict_row[2],
      '2026-12-29',
      conflict_row[3],
      conflict_row[4],
      1,
      conflict_row[5],
      null
    );
    observation_counter += 1;
  }

  // Maps & Locations
  const maps_file = read_json_file<{ maps: SchematicMapLayerDefinition[] }>('data/maps/schematic_world_and_looty_bay_layers.json');
  const loc_file = read_json_file<{
    location_tiers: Array<{ location_id: string; tier_level: number; settlement_count_note: string }>;
    buildings: Array<{ building_id: string; district_id: string; building_role: string; requires_key_flag: string; floor_count: number | null; security_summary: string }>;
    interiors: Array<{ interior_id: string; building_id: string; floor_label: string; zone_name: string; access_requirement: string | null; confidence_tier: string }>;
    containers: Array<{ container_id: string; location_id: string; container_type: string; requires_tool: string | null; respawn_seconds: number | null; confidence_tier: string }>;
    locks: Array<{ lock_id: string; building_id: string | null; lock_kind: string; additional_tool_required: string | null; triggers_citywide_alert: number }>;
    keys: Array<{ key_id: string; key_class: string; color_or_tag: string | null; acquisition_method: string; unlocks_lock_id: string | null; direct_sell_value_usd: number | null }>;
    spawn_points: Array<{ spawn_point_id: string; entity_id: string; location_id: string; spawn_classification: string; drop_probability: number | null; verified_world_x: number | null; verified_world_y: number | null; notes: string; confidence_tier: string }>;
  }>('data/locations/verified_locations_and_spawns.json');

  const insert_map = database.prepare(
    'INSERT INTO maps (map_id, map_name, map_layer_type, coordinate_system, is_extracted_game_coordinate, viewbox_width, viewbox_height, game_version_id, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
  );
  for (const map_def of maps_file.maps) {
    insert_map.run(
      map_def.map_id,
      map_def.map_name,
      map_def.map_layer_type,
      map_def.coordinate_system,
      0,
      map_def.viewbox_width,
      map_def.viewbox_height,
      map_def.game_version_id,
      map_def.notes
    );
  }

  const tier_by_location = new Map(loc_file.location_tiers.map((row) => [row.location_id, row]));
  const coord_by_location = new Map<string, { map_id: string; x: number; y: number }>();
  for (const map_def of maps_file.maps) {
    for (const zone of map_def.zones) {
      coord_by_location.set(zone.location_id, { map_id: map_def.map_id, x: zone.schematic_x, y: zone.schematic_y });
    }
    for (const marker of map_def.markers) {
      if (!coord_by_location.has(marker.entity_id)) {
        coord_by_location.set(marker.entity_id, { map_id: map_def.map_id, x: marker.schematic_x, y: marker.schematic_y });
      }
    }
  }

  const insert_location = database.prepare(
    'INSERT INTO locations (location_id, map_id, tier_level, parent_region_id, schematic_x, schematic_y, verified_world_x, verified_world_y, settlement_count_note) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
  );
  for (const row of csv_rows.filter((candidate) => candidate.category_code === 'CAT-WORLD')) {
    const pos = coord_by_location.get(row.entity_id);
    const tier_info = tier_by_location.get(row.entity_id);
    insert_location.run(
      row.entity_id,
      pos?.map_id ?? 'MAP-DESERT-STATE',
      tier_info?.tier_level ?? null,
      row.parent_location_id || null,
      pos?.x ?? null,
      pos?.y ?? null,
      null,
      null,
      tier_info?.settlement_count_note ?? null
    );
  }

  const insert_building = database.prepare(
    'INSERT INTO buildings (building_id, district_id, building_role, requires_key_flag, floor_count, security_summary) VALUES (?, ?, ?, ?, ?, ?)'
  );
  for (const row of loc_file.buildings) {
    insert_building.run(row.building_id, row.district_id, row.building_role, row.requires_key_flag, row.floor_count, row.security_summary);
  }

  const insert_interior = database.prepare(
    'INSERT INTO interiors (interior_id, building_id, floor_label, zone_name, access_requirement, confidence_tier) VALUES (?, ?, ?, ?, ?, ?)'
  );
  for (const row of loc_file.interiors) {
    insert_interior.run(row.interior_id, row.building_id, row.floor_label, row.zone_name, row.access_requirement, row.confidence_tier);
  }

  const insert_container = database.prepare(
    'INSERT INTO containers (container_id, location_id, container_type, requires_tool, respawn_seconds, confidence_tier) VALUES (?, ?, ?, ?, ?, ?)'
  );
  for (const row of loc_file.containers) {
    insert_container.run(row.container_id, row.location_id, row.container_type, row.requires_tool, row.respawn_seconds, row.confidence_tier);
  }

  const insert_lock = database.prepare(
    'INSERT INTO locks (lock_id, building_id, lock_kind, additional_tool_required, triggers_citywide_alert) VALUES (?, ?, ?, ?, ?)'
  );
  for (const row of loc_file.locks) {
    insert_lock.run(row.lock_id, row.building_id, row.lock_kind, row.additional_tool_required, row.triggers_citywide_alert);
  }

  const insert_key = database.prepare(
    'INSERT INTO keys (key_id, key_class, color_or_tag, acquisition_method, unlocks_lock_id, direct_sell_value_usd) VALUES (?, ?, ?, ?, ?, ?)'
  );
  for (const row of loc_file.keys) {
    insert_key.run(row.key_id, row.key_class, row.color_or_tag, row.acquisition_method, row.unlocks_lock_id, row.direct_sell_value_usd);
  }

  const insert_spawn = database.prepare(
    'INSERT INTO spawn_points (spawn_point_id, entity_id, location_id, spawn_classification, drop_probability, verified_world_x, verified_world_y, notes, confidence_tier) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
  );
  for (const row of loc_file.spawn_points) {
    insert_spawn.run(row.spawn_point_id, row.entity_id, row.location_id, row.spawn_classification, row.drop_probability, row.verified_world_x, row.verified_world_y, row.notes, row.confidence_tier);
  }

  const items_file = read_json_file<Array<Record<string, unknown>>>('data/items/verified_weapons_and_equipment.json');
  const insert_item = database.prepare(
    'INSERT INTO items (item_id, item_class, rarity, base_price_usd, damage_per_shot, fire_rate_rpm, mag_capacity_mk3, bundle_slug, acquisition_note) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
  );
  for (const row of items_file) {
    insert_item.run(
      row.item_id as string,
      row.item_class as string,
      (row.rarity as string | null) ?? null,
      (row.base_price_usd as number | null) ?? null,
      (row.damage_per_shot as number | null) ?? null,
      (row.fire_rate_rpm as number | null) ?? null,
      (row.mag_capacity_mk3 as number | null) ?? null,
      (row.bundle_slug as string | null) ?? null,
      (row.acquisition_note as string | null) ?? null
    );
  }

  const vehicles_file = read_json_file<Array<Record<string, unknown>>>('data/vehicles/verified_vehicles_and_upgrades.json');
  const insert_vehicle = database.prepare(
    'INSERT INTO vehicles (vehicle_id, vehicle_class, seat_count_reported, cargo_slot_note, top_speed_kmh, purchase_requirement, bundle_slug) VALUES (?, ?, ?, ?, ?, ?, ?)'
  );
  for (const row of vehicles_file) {
    insert_vehicle.run(
      row.vehicle_id as string,
      row.vehicle_class as string,
      (row.seat_count_reported as number | null) ?? null,
      (row.cargo_slot_note as string | null) ?? null,
      (row.top_speed_kmh as number | null) ?? null,
      (row.purchase_requirement as string | null) ?? null,
      (row.bundle_slug as string | null) ?? null
    );
  }

  const npcs_file = read_json_file<Array<Record<string, unknown>>>('data/npcs/verified_npcs_and_barters.json');
  const insert_npc = database.prepare(
    'INSERT INTO npcs (npc_id, role, primary_location_id, services_summary, alias_conflict_note) VALUES (?, ?, ?, ?, ?)'
  );
  for (const row of npcs_file) {
    insert_npc.run(row.npc_id as string, row.role as string, (row.primary_location_id as string | null) ?? null, row.services_summary as string, (row.alias_conflict_note as string | null) ?? null);
  }

  const missions_file = read_json_file<Array<Record<string, unknown>>>('data/missions/verified_progression_and_missions.json');
  const insert_mission = database.prepare(
    'INSERT INTO missions (mission_id, mission_kind, reported_node_or_cap_value, prerequisites, rewards_summary) VALUES (?, ?, ?, ?, ?)'
  );
  for (const row of missions_file) {
    insert_mission.run(row.mission_id as string, row.mission_kind as string, (row.reported_node_or_cap_value as string | null) ?? null, (row.prerequisites as string | null) ?? null, (row.rewards_summary as string | null) ?? null);
  }

  const mech_file = read_json_file<{
    cargo: Array<Record<string, unknown>>;
    mechanics: Array<Record<string, unknown>>;
  }>('data/mechanics/verified_mechanics_and_conflicts.json');
  const insert_cargo = database.prepare(
    'INSERT INTO cargo (cargo_id, cargo_kind, is_seasonal, processing_note, verified_sealed_value_usd, verified_opened_value_usd) VALUES (?, ?, ?, ?, ?, ?)'
  );
  for (const row of mech_file.cargo) {
    insert_cargo.run(row.cargo_id as string, row.cargo_kind as string, row.is_seasonal as number, row.processing_note as string, (row.verified_sealed_value_usd as number | null) ?? null, (row.verified_opened_value_usd as number | null) ?? null);
  }
  const insert_mechanic = database.prepare(
    'INSERT INTO mechanics (mechanic_id, mechanic_domain, current_rule_summary, previous_rule_summary, changed_in_version_id) VALUES (?, ?, ?, ?, ?)'
  );
  for (const row of mech_file.mechanics) {
    insert_mechanic.run(row.mechanic_id as string, row.mechanic_domain as string, row.current_rule_summary as string, (row.previous_rule_summary as string | null) ?? null, (row.changed_in_version_id as string | null) ?? null);
  }

  // Typed Relational Edges
  const explicit_edges: Array<[string, string, string, string, string, string]> = [
    ['KEY-BANK-GOLD-VAULT', 'UNLOCKS', 'LOCK-BANK-GOLD-VAULT', 'Green ID Card with gold stripe opens bank vault.', 'FAN-06', 'COMMUNITY-VERIFIED'],
    ['KEY-BANK-GOLD-VAULT', 'BARTERED_AT', 'NPC-SUSPICIOUS-DOOR-BARTER', 'Bartered behind Lenny Motel bar.', 'FAN-11', 'COMMUNITY-VERIFIED'],
    ['KEY-BANK-GOLD-VAULT', 'REQUIRES', 'KEY-DEPOSIT-BOX-SET', 'Requires 1 full Deposit Box Keys set.', 'FAN-11', 'COMMUNITY-VERIFIED'],
    ['LOCK-BANK-GOLD-VAULT', 'REQUIRES', 'ITM-BANK-DRILL', 'Opening vault requires Drill & triggers citywide alert.', 'FAN-06', 'COMMUNITY-VERIFIED'],
    ['LOCK-BANK-GOLD-VAULT', 'LOCATED_IN', 'BLD-LB-BANK', 'Gold Vault inside Looty Bay Bank.', 'FAN-06', 'COMMUNITY-VERIFIED'],
    ['ITM-BANK-DRILL', 'BARTERED_AT', 'NPC-SUSPICIOUS-DOOR-BARTER', 'Bartered at Suspicious Door for gadgets + $50,000.', 'FAN-11', 'COMMUNITY-VERIFIED'],
    ['ITM-BANK-DRILL', 'REQUIRES', 'ITM-ACTION-CAMERA-II', '1x full Action Camera II (charged at Notoriety Lv 3).', 'FAN-11', 'COMMUNITY-REPORTED'],
    ['ITM-BANK-DRILL', 'REQUIRES', 'ITM-USB-HACKING-TOOL', '2x full USB Hacking Tools.', 'FAN-11', 'COMMUNITY-REPORTED'],
    ['KEY-POLICE-ARMORY', 'UNLOCKS', 'LOCK-POLICE-ARMORY', 'Blue Police Card unlocks Armory.', 'FAN-06', 'COMMUNITY-VERIFIED'],
    ['KEY-POLICE-ARMORY', 'BARTERED_AT', 'NPC-SUSPICIOUS-DOOR-BARTER', 'Bartered behind Lenny Motel bar.', 'FAN-11', 'COMMUNITY-VERIFIED'],
    ['KEY-POLICE-ARMORY', 'REQUIRES', 'ITM-EVIDENCE', 'Requires 20x Evidence.', 'FAN-11', 'COMMUNITY-VERIFIED'],
    ['LOCK-POLICE-ARMORY', 'LOCATED_IN', 'BLD-LB-POLICESTATION', 'Inside Palmside Police Station.', 'FAN-06', 'COMMUNITY-VERIFIED'],
    ['KEY-GRAND-HOTEL', 'UNLOCKS', 'LOCK-GRAND-HOTEL-WAREHOUSE', 'Gold keycard opens secret warehouse.', 'FAN-06', 'COMMUNITY-VERIFIED'],
    ['LOCK-GRAND-HOTEL-WAREHOUSE', 'LOCATED_IN', 'BLD-LB-GRANDHOTEL', 'Inside Grand Hotel.', 'FAN-06', 'COMMUNITY-VERIFIED'],
    ['KEY-ART-GALLERY', 'UNLOCKS', 'LOCK-ART-GALLERY-VAULT', 'White keycard opens vault.', 'FAN-11', 'COMMUNITY-VERIFIED'],
    ['LOCK-ART-GALLERY-VAULT', 'LOCATED_IN', 'BLD-LB-ARTGALLERY', 'Inside Art Gallery.', 'FAN-11', 'COMMUNITY-VERIFIED'],
    ['KEY-COTTAGE-3', 'UNLOCKS', 'LOCK-COTTAGE-3-ROOM', 'Leaf-tag card opens locked room.', 'FAN-06', 'COMMUNITY-VERIFIED'],
    ['LOCK-COTTAGE-3-ROOM', 'LOCATED_IN', 'BLD-LB-COTTAGE3', 'Inside Cottage No. 3.', 'FAN-06', 'COMMUNITY-VERIFIED'],
    ['KEY-STRIPCLUB-VIP', 'UNLOCKS', 'LOCK-STRIPCLUB-VIP', 'VIP room key.', 'FAN-11', 'COMMUNITY-REPORTED'],
    ['LOCK-STRIPCLUB-VIP', 'LOCATED_IN', 'BLD-LB-STRIPCLUB', 'Inside Sunny Beach Strip Club.', 'FAN-11', 'COMMUNITY-REPORTED'],
    ['KEY-YACHT', 'SOLD_TO', 'NPC-FENCE', 'Sells for $2,000,000; no door lock.', 'FAN-11', 'COMMUNITY-VERIFIED'],
    ['CARGO-STANDARD-CONTRABAND', 'SOLD_TO', 'NPC-SMUGGLER', 'Direct sealed cargo sale option.', 'COM-02', 'COMMUNITY-VERIFIED'],
    ['CARGO-STANDARD-CONTRABAND', 'PROCESSED_AT', 'WB-CARGO-OPEN', 'Higher profit reported when opened at owned plot.', 'COM-02', 'COMMUNITY-VERIFIED'],
    ['VEH-ROMANOV-R8', 'REQUIRES', 'BASE-LAND-PLOT-L3', 'Requires Tier 3 Highlands base to purchase.', 'FAN-11', 'COMMUNITY-VERIFIED'],
    ['CLAN-SHADOW-GOVERNOR', 'CONTROLS', 'LOC-DIST-HIGHLANDS', 'Leader of Highlands-controlling clan.', 'FAN-06', 'COMMUNITY-VERIFIED'],
    ['STRUCT-RESERVOIR', 'BUFFS', 'BASE-LAND-PLOT-L1', 'Boosts adjacent settlement harvest yields.', 'FAN-11', 'COMMUNITY-VERIFIED'],
    ['STRUCT-LABORATORY', 'BUFFS', 'BASE-LAND-PLOT-L1', 'Speeds adjacent grow-room operations.', 'FAN-08', 'COMMUNITY-REPORTED'],
    ['STRUCT-ARMS-GEAR-FACTORY', 'BUFFS', 'BASE-LAND-PLOT-L2', 'Gear/weapon production & vendor discount.', 'FAN-08', 'COMMUNITY-REPORTED'],
    ['STRUCT-BUNKER-CHECKPOINT', 'BUFFS', 'BASE-LAND-PLOT-L2', 'Boosts adjacent base raid defenses.', 'FAN-11', 'COMMUNITY-REPORTED'],
    ['MECH-POLICE-SEAT-CAPACITY', 'MODIFIED_BY', 'VER-2026-12-18-XMAS', 'Standard police car seating reduced 4 -> 2.', 'OFF-02', 'COMMUNITY-VERIFIED'],
    ['PROG-SHIPMENTS-TREE', 'MODIFIED_BY', 'VER-2026-11-17', 'Added to Lenny context menu.', 'OFF-02', 'OFFICIAL'],
    ['PROG-JAIL-TIME-UNLOCKS', 'MODIFIED_BY', 'VER-2026-12-04', 'Capped at 40 cumulative years per server.', 'FAN-09', 'COMMUNITY-REPORTED'],
    ['ITM-EVICTION-RIGHT', 'MODIFIED_BY', 'VER-2026-12-18-XMAS', 'Returned to barter with higher decoder cost.', 'OFF-02', 'COMMUNITY-VERIFIED'],
    ['NPC-LENNY', 'LOCATED_IN', 'LOC-HUB-LENNYSMOTEL', 'Motel hub NPC.', 'OFF-02', 'COMMUNITY-VERIFIED'],
    ['NPC-SUSPICIOUS-DOOR-BARTER', 'LOCATED_IN', 'LOC-HUB-LENNYSMOTEL', 'Behind the bar at Lenny Motel.', 'FAN-11', 'COMMUNITY-VERIFIED'],
    ['NPC-TATTOO-MASTER', 'LOCATED_IN', 'LOC-HUB-PRISON', 'Inside County Prison.', 'FAN-06', 'COMMUNITY-REPORTED'],
    ['WPN-LMG', 'LOCATED_IN', 'BLD-LB-POLICESTATION', 'World-loot only report (Police Armory).', 'COM-03', 'COMMUNITY-REPORTED'],
    ['UPG-CAR-ECU', 'UPGRADES', 'VEH-ROYAL-J', 'Structurally verified upgrade class.', 'LOCAL-PHASE2', 'GAME-DERIVED'],
    ['UPG-CAR-COOLING', 'UPGRADES', 'VEH-ROYAL-J', 'Structurally verified upgrade class.', 'LOCAL-PHASE2', 'GAME-DERIVED'],
    ['UPG-CAR-POLICE-RADIO', 'UPGRADES', 'VEH-LONGHORN-GUARD', 'Structurally verified upgrade class.', 'LOCAL-PHASE2', 'GAME-DERIVED'],
    ['UPG-CAR-STEERING', 'UPGRADES', 'VEH-BULETTI-SOLTEMPRA', 'Structurally verified upgrade class.', 'LOCAL-PHASE2', 'GAME-DERIVED'],
    ['UPG-CAR-SUSPENSION', 'UPGRADES', 'VEH-LONGHORN-TITAN', 'Structurally verified upgrade class.', 'LOCAL-PHASE2', 'GAME-DERIVED'],
    ['UPG-CAR-TURBO', 'UPGRADES', 'VEH-LONGHORN-WILD', 'Structurally verified upgrade class.', 'LOCAL-PHASE2', 'GAME-DERIVED'],
    ['WB-CRYPTO', 'REQUIRES', 'ITM-VIDEO-CARD', 'Unverified conceptual link from ItemType names.', 'LOCAL-PHASE2', 'UNVERIFIED'],
    ['NPC-LENNY', 'CONFLICTS_WITH', 'PROG-SHIPMENTS-TREE', 'Name conflict: Lenny (official) vs Larry (MetaForge).', 'FAN-06', 'COMMUNITY-REPORTED'],
  ];

  const insert_rel = database.prepare(
    'INSERT INTO relationships (relationship_id, source_entity_id, edge_type, target_entity_id, notes, source_id, confidence_tier) VALUES (?, ?, ?, ?, ?, ?, ?)'
  );
  const seen_edge_keys = new Set<string>();
  let rel_counter = 1;
  for (const edge of explicit_edges) {
    const edge_key = `${edge[0]}|${edge[1]}|${edge[2]}`;
    if (seen_edge_keys.has(edge_key)) continue;
    seen_edge_keys.add(edge_key);
    insert_rel.run(`REL-${String(rel_counter).padStart(4, '0')}`, edge[0], edge[1], edge[2], edge[3], edge[4], edge[5]);
    rel_counter += 1;
  }

  // Also add every parent_location_id edge cleanly (skip duplicates already added explicitly)
  const entity_id_set = new Set(csv_rows.map((row) => row.entity_id));
  for (const row of csv_rows) {
    if (row.parent_location_id && entity_id_set.has(row.parent_location_id)) {
      const edge_type = row.category_code === 'CAT-WORLD' ? 'BELONGS_TO' : 'LOCATED_IN';
      const edge_key = `${row.entity_id}|${edge_type}|${row.parent_location_id}`;
      if (seen_edge_keys.has(edge_key)) continue;
      seen_edge_keys.add(edge_key);
      insert_rel.run(
        `REL-${String(rel_counter).padStart(4, '0')}`,
        row.entity_id,
        edge_type,
        row.parent_location_id,
        `Hierarchy link from master entity inventory.`,
        row.source_ids.split(';')[0] || 'LOCAL-PHASE2',
        row.confidence_tier
      );
      rel_counter += 1;
    }
  }

  const keys_vault_file = read_json_file<{ keys: KeyVaultEntry[] }>('data/keys/verified_36_keys_vault.json');

  interface RawFullReferenceSnapshot {
    source_website: string;
    api_docs_url: string;
    attribution_required: string;
    fetched_at: string;
    items_payload: {
      categories: Record<string, string>;
      items: Array<{
        slug: string;
        name: string;
        category: string;
        type: string | null;
        tier: number | null;
        rarity: number | null;
        note: string | null;
        text: string | null;
        description: MetaforgeDescriptionSegment[] | null;
        icon: string | null;
        size: string | null;
        stack: number | null;
        buy: number | null;
        sell: number | null;
        stats: Array<[string, string]> | null;
        shipment: MetaforgeItemShipmentMeta | null;
      }>;
    };
    weapons_payload: {
      weapons: MetaforgeWeaponRecord[];
      armor: MetaforgeArmorRecord[];
    };
    heists_payload: {
      heists: MetaforgeHeistRecord[];
      securityText: {
        camera: string;
        alarm: string;
      };
    };
    shipments_payload: {
      larry: {
        name: string;
        text: string;
      };
      categories: MetaforgeShipmentCategory[];
      nodes: Array<{
        id: string;
        item: string;
        name: string;
        rarity: number | null;
        category: string;
        requires: string[];
        unlocks: string[];
        cost: number | null;
        years: number;
        tier: number | null;
        buy: number | null;
        isNew: boolean;
        x?: number;
        y?: number;
      }>;
      items: Record<string, { slug?: string }>;
    };
    realm_payload: {
      build: number;
      extent: [number, number, number, number];
      hexRadius: number;
      maxOwnedSettlements: number;
      tiers: MetaforgeRealmTier[];
      districts: MetaforgeRealmDistrictSummary[];
      buildings: MetaforgeRealmBuildingSummary[];
      buildingTypes: Record<string, MetaforgeRealmBuildingType>;
      locations: MetaforgeRealmHubLocation[];
      roads: MetaforgeRealmRoad[];
      conquest: MetaforgeRealmConquest[];
    };
  }

  const full_reference_file = read_json_file<RawFullReferenceSnapshot>(
    'database/imports/metaforge_rob_run_full_reference_snapshot.json'
  );

  // Ensure every single one of the 36 vault keys exists in entities & keys tables cleanly
  const existing_key_ids = new Set(loc_file.keys.map((row) => row.key_id));
  const vault_entity_id_by_slug = new Map<string, string>();
  for (const key_entry of keys_vault_file.keys) {
    vault_entity_id_by_slug.set(key_entry.metaforge_slug, key_entry.key_slot_id);
    if (!entity_id_set.has(key_entry.key_slot_id)) {
      const derived_type_code = key_entry.filter_category === 'safe'
        ? 'safe_key'
        : key_entry.filter_category === 'keycard'
          ? 'keycard'
          : key_entry.filter_category === 'id_card'
            ? 'id_card'
            : key_entry.filter_category === 'bank'
              ? 'barter_key_set'
              : 'room_key';
      if (!seen_type_codes.has(derived_type_code)) {
        seen_type_codes.add(derived_type_code);
        insert_type.run(derived_type_code, 'CAT-KEYS', format_type_name(derived_type_code), null);
      }
      const display_title = `${key_entry.building_name} — ${key_entry.room_label} (${key_entry.type_badge})`;
      insert_entity.run(
        key_entry.key_slot_id,
        display_title,
        key_entry.metaforge_slug,
        'CAT-KEYS',
        derived_type_code,
        key_entry.building_entity_id,
        key_entry.haul_status === 'unverified' ? 'COMMUNITY-REPORTED' : 'COMMUNITY-VERIFIED',
        'VER-27754565',
        '2026-12-29',
        key_entry.filter_category === 'id_card' ? 'BARTER_ACQUISITION' : 'RANDOM_SPAWN',
        `${key_entry.in_game_description} ${key_entry.haul_min_usd !== null ? `Haul estimate: $${key_entry.haul_min_usd.toLocaleString()}-$${key_entry.haul_max_usd?.toLocaleString()} (${key_entry.haul_status}).` : 'Haul range unverified (null).'}`,
        key_entry.unknown_details,
        key_entry.area_name === 'Parkside' ? 1 : 0
      );
      entity_id_set.add(key_entry.key_slot_id);
      insert_observation.run(
        `OBS-${String(observation_counter).padStart(4, '0')}`,
        key_entry.key_slot_id,
        'FAN-06',
        'VER-27754565',
        '2026-12-29',
        'COMMUNITY-VERIFIED',
        `MetaForge public API (${key_entry.metaforge_slug}): "${key_entry.in_game_description}" Vendor sell: $${key_entry.vendor_sell_usd ?? 'unknown'}.`,
        0,
        null,
        null
      );
      observation_counter += 1;
      insert_entity_version.run(
        `EV-${String(version_counter).padStart(4, '0')}`,
        key_entry.key_slot_id,
        'VER-27754565',
        'STRUCTURALLY_VERIFIED',
        display_title,
        'FAN-06'
      );
      version_counter += 1;
    }

    if (!existing_key_ids.has(key_entry.key_slot_id) && key_entry.key_slot_id.startsWith('KEY-')) {
      insert_key.run(
        key_entry.key_slot_id,
        key_entry.type_badge,
        key_entry.rarity,
        key_entry.filter_category === 'id_card' ? 'Barter at Lenny Motel' : 'Random container loot drop',
        null,
        key_entry.vendor_sell_usd
      );
      existing_key_ids.add(key_entry.key_slot_id);
    }

    if (entity_id_set.has(key_entry.building_entity_id)) {
      const edge_key = `${key_entry.key_slot_id}|OPENS_AT|${key_entry.building_entity_id}`;
      if (!seen_edge_keys.has(edge_key)) {
        seen_edge_keys.add(edge_key);
        insert_rel.run(
          `REL-${String(rel_counter).padStart(4, '0')}`,
          key_entry.key_slot_id,
          'OPENS_AT',
          key_entry.building_entity_id,
          `${key_entry.room_label} (${key_entry.area_name}).`,
          'FAN-06',
          key_entry.haul_status === 'unverified' ? 'COMMUNITY-REPORTED' : 'COMMUNITY-VERIFIED'
        );
        rel_counter += 1;
      }
    }
  }

  // Index MetaForge weapons by slug for fast stat enrichment
  const weapon_by_slug = new Map<string, MetaforgeWeaponRecord>();
  for (const weapon_entry of full_reference_file.weapons_payload.weapons) {
    weapon_by_slug.set(weapon_entry.slug, weapon_entry);
  }

  const existing_item_ids = new Set(items_file.map((row) => row.item_id as string));
  const entity_id_by_metaforge_slug = new Map<string, string>();

  // Enrich and ingest all 495 MetaForge catalog items into relational tables
  const enriched_catalog_items: MetaforgeCatalogItem[] = [];
  for (const raw_item of full_reference_file.items_payload.items) {
    const rarity_label = map_metaforge_rarity_to_label(raw_item.rarity ?? null);
    const grid_slots = parse_inventory_grid_slots(raw_item.size ?? null);
    const sell_per_slot_usd =
      raw_item.sell !== null && raw_item.sell !== undefined && grid_slots !== null
        ? Math.round(raw_item.sell / grid_slots)
        : null;

    const existing_vault_key_id = vault_entity_id_by_slug.get(raw_item.slug);
    const linked_entity_id = existing_vault_key_id ?? `MF-${raw_item.slug}`;
    entity_id_by_metaforge_slug.set(raw_item.slug, linked_entity_id);

    enriched_catalog_items.push({
      slug: raw_item.slug,
      name: raw_item.name,
      category: raw_item.category,
      type: raw_item.type ?? null,
      tier: raw_item.tier ?? null,
      rarity: raw_item.rarity ?? null,
      rarity_label,
      note: raw_item.note ?? null,
      text: raw_item.text ?? null,
      description: raw_item.description ?? null,
      icon: raw_item.icon ?? null,
      size: raw_item.size ?? null,
      grid_slots,
      stack: raw_item.stack ?? null,
      buy: raw_item.buy ?? null,
      sell: raw_item.sell ?? null,
      sell_per_slot_usd,
      stats: raw_item.stats ?? null,
      shipment: raw_item.shipment ?? null,
      linked_entity_id,
    });

    if (!entity_id_set.has(linked_entity_id)) {
      const entity_category_code = map_metaforge_category_to_entity_category(
        raw_item.category,
        raw_item.type ?? null
      );
      const raw_type_label = raw_item.type ?? raw_item.category;
      const derived_type_code = `mf_${normalize_type_code(raw_type_label)}`;
      if (!seen_type_codes.has(derived_type_code)) {
        seen_type_codes.add(derived_type_code);
        insert_type.run(derived_type_code, entity_category_code, raw_type_label, 'Imported from MetaForge public catalog');
      }

      const summary_parts: string[] = [];
      if (raw_item.text) summary_parts.push(raw_item.text);
      if (raw_item.note) summary_parts.push(`Note: ${raw_item.note}.`);
      if (raw_item.buy !== null) summary_parts.push(`Buy: $${raw_item.buy.toLocaleString()}.`);
      if (raw_item.sell !== null) summary_parts.push(`Sell: $${raw_item.sell.toLocaleString()}.`);
      if (raw_item.shipment) {
        const tier_text = raw_item.shipment.tier ? `Tier ${raw_item.shipment.tier}` : 'Base';
        const price_text =
          raw_item.shipment.price !== null
            ? `$${raw_item.shipment.price.toLocaleString()}`
            : 'included';
        summary_parts.push(
          `Shipment unlock: ${tier_text}, ${price_text}${raw_item.shipment.years > 0 ? `, ${raw_item.shipment.years} jail yrs` : ''}.`
        );
      }
      const verified_summary =
        summary_parts.join(' ') || `${raw_item.name} (${rarity_label} ${raw_type_label}).`;

      insert_entity.run(
        linked_entity_id,
        raw_item.name,
        raw_item.slug,
        entity_category_code,
        derived_type_code,
        null,
        'COMMUNITY-VERIFIED',
        'VER-27754565',
        '2026-12-29',
        raw_item.shipment ? 'BARTER_ACQUISITION' : 'RANDOM_SPAWN',
        verified_summary,
        raw_item.buy === null && raw_item.sell === null ? 'buy_price_usd;sell_price_usd' : null,
        0
      );
      entity_id_set.add(linked_entity_id);

      insert_observation.run(
        `OBS-${String(observation_counter).padStart(4, '0')}`,
        linked_entity_id,
        'FAN-06',
        'VER-27754565',
        '2026-12-29',
        'COMMUNITY-VERIFIED',
        `Copied from MetaForge ROB RUN database (https://metaforge.app/rob-run/database/${raw_item.slug}). ${verified_summary}`,
        0,
        null,
        null
      );
      observation_counter += 1;

      insert_entity_version.run(
        `EV-${String(version_counter).padStart(4, '0')}`,
        linked_entity_id,
        'VER-27754565',
        'STRUCTURALLY_VERIFIED',
        `Ingested ${raw_item.name} from MetaForge public API.`,
        'FAN-06'
      );
      version_counter += 1;
    }

    if (!existing_item_ids.has(linked_entity_id) && !linked_entity_id.startsWith('KEY-')) {
      const matching_weapon = weapon_by_slug.get(raw_item.slug) ?? null;
      const fire_rate_rpm =
        matching_weapon && matching_weapon.cooldownMs > 0
          ? Math.round(60000 / matching_weapon.cooldownMs)
          : null;
      const acquisition_note = raw_item.shipment
        ? `Shipment Tier ${raw_item.shipment.tier ?? 'Base'}${raw_item.shipment.price !== null ? ` ($${raw_item.shipment.price.toLocaleString()})` : ''}${raw_item.shipment.years > 0 ? ` · ${raw_item.shipment.years} jail yrs` : ''}`
        : raw_item.note ?? null;

      insert_item.run(
        linked_entity_id,
        raw_item.type ?? raw_item.category,
        rarity_label,
        raw_item.buy ?? raw_item.sell ?? null,
        matching_weapon?.damage ?? null,
        fire_rate_rpm,
        matching_weapon?.magazine ?? null,
        raw_item.icon ?? null,
        acquisition_note
      );
      existing_item_ids.add(linked_entity_id);
    }
  }

  // Resolve slugs on Shipment nodes and link prerequisite REQUIRES edges
  const shipment_nodes: MetaforgeShipmentNode[] = full_reference_file.shipments_payload.nodes.map(
    (node_entry) => ({
      id: node_entry.id,
      item: node_entry.item,
      slug: full_reference_file.shipments_payload.items[node_entry.item]?.slug ?? null,
      name: node_entry.name,
      rarity: node_entry.rarity ?? null,
      category: node_entry.category,
      requires: node_entry.requires ?? [],
      unlocks: node_entry.unlocks ?? [],
      cost: node_entry.cost ?? null,
      years: node_entry.years ?? 0,
      tier: node_entry.tier ?? null,
      buy: node_entry.buy ?? null,
      isNew: Boolean(node_entry.isNew),
      x: node_entry.x,
      y: node_entry.y,
    })
  );

  const shipment_node_by_id = new Map(shipment_nodes.map((node) => [node.id, node]));
  for (const shipment_node of shipment_nodes) {
    const target_entity_id = shipment_node.slug
      ? entity_id_by_metaforge_slug.get(shipment_node.slug)
      : undefined;
    if (!target_entity_id || !entity_id_set.has(target_entity_id)) continue;

    for (const prereq_node_id of shipment_node.requires) {
      const prereq_node = shipment_node_by_id.get(prereq_node_id);
      const prereq_entity_id = prereq_node?.slug
        ? entity_id_by_metaforge_slug.get(prereq_node.slug)
        : undefined;
      if (!prereq_entity_id || !entity_id_set.has(prereq_entity_id)) continue;

      const edge_key = `${target_entity_id}|REQUIRES|${prereq_entity_id}`;
      if (seen_edge_keys.has(edge_key)) continue;
      seen_edge_keys.add(edge_key);
      insert_rel.run(
        `REL-${String(rel_counter).padStart(4, '0')}`,
        target_entity_id,
        'REQUIRES',
        prereq_entity_id,
        `Shipment unlock prerequisite (${prereq_node?.name ?? prereq_node_id} -> ${shipment_node.name}).`,
        'FAN-06',
        'COMMUNITY-VERIFIED'
      );
      rel_counter += 1;
    }
  }

  // Export all 22 tables cleanly to JSON snapshot
  const read_table = <T>(table_name: string): T[] =>
    database.prepare(`SELECT * FROM ${table_name}`).all() as T[];

  const snapshot: NormalizedDatabaseSnapshot = {
    metadata: {
      active_build_id: '27754565',
      generated_at: new Date().toISOString(),
      verification_date: '2026-12-29',
      coordinate_disclaimer: 'SCHEMATIC TOPOLOGY — NOT EXTRACTED UNITY COORDINATES',
      table_count: 22,
    },
    tables: {
      entity_categories: read_table('entity_categories'),
      entity_types: read_table('entity_types'),
      game_versions: read_table('game_versions'),
      sources: read_table('sources'),
      entities: read_table<Record<string, unknown>>('entities').map((row) => ({
        ...(row as Record<string, unknown>),
        confidence_tier: row.confidence_tier as ConfidenceTier,
        spawn_classification: row.spawn_classification as SpawnClassification,
      })) as NormalizedDatabaseSnapshot['tables']['entities'],
      maps: read_table('maps'),
      locations: read_table('locations'),
      buildings: read_table('buildings'),
      interiors: read_table('interiors'),
      containers: read_table('containers'),
      locks: read_table('locks'),
      keys: read_table('keys'),
      spawn_points: read_table('spawn_points'),
      items: read_table('items'),
      cargo: read_table('cargo'),
      vehicles: read_table('vehicles'),
      npcs: read_table('npcs'),
      missions: read_table('missions'),
      mechanics: read_table('mechanics'),
      relationships: read_table('relationships'),
      observations: read_table('observations'),
      entity_versions: read_table('entity_versions'),
    },
    schematic_maps: maps_file.maps.map((map_def) => ({
      ...map_def,
      is_extracted_game_coordinate: 0,
    })),
    keys_vault: keys_vault_file.keys,
    metaforge_catalog: {
      source_website: full_reference_file.source_website,
      source_url: 'https://metaforge.app/api/rob-run/items',
      attribution_required: full_reference_file.attribution_required,
      fetched_at: full_reference_file.fetched_at,
      categories: full_reference_file.items_payload.categories,
      items: enriched_catalog_items,
    },
    metaforge_reference: {
      source_website: full_reference_file.source_website,
      api_docs_url: full_reference_file.api_docs_url,
      attribution_required: full_reference_file.attribution_required,
      fetched_at: full_reference_file.fetched_at,
      realm_build_id: full_reference_file.realm_payload.build,
      weapons: full_reference_file.weapons_payload.weapons,
      armor: full_reference_file.weapons_payload.armor,
      heists: full_reference_file.heists_payload.heists,
      heist_security_text: full_reference_file.heists_payload.securityText,
      shipments: {
        larry: full_reference_file.shipments_payload.larry,
        categories: full_reference_file.shipments_payload.categories,
        nodes: shipment_nodes,
      },
      realm: {
        build: full_reference_file.realm_payload.build,
        extent: full_reference_file.realm_payload.extent,
        hex_radius: full_reference_file.realm_payload.hexRadius,
        max_owned_settlements: full_reference_file.realm_payload.maxOwnedSettlements,
        tiers: full_reference_file.realm_payload.tiers,
        districts: full_reference_file.realm_payload.districts,
        buildings: full_reference_file.realm_payload.buildings,
        building_types: full_reference_file.realm_payload.buildingTypes,
        locations: full_reference_file.realm_payload.locations,
        roads: full_reference_file.realm_payload.roads,
        conquest: full_reference_file.realm_payload.conquest,
      },
    },
  };

  const json_payload = JSON.stringify(snapshot);
  fs.writeFileSync(JSON_OUTPUT_PATH, json_payload, 'utf8');
  fs.writeFileSync(FRONTEND_SNAPSHOT_PATH, json_payload, 'utf8');

  database.close();
  console.info(
    `ATTRIBUTION: Snapshot incorporates reference data copied from ${full_reference_file.source_website} (https://metaforge.app).`
  );
  console.log(
    `BUILT SQLITE + JSON SNAPSHOT: entities=${snapshot.tables.entities.length} items=${snapshot.tables.items.length} catalog=${snapshot.metaforge_catalog.items.length} relationships=${snapshot.tables.relationships.length} observations=${snapshot.tables.observations.length} json_bytes=${Buffer.byteLength(json_payload, 'utf8')} tables=${Object.keys(snapshot.tables).length}`
  );
}

run_build();
