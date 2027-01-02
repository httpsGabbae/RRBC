import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { DatabaseSync } from 'node:sqlite';
import {
  calculate_shipment_plan_totals,
  calculate_weapon_knockdown_table,
  get_database_overview_metrics,
  get_entity_dossier_by_id,
  get_keys_vault_catalog,
  get_location_and_spawn_intelligence,
  get_metaforge_item_detail,
  get_metaforge_reference_bundle,
  search_all_entities,
  search_metaforge_item_catalog,
  toggle_shipment_plan_node,
} from '../backend/src/knowledge_database_service.ts';
import { validate_community_submission_payload } from '../backend/src/community_submission_validator.ts';
import {
  SERVER_LIFESPAN_MS,
  SERVER_MAX_SPAWN_INTERVAL_MS,
  calculate_server_lifespan_progress,
  calculate_server_remaining_ms,
  calculate_server_wipe_timestamp,
  estimate_next_new_server_window,
  format_countdown_until_timestamp,
  format_duration_compact,
  format_elapsed_server_age,
  format_server_remaining_time,
  map_occupancy_code_to_label,
  sanitize_server_tracker_query_params,
} from '../backend/src/server_tracker_query_utils.ts';
import type { NormalizedDatabaseSnapshot } from '../backend/src/knowledge_database_types.ts';

const WORKSPACE_ROOT = process.cwd();
const SQLITE_PATH = path.join(WORKSPACE_ROOT, 'database', 'exports', 'rob_run_knowledge_prototype.sqlite');
const JSON_PATH = path.join(WORKSPACE_ROOT, 'database', 'exports', 'normalized_knowledge_database.json');
const snapshot = JSON.parse(fs.readFileSync(JSON_PATH, 'utf8')) as NormalizedDatabaseSnapshot;

test('SQLite database enforces foreign keys with zero violations across 22 tables', () => {
  const database = new DatabaseSync(SQLITE_PATH, { open: true, readOnly: true });
  database.exec('PRAGMA foreign_keys = ON;');
  const violations = database.prepare('PRAGMA foreign_key_check;').all();
  assert.equal(violations.length, 0);
  const table_rows = database
    .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'")
    .all() as Array<{ name: string }>;
  assert.equal(table_rows.length, 22);
  database.close();
});

test('Overview metrics reflect active Build 27754565 and preserve conflicts', () => {
  const metrics = get_database_overview_metrics(snapshot);
  assert.equal(metrics.active_build_id, '27754565');
  assert.equal(metrics.total_tables, 22);
  assert.ok(metrics.total_entities >= 110);
  assert.ok(metrics.total_conflicts >= 4);
});

test('Lenny vs Larry and Palmside vs Parkside conflicts are preserved side-by-side', () => {
  const lenny_dossier = get_entity_dossier_by_id(snapshot, 'NPC-LENNY');
  assert.ok(lenny_dossier);
  assert.equal(lenny_dossier.entity.has_conflict, 1);
  assert.ok(lenny_dossier.observations.some((obs) => obs.observation_text.includes('Larry')));
  assert.ok(lenny_dossier.observations.some((obs) => obs.observation_text.includes("Lenny's context menu")));

  const palmside_dossier = get_entity_dossier_by_id(snapshot, 'LOC-LB-PALMSIDE');
  assert.ok(palmside_dossier);
  assert.equal(palmside_dossier.entity.has_conflict, 1);
  assert.ok(palmside_dossier.observations.some((obs) => obs.observation_text.includes('Parkside')));
});

test('Key-to-Lock-to-Building relational graph resolves correctly', () => {
  const bank_key_dossier = get_entity_dossier_by_id(snapshot, 'KEY-BANK-GOLD-VAULT');
  assert.ok(bank_key_dossier);
  assert.ok(
    bank_key_dossier.outgoing_relationships.some(
      (edge) => edge.edge_type === 'UNLOCKS' && edge.target_entity_id === 'LOCK-BANK-GOLD-VAULT'
    )
  );
  const intel = get_location_and_spawn_intelligence(snapshot, 'ALL', 'ALL');
  assert.equal(intel.desert_districts.length, 10);
  assert.ok(intel.key_lock_matrix.some((row) => row.key_id === 'KEY-YACHT' && row.direct_sell_value_usd === 2000000));
});

