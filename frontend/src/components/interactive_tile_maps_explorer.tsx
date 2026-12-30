import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  Camera,
  Bell,
  Clock,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Search,
  Eye,
  EyeOff,
  PanelLeftClose,
  PanelLeftOpen,
  Satellite,
  Map as MapIcon,
  Shield,
  Package,
  Building2,
  ArrowRight,
  Crosshair,
  KeyRound,
  X,
} from 'lucide-react';
import type {
  EnrichedKeyVaultEntry,
  MetaforgeHeistRecord,
  MetaforgeRealmBuildingSummary,
  MetaforgeRealmHubLocation,
  MetaforgeReferenceBundle,
} from '../../../backend/src/knowledge_database_types.ts';
import type { MapNavigationFocusRequest } from '../app_shell.tsx';
import { fetch_keys_vault } from '../services/companion_api_client.ts';
import { MetaforgeItemImage } from './metaforge_item_image.tsx';
import { MetaforgeItemDetailDrawer } from './metaforge_item_detail_drawer.tsx';

// shortcut: hotlinks static.metaforge.app WebP tiles & PNG icons for local-only use; replace with licensed local assets before public publish
const STATIC_ASSET_BASE = 'https://static.metaforge.app/rob-run';

export type InteractiveMapId =
  | 'looty-bay'
  | 'settlements'
  | 'sales-center'
  | 'lennys-motel'
  | 'prison';

interface MapLayerDefinition {
  id: InteractiveMapId;
  label: string;
  description: string;
  game_tiles_url: string;
  satellite_tiles_url: string | null;
  max_native_zoom: number;
  initial_center: [number, number];
  initial_zoom: number;
  game_background_hex: string;
  satellite_background_hex: string;
}

const INTERACTIVE_MAPS: MapLayerDefinition[] = [
  {
    id: 'looty-bay',
    label: 'Looty Bay',
    description: 'Three islands: every robbable building, loot breakdown, security, and conquest zone.',
    game_tiles_url: `${STATIC_ASSET_BASE}/maptiles-game/looty-bay/tiles/{z}/{x}/{y}.webp`,
    satellite_tiles_url: `${STATIC_ASSET_BASE}/maptiles/looty-bay/{z}/{x}/{y}.webp`,
    max_native_zoom: 4,
    initial_center: [-280, 275],
    initial_zoom: 0.75,
    game_background_hex: '#5098a6',
    satellite_background_hex: '#1f4b5e',
  },
  {
    id: 'settlements',
    label: 'Settlements',
    description: 'Global state map: 10 districts, 510 settlements, roads, and 27 bonus buildings.',
    game_tiles_url: `${STATIC_ASSET_BASE}/maptiles-game/settlements/20261123/tiles/{z}/{x}/{y}.webp`,
    satellite_tiles_url: null,
    max_native_zoom: 4,
    initial_center: [-275, 250],
    initial_zoom: 1.25,
    game_background_hex: '#253726',
    satellite_background_hex: '#253726',
  },
  {
    id: 'sales-center',
    label: 'Sales Center',
    description: 'Desert hangars: buyer, informant, treasure spots, and five desert districts.',
    game_tiles_url: `${STATIC_ASSET_BASE}/maptiles-game/sales-center/tiles/{z}/{x}/{y}.webp`,
    satellite_tiles_url: `${STATIC_ASSET_BASE}/maptiles/sales-center/{z}/{x}/{y}.webp`,
    max_native_zoom: 4,
    initial_center: [-256, 256],
    initial_zoom: 1,
    game_background_hex: '#9c794e',
    satellite_background_hex: '#9c794e',
  },
  {
    id: 'lennys-motel',
    label: "Lenny's Motel",
    description: 'Starting hub: trader, money launderer, ATM, and vehicle spawns.',
    game_tiles_url: `${STATIC_ASSET_BASE}/maptiles-game/lennys-motel/tiles/{z}/{x}/{y}.webp`,
    satellite_tiles_url: `${STATIC_ASSET_BASE}/maptiles/lennys-motel/{z}/{x}/{y}.webp`,
    max_native_zoom: 3,
    initial_center: [-256, 256],
    initial_zoom: 0.75,
    game_background_hex: '#9c794e',
    satellite_background_hex: '#9c794e',
  },
  {
    id: 'prison',
    label: 'Prison',
    description: 'Floor plan: cell block, yard, gym, task board, and tattoo master.',
    game_tiles_url: `${STATIC_ASSET_BASE}/maptiles/prison/{z}/{x}/{y}.webp`,
    satellite_tiles_url: null,
    max_native_zoom: 3,
    initial_center: [-256, 256],
    initial_zoom: 1,
    game_background_hex: '#694c31',
    satellite_background_hex: '#694c31',
  },
];

const HEIST_TYPE_META: Record<string, { label: string; icon_file: string; accent_hex: string }> = {
  bank: { label: 'Bank', icon_file: 'Bank.png', accent_hex: '#f43f5e' },
  jewellery_store: { label: 'Jewellery Store', icon_file: 'Jewelery.png', accent_hex: '#e879f9' },
  hotel: { label: 'Hotel', icon_file: 'Hotel.png', accent_hex: '#c084fc' },
  gallery: { label: 'Art Gallery', icon_file: 'Icon_Palitra.png', accent_hex: '#a855f7' },
  police: { label: 'Police Station', icon_file: 'Police.png', accent_hex: '#60a5fa' },
  mansion: { label: 'Mansion', icon_file: 'Villa.png', accent_hex: '#fbbf24' },
  house: { label: 'House', icon_file: 'House.png', accent_hex: '#f59e0b' },
  drug_house: { label: 'Drug House', icon_file: 'Bag_Meth.png', accent_hex: '#4ade80' },
  gun_shop: { label: 'Gun Shop', icon_file: 'GunShop.png', accent_hex: '#fb923c' },
  equipment_store: { label: 'Equipment Store', icon_file: 'Equipment.png', accent_hex: '#38bdf8' },
  electronics_store: { label: 'Electronics Store', icon_file: 'Electronics.png', accent_hex: '#22d3ee' },
  pharmacy: { label: 'Pharmacy', icon_file: 'Pharmacy.png', accent_hex: '#34d399' },
  mini_market: { label: 'Convenience Store', icon_file: 'Market.png', accent_hex: '#a3e635' },
  gas_station: { label: 'Gas Station', icon_file: 'GasStation.png', accent_hex: '#facc15' },
  cafe: { label: 'Cafe', icon_file: 'Cafe.png', accent_hex: '#fb7185' },
  strip_club: { label: 'Strip Club', icon_file: 'StripClub.png', accent_hex: '#ec4899' },
};

const LOOTY_BAY_DISTRICTS: Array<{ name: string; lat: number; lng: number }> = [
  { name: 'HILLS', lat: -178, lng: 148 },
  { name: 'SUNNY BEACH', lat: -368, lng: 108 },
  { name: 'PALMSIDE', lat: -312, lng: 265 },
  { name: 'DOWNTOWN', lat: -290, lng: 390 },
];

const REALM_TIER_COLORS: Record<number, { fill: string; stroke: string; label: string }> = {
  1: { fill: '#71717a', stroke: '#a1a1aa', label: 'Level I Settlements' },
  2: { fill: '#0284c7', stroke: '#38bdf8', label: 'Level II Settlements' },
  3: { fill: '#d97706', stroke: '#fbbf24', label: 'Level III Settlements' },
};

const BUILDING_BADGE_COLORS: Record<string, string> = {
  reservoir: '#22d3ee',
  laboratory: '#c084fc',
  'arms-factory': '#f87171',
  'gear-factory': '#60a5fa',
  bunker: '#facc15',
  'abandoned-checkpoint': '#fb923c',
  'black-market': '#34d399',
  'power-line': '#a1a1aa',
};

