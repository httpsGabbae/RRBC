export type ConfidenceTier =
  | 'OFFICIAL'
  | 'GAME-DERIVED'
  | 'COMMUNITY-VERIFIED'
  | 'COMMUNITY-REPORTED'
  | 'UNVERIFIED';

export type SpawnClassification =
  | 'NOT_APPLICABLE'
  | 'FIXED_SPAWN'
  | 'RANDOM_SPAWN'
  | 'BARTER_ACQUISITION'
  | 'CONFIRMED_OCCUPIED'
  | 'EMPTY_OBSERVED'
  | 'UNVERIFIED_COMMUNITY_REPORT'
  | 'FIXED_SCHEDULE';

export interface EntityCategoryRecord {
  category_code: string;
  category_name: string;
  description: string;
  phase2_namespaces: string | null;
}

export interface EntityTypeRecord {
  type_code: string;
  category_code: string;
  type_name: string;
  description: string | null;
}

export interface GameVersionRecord {
  version_id: string;
  steam_build_id: string | null;
  release_date: string;
  version_label: string;
  status: 'ACTIVE_BASELINE' | 'HISTORICAL' | 'OUTDATED';
  changelog_summary: string;
  confidence_tier: ConfidenceTier;
}

export interface SourceRecord {
  source_id: string;
  title: string;
  source_kind: string;
  canonical_url: string | null;
  confidence_tier: ConfidenceTier;
  licensing_status: string;
  verification_date: string;
  notes: string | null;
}

export interface EntityRecord {
  entity_id: string;
  canonical_name: string;
  aliases: string | null;
  category_code: string;
  type_code: string;
  parent_location_id: string | null;
  confidence_tier: ConfidenceTier;
  game_version_id: string;
  verification_date: string;
  spawn_classification: SpawnClassification;
  verified_summary: string;
  unknown_fields: string | null;
  has_conflict: number;
}

export interface MapRecord {
  map_id: string;
  map_name: string;
  map_layer_type: string;
  coordinate_system: string;
  is_extracted_game_coordinate: number;
  viewbox_width: number;
  viewbox_height: number;
  game_version_id: string;
  notes: string;
}

export interface LocationRecord {
  location_id: string;
  map_id: string;
  tier_level: number | null;
  parent_region_id: string | null;
  schematic_x: number | null;
  schematic_y: number | null;
  verified_world_x: number | null;
  verified_world_y: number | null;
  settlement_count_note: string | null;
}

export interface BuildingRecord {
  building_id: string;
  district_id: string;
  building_role: string;
  requires_key_flag: 'YES' | 'NO' | 'UNKNOWN';
  floor_count: number | null;
  security_summary: string | null;
}

export interface InteriorRecord {
  interior_id: string;
  building_id: string;
  floor_label: string;
  zone_name: string;
  access_requirement: string | null;
  confidence_tier: ConfidenceTier;
}

export interface ContainerRecord {
  container_id: string;
  location_id: string;
  container_type: string;
  requires_tool: string | null;
  respawn_seconds: number | null;
  confidence_tier: ConfidenceTier;
}

export interface LockRecord {
  lock_id: string;
  building_id: string | null;
  lock_kind: string;
  additional_tool_required: string | null;
  triggers_citywide_alert: number;
}

export interface KeyRecord {
  key_id: string;
  key_class: string;
  color_or_tag: string | null;
  acquisition_method: string;
  unlocks_lock_id: string | null;
  direct_sell_value_usd: number | null;
}

export interface SpawnPointRecord {
  spawn_point_id: string;
  entity_id: string;
  location_id: string;
  spawn_classification: Exclude<SpawnClassification, 'NOT_APPLICABLE' | 'FIXED_SCHEDULE'>;
  drop_probability: number | null;
  verified_world_x: number | null;
  verified_world_y: number | null;
  notes: string;
  confidence_tier: ConfidenceTier;
}