test('All schematic maps carry explicit non-Unity-coordinate guardrails', () => {
  assert.equal(snapshot.schematic_maps.length, 3);
  for (const map_def of snapshot.schematic_maps) {
    assert.equal(map_def.is_extracted_game_coordinate, 0);
    assert.equal(map_def.coordinate_system, 'SCHEMATIC_TOPOLOGY_V1');
  }
});

test('Search filters work across category, confidence, and conflict flags', () => {
  const weapons = search_all_entities(snapshot, { category_code: 'CAT-ITEMS', query_text: 'scalar' });
  assert.ok(weapons.some((row) => row.entity_id === 'WPN-APSCALAR'));
  const conflicts = search_all_entities(snapshot, { only_conflicts: true });
  assert.ok(conflicts.length >= 4);
});

test('Community submission validator blocks PII (email, SteamID64, IP) and accepts clean proposals', () => {
  const categories = snapshot.tables.entity_categories.map((row) => row.category_code);
  const pii_result = validate_community_submission_payload(
    {
      entity_id: 'BLD-LB-BANK',
      category_code: 'CAT-LOOTYBAY',
      game_build_id: '27754565',
      confidence_tier: 'COMMUNITY-REPORTED',
      spawn_classification: 'CONFIRMED_OCCUPIED',
      observation_text: 'Contact me at test@example.com or 76561198987624749 from 192.168.1.1.',
    },
    categories
  );
  assert.equal(pii_result.is_valid, false);
  assert.ok(pii_result.validation_errors.length >= 3);

  const clean_result = validate_community_submission_payload(
    {
      entity_id: 'BLD-LB-BANK',
      category_code: 'CAT-LOOTYBAY',
      game_build_id: '27754565',
      confidence_tier: 'COMMUNITY-REPORTED',
      spawn_classification: 'CONFIRMED_OCCUPIED',
      observation_text: 'Observed Gold Vault door locked requiring Bank Drill on Build 27754565.',
      source_reference_url: 'https://steamcommunity.com/app/4262460/guides/',
    },
    categories
  );
  assert.equal(clean_result.is_valid, true);
  assert.ok(clean_result.github_pr_markdown?.includes('Anonymous Observation Proposal'));
});