const MAP_TILE_BOUNDS = L.latLngBounds([-512, 0], [0, 512]);
const MAP_PAN_BOUNDS = L.latLngBounds([-560, -48], [48, 560]);

const plural_rules = new Intl.PluralRules('en-US');

function pluralize(count: number, singular: string, plural: string): string {
  return plural_rules.select(count) === 'one' ? singular : plural;
}

function format_spot_label(raw_spot_type: string): string {
  return raw_spot_type
    .split('_')
    .map((word) => (word ? word[0].toUpperCase() + word.slice(1) : ''))
    .join(' ');
}

function normalize_venue_key(raw_name: string): string {
  return raw_name.toLowerCase().replace(/[^a-z0-9]+/g, '');
}

function project_looty_bay_heist_to_latlng(heist_lat: number, heist_lng: number): [number, number] {
  const leaflet_lng = 272.21 + heist_lng * 0.368;
  const leaflet_lat = -(338.09 - heist_lat * 0.3669);
  return [leaflet_lat, leaflet_lng];
}

function project_realm_world_to_latlng(
  world_x: number,
  world_y: number,
  extent: [number, number, number, number]
): [number, number] {
  const [min_x, min_y, max_x, max_y] = extent;
  const leaflet_lng = ((world_x - min_x) / (max_x - min_x)) * 512;
  const leaflet_lat = -((max_y - world_y) / (max_y - min_y)) * 512;
  return [leaflet_lat, leaflet_lng];
}

function build_realm_hex_latlngs(
  center_world_x: number,
  center_world_y: number,
  hex_radius: number,
  extent: [number, number, number, number]
): Array<[number, number]> {
  const corners: Array<[number, number]> = [];
  for (let corner_index = 0; corner_index < 6; corner_index += 1) {
    const angle_radians = ((60 * corner_index - 30) * Math.PI) / 180;
    const corner_world_x = center_world_x + hex_radius * Math.cos(angle_radians);
    const corner_world_y = center_world_y + hex_radius * Math.sin(angle_radians);
    corners.push(project_realm_world_to_latlng(corner_world_x, corner_world_y, extent));
  }
  return corners;
}

class NoReferrerTileLayer extends L.TileLayer {
  override createTile(coords: L.Coords, done: L.DoneCallback): HTMLElement {
    const tile_image = super.createTile(coords, done) as HTMLImageElement;
    tile_image.referrerPolicy = 'no-referrer';
    return tile_image;
  }
}

interface InteractiveTileMapsExplorerProps {
  reference_bundle: MetaforgeReferenceBundle | null;
  map_focus_request?: MapNavigationFocusRequest | null;
}

