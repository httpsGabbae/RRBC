import type {
  EnrichedKeyVaultEntry,
  EntityRecord,
  KeyObtainmentGuide,
  KeyObtainmentLocation,
  KeyRequirementItem,
  KeyRequirementsSummary,
  KeyVaultEntry,
  MetaforgeArmorRecord,
  MetaforgeHeistRecord,
  MetaforgeShipmentNode,
  MetaforgeWeaponRecord,
  NormalizedDatabaseSnapshot,
  RelationalTableName,
  RelationshipRecord,
} from './knowledge_database_types.ts';

export interface EntitySearchFilters {
  query_text?: string;
  category_code?: string;
  confidence_tier?: string;
  only_conflicts?: boolean;
}

export interface ResolvedRelationshipEdge extends RelationshipRecord {
  source_entity_name: string;
  target_entity_name: string;
}

export function get_database_overview_metrics(snapshot: NormalizedDatabaseSnapshot) {
  const confidence_counts: Record<string, number> = {
    OFFICIAL: 0,
    'GAME-DERIVED': 0,
    'COMMUNITY-VERIFIED': 0,
    'COMMUNITY-REPORTED': 0,
    UNVERIFIED: 0,
  };

  for (const entity_record of snapshot.tables.entities) {
    confidence_counts[entity_record.confidence_tier] =
      (confidence_counts[entity_record.confidence_tier] ?? 0) + 1;
  }

  const conflict_count = snapshot.tables.entities.filter(
    (entity_record) => entity_record.has_conflict === 1
  ).length;

  return {
    active_build_id: snapshot.metadata.active_build_id,
    verification_date: snapshot.metadata.verification_date,
    coordinate_disclaimer: snapshot.metadata.coordinate_disclaimer,
    total_tables: Object.keys(snapshot.tables).length,
    total_entities: snapshot.tables.entities.length,
    total_relationships: snapshot.tables.relationships.length,
    total_sources: snapshot.tables.sources.length,
    total_observations: snapshot.tables.observations.length,
    total_conflicts: conflict_count,
    confidence_counts,
  };
}

export function search_all_entities(
  snapshot: NormalizedDatabaseSnapshot,
  filters: EntitySearchFilters
): EntityRecord[] {
  const normalized_query = (filters.query_text ?? '').trim().toLowerCase();
  const category_filter = (filters.category_code ?? '').trim();
  const confidence_filter = (filters.confidence_tier ?? '').trim();

  return snapshot.tables.entities.filter((entity_record) => {
    if (category_filter && category_filter !== 'ALL' && entity_record.category_code !== category_filter) {
      return false;
    }
    if (confidence_filter && confidence_filter !== 'ALL' && entity_record.confidence_tier !== confidence_filter) {
      return false;
    }
    if (filters.only_conflicts && entity_record.has_conflict !== 1) {
      return false;
    }
    if (!normalized_query) {
      return true;
    }
    const searchable_text = [
      entity_record.entity_id,
      entity_record.canonical_name,
      entity_record.aliases ?? '',
      entity_record.category_code,
      entity_record.type_code,
      entity_record.verified_summary,
      entity_record.unknown_fields ?? '',
    ]
      .join(' ')
      .toLowerCase();
    return searchable_text.includes(normalized_query);
  });
}

export function get_entity_dossier_by_id(snapshot: NormalizedDatabaseSnapshot, entity_id: string) {
  const entity_record = snapshot.tables.entities.find(
    (candidate) => candidate.entity_id === entity_id
  );
  if (!entity_record) {
    return null;
  }

  const name_by_id = new Map<string, string>();
  for (const candidate of snapshot.tables.entities) {
    name_by_id.set(candidate.entity_id, candidate.canonical_name);
  }

  const enrich_edge = (edge: RelationshipRecord): ResolvedRelationshipEdge => ({
    ...edge,
    source_entity_name: name_by_id.get(edge.source_entity_id) ?? edge.source_entity_id,
    target_entity_name: name_by_id.get(edge.target_entity_id) ?? edge.target_entity_id,
  });

  const outgoing_relationships = snapshot.tables.relationships
    .filter((edge) => edge.source_entity_id === entity_id)
    .map(enrich_edge);
  const incoming_relationships = snapshot.tables.relationships
    .filter((edge) => edge.target_entity_id === entity_id)
    .map(enrich_edge);

  const observations = snapshot.tables.observations.filter(
    (observation_record) => observation_record.entity_id === entity_id
  );

  const source_ids = new Set<string>();
  for (const observation_record of observations) {
    source_ids.add(observation_record.source_id);
  }
  for (const edge of outgoing_relationships) {
    source_ids.add(edge.source_id);
  }
  for (const edge of incoming_relationships) {
    source_ids.add(edge.source_id);
  }

  const sources = snapshot.tables.sources.filter((source_record) =>
    source_ids.has(source_record.source_id)
  );

  const version_history = snapshot.tables.entity_versions.filter(
    (version_record) => version_record.entity_id === entity_id
  );

  const category = snapshot.tables.entity_categories.find(
    (category_record) => category_record.category_code === entity_record.category_code
  ) ?? null;

  const entity_type = snapshot.tables.entity_types.find(
    (type_record) => type_record.type_code === entity_record.type_code
  ) ?? null;

  return {
    entity: entity_record,
    category,
    entity_type,
    detail_location: snapshot.tables.locations.find((row) => row.location_id === entity_id) ?? null,
    detail_building: snapshot.tables.buildings.find((row) => row.building_id === entity_id) ?? null,
    detail_interiors: snapshot.tables.interiors.filter((row) => row.building_id === entity_id),
    detail_key: snapshot.tables.keys.find((row) => row.key_id === entity_id) ?? null,
    detail_lock: snapshot.tables.locks.find((row) => row.lock_id === entity_id) ?? null,
    detail_item: snapshot.tables.items.find((row) => row.item_id === entity_id) ?? null,
    detail_cargo: snapshot.tables.cargo.find((row) => row.cargo_id === entity_id) ?? null,
    detail_vehicle: snapshot.tables.vehicles.find((row) => row.vehicle_id === entity_id) ?? null,
    detail_npc: snapshot.tables.npcs.find((row) => row.npc_id === entity_id) ?? null,
    detail_mission: snapshot.tables.missions.find((row) => row.mission_id === entity_id) ?? null,
    detail_mechanic: snapshot.tables.mechanics.find((row) => row.mechanic_id === entity_id) ?? null,
    spawn_points: snapshot.tables.spawn_points.filter((row) => row.entity_id === entity_id),
    outgoing_relationships,
    incoming_relationships,
    observations,
    sources,
    version_history,
  };
}

