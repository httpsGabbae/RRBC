import {
  get_keys_vault_catalog,
  get_metaforge_item_detail,
  get_metaforge_reference_bundle,
  search_metaforge_item_catalog,
} from '../../../backend/src/knowledge_database_service.ts';
import type { MetaforgeCatalogFilters } from '../../../backend/src/knowledge_database_service.ts';
import type {
  MetaforgePlayersResponse,
  MetaforgeServerHistoryResponse,
  MetaforgeServersResponse,
  NormalizedDatabaseSnapshot,
} from '../../../backend/src/knowledge_database_types.ts';
import type {
  ServerPoolType,
  ServerRegionCode,
  ServerSortOption,
} from '../../../backend/src/server_tracker_query_utils.ts';

let cached_fallback_snapshot: NormalizedDatabaseSnapshot | null = null;

async function parse_json_response_safely(response: Response): Promise<{
  parsed_payload: unknown;
  is_valid_json: boolean;
}> {
  const raw_body_text = await response.text();
  if (!raw_body_text) {
    return { parsed_payload: null, is_valid_json: false };
  }
  try {
    return { parsed_payload: JSON.parse(raw_body_text) as unknown, is_valid_json: true };
  } catch {
    return { parsed_payload: null, is_valid_json: false };
  }
}

async function load_bundled_fallback_snapshot(): Promise<NormalizedDatabaseSnapshot> {
  if (cached_fallback_snapshot) {
    return cached_fallback_snapshot;
  }
  const snapshot_module = await import('../generated/normalized_knowledge_database.json');
  cached_fallback_snapshot = snapshot_module.default as unknown as NormalizedDatabaseSnapshot;
  return cached_fallback_snapshot;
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
    // Fallback to lazy-loaded read-only snapshot when API is unreachable
  }
  const fallback_snapshot = await load_bundled_fallback_snapshot();
  return get_keys_vault_catalog(fallback_snapshot, params);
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
    // Fallback to lazy-loaded read-only snapshot when API is unreachable
  }
  const fallback_snapshot = await load_bundled_fallback_snapshot();
  return search_metaforge_item_catalog(fallback_snapshot, params);
}

export async function fetch_metaforge_item_detail(slug: string) {
  try {
    const response = await fetch(`/api/catalog?slug=${encodeURIComponent(slug)}`);
    if (response.ok) {
      return (await response.json()) as ReturnType<typeof get_metaforge_item_detail>;
    }
  } catch {
    // Fallback to lazy-loaded read-only snapshot when API is unreachable
  }
  const fallback_snapshot = await load_bundled_fallback_snapshot();
  return get_metaforge_item_detail(fallback_snapshot, slug);
}

export async function fetch_metaforge_reference_bundle() {
  try {
    const response = await fetch('/api/reference');
    if (response.ok) {
      return (await response.json()) as ReturnType<typeof get_metaforge_reference_bundle>;
    }
  } catch {
    // Fallback to lazy-loaded read-only snapshot when API is unreachable
  }
  const fallback_snapshot = await load_bundled_fallback_snapshot();
  return get_metaforge_reference_bundle(fallback_snapshot);
}

export async function fetch_live_player_count(): Promise<MetaforgePlayersResponse | null> {
  try {
    const response = await fetch('/api/servers?mode=players');
    if (response.ok) {
      const { parsed_payload, is_valid_json } = await parse_json_response_safely(response);
      if (is_valid_json) {
        return parsed_payload as MetaforgePlayersResponse;
      }
    }
  } catch {
    // Return null gracefully when offline
  }
  return null;
}

export async function fetch_live_servers(params: {
  region: ServerRegionCode;
  type: ServerPoolType;
  sort: ServerSortOption;
  desc: '0' | '1';
  page: number;
  q: string;
}): Promise<{ data: MetaforgeServersResponse | null; error: string | null }> {
  const search = new URLSearchParams({
    region: params.region,
    type: params.type,
    sort: params.sort,
    desc: params.desc,
    page: String(params.page),
  });
  if (params.q.trim()) {
    search.set('q', params.q.trim());
  }
  try {
    const response = await fetch(`/api/servers?${search.toString()}`);
    const { parsed_payload, is_valid_json } = await parse_json_response_safely(response);
    const error_message =
      parsed_payload &&
      typeof parsed_payload === 'object' &&
      'error' in parsed_payload &&
      typeof parsed_payload.error === 'string'
        ? parsed_payload.error
        : null;
    if (!response.ok) {
      return {
        data: null,
        error: error_message ?? `Live server API error (HTTP ${response.status})`,
      };
    }
    if (!is_valid_json) {
      return {
        data: null,
        error: `Live server API returned invalid JSON (HTTP ${response.status})`,
      };
    }
    return { data: parsed_payload as MetaforgeServersResponse, error: null };
  } catch (error) {
    return {
      data: null,
      error: error instanceof Error ? error.message : 'Network error loading live servers.',
    };
  }
}

export async function fetch_server_history(
  region: ServerRegionCode,
  server_id: number,
  server_type: ServerPoolType
): Promise<MetaforgeServerHistoryResponse | null> {
  const search = new URLSearchParams({
    mode: 'history',
    region,
    type: server_type,
    id: String(server_id),
  });
  try {
    const response = await fetch(`/api/servers?${search.toString()}`);
    if (response.ok) {
      const { parsed_payload, is_valid_json } = await parse_json_response_safely(response);
      if (is_valid_json) {
        return parsed_payload as MetaforgeServerHistoryResponse;
      }
    }
  } catch {
    // Return null gracefully when offline
  }
  return null;
}