export interface ItemRecord {
  item_id: string;
  item_class: string;
  rarity: string | null;
  base_price_usd: number | null;
  damage_per_shot: number | null;
  fire_rate_rpm: number | null;
  mag_capacity_mk3: number | null;
  bundle_slug: string | null;
  acquisition_note: string | null;
}

export interface CargoRecord {
  cargo_id: string;
  cargo_kind: string;
  is_seasonal: number;
  processing_note: string;
  verified_sealed_value_usd: number | null;
  verified_opened_value_usd: number | null;
}

export interface VehicleRecord {
  vehicle_id: string;
  vehicle_class: string;
  seat_count_reported: number | null;
  cargo_slot_note: string | null;
  top_speed_kmh: number | null;
  purchase_requirement: string | null;
  bundle_slug: string | null;
}

export interface NpcRecord {
  npc_id: string;
  role: string;
  primary_location_id: string | null;
  services_summary: string;
  alias_conflict_note: string | null;
}

export interface MissionRecord {
  mission_id: string;
  mission_kind: string;
  reported_node_or_cap_value: string | null;
  prerequisites: string | null;
  rewards_summary: string | null;
}

export interface MechanicRecord {
  mechanic_id: string;
  mechanic_domain: string;
  current_rule_summary: string;
  previous_rule_summary: string | null;
  changed_in_version_id: string | null;
}

export interface RelationshipRecord {
  relationship_id: string;
  source_entity_id: string;
  edge_type: string;
  target_entity_id: string;
  notes: string | null;
  source_id: string;
  confidence_tier: ConfidenceTier;
}

export interface ObservationRecord {
  observation_id: string;
  entity_id: string;
  source_id: string;
  game_version_id: string;
  observed_at: string;
  confidence_tier: ConfidenceTier;
  observation_text: string;
  is_conflicting_claim: number;
  conflict_group_key: string | null;
  screenshot_ref: string | null;
}

export interface EntityVersionRecord {
  entity_version_id: string;
  entity_id: string;
  game_version_id: string;
  change_type: 'INTRODUCED' | 'UPDATED' | 'CONFLICT_FLAGGED' | 'DEPRECATED' | 'STRUCTURALLY_VERIFIED';
  change_summary: string;
  source_id: string;
}

export interface SchematicZoneGeometry {
  location_id: string;
  label: string;
  tier: number;
  polygon: string;
  schematic_x: number;
  schematic_y: number;
  sublabel: string;
}

export interface SchematicLinkGeometry {
  from_id: string;
  to_id: string;
}

export interface SchematicMarkerGeometry {
  entity_id: string;
  label: string;
  schematic_x: number;
  schematic_y: number;
  marker_kind: string;
  drill_map_id: string | null;
}

export interface SchematicMapLayerDefinition extends MapRecord {
  zones: SchematicZoneGeometry[];
  links: SchematicLinkGeometry[];
  markers: SchematicMarkerGeometry[];
}

export type KeyVaultFilterCategory = 'id_card' | 'bank' | 'keycard' | 'room' | 'safe';
export type KeyVaultRarity = 'EXOTIC' | 'LEGENDARY' | 'EPIC' | 'UNCOMMON';
export type KeyVaultHaulStatus = 'fixed loot' | 'estimate' | 'unverified';

export interface KeyVaultEntry {
  key_slot_id: string;
  metaforge_slug: string;
  icon_slug: string;
  filter_category: KeyVaultFilterCategory;
  type_badge: string;
  rarity: KeyVaultRarity;
  usb_charges: number | null;
  building_name: string;
  building_entity_id: string;
  room_label: string;
  area_name: string;
  haul_label: string;
  haul_status: KeyVaultHaulStatus;
  haul_min_usd: number | null;
  haul_max_usd: number | null;
  mini_drills_required: number;
  mini_drill_unit_cost_usd: number;
  net_haul_min_usd: number | null;
  net_haul_max_usd: number | null;
  vendor_buy_usd: number | null;
  vendor_sell_usd: number | null;
  in_game_description: string;
  inside_verified_notes: string[];
  unknown_details: string;
  visual_motif: string;
}

