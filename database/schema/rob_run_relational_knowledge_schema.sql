-- ROB RUN Relational Knowledge Database Schema (Normalized 22-Table Core)
-- Active Baseline Build: 27754565 (2026-12-29)
-- Engine Compatibility: SQLite 3 (Node 24 node:sqlite) & PostgreSQL-friendly ANSI SQL types
-- Policy: Strict zero fabrication (nullable unverified fields), mandatory provenance & 5-tier confidence CHECK constraints.

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS entity_categories (
  category_code TEXT PRIMARY KEY,
  category_name TEXT NOT NULL,
  description TEXT NOT NULL,
  phase2_namespaces TEXT
);

CREATE TABLE IF NOT EXISTS entity_types (
  type_code TEXT PRIMARY KEY,
  category_code TEXT NOT NULL REFERENCES entity_categories(category_code),
  type_name TEXT NOT NULL,
  description TEXT
);

CREATE TABLE IF NOT EXISTS game_versions (
  version_id TEXT PRIMARY KEY,
  steam_build_id TEXT,
  release_date TEXT NOT NULL,
  version_label TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('ACTIVE_BASELINE', 'HISTORICAL', 'OUTDATED')),
  changelog_summary TEXT NOT NULL,
  confidence_tier TEXT NOT NULL CHECK (confidence_tier IN ('OFFICIAL', 'GAME-DERIVED', 'COMMUNITY-VERIFIED', 'COMMUNITY-REPORTED', 'UNVERIFIED'))
);

CREATE TABLE IF NOT EXISTS sources (
  source_id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  source_kind TEXT NOT NULL,
  canonical_url TEXT,
  confidence_tier TEXT NOT NULL CHECK (confidence_tier IN ('OFFICIAL', 'GAME-DERIVED', 'COMMUNITY-VERIFIED', 'COMMUNITY-REPORTED', 'UNVERIFIED')),
  licensing_status TEXT NOT NULL,
  verification_date TEXT NOT NULL,
  notes TEXT
);

CREATE TABLE IF NOT EXISTS entities (
  entity_id TEXT PRIMARY KEY,
  canonical_name TEXT NOT NULL,
  aliases TEXT,
  category_code TEXT NOT NULL REFERENCES entity_categories(category_code),
  type_code TEXT NOT NULL REFERENCES entity_types(type_code),
  parent_location_id TEXT,
  confidence_tier TEXT NOT NULL CHECK (confidence_tier IN ('OFFICIAL', 'GAME-DERIVED', 'COMMUNITY-VERIFIED', 'COMMUNITY-REPORTED', 'UNVERIFIED')),
  game_version_id TEXT NOT NULL REFERENCES game_versions(version_id),
  verification_date TEXT NOT NULL,
  spawn_classification TEXT NOT NULL CHECK (spawn_classification IN ('NOT_APPLICABLE', 'FIXED_SPAWN', 'RANDOM_SPAWN', 'BARTER_ACQUISITION', 'CONFIRMED_OCCUPIED', 'EMPTY_OBSERVED', 'UNVERIFIED_COMMUNITY_REPORT', 'FIXED_SCHEDULE')),
  verified_summary TEXT NOT NULL,
  unknown_fields TEXT,
  has_conflict INTEGER NOT NULL DEFAULT 0 CHECK (has_conflict IN (0, 1))
);