test('36-key vault matches exact reference counts, Mini Drill math, and honest null on room-key-10', () => {
  const vault = get_keys_vault_catalog(snapshot);
  assert.equal(vault.counts.all, 36);
  assert.equal(vault.counts.room, 13);
  assert.equal(vault.counts.safe, 14);
  assert.equal(vault.counts.keycard, 4);
  assert.equal(vault.counts.id_card, 2);
  assert.equal(vault.counts.bank, 3);

  const by_rarity = new Map<string, number>();
  for (const key of vault.keys) {
    by_rarity.set(key.rarity, (by_rarity.get(key.rarity) ?? 0) + 1);
    if (key.haul_min_usd !== null && key.mini_drills_required > 0) {
      assert.equal(
        key.net_haul_min_usd,
        key.haul_min_usd - key.mini_drills_required * 18000
      );
    }
  }
  assert.equal(by_rarity.get('EXOTIC'), 2);
  assert.equal(by_rarity.get('LEGENDARY'), 9);
  assert.equal(by_rarity.get('EPIC'), 11);
  assert.equal(by_rarity.get('UNCOMMON'), 14);

  const skipped_slot = vault.keys.find((key) => key.metaforge_slug === 'room-key-10');
  assert.ok(skipped_slot);
  assert.equal(skipped_slot.haul_status, 'unverified');
  assert.equal(skipped_slot.haul_min_usd, null);
  assert.equal(skipped_slot.haul_max_usd, null);
  assert.equal(skipped_slot.requirements.mini_drills_needed, 1);
  assert.equal(skipped_slot.requirements.mini_drills_cost_usd, 18000);

  const bank_vault_key = vault.keys.find((key) => key.key_slot_id === 'KEY-BANK-GOLD-VAULT');
  assert.ok(bank_vault_key);
  assert.equal(bank_vault_key.requirements.requires_bank_drill, true);
  assert.ok(
    bank_vault_key.requirements.barter_items.some(
      (part) => part.slug === 'deposit-box-keys-1-full' && part.quantity === 1
    )
  );

  const police_armory_key = vault.keys.find((key) => key.key_slot_id === 'KEY-POLICE-ARMORY');
  assert.ok(police_armory_key);
  assert.equal(police_armory_key.requirements.mini_drills_needed, 0);
  assert.ok(
    police_armory_key.requirements.barter_items.some(
      (part) => part.slug === 'evidence' && part.quantity === 20
    )
  );

  const art_gallery_key = vault.keys.find((key) => key.key_slot_id === 'KEY-ART-GALLERY');
  assert.ok(art_gallery_key);
  assert.equal(art_gallery_key.requirements.mini_drills_needed, 2);
  assert.equal(art_gallery_key.requirements.mini_drills_cost_usd, 36000);
  assert.equal(art_gallery_key.requirements.usb_charges_needed, 2);
  assert.equal(art_gallery_key.requirements.security_cameras, 3);
  assert.ok(
    art_gallery_key.requirements.tools_to_bring.some((tool) => tool.slug === 'glass-cutter')
  );

  const seasons_safe_key = vault.keys.find((key) => key.key_slot_id === 'KEY-SAFE-SEASONS-HOTEL');
  assert.ok(seasons_safe_key);
  assert.equal(seasons_safe_key.requirements.mini_drills_needed, 0);
  assert.equal(seasons_safe_key.requirements.security_cameras, 1);

  const catalog = search_metaforge_item_catalog(snapshot);
  assert.equal(catalog.total_catalog_count, 495);
});

test('Full 495-item MetaForge catalog, 5-tier rarities, $/slot math, pagination, and reference bundle are accurate', () => {
  const full_page_1 = search_metaforge_item_catalog(snapshot, { page: 1, page_size: 40 });
  assert.equal(full_page_1.total_catalog_count, 495);
  assert.equal(full_page_1.count, 40);
  assert.equal(full_page_1.total_pages, 13);

  const expected_category_counts: Record<string, number> = {
    weapons: 46,
    'ammo-grenades': 9,
    'armor-bags': 14,
    medicine: 5,
    'keys-tools': 58,
    drugs: 13,
    valuables: 242,
    vehicles: 8,
    'car-upgrades': 17,
    base: 83,
  };
  for (const [category_slug, expected_count] of Object.entries(expected_category_counts)) {
    assert.equal(full_page_1.category_counts[category_slug], expected_count, `Mismatch for ${category_slug}`);
  }

  const allowed_rarities = new Set(['Common', 'Uncommon', 'Epic', 'Legendary', 'Exotic', 'Unrated']);
  for (const catalog_item of snapshot.metaforge_catalog.items) {
    assert.ok(allowed_rarities.has(catalog_item.rarity_label), `Unexpected rarity: ${catalog_item.rarity_label}`);
    assert.notEqual(catalog_item.rarity_label, 'Rare');
  }

  const rc556_detail = get_metaforge_item_detail(snapshot, 'rc-5-56-mk1');
  assert.ok(rc556_detail);
  assert.equal(rc556_detail.item.grid_slots, 8);
  assert.equal(rc556_detail.item.sell_per_slot_usd, 1600);
  assert.ok(rc556_detail.weapon);
  assert.ok(rc556_detail.prerequisite_chain.some((node) => node.slug === 'kl-545-mk1'));
  assert.ok(rc556_detail.prerequisite_chain.some((node) => node.slug === 'rc-5-56-mk1'));

  const knockdown = calculate_weapon_knockdown_table(
    rc556_detail.weapon,
    rc556_detail.armor_list,
    55
  );
  assert.equal(knockdown.per_hit_damage, 16);
  assert.equal(knockdown.rows.length, 6);

  const reference = get_metaforge_reference_bundle(snapshot);
  assert.equal(reference.weapons.length, 46);
  assert.equal(reference.armor.length, 5);
  assert.equal(reference.heists.length, 28);
  assert.equal(reference.shipments.nodes.length, 173);
  assert.equal(reference.realm.districts.length, 10);
  assert.equal(reference.realm.buildings.length, 27);
  assert.equal(reference.realm.conquest.length, 22);
});