export interface KeyRequirementItem {
  slug: string;
  name: string;
  icon: string;
  quantity: number;
  role: 'required_tool' | 'optional_tool' | 'barter_ingredient' | 'building_tool';
  unit_buy_usd: number | null;
  total_buy_usd: number | null;
  usage_note: string;
}

export interface KeyObtainmentLocation {
  map_id: 'looty-bay' | 'lennys-motel';
  heist_slug: string | null;
  location_name: string;
  area_name: string;
  reason: string;
  safe_key_slug: string | null;
  safe_count: number;
  container_count: number;
}

export interface KeyObtainmentGuide {
  method_kind:
    | 'green_safe_and_containers'
    | 'containers_random'
    | 'barter_lennys_motel'
    | 'trade_laptop'
    | 'charge_bank_deposit_boxes';
  badge_label: string;
  summary: string;
  is_random_drop: boolean;
  target_heist_slug: string | null;
  recommended_map_id: 'looty-bay' | 'lennys-motel';
  possible_locations: KeyObtainmentLocation[];
}

export interface KeyRequirementsSummary {
  how_to_obtain: string;
  how_to_use: string;
  mini_drills_needed: number;
  mini_drills_cost_usd: number;
  usb_charges_needed: number | null;
  requires_bank_drill: boolean;
  security_cameras: number;
  security_alarms: number;
  barter_cash_usd: number;
  barter_items: KeyRequirementItem[];
  tools_to_bring: KeyRequirementItem[];
  obtainment: KeyObtainmentGuide;
}

export type EnrichedKeyVaultEntry = KeyVaultEntry & {
  requirements: KeyRequirementsSummary;
};

export type MetaforgeRarityLabel =
  | 'Common'
  | 'Uncommon'
  | 'Epic'
  | 'Legendary'
  | 'Exotic'
  | 'Unrated';

export interface MetaforgeDescriptionSegment {
  t: string;
  hl?: boolean;
}

export interface MetaforgeItemShipmentMeta {
  price: number | null;
  tier: string | null;
  after: boolean;
  years: number;
}

export interface MetaforgeCatalogItem {
  slug: string;
  name: string;
  category: string;
  type: string | null;
  tier: number | null;
  rarity: number | null;
  rarity_label: MetaforgeRarityLabel;
  note: string | null;
  text: string | null;
  description: MetaforgeDescriptionSegment[] | null;
  icon: string | null;
  size: string | null;
  grid_slots: number | null;
  stack: number | null;
  buy: number | null;
  sell: number | null;
  sell_per_slot_usd: number | null;
  stats: Array<[string, string]> | null;
  shipment: MetaforgeItemShipmentMeta | null;
  linked_entity_id: string | null;
}

export interface MetaforgeWeaponRecord {
  id: string;
  slug: string;
  name: string;
  icon: string;
  rarity: number;
  tier: number;
  family: string;
  type: string;
  magazine: number;
  automatic: boolean;
  ammo: string;
  damage: number;
  fullRange: number;
  head: number;
  cooldownMs: number;
  reloadMs: number;
  perShell: boolean;
  aimMs: number;
  drawMs: number;
  intervals: Array<[number, number]>;
  pellets: number;
}

export interface MetaforgeArmorRecord {
  id: string;
  name: string;
  capacity: number;
  resist: number;
}

export interface MetaforgeHeistGearEntry {
  id: string;
  slug: string;
  name: string;
  icon: string;
  rarity: number | null;
  role: string;
  why: string;
  sell: number | null;
  buy: number | null;
  purchase?: Array<[string, string]>;
  shipmentTier?: string | null;
  barter?: {
    parts: Array<{
      id: string;
      slug: string;
      name: string;
      icon: string;
      rarity: number | null;
      qty: number;
      sell: number | null;
    }>;
    cash: number;
  } | null;
  spots?: number;
  safes?: number;
  opens?: { door?: number };
}

export interface MetaforgeHeistLootItem {
  id: string;
  slug: string;
  name: string;
  icon: string;
  rarity: number | null;
  min?: number;
  max?: number;
  sell: number | null;
}

