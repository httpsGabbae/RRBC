import fs from 'node:fs';
import path from 'node:path';

const WORKSPACE_ROOT = process.cwd();
const ITEMS_SNAPSHOT_PATH = path.join(WORKSPACE_ROOT, 'database', 'imports', 'metaforge_rob_run_items_snapshot.json');
const FULL_REFERENCE_SNAPSHOT_PATH = path.join(WORKSPACE_ROOT, 'database', 'imports', 'metaforge_rob_run_full_reference_snapshot.json');

const METAFORGE_SOURCE_WEBSITE = 'https://metaforge.app/rob-run/database/all/page/1';
const METAFORGE_API_DOCS_URL = 'https://metaforge.app/api-access/rob-run';
const METAFORGE_ATTRIBUTION_URL = 'https://metaforge.app';
const REQUEST_HEADERS = {
  'User-Agent': 'LootyBayDossier/1.0 (unofficial-noncommercial-research)',
  Accept: 'application/json',
};

interface RawRealmDistrict {
  id: number;
  name: string;
  tier: number;
  fence: number;
  neighbours: number[];
  center: [number, number];
  centerHexes: Array<[number, number]>;
  hexes?: Array<{ n: number; at: [number, number]; bonus: string[] }>;
}

interface RawRealmBuilding {
  type: string;
  district: number;
  at: [number, number];
  covers?: number[];
}

interface RawRealmPayload {
  build: number;
  extent: [number, number, number, number];
  hexRadius: number;
  maxOwnedSettlements: number;
  tiers: unknown[];
  districts: RawRealmDistrict[];
  buildings: RawRealmBuilding[];
  buildingTypes: Record<string, unknown>;
  locations: Array<{ id: string; name: string; at: [number, number]; hexes: Array<[number, number]> }>;
  roads: Array<{ from: number; to: number; line: Array<[number, number]> }>;
  conquest: unknown[];
}

async function fetch_metaforge_json_endpoint<T>(endpoint_url: string): Promise<T> {
  const response = await fetch(endpoint_url, { headers: REQUEST_HEADERS });
  if (!response.ok) {
    throw new Error(`MetaForge endpoint ${endpoint_url} returned HTTP ${response.status}`);
  }
  return (await response.json()) as T;
}

function enrich_realm_with_counts(raw_realm: RawRealmPayload) {
  return {
    build: raw_realm.build,
    extent: raw_realm.extent,
    hexRadius: raw_realm.hexRadius,
    maxOwnedSettlements: raw_realm.maxOwnedSettlements,
    tiers: raw_realm.tiers,
    districts: raw_realm.districts.map((district_entry) => ({
      id: district_entry.id,
      name: district_entry.name,
      tier: district_entry.tier,
      fence: district_entry.fence,
      neighbours: district_entry.neighbours,
      center: district_entry.center,
      centerHexes: district_entry.centerHexes,
      hexes: district_entry.hexes ?? [],
      hex_count: Array.isArray(district_entry.hexes) ? district_entry.hexes.length : 0,
    })),
    buildings: raw_realm.buildings.map((building_entry) => ({
      type: building_entry.type,
      district: building_entry.district,
      at: building_entry.at,
      covers: building_entry.covers ?? [],
      covers_count: Array.isArray(building_entry.covers) ? building_entry.covers.length : 0,
    })),
    buildingTypes: raw_realm.buildingTypes,
    locations: raw_realm.locations ?? [],
    roads: raw_realm.roads ?? [],
    conquest: raw_realm.conquest,
  };
}