test('Server tracker query sanitization, occupancy labels, and age/countdown formatters behave strictly', () => {
  const safe_params = sanitize_server_tracker_query_params({
    region: 'INVALID',
    type: 'hacked',
    sort: 'drop_table',
    desc: '999',
    page: '-5',
    q: '  Grand Heights  ',
  });
  assert.equal(safe_params.region, 'eu');
  assert.equal(safe_params.type, 'first-timers');
  assert.equal(safe_params.sort, 'game');
  assert.equal(safe_params.desc, '1');
  assert.equal(safe_params.page, 1);
  assert.equal(safe_params.q, 'Grand Heights');

  assert.equal(map_occupancy_code_to_label(0), 'Open');
  assert.equal(map_occupancy_code_to_label(1), 'Filling');
  assert.equal(map_occupancy_code_to_label(2), 'Full');
  assert.equal(map_occupancy_code_to_label(9), 'Unknown');

  const now_ms = 1_798_600_000_000;
  assert.equal(format_elapsed_server_age(now_ms - 3 * 86_400_000 - 5 * 3_600_000, now_ms), '3d 5h');
  assert.equal(format_elapsed_server_age(now_ms - 18 * 60_000, now_ms), '18m');
  assert.match(format_elapsed_server_age(now_ms - 10 * 86_400_000, now_ms), /^[A-Z][a-z]{2} \d{1,2}$/);
  assert.equal(format_countdown_until_timestamp(now_ms + 6 * 3_600_000 + 42 * 60_000, now_ms), '6h 42m');
  assert.equal(format_countdown_until_timestamp(now_ms - 1000, now_ms), 'Due soon');
});

test('All 36 keys resolve target heists and accurate obtainment guides (zero fabricated drops)', () => {
  const vault = get_keys_vault_catalog(snapshot);
  assert.equal(vault.keys.length, 36);
  const valid_heist_slugs = new Set(snapshot.metaforge_reference.heists.map((heist) => heist.slug));

  for (const key_entry of vault.keys) {
    const obtainment = key_entry.requirements.obtainment;
    assert.ok(
      obtainment.target_heist_slug && valid_heist_slugs.has(obtainment.target_heist_slug),
      `Key ${key_entry.key_slot_id} (${key_entry.metaforge_slug}) missing valid target heist slug`
    );
    assert.ok(
      obtainment.possible_locations.length >= 1,
      `Key ${key_entry.key_slot_id} should have at least 1 obtainment location`
    );
  }

  for (const gas_room_slug of ['room-key-5', 'room-key-6']) {
    const gas_key = vault.keys.find((entry) => entry.metaforge_slug === gas_room_slug);
    assert.ok(gas_key, `Missing ${gas_room_slug}`);
    assert.equal(gas_key.requirements.obtainment.method_kind, 'green_safe_and_containers');
    assert.equal(gas_key.requirements.obtainment.is_random_drop, true);
    assert.equal(gas_key.requirements.obtainment.target_heist_slug, 'gas-station');
    const green_safe_spots = gas_key.requirements.obtainment.possible_locations.filter(
      (loc) => loc.safe_key_slug !== null
    );
    assert.equal(green_safe_spots.length, 14);
  }

  const bank_id_card = vault.keys.find((entry) => entry.metaforge_slug === 'id-card-5');
  assert.ok(bank_id_card);
  assert.equal(bank_id_card.requirements.obtainment.method_kind, 'barter_lennys_motel');
  assert.equal(bank_id_card.requirements.obtainment.is_random_drop, false);

  const gas_key_detail = get_metaforge_item_detail(snapshot, 'room-key-6');
  assert.ok(gas_key_detail?.key_obtainment);
  assert.equal(gas_key_detail.key_obtainment.method_kind, 'green_safe_and_containers');
});