export interface MetaforgeHeistSpot {
  type: string;
  count: number;
  random: number;
  unlockSec: number | null;
  drill: string | null;
  keys: Array<{ id: string; slug: string; name: string; icon: string; rarity: number | null }>;
  tools: Array<{ id: string; slug: string; name: string; icon: string; rarity: number | null }>;
  loot: MetaforgeHeistLootItem[];
}

export interface MetaforgeHeistRecord {
  id: string;
  slug: string;
  name: string;
  type: string;
  description: string;
  lat?: number;
  lng?: number;
  gear: MetaforgeHeistGearEntry[];
  usb: number;
  security: {
    cameras: number;
    alarms: number;
  };
  spots: MetaforgeHeistSpot[];
  guaranteed: {
    cash: [number, number] | null;
    items: Array<{
      item: { id: string; slug: string; name: string; icon: string; rarity: number | null };
      qty: [number, number];
      sell: number | null;
    }>;
    value: [number, number] | null;
    unpriced: unknown[];
  } | null;
  randomSpots: number;
  possible: MetaforgeHeistLootItem[];
  bestFind: MetaforgeHeistLootItem | null;
  potential: number | null;
  openSeconds: number | null;
}

export interface MetaforgeShipmentCategory {
  id: string;
  label: string;
  x: number;
  up: boolean;
  art: string;
}

export interface MetaforgeShipmentNode {
  id: string;
  item: string;
  slug: string | null;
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
}

export interface MetaforgeRealmTier {
  tier: number;
  symbol: string;
  name: string;
  description: string;
  access: string | null;
  settlements: number;
  plotPrice: number;
  settlementPrice: number;
  canBuySettlement: boolean;
  landTax: number;
  ownerlessTax: number;
  purchaseTax: number;
  districtTax: number;
  ownerTaxBonus: [number, number];
  laundering: number;
  clanBetMin: number;
}

export interface MetaforgeRealmDistrictHex {
  n: number;
  at: [number, number];
  bonus: string[];
}

export interface MetaforgeRealmDistrictSummary {
  id: number;
  name: string;
  tier: number;
  fence: number;
  neighbours: number[];
  center: [number, number];
  centerHexes: Array<[number, number]>;
  hexes: MetaforgeRealmDistrictHex[];
  hex_count: number;
}

export interface MetaforgeRealmBuildingSummary {
  type: string;
  district: number;
  at: [number, number];
  covers: number[];
  covers_count: number;
}

export interface MetaforgeRealmHubLocation {
  id: string;
  name: string;
  at: [number, number];
  hexes: Array<[number, number]>;
}

export interface MetaforgeRealmRoad {
  from: number;
  to: number;
  line: Array<[number, number]>;
}

export interface MetaforgeRealmBuildingType {
  name: string;
  bonus: string;
  weaponDiscount: number;
  equipmentDiscount: number;
  extraHarvest: number;
  defensePoints: number;
  labSpeed: number;
  betterAlcoholExchange: boolean;
  checkpoint: boolean;
  live: boolean;
}

export interface MetaforgeRealmConquest {
  key: string;
  name: string;
  description: string;
  betMin: number;
  cashReward: number;
  laundering: number;
  teams: string;
  phases: {
    prepare: number;
    fight: number;
    end: number;
  };
}

export interface MetaforgeReferenceBundle {
  source_website: string;
  api_docs_url: string;
  attribution_required: string;
  fetched_at: string;
  realm_build_id: number;
  weapons: MetaforgeWeaponRecord[];
  armor: MetaforgeArmorRecord[];
  heists: MetaforgeHeistRecord[];
  heist_security_text: {
    camera: string;
    alarm: string;
  };
  shipments: {
    larry: {
      name: string;
      text: string;
    };
    categories: MetaforgeShipmentCategory[];
    nodes: MetaforgeShipmentNode[];
  };
  realm: {
    build: number;
    extent: [number, number, number, number];
    hex_radius: number;
    max_owned_settlements: number;
    tiers: MetaforgeRealmTier[];
    districts: MetaforgeRealmDistrictSummary[];
    buildings: MetaforgeRealmBuildingSummary[];
    building_types: Record<string, MetaforgeRealmBuildingType>;
    locations: MetaforgeRealmHubLocation[];
    roads: MetaforgeRealmRoad[];
    conquest: MetaforgeRealmConquest[];
  };
}

