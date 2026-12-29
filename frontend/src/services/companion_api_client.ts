import bundled_snapshot_json from '../generated/normalized_knowledge_database.json';
import {
  get_database_overview_metrics,
  get_entity_dossier_by_id,
  get_game_version_timeline,
  get_keys_vault_catalog,
  get_location_and_spawn_intelligence,
  get_map_layer_bundle,
  get_metaforge_item_detail,
  get_metaforge_reference_bundle,
  get_relational_table_rows,
  search_all_entities,
  search_metaforge_item_catalog,
} from '../../../backend/src/knowledge_database_service.ts';
import type { MetaforgeCatalogFilters } from '../../../backend/src/knowledge_database_service.ts';
import { validate_community_submission_payload } from '../../../backend/src/community_submission_validator.ts';
import type {
  CommunitySubmissionInput,
  CommunitySubmissionValidationResult,
  NormalizedDatabaseSnapshot,
} from '../../../backend/src/knowledge_database_types.ts';

const bundled_snapshot = bundled_snapshot_json as unknown as NormalizedDatabaseSnapshot;

export async function fetch_overview_metrics() {
  try {
    const response = await fetch('/api/health');
    if (response.ok) {
      return await response.json();
    }
  } catch {
    // Fallback to bundled read-only snapshot
  }
  return { status: 'ok', runtime: 'bundled-static-fallback', ...get_database_overview_metrics(bundled_snapshot) };
}

export async function fetch_filtered_entities(params: {
  query_text: string;
  category_code: string;
  confidence_tier: string;
  only_conflicts: boolean;
}) {
  const search = new URLSearchParams();
  if (params.query_text) search.set('q', params.query_text);
  if (params.category_code && params.category_code !== 'ALL') search.set('category', params.category_code);
  if (params.confidence_tier && params.confidence_tier !== 'ALL') search.set('confidence', params.confidence_tier);
  if (params.only_conflicts) search.set('conflicts', 'true');
  try {
    const response = await fetch(`/api/entities?${search.toString()}`);
    if (response.ok) {
      return (await response.json()) as {
        count: number;
        entities: NormalizedDatabaseSnapshot['tables']['entities'];
      };
    }
  } catch {
    // Fallback to bundled read-only snapshot
  }
  const entities = search_all_entities(bundled_snapshot, params);
  return { count: entities.length, entities };
}

export async function fetch_entity_dossier(entity_id: string) {
  try {
    const response = await fetch(`/api/entity?id=${encodeURIComponent(entity_id)}`);
    if (response.ok) {
      return await response.json();
    }
  } catch {
    // Fallback to bundled read-only snapshot
  }
  return get_entity_dossier_by_id(bundled_snapshot, entity_id);
}

export async function fetch_schematic_maps() {
  try {
    const response = await fetch('/api/maps');
    if (response.ok) {
      return (await response.json()) as {
        coordinate_disclaimer: string;
        is_extracted_game_coordinate: boolean;
        maps: NormalizedDatabaseSnapshot['schematic_maps'];
      };
    }
  } catch {
    // Fallback to bundled read-only snapshot
  }
  return {
    coordinate_disclaimer: bundled_snapshot.metadata.coordinate_disclaimer,
    is_extracted_game_coordinate: false,
    maps: get_map_layer_bundle(bundled_snapshot),
  };
}

export async function fetch_location_intelligence(district_filter: string, spawn_filter: string) {
  const search = new URLSearchParams();
  if (district_filter && district_filter !== 'ALL') search.set('district', district_filter);
  if (spawn_filter && spawn_filter !== 'ALL') search.set('spawn_classification', spawn_filter);
  try {
    const response = await fetch(`/api/locations?${search.toString()}`);
    if (response.ok) {
      return await response.json();
    }
  } catch {
    // Fallback to bundled read-only snapshot
  }
  return get_location_and_spawn_intelligence(bundled_snapshot, district_filter, spawn_filter);
}