export function get_map_layer_bundle(snapshot: NormalizedDatabaseSnapshot, map_id?: string) {
  if (map_id) {
    return snapshot.schematic_maps.filter((map_record) => map_record.map_id === map_id);
  }
  return snapshot.schematic_maps;
}

export function get_location_and_spawn_intelligence(
  snapshot: NormalizedDatabaseSnapshot,
  district_filter?: string,
  spawn_classification_filter?: string
) {
  const entity_by_id = new Map(
    snapshot.tables.entities.map((entity_record) => [entity_record.entity_id, entity_record])
  );

  const enriched_spawns = snapshot.tables.spawn_points
    .filter((spawn_record) => {
      if (
        spawn_classification_filter &&
        spawn_classification_filter !== 'ALL' &&
        spawn_record.spawn_classification !== spawn_classification_filter
      ) {
        return false;
      }
      if (district_filter && district_filter !== 'ALL') {
        const location_entity = entity_by_id.get(spawn_record.location_id);
        const matches_location = spawn_record.location_id === district_filter;
        const matches_parent = location_entity?.parent_location_id === district_filter;
        if (!matches_location && !matches_parent) {
          return false;
        }
      }
      return true;
    })
    .map((spawn_record) => ({
      ...spawn_record,
      entity_name: entity_by_id.get(spawn_record.entity_id)?.canonical_name ?? spawn_record.entity_id,
      location_name: entity_by_id.get(spawn_record.location_id)?.canonical_name ?? spawn_record.location_id,
    }));

  const key_lock_matrix = snapshot.tables.keys.map((key_record) => {
    const key_entity = entity_by_id.get(key_record.key_id);
    const lock_record = key_record.unlocks_lock_id
      ? snapshot.tables.locks.find((candidate) => candidate.lock_id === key_record.unlocks_lock_id)
      : null;
    const building_entity = lock_record?.building_id
      ? entity_by_id.get(lock_record.building_id)
      : null;
    return {
      ...key_record,
      key_name: key_entity?.canonical_name ?? key_record.key_id,
      confidence_tier: key_entity?.confidence_tier ?? 'UNVERIFIED',
      target_building_id: lock_record?.building_id ?? null,
      target_building_name: building_entity?.canonical_name ?? null,
      triggers_citywide_alert: lock_record?.triggers_citywide_alert ?? 0,
      additional_tool_required: lock_record?.additional_tool_required ?? null,
    };
  });

  const desert_districts = snapshot.tables.locations
    .filter((location_record) => location_record.map_id === 'MAP-DESERT-STATE' && location_record.tier_level !== null)
    .map((location_record) => ({
      ...location_record,
      district_name: entity_by_id.get(location_record.location_id)?.canonical_name ?? location_record.location_id,
      confidence_tier: entity_by_id.get(location_record.location_id)?.confidence_tier ?? 'UNVERIFIED',
    }))
    .sort((left, right) => (right.tier_level ?? 0) - (left.tier_level ?? 0));

  return {
    spawn_points: enriched_spawns,
    key_lock_matrix,
    desert_districts,
    buildings: snapshot.tables.buildings.map((building_record) => ({
      ...building_record,
      building_name: entity_by_id.get(building_record.building_id)?.canonical_name ?? building_record.building_id,
      district_name: entity_by_id.get(building_record.district_id)?.canonical_name ?? building_record.district_id,
      confidence_tier: entity_by_id.get(building_record.building_id)?.confidence_tier ?? 'UNVERIFIED',
    })),
  };
}

export function get_relational_table_rows(
  snapshot: NormalizedDatabaseSnapshot,
  table_name: string
) {
  const valid_table_names = Object.keys(snapshot.tables) as RelationalTableName[];
  if (!valid_table_names.includes(table_name as RelationalTableName)) {
    return null;
  }
  const typed_name = table_name as RelationalTableName;
  return {
    table_name: typed_name,
    available_tables: valid_table_names.map((name) => ({
      name,
      row_count: snapshot.tables[name].length,
    })),
    rows: snapshot.tables[typed_name],
  };
}

export function get_game_version_timeline(snapshot: NormalizedDatabaseSnapshot) {
  return [...snapshot.tables.game_versions].sort((left, right) =>
    right.release_date.localeCompare(left.release_date)
  );
}

const FALLBACK_KEY_TARGET_HEIST_SLUGS: Record<string, string> = {
  'keycard-3': 'cottage-no-3',
  'room-key-7': 'cottage-no-5',
  'safe-key-7': 'nobles-mansion',
  'safe-key-14': 'cottage-no-4',
  'deposit-box-keys-1': 'looty-bay-bank',
  'deposit-box-keys-1-full': 'looty-bay-bank',
};

function count_heist_spots_by_type(heist: MetaforgeHeistRecord, spot_type: string): number {
  let total_spots = 0;
  for (const spot of heist.spots) {
    if (spot.type === spot_type) {
      total_spots += spot.count;
    }
  }
  return total_spots;
}

function resolve_target_heist_for_key(
  key_entry: KeyVaultEntry,
  snapshot: NormalizedDatabaseSnapshot
): MetaforgeHeistRecord | null {
  const heists = snapshot.metaforge_reference.heists;
  const fallback_slug = FALLBACK_KEY_TARGET_HEIST_SLUGS[key_entry.metaforge_slug];
  if (fallback_slug) {
    const matched_by_fallback = heists.find((heist) => heist.slug === fallback_slug);
    if (matched_by_fallback) {
      return matched_by_fallback;
    }
  }
  return (
    heists.find((heist) =>
      heist.gear.some((gear_entry) => gear_entry.slug === key_entry.metaforge_slug)
    ) ??
    heists.find(
      (heist) => heist.name.toLowerCase() === key_entry.building_name.toLowerCase()
    ) ??
    null
  );
}

function build_area_lookup_for_heists(snapshot: NormalizedDatabaseSnapshot): Map<string, string> {
  const area_by_heist_slug = new Map<string, string>();
  for (const vault_key of snapshot.keys_vault) {
    const target_heist = resolve_target_heist_for_key(vault_key, snapshot);
    if (target_heist && !area_by_heist_slug.has(target_heist.slug)) {
      area_by_heist_slug.set(target_heist.slug, vault_key.area_name);
    }
  }
  return area_by_heist_slug;
}