CREATE TABLE IF NOT EXISTS maps (
  map_id TEXT PRIMARY KEY,
  map_name TEXT NOT NULL,
  map_layer_type TEXT NOT NULL,
  coordinate_system TEXT NOT NULL,
  is_extracted_game_coordinate INTEGER NOT NULL DEFAULT 0 CHECK (is_extracted_game_coordinate = 0),
  viewbox_width REAL NOT NULL,
  viewbox_height REAL NOT NULL,
  game_version_id TEXT NOT NULL REFERENCES game_versions(version_id),
  notes TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS locations (
  location_id TEXT PRIMARY KEY REFERENCES entities(entity_id),
  map_id TEXT NOT NULL REFERENCES maps(map_id),
  tier_level INTEGER,
  parent_region_id TEXT REFERENCES entities(entity_id),
  schematic_x REAL,
  schematic_y REAL,
  verified_world_x REAL,
  verified_world_y REAL,
  settlement_count_note TEXT
);

CREATE TABLE IF NOT EXISTS buildings (
  building_id TEXT PRIMARY KEY REFERENCES entities(entity_id),
  district_id TEXT NOT NULL REFERENCES locations(location_id),
  building_role TEXT NOT NULL,
  requires_key_flag TEXT NOT NULL CHECK (requires_key_flag IN ('YES', 'NO', 'UNKNOWN')),
  floor_count INTEGER,
  security_summary TEXT
);

CREATE TABLE IF NOT EXISTS interiors (
  interior_id TEXT PRIMARY KEY,
  building_id TEXT NOT NULL REFERENCES buildings(building_id),
  floor_label TEXT NOT NULL,
  zone_name TEXT NOT NULL,
  access_requirement TEXT,
  confidence_tier TEXT NOT NULL CHECK (confidence_tier IN ('OFFICIAL', 'GAME-DERIVED', 'COMMUNITY-VERIFIED', 'COMMUNITY-REPORTED', 'UNVERIFIED'))
);

CREATE TABLE IF NOT EXISTS containers (
  container_id TEXT PRIMARY KEY,
  location_id TEXT NOT NULL REFERENCES entities(entity_id),
  container_type TEXT NOT NULL,
  requires_tool TEXT,
  respawn_seconds INTEGER,
  confidence_tier TEXT NOT NULL CHECK (confidence_tier IN ('OFFICIAL', 'GAME-DERIVED', 'COMMUNITY-VERIFIED', 'COMMUNITY-REPORTED', 'UNVERIFIED'))
);

CREATE TABLE IF NOT EXISTS locks (
  lock_id TEXT PRIMARY KEY REFERENCES entities(entity_id),
  building_id TEXT REFERENCES buildings(building_id),
  lock_kind TEXT NOT NULL,
  additional_tool_required TEXT,
  triggers_citywide_alert INTEGER NOT NULL DEFAULT 0 CHECK (triggers_citywide_alert IN (0, 1))
);

CREATE TABLE IF NOT EXISTS keys (
  key_id TEXT PRIMARY KEY REFERENCES entities(entity_id),
  key_class TEXT NOT NULL,
  color_or_tag TEXT,
  acquisition_method TEXT NOT NULL,
  unlocks_lock_id TEXT REFERENCES locks(lock_id),
  direct_sell_value_usd INTEGER
);

CREATE TABLE IF NOT EXISTS spawn_points (
  spawn_point_id TEXT PRIMARY KEY,
  entity_id TEXT NOT NULL REFERENCES entities(entity_id),
  location_id TEXT NOT NULL REFERENCES entities(entity_id),
  spawn_classification TEXT NOT NULL CHECK (spawn_classification IN ('FIXED_SPAWN', 'RANDOM_SPAWN', 'BARTER_ACQUISITION', 'CONFIRMED_OCCUPIED', 'EMPTY_OBSERVED', 'UNVERIFIED_COMMUNITY_REPORT')),
  drop_probability REAL,
  verified_world_x REAL,
  verified_world_y REAL,
  notes TEXT NOT NULL,
  confidence_tier TEXT NOT NULL CHECK (confidence_tier IN ('OFFICIAL', 'GAME-DERIVED', 'COMMUNITY-VERIFIED', 'COMMUNITY-REPORTED', 'UNVERIFIED'))
);

CREATE TABLE IF NOT EXISTS items (
  item_id TEXT PRIMARY KEY REFERENCES entities(entity_id),
  item_class TEXT NOT NULL,
  rarity TEXT,
  base_price_usd INTEGER,
  damage_per_shot REAL,
  fire_rate_rpm INTEGER,
  mag_capacity_mk3 INTEGER,
  bundle_slug TEXT,
  acquisition_note TEXT
);

CREATE TABLE IF NOT EXISTS cargo (
  cargo_id TEXT PRIMARY KEY REFERENCES entities(entity_id),
  cargo_kind TEXT NOT NULL,
  is_seasonal INTEGER NOT NULL DEFAULT 0 CHECK (is_seasonal IN (0, 1)),
  processing_note TEXT NOT NULL,
  verified_sealed_value_usd INTEGER,
  verified_opened_value_usd INTEGER
);

CREATE TABLE IF NOT EXISTS vehicles (
  vehicle_id TEXT PRIMARY KEY REFERENCES entities(entity_id),
  vehicle_class TEXT NOT NULL,
  seat_count_reported INTEGER,
  cargo_slot_note TEXT,
  top_speed_kmh REAL,
  purchase_requirement TEXT,
  bundle_slug TEXT
);

CREATE TABLE IF NOT EXISTS npcs (
  npc_id TEXT PRIMARY KEY REFERENCES entities(entity_id),
  role TEXT NOT NULL,
  primary_location_id TEXT REFERENCES entities(entity_id),
  services_summary TEXT NOT NULL,
  alias_conflict_note TEXT
);

CREATE TABLE IF NOT EXISTS missions (
  mission_id TEXT PRIMARY KEY REFERENCES entities(entity_id),
  mission_kind TEXT NOT NULL,
  reported_node_or_cap_value TEXT,
  prerequisites TEXT,
  rewards_summary TEXT
);

CREATE TABLE IF NOT EXISTS mechanics (
  mechanic_id TEXT PRIMARY KEY REFERENCES entities(entity_id),
  mechanic_domain TEXT NOT NULL,
  current_rule_summary TEXT NOT NULL,
  previous_rule_summary TEXT,
  changed_in_version_id TEXT REFERENCES game_versions(version_id)
);

CREATE TABLE IF NOT EXISTS relationships (
  relationship_id TEXT PRIMARY KEY,
  source_entity_id TEXT NOT NULL REFERENCES entities(entity_id),
  edge_type TEXT NOT NULL,
  target_entity_id TEXT NOT NULL REFERENCES entities(entity_id),
  notes TEXT,
  source_id TEXT NOT NULL REFERENCES sources(source_id),
  confidence_tier TEXT NOT NULL CHECK (confidence_tier IN ('OFFICIAL', 'GAME-DERIVED', 'COMMUNITY-VERIFIED', 'COMMUNITY-REPORTED', 'UNVERIFIED'))
);

CREATE TABLE IF NOT EXISTS observations (
  observation_id TEXT PRIMARY KEY,
  entity_id TEXT NOT NULL REFERENCES entities(entity_id),
  source_id TEXT NOT NULL REFERENCES sources(source_id),
  game_version_id TEXT NOT NULL REFERENCES game_versions(version_id),
  observed_at TEXT NOT NULL,
  confidence_tier TEXT NOT NULL CHECK (confidence_tier IN ('OFFICIAL', 'GAME-DERIVED', 'COMMUNITY-VERIFIED', 'COMMUNITY-REPORTED', 'UNVERIFIED')),
  observation_text TEXT NOT NULL,
  is_conflicting_claim INTEGER NOT NULL DEFAULT 0 CHECK (is_conflicting_claim IN (0, 1)),
  conflict_group_key TEXT,
  screenshot_ref TEXT
);

CREATE TABLE IF NOT EXISTS entity_versions (
  entity_version_id TEXT PRIMARY KEY,
  entity_id TEXT NOT NULL REFERENCES entities(entity_id),
  game_version_id TEXT NOT NULL REFERENCES game_versions(version_id),
  change_type TEXT NOT NULL CHECK (change_type IN ('INTRODUCED', 'UPDATED', 'CONFLICT_FLAGGED', 'DEPRECATED', 'STRUCTURALLY_VERIFIED')),
  change_summary TEXT NOT NULL,
  source_id TEXT NOT NULL REFERENCES sources(source_id)
);

CREATE INDEX IF NOT EXISTS idx_entities_category ON entities(category_code);
CREATE INDEX IF NOT EXISTS idx_entities_confidence ON entities(confidence_tier);
CREATE INDEX IF NOT EXISTS idx_relationships_source ON relationships(source_entity_id);
CREATE INDEX IF NOT EXISTS idx_relationships_target ON relationships(target_entity_id);
CREATE INDEX IF NOT EXISTS idx_observations_entity ON observations(entity_id);
CREATE INDEX IF NOT EXISTS idx_spawn_points_entity ON spawn_points(entity_id);