export async function fetch_relational_table(table_name: string) {
  try {
    const response = await fetch(`/api/tables?name=${encodeURIComponent(table_name)}`);
    if (response.ok) {
      return await response.json();
    }
  } catch {
    // Fallback to bundled read-only snapshot
  }
  return get_relational_table_rows(bundled_snapshot, table_name);
}

export async function fetch_version_timeline() {
  try {
    const response = await fetch('/api/versions');
    if (response.ok) {
      return await response.json();
    }
  } catch {
    // Fallback to bundled read-only snapshot
  }
  return {
    active_build_id: bundled_snapshot.metadata.active_build_id,
    versions: get_game_version_timeline(bundled_snapshot),
  };
}

export async function validate_submission_via_api(
  payload: CommunitySubmissionInput
): Promise<CommunitySubmissionValidationResult> {
  try {
    const response = await fetch('/api/validate-submission', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return (await response.json()) as CommunitySubmissionValidationResult;
  } catch {
    const known_categories = bundled_snapshot.tables.entity_categories.map((row) => row.category_code);
    return validate_community_submission_payload(payload, known_categories);
  }
}

export function get_bundled_categories() {
  return bundled_snapshot.tables.entity_categories;
}

export async function fetch_keys_vault(params: {
  query_text: string;
  filter_category: string;
  area_name: string;
  sort_by: 'rarity' | 'net_haul';
}) {
  const search = new URLSearchParams();
  if (params.query_text) search.set('q', params.query_text);
  if (params.filter_category && params.filter_category !== 'all') {
    search.set('category', params.filter_category);
  }
  if (params.area_name && params.area_name !== 'ALL') {
    search.set('area', params.area_name);
  }
  if (params.sort_by === 'net_haul') {
    search.set('sort', 'net_haul');
  }
  try {
    const response = await fetch(`/api/keys-vault?${search.toString()}`);
    if (response.ok) {
      return await response.json();
    }
  } catch {
    // Fallback to bundled read-only snapshot
  }
  return get_keys_vault_catalog(bundled_snapshot, params);
}

export async function fetch_metaforge_catalog(params: MetaforgeCatalogFilters) {
  const search = new URLSearchParams();
  if (params.query_text) search.set('q', params.query_text);
  if (params.category && params.category !== 'ALL') {
    search.set('category', params.category);
  }
  if (params.sub_type && params.sub_type !== 'ALL') {
    search.set('sub_type', params.sub_type);
  }
  if (params.rarity !== undefined && params.rarity !== null) {
    search.set('rarity', String(params.rarity));
  }
  if (params.tier !== undefined && params.tier !== null) {
    search.set('tier', String(params.tier));
  }
  if (params.only_shipments) {
    search.set('only_shipments', 'true');
  }
  if (params.sort_by) {
    search.set('sort', params.sort_by);
  }
  if (params.page) {
    search.set('page', String(params.page));
  }
  if (params.page_size) {
    search.set('page_size', String(params.page_size));
  }
  try {
    const response = await fetch(`/api/catalog?${search.toString()}`);
    if (response.ok) {
      return (await response.json()) as ReturnType<typeof search_metaforge_item_catalog>;
    }
  } catch {
    // Fallback to bundled read-only snapshot
  }
  return search_metaforge_item_catalog(bundled_snapshot, params);
}

export async function fetch_metaforge_item_detail(slug: string) {
  try {
    const response = await fetch(`/api/catalog?slug=${encodeURIComponent(slug)}`);
    if (response.ok) {
      return (await response.json()) as ReturnType<typeof get_metaforge_item_detail>;
    }
  } catch {
    // Fallback to bundled read-only snapshot
  }
  return get_metaforge_item_detail(bundled_snapshot, slug);
}

export async function fetch_metaforge_reference_bundle() {
  try {
    const response = await fetch('/api/reference');
    if (response.ok) {
      return (await response.json()) as ReturnType<typeof get_metaforge_reference_bundle>;
    }
  } catch {
    // Fallback to bundled read-only snapshot
  }
  return get_metaforge_reference_bundle(bundled_snapshot);
}