async function sync_metaforge_reference_suite(): Promise<void> {
  const items_url = 'https://metaforge.app/api/rob-run/items';
  const weapons_url = 'https://metaforge.app/api/rob-run/weapons';
  const heists_url = 'https://metaforge.app/api/rob-run/heists';
  const shipments_url = 'https://metaforge.app/api/rob-run/shipments';
  const realm_url = 'https://metaforge.app/api/rob-run/realm';

  const items_payload = await fetch_metaforge_json_endpoint<{
    categories: Record<string, string>;
    items: Array<Record<string, unknown>>;
  }>(items_url);

  const weapons_payload = await fetch_metaforge_json_endpoint<{
    weapons: Array<Record<string, unknown>>;
    armor: Array<Record<string, unknown>>;
  }>(weapons_url);

  const heists_payload = await fetch_metaforge_json_endpoint<{
    heists: Array<Record<string, unknown>>;
    securityText: { camera: string; alarm: string };
    keyRooms?: unknown[];
    drill?: unknown;
    usb?: unknown;
  }>(heists_url);

  const shipments_payload = await fetch_metaforge_json_endpoint<{
    larry: { name: string; text: string };
    categories: Array<Record<string, unknown>>;
    nodes: Array<Record<string, unknown>>;
    items: Record<string, { slug?: string; [key: string]: unknown }>;
  }>(shipments_url);

  const raw_realm_payload = await fetch_metaforge_json_endpoint<RawRealmPayload>(realm_url);

  if (!Array.isArray(items_payload.items) || items_payload.items.length === 0) {
    throw new Error('MetaForge /items returned an empty or unexpected payload.');
  }
  if (!Array.isArray(weapons_payload.weapons) || weapons_payload.weapons.length === 0) {
    throw new Error('MetaForge /weapons returned an empty or unexpected payload.');
  }
  if (!Array.isArray(heists_payload.heists) || heists_payload.heists.length === 0) {
    throw new Error('MetaForge /heists returned an empty or unexpected payload.');
  }
  if (!Array.isArray(shipments_payload.nodes) || shipments_payload.nodes.length === 0) {
    throw new Error('MetaForge /shipments returned an empty or unexpected payload.');
  }
  if (!Array.isArray(raw_realm_payload.districts) || raw_realm_payload.districts.length === 0) {
    throw new Error('MetaForge /realm returned an empty or unexpected payload.');
  }

  const fetched_at = new Date().toISOString();
  fs.mkdirSync(path.dirname(ITEMS_SNAPSHOT_PATH), { recursive: true });

  const backwards_compatible_items_snapshot = {
    source_url: items_url,
    attribution_required: METAFORGE_ATTRIBUTION_URL,
    fetched_at,
    item_count: items_payload.items.length,
    categories: items_payload.categories,
    items: items_payload.items,
  };
  fs.writeFileSync(
    ITEMS_SNAPSHOT_PATH,
    JSON.stringify(backwards_compatible_items_snapshot, null, 2),
    'utf8'
  );

  const full_reference_snapshot = {
    source_website: METAFORGE_SOURCE_WEBSITE,
    api_docs_url: METAFORGE_API_DOCS_URL,
    attribution_required: METAFORGE_ATTRIBUTION_URL,
    fetched_at,
    items_payload,
    weapons_payload,
    heists_payload: {
      heists: heists_payload.heists,
      securityText: heists_payload.securityText,
    },
    shipments_payload: {
      larry: shipments_payload.larry,
      categories: shipments_payload.categories,
      nodes: shipments_payload.nodes,
      items: shipments_payload.items,
    },
    realm_payload: enrich_realm_with_counts(raw_realm_payload),
  };

  fs.writeFileSync(
    FULL_REFERENCE_SNAPSHOT_PATH,
    JSON.stringify(full_reference_snapshot, null, 2),
    'utf8'
  );

  console.info(
    `ATTRIBUTION NOTICE: Reference data copied from ${METAFORGE_SOURCE_WEBSITE} via MetaForge's official public API (${METAFORGE_API_DOCS_URL}).`
  );
  console.log(
    `CACHED METAFORGE FULL SUITE: items=${items_payload.items.length} weapons=${weapons_payload.weapons.length} armor=${weapons_payload.armor.length} heists=${heists_payload.heists.length} shipments=${shipments_payload.nodes.length} districts=${raw_realm_payload.districts.length} path=${FULL_REFERENCE_SNAPSHOT_PATH}`
  );
}

void sync_metaforge_reference_suite();