function build_key_obtainment_guide(
  key_entry: KeyVaultEntry,
  matched_heist: MetaforgeHeistRecord | null,
  snapshot: NormalizedDatabaseSnapshot
): KeyObtainmentGuide {
  const heists = snapshot.metaforge_reference.heists;
  const target_heist_slug = matched_heist?.slug ?? null;
  const area_by_heist_slug = build_area_lookup_for_heists(snapshot);

  if (key_entry.metaforge_slug === 'id-card-5') {
    const bank_heist = heists.find((heist) => heist.slug === 'looty-bay-bank');
    return {
      method_kind: 'barter_lennys_motel',
      badge_label: "Guaranteed barter · Lenny's Motel",
      summary:
        "Not a random floor drop. Step 1: Charge Deposit Box Keys across 12 deposit boxes inside Looty Bay Bank. Step 2: Trade the full set behind Lenny's Motel Suspicious Door.",
      is_random_drop: false,
      target_heist_slug,
      recommended_map_id: 'looty-bay',
      possible_locations: [
        {
          map_id: 'looty-bay',
          heist_slug: 'looty-bay-bank',
          location_name: 'Looty Bay Bank',
          area_name: 'Downtown',
          reason: 'Step 1: Charge Deposit Box Keys on 12 deposit boxes',
          safe_key_slug: null,
          safe_count: bank_heist ? count_heist_spots_by_type(bank_heist, 'safe') : 3,
          container_count: bank_heist ? count_heist_spots_by_type(bank_heist, 'container') : 0,
        },
        {
          map_id: 'lennys-motel',
          heist_slug: null,
          location_name: "Lenny's Motel",
          area_name: 'Starting Hub',
          reason: 'Step 2: Barter 1× full Deposit Box Keys at Suspicious Door',
          safe_key_slug: null,
          safe_count: 0,
          container_count: 0,
        },
      ],
    };
  }

  if (key_entry.metaforge_slug === 'id-card-4') {
    const police_heist = heists.find((heist) => heist.slug === 'police-station');
    return {
      method_kind: 'barter_lennys_motel',
      badge_label: "Guaranteed barter · Lenny's Motel",
      summary:
        "Not a random floor drop. Collect 20× Evidence (Police Station / Looty Bay), then barter behind Lenny's Motel Suspicious Door.",
      is_random_drop: false,
      target_heist_slug,
      recommended_map_id: 'looty-bay',
      possible_locations: [
        {
          map_id: 'looty-bay',
          heist_slug: 'police-station',
          location_name: 'Police Station',
          area_name: 'Palmside',
          reason: 'Step 1: Farm Evidence inside Police Station & Looty Bay',
          safe_key_slug: null,
          safe_count: police_heist ? count_heist_spots_by_type(police_heist, 'safe') : 0,
          container_count: police_heist ? count_heist_spots_by_type(police_heist, 'container') : 0,
        },
        {
          map_id: 'lennys-motel',
          heist_slug: null,
          location_name: "Lenny's Motel",
          area_name: 'Starting Hub',
          reason: 'Step 2: Barter 20× Evidence at Suspicious Door',
          safe_key_slug: null,
          safe_count: 0,
          container_count: 0,
        },
      ],
    };
  }

  if (key_entry.metaforge_slug === 'drill') {
    return {
      method_kind: 'barter_lennys_motel',
      badge_label: "Guaranteed barter · Lenny's Motel",
      summary:
        "Not a random floor drop. Barter 1× full Action Camera II + 2× full USB Hacking Tools + $50,000 behind Lenny's Motel Suspicious Door.",
      is_random_drop: false,
      target_heist_slug,
      recommended_map_id: 'lennys-motel',
      possible_locations: [
        {
          map_id: 'lennys-motel',
          heist_slug: null,
          location_name: "Lenny's Motel",
          area_name: 'Starting Hub',
          reason: 'Barter 1× Action Camera II + 2× USB Hacking Tool + $50,000 at Suspicious Door',
          safe_key_slug: null,
          safe_count: 0,
          container_count: 0,
        },
      ],
    };
  }

  if (key_entry.metaforge_slug === 'deposit-box-keys-1') {
    const bank_heist = heists.find((heist) => heist.slug === 'looty-bay-bank');
    return {
      method_kind: 'trade_laptop',
      badge_label: 'Direct buy · Trade Laptop',
      summary:
        'Buy via Trade Laptop Tier III ($100,000 buy · $100,000 Shipment unlock), then charge at Looty Bay Bank.',
      is_random_drop: false,
      target_heist_slug,
      recommended_map_id: 'looty-bay',
      possible_locations: [
        {
          map_id: 'looty-bay',
          heist_slug: 'looty-bay-bank',
          location_name: 'Looty Bay Bank',
          area_name: 'Downtown',
          reason: 'Charge across 12 deposit boxes inside the Bank',
          safe_key_slug: null,
          safe_count: bank_heist ? count_heist_spots_by_type(bank_heist, 'safe') : 3,
          container_count: bank_heist ? count_heist_spots_by_type(bank_heist, 'container') : 0,
        },
      ],
    };
  }

  if (key_entry.metaforge_slug === 'deposit-box-keys-1-full') {
    const bank_heist = heists.find((heist) => heist.slug === 'looty-bay-bank');
    return {
      method_kind: 'charge_bank_deposit_boxes',
      badge_label: 'Charge at Bank (60 pts)',
      summary:
        'Fill a Deposit Box Keys set to 60 points by cracking the 12 deposit boxes inside Looty Bay Bank.',
      is_random_drop: false,
      target_heist_slug,
      recommended_map_id: 'looty-bay',
      possible_locations: [
        {
          map_id: 'looty-bay',
          heist_slug: 'looty-bay-bank',
          location_name: 'Looty Bay Bank',
          area_name: 'Downtown',
          reason: 'Crack 12 deposit boxes until set reaches 60 pts',
          safe_key_slug: null,
          safe_count: bank_heist ? count_heist_spots_by_type(bank_heist, 'safe') : 3,
          container_count: bank_heist ? count_heist_spots_by_type(bank_heist, 'container') : 0,
        },
        {
          map_id: 'lennys-motel',
          heist_slug: null,
          location_name: "Lenny's Motel",
          area_name: 'Starting Hub',
          reason: 'Barter completed set for the Bank Gold Vault ID Card',
          safe_key_slug: null,
          safe_count: 0,
          container_count: 0,
        },
      ],
    };
  }

  if (key_entry.filter_category === 'room' || key_entry.filter_category === 'keycard') {
    const green_safe_locations: KeyObtainmentLocation[] = [];
    const seen_heist_slugs = new Set<string>();

    for (const safe_key of snapshot.keys_vault) {
      if (safe_key.filter_category !== 'safe') continue;
      const safe_heist = resolve_target_heist_for_key(safe_key, snapshot);
      if (!safe_heist || seen_heist_slugs.has(safe_heist.slug)) continue;
      seen_heist_slugs.add(safe_heist.slug);
      const safe_count = count_heist_spots_by_type(safe_heist, 'safe');
      const container_count = count_heist_spots_by_type(safe_heist, 'container');
      const safe_word = safe_count === 1 ? 'safe' : 'safes';
      const container_word = container_count === 1 ? 'container' : 'containers';
      green_safe_locations.push({
        map_id: 'looty-bay',
        heist_slug: safe_heist.slug,
        location_name: safe_heist.name,
        area_name: safe_key.area_name,
        reason:
          container_count > 0
            ? `Green Safe Key (${safe_count} ${safe_word}) + ${container_count} ${container_word}`
            : `Green Safe Key (${safe_count} ${safe_word})`,
        safe_key_slug: safe_key.metaforge_slug,
        safe_count,
        container_count,
      });
    }

    green_safe_locations.sort(
      (left, right) =>
        right.safe_count - left.safe_count ||
        right.container_count - left.container_count ||
        left.location_name.localeCompare(right.location_name)
    );

    const extra_container_locations: KeyObtainmentLocation[] = heists
      .filter((heist) => !seen_heist_slugs.has(heist.slug))
      .map((heist) => ({
        map_id: 'looty-bay' as const,
        heist_slug: heist.slug,
        location_name: heist.name,
        area_name: area_by_heist_slug.get(heist.slug) ?? 'Looty Bay',
        reason: `High-container building (${count_heist_spots_by_type(heist, 'container')} containers)`,
        safe_key_slug: null,
        safe_count: count_heist_spots_by_type(heist, 'safe'),
        container_count: count_heist_spots_by_type(heist, 'container'),
      }))
      .filter((entry) => entry.container_count >= 5)
      .sort(
        (left, right) =>
          right.container_count - left.container_count ||
          right.safe_count - left.safe_count
      )
      .slice(0, 3);

    return {
      method_kind: 'green_safe_and_containers',
      badge_label: 'Random drop · Green Safes & Containers',
      summary:
        'No fixed spawn. Best loop: open any of the 14 small safes using Green Safe Keys across Looty Bay (small safes can roll higher-tier Room Keys & Keycards) and search lockers, cabinets & drawers in high-container buildings.',
      is_random_drop: true,
      target_heist_slug,
      recommended_map_id: 'looty-bay',
      possible_locations: [...green_safe_locations, ...extra_container_locations],
    };
  }

  const container_locations: KeyObtainmentLocation[] = heists
    .map((heist) => {
      const container_count = count_heist_spots_by_type(heist, 'container');
      const safe_count = count_heist_spots_by_type(heist, 'safe');
      const container_word = container_count === 1 ? 'container' : 'containers';
      return {
        map_id: 'looty-bay' as const,
        heist_slug: heist.slug,
        location_name: heist.name,
        area_name: area_by_heist_slug.get(heist.slug) ?? 'Looty Bay',
        reason: `Search cabinets & lockers (${container_count} ${container_word})`,
        safe_key_slug: null,
        safe_count,
        container_count,
      };
    })
    .filter((entry) => entry.container_count >= 4)
    .sort(
      (left, right) =>
        right.container_count - left.container_count ||
        right.safe_count - left.safe_count ||
        left.location_name.localeCompare(right.location_name)
    )
    .slice(0, 12);

  return {
    method_kind: 'containers_random',
    badge_label: 'Random drop · Containers (Cabinets/Drawers)',
    summary:
      'No fixed spawn. Drops randomly from searchable cabinets, drawers, lockers & storage rooms across Looty Bay buildings. Opening this small safe can also drop Purple/Gold Room Keys.',
    is_random_drop: true,
    target_heist_slug,
    recommended_map_id: 'looty-bay',
    possible_locations: container_locations,
  };
}