test('Shipments plan calculator matches exact MetaForge totals and cascade unlock/lock', () => {
  const nodes = snapshot.metaforge_reference.shipments.nodes;

  const empty_totals = calculate_shipment_plan_totals([], nodes);
  assert.equal(empty_totals.shipment_count, 0);
  assert.equal(empty_totals.all_tree_research_usd, 36_372_000);

  const after_rc556 = toggle_shipment_plan_node([], 'rc556_m1', nodes);
  assert.deepEqual(after_rc556, ['kl545_m1', 'rc556_m1']);
  const rc_totals = calculate_shipment_plan_totals(after_rc556, nodes);
  assert.equal(rc_totals.shipment_count, 2);
  assert.equal(rc_totals.research_cash_usd, 225_000);
  assert.equal(rc_totals.max_settlement_level, 2);
  assert.equal(rc_totals.max_jail_years, 0);
  assert.equal(rc_totals.endpoint_buy_cash_usd, 32_000);
  assert.equal(rc_totals.grand_total_usd, 257_000);

  const after_reaper = toggle_shipment_plan_node(after_rc556, 'srreaper_m1', nodes);
  assert.deepEqual(after_reaper, ['kl545_m1', 'rc556_m1', 'srreaper_m1']);
  const reaper_totals = calculate_shipment_plan_totals(after_reaper, nodes);
  assert.equal(reaper_totals.shipment_count, 3);
  assert.equal(reaper_totals.research_cash_usd, 625_000);
  assert.equal(reaper_totals.max_settlement_level, 3);
  assert.equal(reaper_totals.endpoint_buy_cash_usd, 120_000);
  assert.equal(reaper_totals.grand_total_usd, 745_000);

  const after_lock_rc556 = toggle_shipment_plan_node(after_reaper, 'rc556_m1', nodes);
  assert.deepEqual(after_lock_rc556, ['kl545_m1']);
  const remaining_totals = calculate_shipment_plan_totals(after_lock_rc556, nodes);
  assert.equal(remaining_totals.research_cash_usd, 25_000);
});

test('All Vercel API relative runtime imports use explicit .js extensions for Node ESM', () => {
  const api_directory = path.join(WORKSPACE_ROOT, 'api');
  const api_files = fs.readdirSync(api_directory).filter((file_name) => file_name.endsWith('.ts'));
  assert.ok(api_files.length >= 5);

  const relative_import_pattern = /^import\s+(?!type\s)[\s\S]*?from\s+['"](\.[^'"]+)['"]/gm;
  for (const api_file of api_files) {
    const file_content = fs.readFileSync(path.join(api_directory, api_file), 'utf8');
    let match_result = relative_import_pattern.exec(file_content);
    while (match_result !== null) {
      assert.ok(
        match_result[1].endsWith('.js'),
        `${api_file} has relative runtime import "${match_result[1]}" without .js extension`
      );
      match_result = relative_import_pattern.exec(file_content);
    }
    relative_import_pattern.lastIndex = 0;
  }
});