export function InteractiveTileMapsExplorer({
  reference_bundle,
  map_focus_request = null,
}: InteractiveTileMapsExplorerProps): React.ReactElement {
  const [selected_map_id, set_selected_map_id] = useState<InteractiveMapId>('looty-bay');
  const [satellite_enabled, set_satellite_enabled] = useState<boolean>(false);
  const [sidebar_open, set_sidebar_open] = useState<boolean>(true);
  const [search_text, set_search_text] = useState<string>('');

  // Key obtainment finder state (loads 36 enriched keys once)
  const [vault_keys, set_vault_keys] = useState<EnrichedKeyVaultEntry[]>([]);
  const [active_finder_key_id, set_active_finder_key_id] = useState<string | null>(null);
  const [show_green_safe_spots, set_show_green_safe_spots] = useState<boolean>(false);
  const last_focus_nonce_ref = useRef<number | null>(null);
  const pending_fly_heist_slug_ref = useRef<string | null>(null);

  // Looty Bay filters & selection
  const [enabled_heist_types, set_enabled_heist_types] = useState<Set<string>>(
    () => new Set(Object.keys(HEIST_TYPE_META))
  );
  const [show_city_districts, set_show_city_districts] = useState<boolean>(true);
  const [show_conquest_rings, set_show_conquest_rings] = useState<boolean>(false);
  const [keyed_only, set_keyed_only] = useState<boolean>(false);
  const [selected_heist_slug, set_selected_heist_slug] = useState<string>('looty-bay-bank');

  // Settlements filters & selection
  const [show_realm_districts, set_show_realm_districts] = useState<boolean>(true);
  const [show_realm_roads, set_show_realm_roads] = useState<boolean>(true);
  const [show_realm_locations, set_show_realm_locations] = useState<boolean>(true);
  const [enabled_bonus_types, set_enabled_bonus_types] = useState<Set<string>>(
    () => new Set(Object.keys(BUILDING_BADGE_COLORS))
  );
  const [enabled_settlement_tiers, set_enabled_settlement_tiers] = useState<Set<number>>(
    () => new Set([1, 2, 3])
  );
  const [selected_building_index, set_selected_building_index] = useState<number | null>(null);
  const [selected_location_id, set_selected_location_id] = useState<string | null>(null);
  const [active_item_slug, set_active_item_slug] = useState<string | null>(null);

  const map_container_ref = useRef<HTMLDivElement | null>(null);
  const leaflet_map_ref = useRef<L.Map | null>(null);
  const tile_layer_ref = useRef<L.TileLayer | null>(null);
  const overlay_group_ref = useRef<L.LayerGroup | null>(null);

  const current_map_def =
    INTERACTIVE_MAPS.find((map_entry) => map_entry.id === selected_map_id) ?? INTERACTIVE_MAPS[0];
  const use_satellite = satellite_enabled && current_map_def.satellite_tiles_url !== null;

  const heists_with_coords = useMemo(
    () =>
      (reference_bundle?.heists ?? []).filter(
        (heist) => typeof heist.lat === 'number' && typeof heist.lng === 'number'
      ),
    [reference_bundle]
  );

  const heist_counts_by_type = useMemo(() => {
    const counts = new Map<string, number>();
    for (const heist of heists_with_coords) {
      counts.set(heist.type, (counts.get(heist.type) ?? 0) + 1);
    }
    return counts;
  }, [heists_with_coords]);

  const conquest_by_name = useMemo(() => {
    const lookup = new Map<string, MetaforgeReferenceBundle['realm']['conquest'][number]>();
    for (const venue of reference_bundle?.realm.conquest ?? []) {
      lookup.set(normalize_venue_key(venue.name), venue);
    }
    return lookup;
  }, [reference_bundle]);

  const normalized_search = search_text.trim().toLowerCase();

  const visible_heists = useMemo(
    () =>
      heists_with_coords.filter((heist) => {
        if (!enabled_heist_types.has(heist.type)) return false;
        if (keyed_only && heist.gear.length === 0) return false;
        if (
          normalized_search &&
          !`${heist.name} ${heist.type} ${heist.description}`
            .toLowerCase()
            .includes(normalized_search)
        ) {
          return false;
        }
        return true;
      }),
    [heists_with_coords, enabled_heist_types, keyed_only, normalized_search]
  );

  const selected_heist: MetaforgeHeistRecord | null =
    heists_with_coords.find((heist) => heist.slug === selected_heist_slug) ??
    visible_heists[0] ??
    null;

  const selected_conquest = selected_heist
    ? (conquest_by_name.get(normalize_venue_key(selected_heist.name)) ?? null)
    : null;

  const realm = reference_bundle?.realm ?? null;

  const bonus_counts_by_type = useMemo(() => {
    const counts = new Map<string, number>();
    for (const building of realm?.buildings ?? []) {
      counts.set(building.type, (counts.get(building.type) ?? 0) + 1);
    }
    return counts;
  }, [realm]);

  const selected_building: MetaforgeRealmBuildingSummary | null =
    selected_building_index !== null && realm?.buildings[selected_building_index]
      ? realm.buildings[selected_building_index]
      : null;

  const selected_hub_location: MetaforgeRealmHubLocation | null =
    selected_location_id && realm
      ? (realm.locations.find((loc) => loc.id === selected_location_id) ?? null)
      : null;

  // Load 36 enriched keys once so Key Obtainment Finder works even when opening Maps directly
  useEffect(() => {
    void fetch_keys_vault({
      query_text: '',
      filter_category: 'all',
      area_name: 'ALL',
      sort_by: 'rarity',
    }).then((payload) => {
      if (payload && Array.isArray(payload.keys)) {
        set_vault_keys(payload.keys as EnrichedKeyVaultEntry[]);
      }
    });
  }, []);

  const active_finder_key = useMemo(
    () =>
      active_finder_key_id
        ? (vault_keys.find((entry) => entry.key_slot_id === active_finder_key_id) ?? null)
        : null,
    [vault_keys, active_finder_key_id]
  );

  const green_safe_heist_slugs = useMemo(() => {
    const slug_set = new Set<string>();
    for (const key_entry of vault_keys) {
      if (key_entry.filter_category !== 'safe') continue;
      const target_slug = key_entry.requirements.obtainment.target_heist_slug;
      if (target_slug) slug_set.add(target_slug);
    }
    return slug_set;
  }, [vault_keys]);

  const active_obtainment_lookup = useMemo(() => {
    const lookup = new Map<
      string,
      { is_green_safe: boolean; reason: string; safe_count: number; container_count: number }
    >();
    if (!active_finder_key) return lookup;
    for (const loc of active_finder_key.requirements.obtainment.possible_locations) {
      if (loc.map_id !== 'looty-bay' || !loc.heist_slug) continue;
      lookup.set(loc.heist_slug, {
        is_green_safe: loc.safe_key_slug !== null,
        reason: loc.reason,
        safe_count: loc.safe_count,
        container_count: loc.container_count,
      });
    }
    return lookup;
  }, [active_finder_key]);

  const active_finder_target_slug =
    active_finder_key?.requirements.obtainment.target_heist_slug ?? null;

  const active_finder_has_lennys_motel = Boolean(
    active_finder_key?.requirements.obtainment.possible_locations.some(
      (loc) => loc.map_id === 'lennys-motel'
    )
  );

  // React to cross-module focus requests from Keys Vault
  useEffect(() => {
    if (!map_focus_request || last_focus_nonce_ref.current === map_focus_request.request_nonce) {
      return;
    }
    last_focus_nonce_ref.current = map_focus_request.request_nonce;

    set_selected_map_id(map_focus_request.map_id);
    set_search_text('');
    set_enabled_heist_types(new Set(Object.keys(HEIST_TYPE_META)));
    set_keyed_only(false);

    if (map_focus_request.mode === 'key_obtainment') {
      set_active_finder_key_id(map_focus_request.key_slot_id ?? null);
      set_show_green_safe_spots(false);
      if (map_focus_request.heist_slug) {
        set_selected_heist_slug(map_focus_request.heist_slug);
      }
      pending_fly_heist_slug_ref.current = null;
      if (leaflet_map_ref.current && map_focus_request.map_id === 'looty-bay') {
        const looty_def = INTERACTIVE_MAPS[0];
        leaflet_map_ref.current.setView(looty_def.initial_center, looty_def.initial_zoom, {
          animate: true,
        });
      }
      return;
    }

    // Target building mode: pan/zoom cleanly onto the exact heist rooftop
    if (map_focus_request.key_slot_id) {
      set_active_finder_key_id(map_focus_request.key_slot_id);
    }
    if (map_focus_request.heist_slug) {
      set_selected_heist_slug(map_focus_request.heist_slug);
      pending_fly_heist_slug_ref.current = map_focus_request.heist_slug;
      const target_heist = heists_with_coords.find(
        (heist) => heist.slug === map_focus_request.heist_slug
      );
      if (target_heist && leaflet_map_ref.current && selected_map_id === 'looty-bay') {
        const target_pos = project_looty_bay_heist_to_latlng(
          target_heist.lat as number,
          target_heist.lng as number
        );
        leaflet_map_ref.current.setView(target_pos, 2.25, { animate: true });
        pending_fly_heist_slug_ref.current = null;
      }
    }
  }, [map_focus_request, heists_with_coords, selected_map_id]);

  // Initialize Leaflet map when switching between the 5 maps
  useEffect(() => {
    const container_element = map_container_ref.current;
    if (!container_element) return;

    const leaflet_map = L.map(container_element, {
      crs: L.CRS.Simple,
      attributionControl: false,
      zoomControl: false,
      minZoom: 0,
      maxZoom: current_map_def.max_native_zoom + 1,
      zoomSnap: 0.25,
      zoomDelta: 0.5,
      maxBounds: MAP_PAN_BOUNDS,
      maxBoundsViscosity: 0.85,
      preferCanvas: true,
    });

    leaflet_map.setView(current_map_def.initial_center, current_map_def.initial_zoom);

    if (current_map_def.id === 'looty-bay' && pending_fly_heist_slug_ref.current) {
      const target_slug = pending_fly_heist_slug_ref.current;
      const target_heist = heists_with_coords.find((heist) => heist.slug === target_slug);
      if (target_heist) {
        const target_pos = project_looty_bay_heist_to_latlng(
          target_heist.lat as number,
          target_heist.lng as number
        );
        leaflet_map.setView(target_pos, 2.25, { animate: false });
      }
      pending_fly_heist_slug_ref.current = null;
    }

    const overlay_group = L.layerGroup().addTo(leaflet_map);
    leaflet_map_ref.current = leaflet_map;
    overlay_group_ref.current = overlay_group;

    return () => {
      tile_layer_ref.current = null;
      overlay_group_ref.current = null;
      leaflet_map_ref.current = null;
      leaflet_map.remove();
    };
  }, [current_map_def]);

  // Reflow Leaflet canvas cleanly when sidebar collapses/expands
  useEffect(() => {
    const timer = window.setTimeout(() => {
      leaflet_map_ref.current?.invalidateSize({ animate: false });
    }, 180);
    return () => window.clearTimeout(timer);
  }, [sidebar_open]);

  // Swap tile layer smoothly when toggling Game vs Satellite mode
  useEffect(() => {
    const leaflet_map = leaflet_map_ref.current;
    if (!leaflet_map) return;

    if (tile_layer_ref.current) {
      leaflet_map.removeLayer(tile_layer_ref.current);
      tile_layer_ref.current = null;
    }

    const tile_url =
      use_satellite && current_map_def.satellite_tiles_url
        ? current_map_def.satellite_tiles_url
        : current_map_def.game_tiles_url;

    const next_tile_layer = new NoReferrerTileLayer(tile_url, {
      tileSize: 512,
      minZoom: 0,
      maxNativeZoom: current_map_def.max_native_zoom,
      maxZoom: current_map_def.max_native_zoom + 1,
      noWrap: true,
      bounds: MAP_TILE_BOUNDS,
      keepBuffer: 2,
    });
    next_tile_layer.addTo(leaflet_map);
    tile_layer_ref.current = next_tile_layer;

    leaflet_map.getContainer().style.backgroundColor = use_satellite
      ? current_map_def.satellite_background_hex
      : current_map_def.game_background_hex;
  }, [current_map_def, use_satellite]);

  // Render interactive markers & overlays for active map
  useEffect(() => {
    const overlay_group = overlay_group_ref.current;
    const leaflet_map = leaflet_map_ref.current;
    if (!overlay_group || !leaflet_map) return;

    overlay_group.clearLayers();

    if (selected_map_id === 'looty-bay') {
      if (show_city_districts) {
        for (const district_label of LOOTY_BAY_DISTRICTS) {
          L.marker([district_label.lat, district_label.lng], {
            interactive: false,
            icon: L.divIcon({
              className: 'rob-district-label-wrap',
              html: `<div class="rob-district-label">${district_label.name}</div>`,
              iconSize: [0, 0],
            }),
          }).addTo(overlay_group);
        }
      }

      for (const heist of visible_heists) {
        const position = project_looty_bay_heist_to_latlng(heist.lat as number, heist.lng as number);
        const type_meta = HEIST_TYPE_META[heist.type] ?? {
          label: heist.type,
          icon_file: 'House.png',
          accent_hex: '#a1a1aa',
        };
        const is_selected = heist.slug === selected_heist?.slug;
        const is_conquest = conquest_by_name.has(normalize_venue_key(heist.name));
        const obtainment_hit = active_obtainment_lookup.get(heist.slug) ?? null;
        const is_green_safe_highlight =
          show_green_safe_spots && green_safe_heist_slugs.has(heist.slug);
        const is_finder_target = active_finder_target_slug === heist.slug;
        const is_obtainment_highlight = Boolean(obtainment_hit) || is_green_safe_highlight;

        const ring_color = is_finder_target
          ? '#fbbf24'
          : is_obtainment_highlight
            ? '#67f835'
            : is_selected
              ? '#fafafa'
              : show_conquest_rings && is_conquest
                ? '#a855f7'
                : type_meta.accent_hex;

        if (show_conquest_rings && is_conquest) {
          L.circleMarker(position, {
            radius: is_selected ? 24 : 20,
            color: '#c084fc',
            weight: 1.5,
            fillColor: '#a855f7',
            fillOpacity: 0.16,
            interactive: false,
          }).addTo(overlay_group);
        }

        if (is_obtainment_highlight) {
          L.circleMarker(position, {
            radius: is_finder_target ? 31 : 23,
            color: '#67f835',
            weight: 2,
            fillColor: '#67f835',
            fillOpacity: 0.18,
            dashArray: obtainment_hit?.is_green_safe || is_green_safe_highlight ? undefined : '4 3',
            interactive: false,
          }).addTo(overlay_group);

          if (obtainment_hit?.is_green_safe || is_green_safe_highlight) {
            L.marker(position, {
              interactive: false,
              zIndexOffset: 240,
              icon: L.divIcon({
                className: 'rob-district-label-wrap',
                iconSize: [0, 0],
                html: `<div class="rob-obtain-tag">GREEN SAFE</div>`,
              }),
            }).addTo(overlay_group);
          }
        }

        if (is_finder_target) {
          L.circleMarker(position, {
            radius: 25,
            color: '#fbbf24',
            weight: 2.5,
            fillColor: '#f59e0b',
            fillOpacity: 0.2,
            interactive: false,
          }).addTo(overlay_group);

          L.marker(position, {
            interactive: false,
            zIndexOffset: 600,
            icon: L.divIcon({
              className: 'rob-district-label-wrap',
              iconSize: [0, 0],
              html: `<div class="rob-target-tag">USE KEY</div>`,
            }),
          }).addTo(overlay_group);
        }

        const marker_icon = L.divIcon({
          className: 'rob-map-pin-wrap',
          iconSize: [30, 30],
          iconAnchor: [15, 15],
          html: `<div class="rob-map-pin ${is_selected || is_finder_target ? 'rob-map-pin-selected' : ''}" style="border-color:${ring_color}"><img src="${STATIC_ASSET_BASE}/map-icons-plain/${type_meta.icon_file}" referrerpolicy="no-referrer" alt="" /></div>`,
        });

        const marker = L.marker(position, {
          icon: marker_icon,
          zIndexOffset: is_finder_target ? 550 : is_selected ? 500 : is_obtainment_highlight ? 260 : 100,
        });

        const potential_label =
          heist.potential !== null ? ` · $${heist.potential.toLocaleString()}` : '';
        const obtain_tooltip = obtainment_hit ? `<br/>Obtain: ${obtainment_hit.reason}` : '';
        const target_tooltip = is_finder_target ? '<br/>Target lock for selected key' : '';
        marker.bindTooltip(`${heist.name}${potential_label}${obtain_tooltip}${target_tooltip}`, {
          direction: 'top',
          offset: [0, -16],
          className: 'rob-map-tooltip',
        });

        marker.on('click', () => {
          set_selected_heist_slug(heist.slug);
          leaflet_map.panTo(position, { animate: true, duration: 0.25 });
        });

        marker.addTo(overlay_group);
      }
      return;
    }

    if (selected_map_id === 'settlements' && realm) {
      const covered_hex_numbers = new Set<number>(selected_building?.covers ?? []);
      const hex_canvas_renderer = L.canvas({ padding: 0.5 });

      if (show_realm_roads) {
        for (const road of realm.roads) {
          const road_points = road.line.map(([world_x, world_y]) =>
            project_realm_world_to_latlng(world_x, world_y, realm.extent)
          );
          L.polyline(road_points, {
            renderer: hex_canvas_renderer,
            color: 'rgba(255, 255, 255, 0.35)',
            weight: 1.5,
            dashArray: '4 4',
            interactive: false,
          }).addTo(overlay_group);
        }
      }

      for (const district of realm.districts) {
        const tier_style = REALM_TIER_COLORS[district.tier] ?? REALM_TIER_COLORS[1];
        if (!enabled_settlement_tiers.has(district.tier)) continue;

        for (const hex_entry of district.hexes) {
          const is_covered = covered_hex_numbers.has(hex_entry.n);
          const hex_corners = build_realm_hex_latlngs(
            hex_entry.at[0],
            hex_entry.at[1],
            realm.hex_radius * 0.96,
            realm.extent
          );

          const polygon = L.polygon(hex_corners, {
            renderer: hex_canvas_renderer,
            color: is_covered ? '#22d3ee' : tier_style.stroke,
            weight: is_covered ? 1.8 : 0.7,
            fillColor: is_covered ? '#22d3ee' : tier_style.fill,
            fillOpacity: is_covered ? 0.42 : 0.28,
          });
          polygon.bindTooltip(`#${hex_entry.n} · ${district.name} (Tier ${district.tier})`, {
            sticky: true,
            className: 'rob-map-tooltip',
          });
          polygon.addTo(overlay_group);
        }
      }

      for (let building_index = 0; building_index < realm.buildings.length; building_index += 1) {
        const building = realm.buildings[building_index];
        if (!enabled_bonus_types.has(building.type)) continue;
        const building_info = realm.building_types[building.type];
        if (
          normalized_search &&
          !`${building_info?.name ?? building.type} ${building_info?.bonus ?? ''}`
            .toLowerCase()
            .includes(normalized_search)
        ) {
          continue;
        }
        const position = project_realm_world_to_latlng(building.at[0], building.at[1], realm.extent);
        const badge_color = BUILDING_BADGE_COLORS[building.type] ?? '#a1a1aa';
        const is_selected = selected_building_index === building_index;

        const marker = L.circleMarker(position, {
          renderer: hex_canvas_renderer,
          radius: is_selected ? 9 : 6.5,
          color: is_selected ? '#fafafa' : '#09090b',
          weight: is_selected ? 2.5 : 1.5,
          fillColor: badge_color,
          fillOpacity: 0.95,
        });
        marker.bindTooltip(
          `${building_info?.name ?? building.type} · covers ${building.covers_count}`,
          { direction: 'top', offset: [0, -8], className: 'rob-map-tooltip' }
        );
        marker.on('click', () => {
          set_selected_location_id(null);
          set_selected_building_index(building_index);
        });
        marker.addTo(overlay_group);
      }

      if (show_realm_locations) {
        for (const hub_location of realm.locations) {
          if (normalized_search && !hub_location.name.toLowerCase().includes(normalized_search)) {
            continue;
          }
          const position = project_realm_world_to_latlng(
            hub_location.at[0],
            hub_location.at[1],
            realm.extent
          );
          const is_selected = selected_location_id === hub_location.id;
          const marker = L.marker(position, {
            zIndexOffset: is_selected ? 500 : 250,
            icon: L.divIcon({
              className: 'rob-hub-pill-wrap',
              iconSize: [0, 0],
              html: `<div class="rob-hub-pill ${is_selected ? 'rob-hub-pill-selected' : ''}">${hub_location.name}</div>`,
            }),
          });
          marker.on('click', () => {
            set_selected_building_index(null);
            set_selected_location_id(hub_location.id);
          });
          marker.addTo(overlay_group);
        }
      }

      if (show_realm_districts) {
        for (const district of realm.districts) {
          if (normalized_search && !district.name.toLowerCase().includes(normalized_search)) {
            continue;
          }
          const position = project_realm_world_to_latlng(
            district.center[0],
            district.center[1],
            realm.extent
          );
          L.marker(position, {
            interactive: false,
            zIndexOffset: 200,
            icon: L.divIcon({
              className: 'rob-district-label-wrap',
              iconSize: [0, 0],
              html: `<div class="rob-district-label rob-district-label-realm">${district.name}</div>`,
            }),
          }).addTo(overlay_group);
        }
      }
    }
  }, [
    selected_map_id,
    visible_heists,
    selected_heist,
    show_city_districts,
    show_conquest_rings,
    conquest_by_name,
    realm,
    show_realm_districts,
    show_realm_roads,
    show_realm_locations,
    enabled_bonus_types,
    enabled_settlement_tiers,
    selected_building,
    selected_building_index,
    selected_location_id,
    normalized_search,
    active_obtainment_lookup,
    active_finder_target_slug,
    show_green_safe_spots,
    green_safe_heist_slugs,
  ]);

  const handle_toggle_heist_type = (type_key: string) => {
    set_enabled_heist_types((previous) => {
      const next = new Set(previous);
      if (next.has(type_key)) next.delete(type_key);
      else next.add(type_key);
      return next;
    });
  };

  const handle_toggle_bonus_type = (type_key: string) => {
    set_enabled_bonus_types((previous) => {
      const next = new Set(previous);
      if (next.has(type_key)) next.delete(type_key);
      else next.add(type_key);
      return next;
    });
  };

  const handle_toggle_settlement_tier = (tier_value: number) => {
    set_enabled_settlement_tiers((previous) => {
      const next = new Set(previous);
      if (next.has(tier_value)) next.delete(tier_value);
      else next.add(tier_value);
      return next;
    });
  };

  const handle_show_all = () => {
    if (selected_map_id === 'looty-bay') {
      set_enabled_heist_types(new Set(Object.keys(HEIST_TYPE_META)));
      set_show_city_districts(true);
      set_show_conquest_rings(true);
      set_keyed_only(false);
    } else if (selected_map_id === 'settlements') {
      set_show_realm_districts(true);
      set_show_realm_roads(true);
      set_show_realm_locations(true);
      set_enabled_bonus_types(new Set(Object.keys(BUILDING_BADGE_COLORS)));
      set_enabled_settlement_tiers(new Set([1, 2, 3]));
    }
  };

  const handle_hide_all = () => {
    if (selected_map_id === 'looty-bay') {
      set_enabled_heist_types(new Set());
      set_show_city_districts(false);
      set_show_conquest_rings(false);
    } else if (selected_map_id === 'settlements') {
      set_show_realm_districts(false);
      set_show_realm_roads(false);
      set_show_realm_locations(false);
      set_enabled_bonus_types(new Set());
      set_enabled_settlement_tiers(new Set());
    }
  };

  const handle_zoom_in = () => leaflet_map_ref.current?.zoomIn();
  const handle_zoom_out = () => leaflet_map_ref.current?.zoomOut();
  const handle_reset_view = () =>
    leaflet_map_ref.current?.setView(current_map_def.initial_center, current_map_def.initial_zoom, {
      animate: true,
    });

  const handle_switch_map = (next_map_id: InteractiveMapId) => {
    set_selected_map_id(next_map_id);
    set_search_text('');
    set_selected_building_index(null);
    set_selected_location_id(null);
  };

  const selected_building_district =
    selected_building && realm
      ? realm.districts.find((district) => district.id === selected_building.district) ?? null
      : null;

  return (
    <div className="flex flex-col gap-3">
      <div
        className={`grid grid-cols-1 gap-0 overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-panel)] ${
          sidebar_open ? 'lg:grid-cols-[310px_1fr]' : 'lg:grid-cols-1'
        }`}
      >
        {sidebar_open && (
          <aside className="flex max-h-[680px] flex-col gap-3 overflow-y-auto border-b border-[var(--border-subtle)] bg-[#0f0f12] p-3.5 text-xs lg:border-r lg:border-b-0">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <h3 className="text-sm font-semibold text-white">ROB RUN Interactive Map</h3>
                <select
                  aria-label="Select map"
                  value={selected_map_id}
                  onChange={(event) => handle_switch_map(event.target.value as InteractiveMapId)}
                  className="emil-press mt-2 w-full cursor-pointer rounded-lg border border-[var(--border-strong)] bg-[var(--surface-inset)] px-2.5 py-2 text-xs font-medium text-white"
                >
                  {INTERACTIVE_MAPS.map((map_entry) => (
                    <option key={map_entry.id} value={map_entry.id}>
                      {map_entry.label}
                    </option>
                  ))}
                </select>
                <p className="mt-2 leading-relaxed text-[11px] text-[var(--text-muted)]">
                  {current_map_def.description}
                </p>
              </div>
              <button
                type="button"
                onClick={() => set_sidebar_open(false)}
                aria-label="Hide sidebar"
                title="Hide sidebar"
                className="emil-press shrink-0 cursor-pointer rounded-md border border-[var(--border-subtle)] p-1.5 text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-white"
              >
                <PanelLeftClose className="h-4 w-4" />
              </button>
            </div>

            <div className="flex flex-wrap gap-1">
              {INTERACTIVE_MAPS.map((map_entry) => {
                const is_active = map_entry.id === selected_map_id;
                return (
                  <button
                    key={map_entry.id}
                    type="button"
                    onClick={() => handle_switch_map(map_entry.id)}
                    className={`emil-press cursor-pointer rounded-md border px-2 py-1 text-[10px] font-medium ${
                      is_active
                        ? 'border-white/30 bg-white/[0.1] text-white'
                        : 'border-[var(--border-subtle)] bg-[var(--surface-inset)] text-[var(--text-secondary)] hover:text-white'
                    }`}
                  >
                    {map_entry.label}
                  </button>
                );
              })}
            </div>

            {(selected_map_id === 'looty-bay' || selected_map_id === 'settlements') && (
              <>
                <label className="relative">
                  <Search className="pointer-events-none absolute top-2 left-2.5 h-3.5 w-3.5 text-[var(--text-muted)]" />
                  <input
                    type="search"
                    value={search_text}
                    onChange={(event) => set_search_text(event.target.value)}
                    placeholder={
                      selected_map_id === 'looty-bay'
                        ? 'Search buildings...'
                        : 'Search districts, bonuses...'
                    }
                    className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-inset)] py-1.5 pr-3 pl-8 text-xs text-white placeholder:text-[var(--text-muted)] focus:border-[var(--border-strong)]"
                  />
                </label>

                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={handle_show_all}
                    className="emil-press inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-2 py-1.5 text-[11px] font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-white"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Show All
                  </button>
                  <button
                    type="button"
                    onClick={handle_hide_all}
                    className="emil-press inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-2 py-1.5 text-[11px] font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-white"
                  >
                    <EyeOff className="h-3.5 w-3.5" />
                    Hide All
                  </button>
                </div>
              </>
            )}

            {selected_map_id === 'looty-bay' && (
              <div className="space-y-3 border-t border-[var(--border-subtle)] pt-3">
                <div className="space-y-1.5 rounded-lg border border-[#67f835]/25 bg-[#67f835]/[0.05] p-2.5">
                  <div className="flex items-center justify-between gap-1">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-white">
                      <KeyRound className="h-3.5 w-3.5 text-[#8bff63]" />
                      Key Obtainment Finder
                    </span>
                    {active_finder_key && (
                      <button
                        type="button"
                        onClick={() => set_active_finder_key_id(null)}
                        className="cursor-pointer text-[10px] text-[var(--text-muted)] hover:text-white"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                  <select
                    aria-label="Find where to obtain a key"
                    value={active_finder_key_id ?? ''}
                    onChange={(event) => {
                      const next_key_id = event.target.value || null;
                      set_active_finder_key_id(next_key_id);
                      if (next_key_id) {
                        const matched = vault_keys.find((entry) => entry.key_slot_id === next_key_id);
                        if (matched?.requirements.obtainment.target_heist_slug) {
                          set_selected_heist_slug(matched.requirements.obtainment.target_heist_slug);
                        }
                        set_enabled_heist_types(new Set(Object.keys(HEIST_TYPE_META)));
                        set_keyed_only(false);
                      }
                    }}
                    className="emil-press w-full cursor-pointer rounded-md border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-2 py-1.5 text-[11px] text-white"
                  >
                    <option value="">Highlight key obtainment spots...</option>
                    {vault_keys.map((vault_key) => (
                      <option key={vault_key.key_slot_id} value={vault_key.key_slot_id}>
                        {vault_key.building_name} — {vault_key.room_label} ({vault_key.rarity})
                      </option>
                    ))}
                  </select>
                  <label className="flex cursor-pointer items-center justify-between pt-0.5 text-[10px] text-[var(--text-secondary)] hover:text-white">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-[#67f835]" />
                      Green Safe Key Spots ({green_safe_heist_slugs.size || 14})
                    </span>
                    <input
                      type="checkbox"
                      checked={show_green_safe_spots}
                      onChange={(event) => set_show_green_safe_spots(event.target.checked)}
                      className="accent-[#67f835]"
                    />
                  </label>
                </div>

                <div>
                  <div className="mb-1.5 text-[11px] font-semibold text-white">Labels</div>
                  <button
                    type="button"
                    onClick={() => set_show_city_districts((prev) => !prev)}
                    className={`emil-press flex w-full cursor-pointer items-center justify-between rounded-md border px-2.5 py-1.5 text-[11px] ${
                      show_city_districts
                        ? 'border-white/20 bg-white/[0.06] text-white'
                        : 'border-[var(--border-subtle)] text-[var(--text-muted)]'
                    }`}
                  >
                    <span>Aa Districts</span>
                    <span className="font-mono-code tabular-nums">4</span>
                  </button>
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-white">Robbable Buildings</span>
                    <span className="font-mono-code text-[10px] text-[var(--text-muted)] tabular-nums">
                      {visible_heists.length}/{heists_with_coords.length}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-1">
                    {Object.entries(HEIST_TYPE_META).map(([type_key, meta]) => {
                      const count = heist_counts_by_type.get(type_key) ?? 0;
                      const is_enabled = enabled_heist_types.has(type_key);
                      return (
                        <button
                          key={type_key}
                          type="button"
                          onClick={() => handle_toggle_heist_type(type_key)}
                          className={`emil-press flex cursor-pointer items-center justify-between gap-1 rounded-md border px-1.5 py-1 text-left text-[10px] ${
                            is_enabled
                              ? 'border-white/15 bg-white/[0.05] text-zinc-100'
                              : 'border-transparent bg-transparent text-[var(--text-muted)] opacity-55 hover:opacity-100'
                          }`}
                        >
                          <span className="flex min-w-0 items-center gap-1.5">
                            <img
                              src={`${STATIC_ASSET_BASE}/map-icons-plain/${meta.icon_file}`}
                              referrerPolicy="no-referrer"
                              alt=""
                              className="h-4 w-4 shrink-0 object-contain"
                            />
                            <span className="truncate">{meta.label}</span>
                          </span>
                          <span className="font-mono-code text-[9px] text-[var(--text-muted)] tabular-nums">
                            {count}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-1.5 border-t border-[var(--border-subtle)] pt-2.5">
                  <label className="flex cursor-pointer items-center justify-between rounded-md border border-[var(--border-subtle)] px-2.5 py-1.5 text-[11px] text-[var(--text-secondary)] hover:text-white">
                    <span>Keys / gear required only</span>
                    <input
                      type="checkbox"
                      checked={keyed_only}
                      onChange={(event) => set_keyed_only(event.target.checked)}
                      className="accent-white"
                    />
                  </label>
                  <label className="flex cursor-pointer items-center justify-between rounded-md border border-[var(--border-subtle)] px-2.5 py-1.5 text-[11px] text-[var(--text-secondary)] hover:text-white">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-purple-400" />
                      Conquest Highlights (22)
                    </span>
                    <input
                      type="checkbox"
                      checked={show_conquest_rings}
                      onChange={(event) => set_show_conquest_rings(event.target.checked)}
                      className="accent-purple-400"
                    />
                  </label>
                </div>
              </div>
            )}

            {selected_map_id === 'settlements' && realm && (
              <div className="space-y-3 border-t border-[var(--border-subtle)] pt-3">
                <div className="space-y-1">
                  <div className="mb-1 text-[11px] font-semibold text-white">Layers</div>
                  <button
                    type="button"
                    onClick={() => set_show_realm_districts((prev) => !prev)}
                    className={`emil-press flex w-full cursor-pointer items-center justify-between rounded-md border px-2.5 py-1.5 text-[11px] ${
                      show_realm_districts
                        ? 'border-white/20 bg-white/[0.06] text-white'
                        : 'border-[var(--border-subtle)] text-[var(--text-muted)]'
                    }`}
                  >
                    <span>Districts</span>
                    <span className="font-mono-code tabular-nums">{realm.districts.length}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => set_show_realm_roads((prev) => !prev)}
                    className={`emil-press flex w-full cursor-pointer items-center justify-between rounded-md border px-2.5 py-1.5 text-[11px] ${
                      show_realm_roads
                        ? 'border-white/20 bg-white/[0.06] text-white'
                        : 'border-[var(--border-subtle)] text-[var(--text-muted)]'
                    }`}
                  >
                    <span>Roads</span>
                    <span className="font-mono-code tabular-nums">{realm.roads.length}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => set_show_realm_locations((prev) => !prev)}
                    className={`emil-press flex w-full cursor-pointer items-center justify-between rounded-md border px-2.5 py-1.5 text-[11px] ${
                      show_realm_locations
                        ? 'border-white/20 bg-white/[0.06] text-white'
                        : 'border-[var(--border-subtle)] text-[var(--text-muted)]'
                    }`}
                  >
                    <span>Locations</span>
                    <span className="font-mono-code tabular-nums">{realm.locations.length}</span>
                  </button>
                </div>

                <div>
                  <div className="mb-1.5 text-[11px] font-semibold text-white">
                    Settlement Bonuses ({realm.buildings.length})
                  </div>
                  <div className="space-y-1">
                    {Object.entries(realm.building_types).map(([type_key, type_info]) => {
                      const is_enabled = enabled_bonus_types.has(type_key);
                      const count = bonus_counts_by_type.get(type_key) ?? 0;
                      const dot_hex = BUILDING_BADGE_COLORS[type_key] ?? '#a1a1aa';
                      return (
                        <button
                          key={type_key}
                          type="button"
                          onClick={() => handle_toggle_bonus_type(type_key)}
                          className={`emil-press flex w-full cursor-pointer items-center justify-between rounded-md border px-2 py-1 text-[11px] ${
                            is_enabled
                              ? 'border-white/15 bg-white/[0.05] text-zinc-100'
                              : 'border-transparent text-[var(--text-muted)] opacity-55 hover:opacity-100'
                          }`}
                        >
                          <span className="flex items-center gap-2 truncate">
                            <span
                              className="h-2.5 w-2.5 shrink-0 rounded-full"
                              style={{ backgroundColor: dot_hex }}
                            />
                            <span className="truncate">{type_info.name}</span>
                          </span>
                          <span className="font-mono-code text-[10px] text-[var(--text-muted)] tabular-nums">
                            {count}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <div className="mb-1.5 text-[11px] font-semibold text-white">Settlements</div>
                  <div className="space-y-1">
                    {[1, 2, 3].map((tier_num) => {
                      const tier_style = REALM_TIER_COLORS[tier_num];
                      const is_enabled = enabled_settlement_tiers.has(tier_num);
                      const count = realm.districts
                        .filter((district) => district.tier === tier_num)
                        .reduce((total, district) => total + district.hex_count, 0);
                      return (
                        <button
                          key={tier_num}
                          type="button"
                          onClick={() => handle_toggle_settlement_tier(tier_num)}
                          className={`emil-press flex w-full cursor-pointer items-center justify-between rounded-md border px-2 py-1 text-[11px] ${
                            is_enabled
                              ? 'border-white/15 bg-white/[0.05] text-zinc-100'
                              : 'border-transparent text-[var(--text-muted)] opacity-55 hover:opacity-100'
                          }`}
                        >
                          <span className="flex items-center gap-2">
                            <span
                              className="h-2.5 w-2.5 rounded-sm border"
                              style={{
                                backgroundColor: tier_style.fill,
                                borderColor: tier_style.stroke,
                              }}
                            />
                            <span>{tier_style.label}</span>
                          </span>
                          <span className="font-mono-code text-[10px] text-[var(--text-muted)] tabular-nums">
                            {count}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {(selected_map_id === 'sales-center' ||
              selected_map_id === 'lennys-motel' ||
              selected_map_id === 'prison') && (
              <div className="space-y-2.5 border-t border-[var(--border-subtle)] pt-3 text-[11px] text-[var(--text-secondary)]">
                <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-inset)] p-3">
                  <div className="font-medium text-white">{current_map_def.label} Overview</div>
                  <p className="mt-1 leading-relaxed text-[var(--text-muted)]">
                    Full high-resolution interactive tiles are loaded (zoom up to{' '}
                    {current_map_def.max_native_zoom}x
                    {current_map_def.satellite_tiles_url ? ' with Game & Satellite toggle' : ''}).
                    Individual prop/container marker pins for this sub-map are not exposed by the
                    public API.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handle_switch_map('looty-bay')}
                  className="emil-press inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-3 py-1.5 font-medium text-white hover:border-[var(--border-strong)]"
                >
                  <Crosshair className="h-3.5 w-3.5" />
                  Back to Looty Bay
                </button>
              </div>
            )}
          </aside>
        )}

        <div className="relative isolate z-0 h-[680px] w-full overflow-hidden">
          <div ref={map_container_ref} className="h-full w-full" />

          {!sidebar_open && (
            <button
              type="button"
              onClick={() => set_sidebar_open(true)}
              aria-label="Show sidebar"
              className="emil-press absolute top-3 left-3 z-[450] inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[#0f0f12]/90 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-md hover:bg-[#17171b]"
            >
              <PanelLeftOpen className="h-4 w-4" />
              Filters
            </button>
          )}

          <div className="absolute top-3 right-3 z-[450] flex items-center gap-2">
            {current_map_def.satellite_tiles_url && (
              <button
                type="button"
                onClick={() => set_satellite_enabled((prev) => !prev)}
                aria-pressed={use_satellite}
                className={`emil-press inline-flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium backdrop-blur-md ${
                  use_satellite
                    ? 'border-sky-400/50 bg-sky-500/20 text-sky-200'
                    : 'border-[var(--border-strong)] bg-[#0f0f12]/90 text-zinc-200 hover:text-white'
                }`}
              >
                {use_satellite ? (
                  <Satellite className="h-3.5 w-3.5" />
                ) : (
                  <MapIcon className="h-3.5 w-3.5" />
                )}
                <span>Satellite</span>
                <span
                  className={`h-2 w-2 rounded-full ${use_satellite ? 'bg-sky-300' : 'bg-zinc-600'}`}
                />
              </button>
            )}

            <div className="inline-flex items-center overflow-hidden rounded-lg border border-[var(--border-strong)] bg-[#0f0f12]/90 backdrop-blur-md">
              <button
                type="button"
                onClick={handle_zoom_out}
                aria-label="Zoom out map"
                className="emil-press cursor-pointer p-2 text-[var(--text-secondary)] hover:bg-white/[0.06] hover:text-white"
              >
                <ZoomOut className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={handle_zoom_in}
                aria-label="Zoom in map"
                className="emil-press cursor-pointer border-l border-[var(--border-subtle)] p-2 text-[var(--text-secondary)] hover:bg-white/[0.06] hover:text-white"
              >
                <ZoomIn className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={handle_reset_view}
                aria-label="Reset map view"
                title="Reset view"
                className="emil-press cursor-pointer border-l border-[var(--border-subtle)] p-2 text-[var(--text-secondary)] hover:bg-white/[0.06] hover:text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {active_finder_key &&
            (selected_map_id === 'looty-bay' || selected_map_id === 'lennys-motel') && (
              <div className="absolute right-3 bottom-3 left-3 z-[450] flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-[#67f835]/35 bg-[#0f0f12]/94 p-3 text-xs backdrop-blur-md">
                <div className="flex min-w-0 items-start gap-2.5">
                  <MetaforgeItemImage
                    icon_slug={active_finder_key.icon_slug}
                    alt_text={active_finder_key.building_name}
                    fallback_kind="key"
                    className="h-9 w-9 shrink-0 rounded-md border border-white/10 bg-black/40 p-0.5"
                  />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-semibold text-white">
                        {active_finder_key.building_name} — {active_finder_key.room_label}
                      </span>
                      <span className="rounded border border-[#67f835]/35 bg-[#67f835]/10 px-1.5 py-0.5 text-[10px] font-medium text-[#8bff63]">
                        {active_finder_key.requirements.obtainment.badge_label}
                      </span>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-3 text-[10px] text-[var(--text-secondary)]">
                      {selected_map_id === 'looty-bay' ? (
                        <>
                          <span className="inline-flex items-center gap-1">
                            <span className="h-2 w-2 rounded-full bg-[#67f835]" />
                            Possible obtainment ({active_obtainment_lookup.size})
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <span className="h-2 w-2 rounded-full bg-amber-400" />
                            Unlock target (USE KEY)
                          </span>
                        </>
                      ) : (
                        <span>
                          {active_finder_key.requirements.obtainment.summary}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  {selected_map_id === 'looty-bay' && active_finder_has_lennys_motel && (
                    <button
                      type="button"
                      onClick={() => handle_switch_map('lennys-motel')}
                      className="emil-press inline-flex cursor-pointer items-center gap-1 rounded-md border border-amber-400/40 bg-amber-500/15 px-2.5 py-1 text-[11px] font-medium text-amber-200 hover:bg-amber-500/25"
                    >
                      Open Lenny&apos;s Motel
                      <ArrowRight className="h-3 w-3" />
                    </button>
                  )}
                  {selected_map_id === 'lennys-motel' && (
                    <button
                      type="button"
                      onClick={() => handle_switch_map('looty-bay')}
                      className="emil-press inline-flex cursor-pointer items-center gap-1 rounded-md border border-white/20 bg-white/[0.08] px-2.5 py-1 text-[11px] font-medium text-white hover:bg-white/[0.14]"
                    >
                      Back to Looty Bay
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => set_active_finder_key_id(null)}
                    aria-label="Clear key obtainment overlay"
                    className="emil-press cursor-pointer rounded-md border border-[var(--border-subtle)] p-1 text-[var(--text-secondary)] hover:text-white"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )}
        </div>
      </div>

      {selected_map_id === 'looty-bay' && selected_heist && (
        <div className="rounded-xl border border-[var(--border-strong)] bg-[var(--surface-panel)] p-4 text-xs">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div
                style={{
                  borderColor:
                    HEIST_TYPE_META[selected_heist.type]?.accent_hex ?? 'rgba(255,255,255,0.2)',
                }}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border bg-[var(--surface-inset)]"
              >
                <img
                  src={`${STATIC_ASSET_BASE}/map-icons-plain/${HEIST_TYPE_META[selected_heist.type]?.icon_file ?? 'House.png'}`}
                  referrerPolicy="no-referrer"
                  alt=""
                  className="h-6 w-6 object-contain"
                />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h4 className="text-sm font-semibold text-white">{selected_heist.name}</h4>
                  <span className="rounded border border-white/[0.08] bg-white/[0.04] px-1.5 py-0.5 font-mono-code text-[10px] text-[var(--text-secondary)] capitalize">
                    {HEIST_TYPE_META[selected_heist.type]?.label ?? selected_heist.type}
                  </span>
                </div>
                <p className="prose-measure mt-1 text-[var(--text-secondary)]">
                  {selected_heist.description}
                </p>
              </div>
            </div>

            {selected_heist.potential !== null && (
              <div className="text-right">
                <div className="text-[10px] text-[var(--text-muted)]">Potential haul</div>
                <div className="font-mono-code text-base font-semibold text-emerald-400 tabular-nums">
                  ${selected_heist.potential.toLocaleString()}
                </div>
              </div>
            )}
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-3 font-mono-code text-[11px] text-[var(--text-muted)] tabular-nums">
            <span className="inline-flex items-center gap-1">
              <Camera className="h-3.5 w-3.5" />
              {selected_heist.security.cameras}{' '}
              {pluralize(selected_heist.security.cameras, 'cam', 'cams')}
            </span>
            <span className="inline-flex items-center gap-1">
              <Bell className="h-3.5 w-3.5" />
              {selected_heist.security.alarms}{' '}
              {pluralize(selected_heist.security.alarms, 'panel', 'panels')}
            </span>
            {selected_heist.openSeconds !== null && (
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" />
                {selected_heist.openSeconds}s
              </span>
            )}
            {selected_heist.guaranteed?.value && (
              <span className="text-emerald-400">
                Guaranteed: ${selected_heist.guaranteed.value[0].toLocaleString()}–$
                {selected_heist.guaranteed.value[1].toLocaleString()}
              </span>
            )}
            {selected_conquest && (
              <span className="inline-flex items-center gap-1 text-purple-300">
                <Shield className="h-3.5 w-3.5" />
                Conquest {selected_conquest.teams} · Reward $
                {selected_conquest.cashReward.toLocaleString()} (Min bet $
                {selected_conquest.betMin.toLocaleString()})
              </span>
            )}
          </div>

          {(selected_heist.gear.length > 0 ||
            selected_heist.spots.length > 0 ||
            selected_heist.bestFind) && (
            <div className="mt-3 grid grid-cols-1 gap-3 border-t border-[var(--border-subtle)] pt-3 md:grid-cols-3">
              {selected_heist.gear.length > 0 && (
                <div>
                  <div className="mb-1.5 text-[10px] font-medium text-[var(--text-muted)]">
                    Required gear &amp; keys
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {selected_heist.gear.map((gear_item) => (
                      <button
                        key={gear_item.id}
                        type="button"
                        onClick={() => set_active_item_slug(gear_item.slug)}
                        className="emil-press inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-2 py-1 text-[11px] text-zinc-200 hover:border-[var(--border-strong)]"
                      >
                        <MetaforgeItemImage
                          icon_slug={gear_item.icon}
                          alt_text={gear_item.name}
                          className="h-4 w-4 shrink-0"
                        />
                        {gear_item.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {selected_heist.spots.length > 0 && (
                <div>
                  <div className="mb-1.5 flex items-center gap-1 text-[10px] font-medium text-[var(--text-muted)]">
                    <Package className="h-3 w-3" />
                    Loot spots ({selected_heist.spots.length})
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {selected_heist.spots.slice(0, 8).map((spot, spot_index) => (
                      <span
                        key={`${spot.type}-${spot_index}`}
                        className="rounded border border-white/[0.06] bg-white/[0.03] px-1.5 py-0.5 font-mono-code text-[10px] text-[var(--text-secondary)] tabular-nums"
                      >
                        {format_spot_label(spot.type)} ×{spot.count}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {selected_heist.bestFind && (
                <div>
                  <div className="mb-1.5 text-[10px] font-medium text-[var(--text-muted)]">
                    Best find
                  </div>
                  <button
                    type="button"
                    onClick={() => set_active_item_slug(selected_heist.bestFind!.slug)}
                    className="emil-press inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-2.5 py-1.5 text-left hover:border-[var(--border-strong)]"
                  >
                    <MetaforgeItemImage
                      icon_slug={selected_heist.bestFind.icon}
                      alt_text={selected_heist.bestFind.name}
                      className="h-6 w-6 shrink-0"
                    />
                    <span>
                      <div className="font-medium text-white">{selected_heist.bestFind.name}</div>
                      {selected_heist.bestFind.sell !== null && (
                        <div className="font-mono-code text-[10px] text-emerald-400 tabular-nums">
                          ${selected_heist.bestFind.sell.toLocaleString()}
                        </div>
                      )}
                    </span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {selected_map_id === 'settlements' && (selected_building || selected_hub_location) && realm && (
        <div className="rounded-xl border border-[var(--border-strong)] bg-[var(--surface-panel)] p-4 text-xs">
          {selected_building && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <span
                  className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-[var(--surface-inset)]"
                  style={{ color: BUILDING_BADGE_COLORS[selected_building.type] ?? '#a1a1aa' }}
                >
                  <Building2 className="h-4 w-4" />
                </span>
                <div>
                  <h4 className="text-sm font-semibold text-white">
                    {realm.building_types[selected_building.type]?.name ?? selected_building.type}
                  </h4>
                  <p className="mt-0.5 text-[var(--text-secondary)]">
                    {realm.building_types[selected_building.type]?.bonus}
                  </p>
                  <div className="mt-1 font-mono-code text-[11px] text-[var(--text-muted)] tabular-nums">
                    District: {selected_building_district?.name ?? selected_building.district} ·
                    Covers {selected_building.covers_count} settlements (highlighted in cyan)
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => set_selected_building_index(null)}
                className="emil-press cursor-pointer rounded-md border border-[var(--border-subtle)] px-2.5 py-1 text-[11px] text-[var(--text-secondary)] hover:text-white"
              >
                Clear highlight
              </button>
            </div>
          )}

          {selected_hub_location && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h4 className="text-sm font-semibold text-white">{selected_hub_location.name}</h4>
                <p className="mt-0.5 text-[var(--text-secondary)]">
                  Major world location pinned on the Desert State global map.
                </p>
              </div>
              {(selected_hub_location.id === 'looty-bay' ||
                selected_hub_location.id === 'lennys-motel' ||
                selected_hub_location.id === 'prison') && (
                <button
                  type="button"
                  onClick={() =>
                    handle_switch_map(selected_hub_location.id as InteractiveMapId)
                  }
                  className="emil-press inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/25 bg-white/[0.08] px-3 py-1.5 font-medium text-white hover:bg-white/[0.14]"
                >
                  Open map
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          )}
        </div>
      )}

      <MetaforgeItemDetailDrawer
        item_slug={active_item_slug}
        on_close={() => set_active_item_slug(null)}
        on_select_item_slug={set_active_item_slug}
      />
    </div>
  );
}