function build_key_requirements_summary(
  key_entry: KeyVaultEntry,
  snapshot: NormalizedDatabaseSnapshot
): KeyRequirementsSummary {
  const catalog_items = snapshot.metaforge_catalog.items;
  const matched_heist = resolve_target_heist_for_key(key_entry, snapshot);

  const matched_gear_entry =
    matched_heist?.gear.find((gear_entry) => gear_entry.slug === key_entry.metaforge_slug) ?? null;

  let mini_drills_needed = key_entry.mini_drills_required;
  if (
    mini_drills_needed === 0 &&
    key_entry.filter_category === 'room' &&
    typeof matched_gear_entry?.safes === 'number' &&
    matched_gear_entry.safes > 0
  ) {
    mini_drills_needed = matched_gear_entry.safes;
  }

  const mini_drill_unit_cost = 18000;
  const mini_drills_cost_usd = mini_drills_needed * mini_drill_unit_cost;
  const tools_to_bring: KeyRequirementItem[] = [];
  let requires_bank_drill = false;

  if (key_entry.key_slot_id === 'KEY-BANK-GOLD-VAULT') {
    requires_bank_drill = true;
    tools_to_bring.push({
      slug: 'drill',
      name: 'Drill',
      icon: 'drill_1',
      quantity: 1,
      role: 'required_tool',
      unit_buy_usd: null,
      total_buy_usd: null,
      usage_note: 'Cracks the 13 Gold Vault spots (barter: 1× Action Camera + 2× USB Hacking Tool + $50,000)',
    });
    tools_to_bring.push({
      slug: 'mini-drill',
      name: 'Mini Drill',
      icon: 'mini_drill_1',
      quantity: 3,
      role: 'optional_tool',
      unit_buy_usd: mini_drill_unit_cost,
      total_buy_usd: 3 * mini_drill_unit_cost,
      usage_note: 'Optional for 3 side safes inside the Bank — Trade Laptop Tier II',
    });
  } else if (key_entry.key_slot_id === 'ITM-BANK-DRILL') {
    requires_bank_drill = true;
    tools_to_bring.push({
      slug: 'id-card-5',
      name: 'ID Card (Gold Vault)',
      icon: 'vip_key_5',
      quantity: 1,
      role: 'required_tool',
      unit_buy_usd: null,
      total_buy_usd: null,
      usage_note: 'Unlocks the Bank Gold Vault door before placing the Drill',
    });
  } else if (mini_drills_needed > 0) {
    tools_to_bring.push({
      slug: 'mini-drill',
      name: 'Mini Drill',
      icon: 'mini_drill_1',
      quantity: mini_drills_needed,
      role: 'required_tool',
      unit_buy_usd: mini_drill_unit_cost,
      total_buy_usd: mini_drills_cost_usd,
      usage_note: 'Cracks locked safe(s) inside — Trade Laptop Tier II',
    });
  }

  if (key_entry.usb_charges !== null) {
    const charge_word = key_entry.usb_charges === 1 ? 'charge' : 'charges';
    tools_to_bring.push({
      slug: 'usb-hacking-tool-1',
      name: 'USB Hacking Tool',
      icon: 'usb_1_cumulative',
      quantity: key_entry.usb_charges,
      role: 'optional_tool',
      unit_buy_usd: 50000,
      total_buy_usd: null,
      usage_note: `Alternative keyless bypass (USB+${key_entry.usb_charges} ${charge_word}) — Trade Laptop Tier II`,
    });
  }

  if (matched_heist && key_entry.filter_category !== 'safe') {
    for (const tool_entry of matched_heist.gear) {
      if (
        tool_entry.role !== 'tool' ||
        tool_entry.slug === 'mini-drill' ||
        tool_entry.slug === 'drill'
      ) {
        continue;
      }
      let usage_note = tool_entry.why;
      if (tool_entry.barter && tool_entry.barter.parts.length > 0) {
        const barter_summary = tool_entry.barter.parts
          .map((part) => `${part.qty}× ${part.name}`)
          .join(' + ');
        const cash_part =
          tool_entry.barter.cash > 0 ? ` + $${tool_entry.barter.cash.toLocaleString()}` : '';
        usage_note = `${tool_entry.why} (barter: ${barter_summary}${cash_part})`;
      }
      tools_to_bring.push({
        slug: tool_entry.slug,
        name: tool_entry.name,
        icon: tool_entry.icon,
        quantity: 1,
        role: 'building_tool',
        unit_buy_usd: tool_entry.buy ?? null,
        total_buy_usd: tool_entry.buy ?? null,
        usage_note,
      });
    }
  }

  const barter_items: KeyRequirementItem[] = [];
  let barter_cash_usd = 0;
  const obtainment = build_key_obtainment_guide(key_entry, matched_heist, snapshot);
  let how_to_obtain = obtainment.summary;

  if (matched_gear_entry?.barter && matched_gear_entry.barter.parts.length > 0) {
    barter_cash_usd = matched_gear_entry.barter.cash ?? 0;
    how_to_obtain = "Guaranteed barter behind Lenny's Motel Suspicious Door";
    for (const part of matched_gear_entry.barter.parts) {
      const part_catalog_item = catalog_items.find((item) => item.slug === part.slug);
      const part_unit_buy = part_catalog_item?.buy ?? null;
      barter_items.push({
        slug: part.slug,
        name: part.name,
        icon: part.icon,
        quantity: part.qty,
        role: 'barter_ingredient',
        unit_buy_usd: part_unit_buy,
        total_buy_usd: part_unit_buy !== null ? part_unit_buy * part.qty : null,
        usage_note: `Barter ingredient (${part.qty}× required)`,
      });
    }
  } else if (key_entry.key_slot_id === 'KEY-DEPOSIT-BOX-FILLING') {
    how_to_obtain = 'Trade Laptop Tier III ($100,000 buy · $100,000 Shipment unlock)';
  } else if (key_entry.key_slot_id === 'KEY-DEPOSIT-BOX-SET') {
    how_to_obtain = 'Fill a Deposit Box Keys set (60 pts hacking Bank deposit boxes)';
  }

  let how_to_use = `Use at ${key_entry.room_label} in ${key_entry.building_name}.`;
  if (key_entry.key_slot_id === 'KEY-BANK-GOLD-VAULT') {
    how_to_use = 'Unlock the Bank Gold Vault door, then place a Drill on the vault spots. Triggers a citywide alert.';
  } else if (key_entry.key_slot_id === 'KEY-POLICE-ARMORY') {
    how_to_use = 'Unlock the Police Station Armory door directly — no drill required for the room.';
  } else if (key_entry.key_slot_id === 'ITM-BANK-DRILL') {
    how_to_use = 'Bring after unlocking the Gold Vault with the ID Card; place on vault spots (loud, citywide alert).';
  } else if (key_entry.key_slot_id === 'KEY-DEPOSIT-BOX-FILLING') {
    how_to_use = 'Bring into Looty Bay Bank and hack deposit boxes until charged to 60 points to turn into a full set.';
  } else if (key_entry.key_slot_id === 'KEY-DEPOSIT-BOX-SET') {
    how_to_use = "Trade behind Lenny's Motel bar for the Bank Gold Vault ID Card.";
  } else if (key_entry.filter_category === 'safe') {
    how_to_use = `Open the locked safe in ${key_entry.building_name} directly — no Mini Drill needed.`;
  } else if (mini_drills_needed > 0) {
    const drill_word = mini_drills_needed === 1 ? 'Mini Drill' : 'Mini Drills';
    how_to_use = `Unlock ${key_entry.room_label} with the key, then crack the safe(s) inside using ${mini_drills_needed} ${drill_word}.`;
  }

  return {
    how_to_obtain,
    how_to_use,
    mini_drills_needed,
    mini_drills_cost_usd,
    usb_charges_needed: key_entry.usb_charges,
    requires_bank_drill,
    security_cameras: matched_heist?.security.cameras ?? 0,
    security_alarms: matched_heist?.security.alarms ?? 0,
    barter_cash_usd,
    barter_items,
    tools_to_bring,
    obtainment,
  };
}

