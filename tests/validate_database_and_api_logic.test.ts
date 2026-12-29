import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { DatabaseSync } from 'node:sqlite';
import {
  calculate_weapon_knockdown_table,
  get_database_overview_metrics,
  get_entity_dossier_by_id,
  get_keys_vault_catalog,
  get_location_and_spawn_intelligence,
  get_metaforge_item_detail,
  get_metaforge_reference_bundle,
  search_all_entities,
  search_metaforge_item_catalog,
} from '../backend/src/knowledge_database_service.ts';
import { validate_community_submission_payload } from '../backend/src/community_submission_validator.ts';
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