test('7-day server lifespan helpers compute wipe timestamps, progress, and countdowns accurately', () => {
  const start_ms = Date.UTC(2026, 11, 26, 9, 0, 0);
  const one_hour_ms = 60 * 60 * 1000;
  const one_day_ms = 24 * one_hour_ms;

  assert.equal(SERVER_LIFESPAN_MS, 7 * one_day_ms);
  assert.equal(calculate_server_wipe_timestamp(start_ms), start_ms + 7 * one_day_ms);

  assert.equal(calculate_server_remaining_ms(start_ms, start_ms), 7 * one_day_ms);
  assert.equal(calculate_server_lifespan_progress(start_ms, start_ms), 0);
  assert.equal(format_server_remaining_time(start_ms, start_ms), '7d 0h');

  const mid_cycle_now = start_ms + 3.5 * one_day_ms;
  assert.equal(calculate_server_lifespan_progress(start_ms, mid_cycle_now), 50);
  assert.equal(format_server_remaining_time(start_ms, mid_cycle_now), '3d 12h');

  const near_wipe_now = start_ms + 7 * one_day_ms - 90 * 60 * 1000;
  assert.equal(calculate_server_lifespan_progress(start_ms, near_wipe_now), 99);
  assert.equal(format_server_remaining_time(start_ms, near_wipe_now), '1h 30m');

  const expired_now = start_ms + 7 * one_day_ms + 5 * 60 * 1000;
  assert.equal(calculate_server_remaining_ms(start_ms, expired_now), 0);
  assert.equal(calculate_server_lifespan_progress(start_ms, expired_now), 100);
  assert.equal(format_server_remaining_time(start_ms, expired_now), 'Wiping soon');
});

test('Next new server estimator calculates 4h cap, scheduled drop priority, and clamped median pace', () => {
  const one_minute_ms = 60_000;
  const one_hour_ms = 60 * one_minute_ms;
  const now_ms = Date.UTC(2027, 0, 2, 10, 0, 0);

  // Recent spawns spaced 30m, 40m, 50m -> median 40m; newest at 09:30 -> 4h cap at 13:30
  const recent_spawns = [
    now_ms - 30 * one_minute_ms,
    now_ms - 60 * one_minute_ms,
    now_ms - 100 * one_minute_ms,
    now_ms - 150 * one_minute_ms,
  ];
  const late_scheduled = now_ms + 7 * one_hour_ms;
  const cap_estimate = estimate_next_new_server_window(recent_spawns, late_scheduled, now_ms);
  assert.equal(SERVER_MAX_SPAWN_INTERVAL_MS, 4 * one_hour_ms);
  assert.equal(cap_estimate.latest_source, 'four_hour_cap');
  assert.equal(cap_estimate.latest_guaranteed_ts, now_ms - 30 * one_minute_ms + 4 * one_hour_ms);
  assert.equal(cap_estimate.sample_gap_count, 3);
  assert.equal(cap_estimate.median_gap_ms, 40 * one_minute_ms);
  assert.equal(format_duration_compact(cap_estimate.median_gap_ms), '40m');
  assert.equal(cap_estimate.typical_estimate_ts, now_ms + 10 * one_minute_ms);

  // Earlier daily scheduled drop wins over 4h cap and clamps typical estimate
  const early_scheduled = now_ms + 5 * one_minute_ms;
  const scheduled_estimate = estimate_next_new_server_window(
    recent_spawns,
    early_scheduled,
    now_ms
  );
  assert.equal(scheduled_estimate.latest_source, 'scheduled');
  assert.equal(scheduled_estimate.latest_guaranteed_ts, early_scheduled);
  assert.equal(scheduled_estimate.typical_estimate_ts, early_scheduled);

  // Empty spawns still fall back cleanly to scheduled drop
  const fallback_estimate = estimate_next_new_server_window([], early_scheduled, now_ms);
  assert.equal(fallback_estimate.newest_server_start_ts, null);
  assert.equal(fallback_estimate.latest_source, 'scheduled');
  assert.equal(fallback_estimate.median_gap_ms, null);
  assert.equal(fallback_estimate.sample_gap_count, 0);
});