export function get_keys_vault_catalog(
  snapshot: NormalizedDatabaseSnapshot,
  filters?: {
    query_text?: string;
    filter_category?: string;
    area_name?: string;
    sort_by?: 'rarity' | 'net_haul';
  }
) {
  const all_keys = snapshot.keys_vault;
  const counts = {
    all: all_keys.length,
    room: all_keys.filter((key) => key.filter_category === 'room').length,
    safe: all_keys.filter((key) => key.filter_category === 'safe').length,
    keycard: all_keys.filter((key) => key.filter_category === 'keycard').length,
    id_card: all_keys.filter((key) => key.filter_category === 'id_card').length,
    bank: all_keys.filter((key) => key.filter_category === 'bank').length,
  };
  const areas = Array.from(new Set(all_keys.map((key) => key.area_name))).sort();
  const normalized_query = (filters?.query_text ?? '').trim().toLowerCase();
  const category_filter = (filters?.filter_category ?? 'all').trim();
  const area_filter = (filters?.area_name ?? 'ALL').trim();

  const filtered = all_keys.filter((key) => {
    if (category_filter && category_filter !== 'all' && key.filter_category !== category_filter) {
      return false;
    }
    if (area_filter && area_filter !== 'ALL' && key.area_name !== area_filter) {
      return false;
    }
    if (!normalized_query) {
      return true;
    }
    const haystack = [
      key.key_slot_id,
      key.metaforge_slug,
      key.building_name,
      key.room_label,
      key.area_name,
      key.type_badge,
      key.rarity,
      key.in_game_description,
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(normalized_query);
  });

  if (filters?.sort_by === 'net_haul') {
    filtered.sort((left, right) => {
      const right_val = right.net_haul_max_usd ?? -1;
      const left_val = left.net_haul_max_usd ?? -1;
      return right_val - left_val;
    });
  }

  const enriched_keys: EnrichedKeyVaultEntry[] = filtered.map((key_entry) => ({
    ...key_entry,
    requirements: build_key_requirements_summary(key_entry, snapshot),
  }));

  return {
    counts,
    areas,
    mini_drill_unit_cost_usd: 18000,
    keys: enriched_keys,
  };
}

export type MetaforgeCatalogSortOption =
  | 'name'
  | 'rarity'
  | 'sell_desc'
  | 'buy_desc'
  | 'per_slot_desc';

export interface MetaforgeCatalogFilters {
  query_text?: string;
  category?: string;
  sub_type?: string;
  rarity?: number | 'unrated' | null;
  tier?: number | null;
  only_shipments?: boolean;
  sort_by?: MetaforgeCatalogSortOption;
  page?: number;
  page_size?: number;
}

export function search_metaforge_item_catalog(
  snapshot: NormalizedDatabaseSnapshot,
  filters?: MetaforgeCatalogFilters
) {
  const all_items = snapshot.metaforge_catalog.items;
  const category_counts: Record<string, number> = {};
  const sub_types_map = new Map<string, Map<string, number>>();
  let shipments_unlockable_count = 0;

  for (const catalog_item of all_items) {
    category_counts[catalog_item.category] = (category_counts[catalog_item.category] ?? 0) + 1;
    if (catalog_item.shipment !== null) {
      shipments_unlockable_count += 1;
    }
    if (catalog_item.type) {
      if (!sub_types_map.has(catalog_item.category)) {
        sub_types_map.set(catalog_item.category, new Map<string, number>());
      }
      const type_counts = sub_types_map.get(catalog_item.category)!;
      type_counts.set(catalog_item.type, (type_counts.get(catalog_item.type) ?? 0) + 1);
    }
  }

  const sub_types_by_category: Record<string, Array<{ type_name: string; count: number }>> = {};
  for (const [category_slug, type_counts] of sub_types_map.entries()) {
    sub_types_by_category[category_slug] = Array.from(type_counts.entries())
      .map(([type_name, count]) => ({ type_name, count }))
      .sort((left, right) => left.type_name.localeCompare(right.type_name));
  }

  const normalized_query = (filters?.query_text ?? '').trim().toLowerCase();
  const category_filter = (filters?.category ?? 'ALL').trim();
  const sub_type_filter = (filters?.sub_type ?? 'ALL').trim();
  const rarity_filter = filters?.rarity ?? null;
  const tier_filter = filters?.tier ?? null;
  const only_shipments = Boolean(filters?.only_shipments);

  const matching_items = all_items.filter((item) => {
    if (category_filter && category_filter !== 'ALL' && item.category !== category_filter) {
      return false;
    }
    if (sub_type_filter && sub_type_filter !== 'ALL' && item.type !== sub_type_filter) {
      return false;
    }
    if (rarity_filter === 'unrated') {
      if (item.rarity !== null) return false;
    } else if (rarity_filter !== null && item.rarity !== rarity_filter) {
      return false;
    }
    if (tier_filter !== null && item.tier !== tier_filter) {
      return false;
    }
    if (only_shipments && item.shipment === null) {
      return false;
    }
    if (!normalized_query) {
      return true;
    }
    const haystack = [
      item.name,
      item.slug,
      item.type ?? '',
      item.category,
      item.rarity_label,
      item.note ?? '',
      item.text ?? '',
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(normalized_query);
  });

  const sort_by = filters?.sort_by ?? 'rarity';
  matching_items.sort((left, right) => {
    if (sort_by === 'name') {
      return left.name.localeCompare(right.name);
    }
    if (sort_by === 'sell_desc') {
      return (right.sell ?? -1) - (left.sell ?? -1) || left.name.localeCompare(right.name);
    }
    if (sort_by === 'buy_desc') {
      return (right.buy ?? -1) - (left.buy ?? -1) || left.name.localeCompare(right.name);
    }
    if (sort_by === 'per_slot_desc') {
      return (
        (right.sell_per_slot_usd ?? -1) - (left.sell_per_slot_usd ?? -1) ||
        left.name.localeCompare(right.name)
      );
    }
    return (right.rarity ?? -1) - (left.rarity ?? -1) || left.name.localeCompare(right.name);
  });

  const raw_page_size = filters?.page_size ?? 40;
  const page_size = Math.min(Math.max(1, raw_page_size), 500);
  const total_pages = Math.max(1, Math.ceil(matching_items.length / page_size));
  const page = Math.min(Math.max(1, filters?.page ?? 1), total_pages);
  const start_index = (page - 1) * page_size;
  const paged_items = matching_items.slice(start_index, start_index + page_size);

  return {
    source_website: snapshot.metaforge_catalog.source_website,
    source_url: snapshot.metaforge_catalog.source_url,
    attribution_required: snapshot.metaforge_catalog.attribution_required,
    categories: snapshot.metaforge_catalog.categories,
    category_counts,
    sub_types_by_category,
    shipments_unlockable_count,
    total_catalog_count: all_items.length,
    filtered_count: matching_items.length,
    count: paged_items.length,
    page,
    total_pages,
    page_size,
    items: paged_items,
  };
}

function interpolate_weapon_damage_at_distance(
  weapon: MetaforgeWeaponRecord,
  distance_meters: number
): number {
  const base_pellet_damage = weapon.damage;
  if (distance_meters <= weapon.fullRange || !weapon.intervals || weapon.intervals.length === 0) {
    return base_pellet_damage;
  }

  let cumulative_distance = weapon.fullRange;
  let current_damage = base_pellet_damage;
  for (const [span_meters, end_damage] of weapon.intervals) {
    const next_distance = cumulative_distance + span_meters;
    if (distance_meters <= next_distance) {
      const progress = span_meters > 0 ? (distance_meters - cumulative_distance) / span_meters : 1;
      return current_damage + (end_damage - current_damage) * progress;
    }
    cumulative_distance = next_distance;
    current_damage = end_damage;
  }
  return current_damage;
}

export function calculate_weapon_knockdown_table(
  weapon: MetaforgeWeaponRecord,
  armor_list: MetaforgeArmorRecord[],
  distance_meters: number
) {
  const pellet_count = weapon.pellets > 0 ? weapon.pellets : 1;
  const per_pellet_damage = interpolate_weapon_damage_at_distance(weapon, distance_meters);
  const per_hit_damage = Math.max(0.1, per_pellet_damage * pellet_count);
  const headshot_damage = per_hit_damage * weapon.head;
  const shots_per_second = weapon.cooldownMs > 0 ? 1000 / weapon.cooldownMs : 1;
  const damage_per_second = per_hit_damage * shots_per_second;

  const targets: Array<{ name: string; effective_hp: number }> = [
    { name: 'No armor', effective_hp: 100 },
    ...armor_list.map((armor_entry) => ({
      name: armor_entry.name,
      effective_hp: (100 + armor_entry.capacity) / Math.max(0.1, 1 - armor_entry.resist),
    })),
  ];

  const rows = targets.map((target) => {
    const body_shots = Math.max(1, Math.ceil(target.effective_hp / per_hit_damage));
    const head_shots = Math.max(1, Math.ceil(target.effective_hp / headshot_damage));
    const body_ttk_seconds = Number((((body_shots - 1) * weapon.cooldownMs) / 1000).toFixed(2));
    const head_ttk_seconds = Number((((head_shots - 1) * weapon.cooldownMs) / 1000).toFixed(2));
    return {
      target_name: target.name,
      effective_hp: Math.round(target.effective_hp),
      body_shots,
      body_ttk_seconds,
      head_shots,
      head_ttk_seconds,
    };
  });

  return {
    distance_meters,
    per_hit_damage: Number(per_hit_damage.toFixed(1)),
    headshot_damage: Number(headshot_damage.toFixed(1)),
    damage_per_second: Math.round(damage_per_second),
    rows,
  };
}

function collect_shipment_prerequisite_chain(
  target_node: MetaforgeShipmentNode,
  node_by_id: Map<string, MetaforgeShipmentNode>
): MetaforgeShipmentNode[] {
  const ordered_chain: MetaforgeShipmentNode[] = [];
  const visited_ids = new Set<string>();

  const visit_node = (current_node: MetaforgeShipmentNode) => {
    if (visited_ids.has(current_node.id)) return;
    visited_ids.add(current_node.id);
    for (const prereq_id of current_node.requires) {
      const prereq_node = node_by_id.get(prereq_id);
      if (prereq_node) {
        visit_node(prereq_node);
      }
    }
    ordered_chain.push(current_node);
  };

  visit_node(target_node);
  return ordered_chain;
}

export function get_metaforge_item_detail(snapshot: NormalizedDatabaseSnapshot, slug: string) {
  const item = snapshot.metaforge_catalog.items.find((candidate) => candidate.slug === slug);
  if (!item) {
    return null;
  }

  const reference = snapshot.metaforge_reference;
  const weapon = reference.weapons.find((candidate) => candidate.slug === slug) ?? null;
  const family_variants = weapon
    ? reference.weapons
        .filter((candidate) => candidate.family === weapon.family)
        .sort((left, right) => left.tier - right.tier)
    : [];
  const same_type_weapons = weapon
    ? reference.weapons
        .filter((candidate) => candidate.type === weapon.type)
        .map((candidate) => {
          const dps =
            candidate.cooldownMs > 0
              ? Math.round(candidate.damage * Math.max(1, candidate.pellets) * (1000 / candidate.cooldownMs))
              : 0;
          const body_shots_no_armor = Math.max(
            1,
            Math.ceil(100 / Math.max(0.1, candidate.damage * Math.max(1, candidate.pellets)))
          );
          const ttk_seconds = Number((((body_shots_no_armor - 1) * candidate.cooldownMs) / 1000).toFixed(2));
          return {
            slug: candidate.slug,
            name: candidate.name,
            tier: candidate.tier,
            rarity: candidate.rarity,
            damage: candidate.damage,
            dps,
            ttk_seconds,
          };
        })
        .sort((left, right) => right.dps - left.dps)
    : [];

  const node_by_id = new Map(reference.shipments.nodes.map((node) => [node.id, node]));
  const shipment_node = reference.shipments.nodes.find((node) => node.slug === slug) ?? null;
  const prerequisite_chain = shipment_node
    ? collect_shipment_prerequisite_chain(shipment_node, node_by_id)
    : [];
  const total_unlock_cost_usd = prerequisite_chain.reduce(
    (running_total, node) => running_total + (node.cost ?? 0),
    0
  );
  const max_required_years = prerequisite_chain.reduce(
    (max_years, node) => Math.max(max_years, node.years ?? 0),
    0
  );
  const downstream_unlocks = shipment_node
    ? shipment_node.unlocks
        .map((unlock_id) => node_by_id.get(unlock_id))
        .filter((node): node is MetaforgeShipmentNode => Boolean(node))
    : [];

  const related_heists: Array<{
    slug: string;
    name: string;
    type: string;
    relation: string;
  }> = [];

  for (const heist of reference.heists as MetaforgeHeistRecord[]) {
    if (heist.gear.some((gear_entry) => gear_entry.slug === slug)) {
      related_heists.push({ slug: heist.slug, name: heist.name, type: heist.type, relation: 'Required gear / key' });
      continue;
    }
    if (heist.guaranteed?.items.some((entry) => entry.item.slug === slug)) {
      related_heists.push({ slug: heist.slug, name: heist.name, type: heist.type, relation: 'Guaranteed loot' });
      continue;
    }
    if (heist.possible.some((entry) => entry.slug === slug)) {
      related_heists.push({ slug: heist.slug, name: heist.name, type: heist.type, relation: 'Possible loot' });
    }
  }

  const matching_vault_key = snapshot.keys_vault.find((entry) => entry.metaforge_slug === slug) ?? null;
  const key_obtainment = matching_vault_key
    ? build_key_requirements_summary(matching_vault_key, snapshot).obtainment
    : null;

  return {
    item,
    weapon,
    armor_list: reference.armor,
    family_variants,
    same_type_weapons,
    shipment_node,
    prerequisite_chain,
    total_unlock_cost_usd,
    max_required_years,
    downstream_unlocks,
    related_heists,
    key_obtainment,
    linked_entity_id: item.linked_entity_id,
    source_reference_url: `https://metaforge.app/rob-run/database/${item.slug}`,
  };
}

export function get_metaforge_reference_bundle(snapshot: NormalizedDatabaseSnapshot) {
  return snapshot.metaforge_reference;
}

export interface ShipmentPlanTotals {
  ordered_nodes: MetaforgeShipmentNode[];
  shipment_count: number;
  research_cash_usd: number;
  max_settlement_level: number | null;
  max_jail_years: number;
  endpoint_buy_cash_usd: number;
  grand_total_usd: number;
  all_tree_research_usd: number;
}

function sort_shipment_nodes_topologically(
  target_id_set: Set<string>,
  node_by_id: Map<string, MetaforgeShipmentNode>
): MetaforgeShipmentNode[] {
  const ordered: MetaforgeShipmentNode[] = [];
  const visited = new Set<string>();

  const visit = (node_id: string) => {
    if (visited.has(node_id) || !target_id_set.has(node_id)) return;
    visited.add(node_id);
    const node = node_by_id.get(node_id);
    if (!node) return;
    for (const req_id of node.requires) {
      visit(req_id);
    }
    ordered.push(node);
  };

  for (const node_id of target_id_set) {
    visit(node_id);
  }
  return ordered;
}

export function toggle_shipment_plan_node(
  current_plan_ids: string[],
  target_node_id: string,
  all_nodes: MetaforgeShipmentNode[]
): string[] {
  const node_by_id = new Map(all_nodes.map((node) => [node.id, node]));
  if (!node_by_id.has(target_node_id)) {
    return current_plan_ids;
  }

  const next_plan_set = new Set(current_plan_ids.filter((id) => node_by_id.has(id)));

  if (next_plan_set.has(target_node_id)) {
    const removal_queue: string[] = [target_node_id];
    const children_by_id = new Map<string, string[]>();
    for (const node of all_nodes) {
      for (const req_id of node.requires) {
        const list = children_by_id.get(req_id) ?? [];
        list.push(node.id);
        children_by_id.set(req_id, list);
      }
    }
    while (removal_queue.length > 0) {
      const current_id = removal_queue.shift() as string;
      if (!next_plan_set.delete(current_id)) continue;
      const direct_children = children_by_id.get(current_id) ?? [];
      for (const child_id of direct_children) {
        if (next_plan_set.has(child_id)) {
          removal_queue.push(child_id);
        }
      }
      const current_node = node_by_id.get(current_id);
      if (current_node) {
        for (const unlock_id of current_node.unlocks) {
          if (next_plan_set.has(unlock_id)) {
            removal_queue.push(unlock_id);
          }
        }
      }
    }
  } else {
    const add_ancestors = (node_id: string) => {
      if (next_plan_set.has(node_id)) return;
      const node = node_by_id.get(node_id);
      if (!node) return;
      for (const req_id of node.requires) {
        add_ancestors(req_id);
      }
      next_plan_set.add(node_id);
    };
    add_ancestors(target_node_id);
  }

  return sort_shipment_nodes_topologically(next_plan_set, node_by_id).map((node) => node.id);
}

export function calculate_shipment_plan_totals(
  plan_ids: string[],
  all_nodes: MetaforgeShipmentNode[]
): ShipmentPlanTotals {
  const node_by_id = new Map(all_nodes.map((node) => [node.id, node]));
  const plan_id_set = new Set(plan_ids.filter((id) => node_by_id.has(id)));
  const ordered_nodes = sort_shipment_nodes_topologically(plan_id_set, node_by_id);

  let all_tree_research_usd = 0;
  for (const node of all_nodes) {
    all_tree_research_usd += node.cost ?? 0;
  }

  let research_cash_usd = 0;
  let max_settlement_level = 0;
  let max_jail_years = 0;

  const has_unlocked_dependent = new Set<string>();
  for (const node of ordered_nodes) {
    research_cash_usd += node.cost ?? 0;
    if (node.tier !== null && node.tier > max_settlement_level) {
      max_settlement_level = node.tier;
    }
    if (node.years > max_jail_years) {
      max_jail_years = node.years;
    }
    for (const req_id of node.requires) {
      if (plan_id_set.has(req_id)) {
        has_unlocked_dependent.add(req_id);
      }
    }
  }

  let endpoint_buy_cash_usd = 0;
  for (const node of ordered_nodes) {
    if (!has_unlocked_dependent.has(node.id)) {
      endpoint_buy_cash_usd += node.buy ?? 0;
    }
  }

  return {
    ordered_nodes,
    shipment_count: ordered_nodes.length,
    research_cash_usd,
    max_settlement_level: max_settlement_level > 0 ? max_settlement_level : null,
    max_jail_years,
    endpoint_buy_cash_usd,
    grand_total_usd: research_cash_usd + endpoint_buy_cash_usd,
    all_tree_research_usd,
  };
}