export interface NormalizedDatabaseSnapshot {
  metadata: {
    active_build_id: string;
    generated_at: string;
    verification_date: string;
    coordinate_disclaimer: string;
    table_count: number;
  };
  tables: {
    entity_categories: EntityCategoryRecord[];
    entity_types: EntityTypeRecord[];
    game_versions: GameVersionRecord[];
    sources: SourceRecord[];
    entities: EntityRecord[];
    maps: MapRecord[];
    locations: LocationRecord[];
    buildings: BuildingRecord[];
    interiors: InteriorRecord[];
    containers: ContainerRecord[];
    locks: LockRecord[];
    keys: KeyRecord[];
    spawn_points: SpawnPointRecord[];
    items: ItemRecord[];
    cargo: CargoRecord[];
    vehicles: VehicleRecord[];
    npcs: NpcRecord[];
    missions: MissionRecord[];
    mechanics: MechanicRecord[];
    relationships: RelationshipRecord[];
    observations: ObservationRecord[];
    entity_versions: EntityVersionRecord[];
  };
  schematic_maps: SchematicMapLayerDefinition[];
  keys_vault: KeyVaultEntry[];
  metaforge_catalog: {
    source_website: string;
    source_url: string;
    attribution_required: string;
    fetched_at: string;
    categories: Record<string, string>;
    items: MetaforgeCatalogItem[];
  };
  metaforge_reference: MetaforgeReferenceBundle;
}

export type RelationalTableName = keyof NormalizedDatabaseSnapshot['tables'];

export interface CommunitySubmissionInput {
  entity_id: string;
  canonical_name_if_new?: string;
  category_code: string;
  game_build_id: string;
  confidence_tier: ConfidenceTier;
  spawn_classification: SpawnClassification;
  observation_text: string;
  source_reference_url?: string;
}

export interface CommunitySubmissionValidationResult {
  is_valid: boolean;
  validation_errors: string[];
  sanitized_record: Record<string, string | boolean | null> | null;
  github_pr_markdown: string | null;
}

export interface MetaforgePlayersResponse {
  fetched_at: number;
  players: number | null;
  cached?: boolean;
}

export interface MetaforgeServerEntry {
  id: number;
  name: string;
  occupancy: number;
  startTs: number;
  scheduled: boolean;
  peak: number;
  fullAt: number | null;
  wipes: number;
  firstSeen: number | null;
  recordedSince: number | null;
}

export interface MetaforgeClosedServerEntry {
  id: number;
  name: string;
  startTs: number;
  lastSeen: number;
  peak: number;
}

export interface MetaforgeServersResponse {
  updatedAt: number;
  type: 'first-timers' | 'veterans';
  types: Array<{ id: string; name: string; count: number }>;
  regions: Array<{
    id: string;
    name: string;
    count: number;
    nextScheduledTs: number | null;
  }>;
  region: {
    id: string;
    name: string;
    fetchedAt: number;
    unavailable: boolean;
    nextScheduledTs: number | null;
    trackedSince: number | null;
    closed: MetaforgeClosedServerEntry[];
  };
  servers: MetaforgeServerEntry[];
  total: number;
  page: number;
  pages: number;
  pageSize: number;
  maintenance: {
    active: boolean;
    since: number | null;
    endedAt: number | null;
    notice: string | null;
  };
}

export interface MetaforgeServerHistoryResponse {
  available: boolean;
  id: number;
  points: Array<{ ts: number; population: number }>;
  runs: Array<{
    startTs: number;
    wipedAt: number;
    peak: number;
    fullAt: number | null;
  }>;
}
