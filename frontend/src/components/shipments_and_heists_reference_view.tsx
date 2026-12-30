import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  GitBranch,
  Landmark,
  Search,
  Camera,
  Bell,
  ArrowRight,
  Clock,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Maximize2,
  Crosshair,
} from 'lucide-react';
import type {
  MetaforgeReferenceBundle,
  MetaforgeShipmentNode,
} from '../../../backend/src/knowledge_database_types.ts';
import { fetch_metaforge_reference_bundle } from '../services/companion_api_client.ts';
import { MetaforgeItemDetailDrawer } from './metaforge_item_detail_drawer.tsx';
import { MetaforgeItemImage } from './metaforge_item_image.tsx';

const RARITY_BORDER_HEX: Record<number, string> = {
  1: '#9A9894',
  2: '#67F835',
  4: '#E375FF',
  5: '#FFD500',
  6: '#E83030',
};

const SHIPMENT_BRANCH_ICON_SLUGS: Record<string, string> = {
  custom_node_documents: 'plot_sale_1',
  custom_node_cars: 'fukurou_tensa',
  custom_node_houses: 'home_1',
  custom_node_ammo: 'rc556_m1',
  custom_node_furniture: 'money_workbench_speedup_1',
  custom_node_gears: 'backpack_2',
  custom_node_farm: 'narco_farm_1',
  custom_node_gadjets: 'action_camera_1_cumulative',
};

const WORLD_MIN_X = -1700;
const WORLD_MAX_X = 3200;
const WORLD_MIN_Y = -1260;
const WORLD_MAX_Y = 1440;
const WORLD_SCALE_Y = 0.8;
const WORLD_WIDTH = WORLD_MAX_X - WORLD_MIN_X;
const WORLD_HEIGHT = (WORLD_MAX_Y - WORLD_MIN_Y) * WORLD_SCALE_Y;

const CARD_WIDTH = 104;
const CARD_HEIGHT = 76;
const BRANCH_HEADER_HALF_HEIGHT = 15;
const HUB_WORLD_X = -30;
const HUB_WORLD_Y = 0;
const MIN_ZOOM = 0.24;
const MAX_ZOOM = 1.45;
const DRAG_THRESHOLD_PX = 4;

const plural_rules = new Intl.PluralRules('en-US');

function pluralize(count: number, singular: string, plural: string): string {
  return plural_rules.select(count) === 'one' ? singular : plural;
}

function map_world_x(raw_x: number): number {
  return raw_x - WORLD_MIN_X;
}

function map_world_y(raw_y: number): number {
  return (raw_y - WORLD_MIN_Y) * WORLD_SCALE_Y;
}

function format_compact_cost(cost: number | null): string {
  if (cost === null || cost === 0) return 'Free';
  if (cost >= 1_000_000) {
    const millions = cost / 1_000_000;
    return `$${Number.isInteger(millions) ? millions : millions.toFixed(1)}M`;
  }
  if (cost >= 1_000) {
    return `$${Math.round(cost / 1_000)}k`;
  }
  return `$${cost}`;
}

interface ViewportCamera {
  pan_x: number;
  pan_y: number;
  zoom: number;
}

interface ConnectorPathItem {
  key: string;
  path_data: string;
  variant: 'trunk' | 'default' | 'unlock' | 'chain';
}

export function ShipmentsAndHeistsReferenceView(): React.ReactElement {
  const [active_tab, set_active_tab] = useState<'shipments' | 'heists'>('shipments');
  const [shipment_view_mode, set_shipment_view_mode] = useState<'tree' | 'table'>('tree');
  const [reference, set_reference] = useState<MetaforgeReferenceBundle | null>(null);
  const [search_text, set_search_text] = useState<string>('');
  const [shipment_category, set_shipment_category] = useState<string>('ALL');
  const [shipment_tier, set_shipment_tier] = useState<string>('ALL');
  const [selected_node_id, set_selected_node_id] = useState<string | null>(null);
  const [heist_type_filter, set_heist_type_filter] = useState<string>('ALL');
  const [active_item_slug, set_active_item_slug] = useState<string | null>(null);

  const [camera, set_camera] = useState<ViewportCamera>({ pan_x: 0, pan_y: 0, zoom: 0.72 });
  const [is_dragging, set_is_dragging] = useState<boolean>(false);

  const viewport_ref = useRef<HTMLDivElement | null>(null);
  const has_initialized_camera_ref = useRef<boolean>(false);
  const suppress_node_click_ref = useRef<boolean>(false);
  const drag_origin_ref = useRef<{
    pointer_id: number;
    start_client_x: number;
    start_client_y: number;
    start_pan_x: number;
    start_pan_y: number;
    moved_beyond_threshold: boolean;
  } | null>(null);

  useEffect(() => {
    void fetch_metaforge_reference_bundle().then((payload) => {
      set_reference(payload);
      if (!selected_node_id && payload.shipments.nodes.length > 0) {
        const default_weapon_node = payload.shipments.nodes.find(
          (shipment_node) => shipment_node.slug === 'rc-5-56-mk1'
        );
        set_selected_node_id(default_weapon_node?.id ?? payload.shipments.nodes[0].id);
      }
    });
  }, []);

  const all_nodes = reference?.shipments.nodes ?? [];
  const categories = reference?.shipments.categories ?? [];

  const node_by_id = useMemo(
    () => new Map<string, MetaforgeShipmentNode>(all_nodes.map((node) => [node.id, node])),
    [all_nodes]
  );

  const branch_node_counts = useMemo(() => {
    const counts_map = new Map<string, number>();
    for (const node of all_nodes) {
      counts_map.set(node.category, (counts_map.get(node.category) ?? 0) + 1);
    }
    return counts_map;
  }, [all_nodes]);

  const frame_world_bounds = useCallback(
    (
      min_world_x: number,
      max_world_x: number,
      min_world_y: number,
      max_world_y: number,
      max_zoom_limit = 1.05,
      min_zoom_limit = MIN_ZOOM
    ) => {
      const container_element = viewport_ref.current;
      if (!container_element) return;
      const bounds_rect = container_element.getBoundingClientRect();
      if (bounds_rect.width <= 0 || bounds_rect.height <= 0) return;

      const padding_px = 44;
      const box_width = Math.max(120, max_world_x - min_world_x);
      const box_height = Math.max(120, max_world_y - min_world_y);
      const fit_zoom_x = (bounds_rect.width - padding_px * 2) / box_width;
      const fit_zoom_y = (bounds_rect.height - padding_px * 2) / box_height;
      const next_zoom = Math.max(
        min_zoom_limit,
        Math.min(max_zoom_limit, Math.min(fit_zoom_x, fit_zoom_y))
      );
      const center_world_x = (min_world_x + max_world_x) / 2;
      const center_world_y = (min_world_y + max_world_y) / 2;

      set_camera({
        zoom: Number(next_zoom.toFixed(3)),
        pan_x: bounds_rect.width / 2 - center_world_x * next_zoom,
        pan_y: bounds_rect.height / 2 - center_world_y * next_zoom,
      });
    },
    []
  );

  const center_on_world_point = useCallback(
    (world_x: number, world_y: number, target_zoom?: number) => {
      const container_element = viewport_ref.current;
      if (!container_element) return;
      const bounds_rect = container_element.getBoundingClientRect();
      if (bounds_rect.width <= 0 || bounds_rect.height <= 0) return;

      set_camera((previous_camera) => {
        const next_zoom = target_zoom ?? previous_camera.zoom;
        return {
          zoom: Number(next_zoom.toFixed(3)),
          pan_x: bounds_rect.width / 2 - world_x * next_zoom,
          pan_y: bounds_rect.height / 2 - world_y * next_zoom,
        };
      });
    },
    []
  );

  const handle_fit_all = useCallback(() => {
    frame_world_bounds(80, WORLD_WIDTH - 80, 70, WORLD_HEIGHT - 70, 0.9, MIN_ZOOM);
  }, [frame_world_bounds]);

  const handle_focus_hub = useCallback(() => {
    center_on_world_point(map_world_x(HUB_WORLD_X), map_world_y(HUB_WORLD_Y), 0.72);
  }, [center_on_world_point]);

  const handle_focus_branch = useCallback(
    (category_id: string) => {
      set_shipment_category(category_id);
      if (category_id === 'ALL') {
        handle_fit_all();
        return;
      }

      const category_meta = categories.find((category) => category.id === category_id);
      const branch_nodes = all_nodes.filter(
        (node) =>
          node.category === category_id &&
          typeof node.x === 'number' &&
          typeof node.y === 'number'
      );
      if (branch_nodes.length === 0) return;

      let min_world_x = Infinity;
      let max_world_x = -Infinity;
      let min_world_y = Infinity;
      let max_world_y = -Infinity;

      for (const node of branch_nodes) {
        const node_world_x = map_world_x(node.x as number);
        const node_world_y = map_world_y(node.y as number);
        min_world_x = Math.min(min_world_x, node_world_x - CARD_WIDTH / 2);
        max_world_x = Math.max(max_world_x, node_world_x + CARD_WIDTH / 2);
        min_world_y = Math.min(min_world_y, node_world_y - CARD_HEIGHT / 2);
        max_world_y = Math.max(max_world_y, node_world_y + CARD_HEIGHT / 2);
      }

      if (category_meta) {
        const header_world_x = map_world_x(category_meta.x);
        const header_world_y = map_world_y(category_meta.up ? -215 : 215);
        min_world_x = Math.min(min_world_x, header_world_x - 84);
        max_world_x = Math.max(max_world_x, header_world_x + 84);
        min_world_y = Math.min(min_world_y, header_world_y - BRANCH_HEADER_HALF_HEIGHT - 16);
        max_world_y = Math.max(max_world_y, header_world_y + BRANCH_HEADER_HALF_HEIGHT + 16);
      }

      frame_world_bounds(min_world_x, max_world_x, min_world_y, max_world_y, 1.05, 0.42);
    },
    [all_nodes, categories, frame_world_bounds, handle_fit_all]
  );

  // Frame cleanly around the Hub / Weapons core on first open so cards are sharp immediately
  useEffect(() => {
    if (
      has_initialized_camera_ref.current ||
      active_tab !== 'shipments' ||
      shipment_view_mode !== 'tree' ||
      all_nodes.length === 0
    ) {
      return;
    }
    const frame_id = window.requestAnimationFrame(() => {
      if (!viewport_ref.current) return;
      has_initialized_camera_ref.current = true;
      center_on_world_point(map_world_x(420), map_world_y(300), 0.72);
    });
    return () => window.cancelAnimationFrame(frame_id);
  }, [active_tab, shipment_view_mode, all_nodes.length, center_on_world_point]);

  // Non-passive wheel zoom centered on the cursor position
  useEffect(() => {
    const container_element = viewport_ref.current;
    if (!container_element || active_tab !== 'shipments' || shipment_view_mode !== 'tree') {
      return;
    }

    const handle_wheel = (event: WheelEvent) => {
      event.preventDefault();
      const bounds_rect = container_element.getBoundingClientRect();
      const cursor_x = event.clientX - bounds_rect.left;
      const cursor_y = event.clientY - bounds_rect.top;
      const zoom_multiplier = event.deltaY < 0 ? 1.12 : 0.89;

      set_camera((previous_camera) => {
        const next_zoom = Math.max(
          MIN_ZOOM,
          Math.min(MAX_ZOOM, Number((previous_camera.zoom * zoom_multiplier).toFixed(3)))
        );
        const world_focus_x = (cursor_x - previous_camera.pan_x) / previous_camera.zoom;
        const world_focus_y = (cursor_y - previous_camera.pan_y) / previous_camera.zoom;
        return {
          zoom: next_zoom,
          pan_x: cursor_x - world_focus_x * next_zoom,
          pan_y: cursor_y - world_focus_y * next_zoom,
        };
      });
    };

    container_element.addEventListener('wheel', handle_wheel, { passive: false });
    return () => container_element.removeEventListener('wheel', handle_wheel);
  }, [active_tab, shipment_view_mode]);

  const handle_zoom_button = (zoom_delta: number) => {
    const container_element = viewport_ref.current;
    if (!container_element) return;
    const bounds_rect = container_element.getBoundingClientRect();
    const center_x = bounds_rect.width / 2;
    const center_y = bounds_rect.height / 2;

    set_camera((previous_camera) => {
      const next_zoom = Math.max(
        MIN_ZOOM,
        Math.min(MAX_ZOOM, Number((previous_camera.zoom + zoom_delta).toFixed(3)))
      );
      const world_focus_x = (center_x - previous_camera.pan_x) / previous_camera.zoom;
      const world_focus_y = (center_y - previous_camera.pan_y) / previous_camera.zoom;
      return {
        zoom: next_zoom,
        pan_x: center_x - world_focus_x * next_zoom,
        pan_y: center_y - world_focus_y * next_zoom,
      };
    });
  };

  const handle_pointer_down = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    suppress_node_click_ref.current = false;
    drag_origin_ref.current = {
      pointer_id: event.pointerId,
      start_client_x: event.clientX,
      start_client_y: event.clientY,
      start_pan_x: camera.pan_x,
      start_pan_y: camera.pan_y,
      moved_beyond_threshold: false,
    };
  };

  const handle_pointer_move = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag_origin = drag_origin_ref.current;
    if (!drag_origin || drag_origin.pointer_id !== event.pointerId) return;

    const delta_x = event.clientX - drag_origin.start_client_x;
    const delta_y = event.clientY - drag_origin.start_client_y;

    if (!drag_origin.moved_beyond_threshold) {
      if (Math.hypot(delta_x, delta_y) < DRAG_THRESHOLD_PX) return;
      drag_origin.moved_beyond_threshold = true;
      suppress_node_click_ref.current = true;
      set_is_dragging(true);
      event.currentTarget.setPointerCapture(event.pointerId);
    }

    set_camera((previous_camera) => ({
      zoom: previous_camera.zoom,
      pan_x: drag_origin.start_pan_x + delta_x,
      pan_y: drag_origin.start_pan_y + delta_y,
    }));
  };

  const handle_pointer_up = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag_origin = drag_origin_ref.current;
    if (!drag_origin || drag_origin.pointer_id !== event.pointerId) return;
    if (drag_origin.moved_beyond_threshold && event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    drag_origin_ref.current = null;
    set_is_dragging(false);
  };

  const normalized_search = search_text.trim().toLowerCase();

  const filtered_nodes = all_nodes.filter((node) => {
    if (shipment_category !== 'ALL' && node.category !== shipment_category) return false;
    if (shipment_tier !== 'ALL' && String(node.tier ?? 'base') !== shipment_tier) return false;
    if (normalized_search && !node.name.toLowerCase().includes(normalized_search)) return false;
    return true;
  });
  const matching_node_id_set = new Set(filtered_nodes.map((node) => node.id));

  const selected_node = selected_node_id ? (node_by_id.get(selected_node_id) ?? null) : null;
  const selected_chain: MetaforgeShipmentNode[] = [];
  const selected_chain_ids = new Set<string>();
  const direct_unlock_ids = new Set<string>(selected_node?.unlocks ?? []);
  if (selected_node) {
    const visited_ids = new Set<string>();
    const collect_chain = (current_node: MetaforgeShipmentNode) => {
      if (visited_ids.has(current_node.id)) return;
      visited_ids.add(current_node.id);
      for (const required_id of current_node.requires) {
        const required_node = node_by_id.get(required_id);
        if (required_node) collect_chain(required_node);
      }
      selected_chain.push(current_node);
      selected_chain_ids.add(current_node.id);
    };
    collect_chain(selected_node);
  }
  const chain_total_cost = selected_chain.reduce((sum, node) => sum + (node.cost ?? 0), 0);
  const chain_max_years = selected_chain.reduce(
    (max_years, node) => Math.max(max_years, node.years ?? 0),
    0
  );

  // Build layered orthogonal SVG paths so highlighted paths always render cleanly on top
  const connector_layers = useMemo(() => {
    const trunk_paths: ConnectorPathItem[] = [];
    const default_paths: ConnectorPathItem[] = [];
    const unlock_paths: ConnectorPathItem[] = [];
    const chain_paths: ConnectorPathItem[] = [];

    const hub_x = map_world_x(HUB_WORLD_X);
    const hub_y = map_world_y(HUB_WORLD_Y);
    const upper_bus_y = map_world_y(-165);
    const lower_bus_y = map_world_y(165);

    const upper_categories = categories.filter((category) => category.up);
    const lower_categories = categories.filter((category) => !category.up);

    if (upper_categories.length > 0) {
      const upper_min_x = Math.min(...upper_categories.map((cat) => map_world_x(cat.x)));
      const upper_max_x = Math.max(...upper_categories.map((cat) => map_world_x(cat.x)));
      trunk_paths.push({
        key: 'hub-spine-upper',
        path_data: `M ${hub_x} ${hub_y - 18} L ${hub_x} ${upper_bus_y}`,
        variant: 'trunk',
      });
      trunk_paths.push({
        key: 'bus-rail-upper',
        path_data: `M ${upper_min_x} ${upper_bus_y} L ${upper_max_x} ${upper_bus_y}`,
        variant: 'trunk',
      });
    }

    if (lower_categories.length > 0) {
      const lower_min_x = Math.min(...lower_categories.map((cat) => map_world_x(cat.x)));
      const lower_max_x = Math.max(...lower_categories.map((cat) => map_world_x(cat.x)));
      trunk_paths.push({
        key: 'hub-spine-lower',
        path_data: `M ${hub_x} ${hub_y + 18} L ${hub_x} ${lower_bus_y}`,
        variant: 'trunk',
      });
      trunk_paths.push({
        key: 'bus-rail-lower',
        path_data: `M ${lower_min_x} ${lower_bus_y} L ${lower_max_x} ${lower_bus_y}`,
        variant: 'trunk',
      });
    }

    for (const category of categories) {
      const category_x = map_world_x(category.x);
      const bus_y = category.up ? upper_bus_y : lower_bus_y;
      const header_y = map_world_y(category.up ? -215 : 215);
      const header_bus_edge_y = category.up
        ? header_y + BRANCH_HEADER_HALF_HEIGHT
        : header_y - BRANCH_HEADER_HALF_HEIGHT;
      trunk_paths.push({
        key: `bus-to-${category.id}`,
        path_data: `M ${category_x} ${bus_y} L ${category_x} ${header_bus_edge_y}`,
        variant: 'trunk',
      });

      const header_tree_edge_y = category.up
        ? header_y - BRANCH_HEADER_HALF_HEIGHT
        : header_y + BRANCH_HEADER_HALF_HEIGHT;
      const root_elbow_y = map_world_y(category.up ? -285 : 285);

      for (const node of all_nodes) {
        if (
          node.category !== category.id ||
          node.requires.length > 0 ||
          typeof node.x !== 'number' ||
          typeof node.y !== 'number' ||
          Math.abs(node.y) !== 360
        ) {
          continue;
        }
        const root_x = map_world_x(node.x);
        const root_edge_y = map_world_y(node.y) + (category.up ? CARD_HEIGHT / 2 : -CARD_HEIGHT / 2);
        const path_data =
          root_x === category_x
            ? `M ${category_x} ${header_tree_edge_y} L ${root_x} ${root_edge_y}`
            : `M ${category_x} ${header_tree_edge_y} L ${category_x} ${root_elbow_y} L ${root_x} ${root_elbow_y} L ${root_x} ${root_edge_y}`;
        trunk_paths.push({
          key: `${category.id}->${node.id}`,
          path_data,
          variant: 'trunk',
        });
      }
    }

    for (const node of all_nodes) {
      if (typeof node.x !== 'number' || typeof node.y !== 'number') continue;
      const child_center_x = map_world_x(node.x);
      const child_center_y = map_world_y(node.y);

      for (const required_id of node.requires) {
        const parent_node = node_by_id.get(required_id);
        if (!parent_node || typeof parent_node.x !== 'number' || typeof parent_node.y !== 'number') {
          continue;
        }
        const parent_center_x = map_world_x(parent_node.x);
        const parent_center_y = map_world_y(parent_node.y);
        const goes_up = node.y < parent_node.y;

        const start_y = parent_center_y + (goes_up ? -CARD_HEIGHT / 2 : CARD_HEIGHT / 2);
        const end_y = child_center_y + (goes_up ? CARD_HEIGHT / 2 : -CARD_HEIGHT / 2);
        const elbow_y = parent_center_y + (goes_up ? -72 : 72);
        const path_data =
          parent_center_x === child_center_x
            ? `M ${parent_center_x} ${start_y} L ${child_center_x} ${end_y}`
            : `M ${parent_center_x} ${start_y} L ${parent_center_x} ${elbow_y} L ${child_center_x} ${elbow_y} L ${child_center_x} ${end_y}`;

        const is_chain_edge =
          selected_chain_ids.has(node.id) && selected_chain_ids.has(parent_node.id);
        const is_unlock_edge =
          selected_node?.id === parent_node.id && direct_unlock_ids.has(node.id);

        if (is_chain_edge) {
          chain_paths.push({ key: `${required_id}->${node.id}`, path_data, variant: 'chain' });
        } else if (is_unlock_edge) {
          unlock_paths.push({ key: `${required_id}->${node.id}`, path_data, variant: 'unlock' });
        } else {
          default_paths.push({ key: `${required_id}->${node.id}`, path_data, variant: 'default' });
        }
      }
    }

    return [...trunk_paths, ...default_paths, ...unlock_paths, ...chain_paths];
  }, [all_nodes, categories, node_by_id, selected_chain_ids, direct_unlock_ids, selected_node]);

  const heist_types = Array.from(
    new Set((reference?.heists ?? []).map((heist) => heist.type))
  ).sort();
  const filtered_heists = (reference?.heists ?? []).filter((heist) => {
    if (heist_type_filter !== 'ALL' && heist.type !== heist_type_filter) return false;
    if (
      normalized_search &&
      !`${heist.name} ${heist.type} ${heist.description}`.toLowerCase().includes(normalized_search)
    ) {
      return false;
    }
    return true;
  });

  const handle_select_and_focus_node = (target_node: MetaforgeShipmentNode) => {
    set_selected_node_id(target_node.id);
    if (typeof target_node.x === 'number' && typeof target_node.y === 'number') {
      center_on_world_point(map_world_x(target_node.x), map_world_y(target_node.y));
    }
  };

  return (
    <section className="flex flex-col gap-4">
      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-panel)] p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-white">Shipments &amp; Heists</h2>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)] tabular-nums">
              {all_nodes.length || 173} unlock nodes · {reference?.heists.length ?? 28} heist
              locations
            </p>
          </div>
          <div className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-inset)] p-0.5 text-xs">
            <button
              type="button"
              onClick={() => set_active_tab('shipments')}
              className={`emil-press inline-flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-1.5 font-medium ${
                active_tab === 'shipments'
                  ? 'bg-white/[0.1] text-white'
                  : 'text-[var(--text-secondary)] hover:text-white'
              }`}
            >
              <GitBranch className="h-3.5 w-3.5" />
              Shipments ({all_nodes.length || 173})
            </button>
            <button
              type="button"
              onClick={() => set_active_tab('heists')}
              className={`emil-press inline-flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-1.5 font-medium ${
                active_tab === 'heists'
                  ? 'bg-white/[0.1] text-white'
                  : 'text-[var(--text-secondary)] hover:text-white'
              }`}
            >
              <Landmark className="h-3.5 w-3.5" />
              Heists ({reference?.heists.length ?? 28})
            </button>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <label className="relative min-w-[200px] flex-1">
            <Search className="pointer-events-none absolute top-2 left-3 h-3.5 w-3.5 text-[var(--text-muted)]" />
            <input
              type="search"
              value={search_text}
              onChange={(event) => set_search_text(event.target.value)}
              placeholder={
                active_tab === 'shipments'
                  ? 'Search shipment nodes...'
                  : 'Search heists, keys, loot...'
              }
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-inset)] py-1.5 pr-3 pl-9 text-xs text-white placeholder:text-[var(--text-muted)] focus:border-[var(--border-strong)]"
            />
          </label>

          {active_tab === 'shipments' ? (
            <>
              <select
                value={shipment_tier}
                onChange={(event) => set_shipment_tier(event.target.value)}
                aria-label="Filter shipment tier"
                className="emil-press cursor-pointer rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-3 py-1.5 text-xs text-white"
              >
                <option value="ALL">All tiers</option>
                <option value="base">Base tier</option>
                <option value="1">Tier I</option>
                <option value="2">Tier II</option>
                <option value="3">Tier III</option>
              </select>
              <div className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-inset)] p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => set_shipment_view_mode('tree')}
                  className={`emil-press cursor-pointer rounded px-2.5 py-1 font-medium ${
                    shipment_view_mode === 'tree'
                      ? 'bg-white/[0.1] text-white'
                      : 'text-[var(--text-secondary)] hover:text-white'
                  }`}
                >
                  Tree
                </button>
                <button
                  type="button"
                  onClick={() => set_shipment_view_mode('table')}
                  className={`emil-press cursor-pointer rounded px-2.5 py-1 font-medium ${
                    shipment_view_mode === 'table'
                      ? 'bg-white/[0.1] text-white'
                      : 'text-[var(--text-secondary)] hover:text-white'
                  }`}
                >
                  Table
                </button>
              </div>
            </>
          ) : (
            <select
              value={heist_type_filter}
              onChange={(event) => set_heist_type_filter(event.target.value)}
              aria-label="Filter heist type"
              className="emil-press cursor-pointer rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-3 py-1.5 text-xs text-white"
            >
              <option value="ALL">All heist types</option>
              {heist_types.map((type_name) => (
                <option key={type_name} value={type_name}>
                  {type_name}
                </option>
              ))}
            </select>
          )}
        </div>

        {active_tab === 'shipments' && categories.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => handle_focus_branch('ALL')}
              className={`emil-press inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium tabular-nums ${
                shipment_category === 'ALL'
                  ? 'border-white/30 bg-white/[0.1] text-white'
                  : 'border-[var(--border-subtle)] bg-[var(--surface-inset)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-white'
              }`}
            >
              All branches
              <span className="font-mono-code text-[10px] text-[var(--text-muted)]">
                {all_nodes.length}
              </span>
            </button>
            {categories.map((category) => {
              const is_active = shipment_category === category.id;
              const branch_count = branch_node_counts.get(category.id) ?? 0;
              return (
                <button
                  key={category.id}
                  type="button"
                  onClick={() => handle_focus_branch(category.id)}
                  className={`emil-press inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium tabular-nums ${
                    is_active
                      ? 'border-amber-400/50 bg-amber-500/12 text-amber-200'
                      : 'border-[var(--border-subtle)] bg-[var(--surface-inset)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-white'
                  }`}
                >
                  {SHIPMENT_BRANCH_ICON_SLUGS[category.id] && (
                    <MetaforgeItemImage
                      icon_slug={SHIPMENT_BRANCH_ICON_SLUGS[category.id]}
                      alt_text={category.label}
                      className="h-4 w-4 shrink-0"
                    />
                  )}
                  <span>{category.label}</span>
                  <span className="font-mono-code text-[10px] text-[var(--text-muted)]">
                    {branch_count}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {active_tab === 'shipments' ? (
        <div className="flex flex-col gap-3">
          {selected_node && (
            <div className="rounded-xl border border-[var(--border-strong)] bg-[var(--surface-panel)] p-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="flex items-center gap-2 text-sm font-medium text-white">
                  <MetaforgeItemImage
                    icon_slug={selected_node.item}
                    alt_text={selected_node.name}
                    className="h-6 w-6 shrink-0"
                  />
                  {selected_node.name}
                </h3>
                <div className="flex flex-wrap items-center gap-3 font-mono-code text-[var(--text-secondary)] tabular-nums">
                  <span>
                    Total:{' '}
                    <strong className="font-medium text-amber-300">
                      ${chain_total_cost.toLocaleString()}
                    </strong>
                  </span>
                  {chain_max_years > 0 && <span>Jail: {chain_max_years} yrs</span>}
                  {selected_node.slug && (
                    <button
                      type="button"
                      onClick={() => set_active_item_slug(selected_node.slug)}
                      className="emil-press cursor-pointer rounded-md border border-[var(--border-strong)] bg-white/[0.06] px-2.5 py-1 font-sans text-[11px] font-medium text-white hover:bg-white/[0.12]"
                    >
                      Inspect item
                    </button>
                  )}
                </div>
              </div>
              <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                {selected_chain.map((chain_node, chain_index) => (
                  <React.Fragment key={chain_node.id}>
                    <button
                      type="button"
                      onClick={() => handle_select_and_focus_node(chain_node)}
                      className={`emil-press inline-flex cursor-pointer items-center gap-1 rounded-md border px-2 py-1 text-[11px] ${
                        chain_node.id === selected_node.id
                          ? 'border-amber-400/50 bg-amber-500/10 font-medium text-amber-200'
                          : 'border-[var(--border-subtle)] bg-[var(--surface-inset)] text-[var(--text-secondary)] hover:text-white'
                      }`}
                    >
                      <MetaforgeItemImage
                        icon_slug={chain_node.item}
                        alt_text={chain_node.name}
                        className="h-4 w-4 shrink-0"
                      />
                      {chain_node.name}
                    </button>
                    {chain_index < selected_chain.length - 1 && (
                      <ArrowRight className="h-3 w-3 text-[var(--text-muted)]" />
                    )}
                  </React.Fragment>
                ))}
              </div>
            </div>
          )}

          {shipment_view_mode === 'tree' ? (
            <div className="flex flex-col gap-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--text-muted)]">
                <span>
                  Drag to pan · Scroll to zoom · Double-click a node to inspect · Amber =
                  prerequisites · Sky = unlocks
                </span>
                <div className="inline-flex items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-panel)]">
                  <button
                    type="button"
                    onClick={() => handle_zoom_button(-0.15)}
                    aria-label="Zoom out shipments tree"
                    className="emil-press cursor-pointer p-1.5 text-[var(--text-secondary)] hover:text-white"
                  >
                    <ZoomOut className="h-3.5 w-3.5" />
                  </button>
                  <span className="min-w-11 text-center font-mono-code text-white tabular-nums">
                    {Math.round(camera.zoom * 100)}%
                  </span>
                  <button
                    type="button"
                    onClick={() => handle_zoom_button(0.15)}
                    aria-label="Zoom in shipments tree"
                    className="emil-press cursor-pointer p-1.5 text-[var(--text-secondary)] hover:text-white"
                  >
                    <ZoomIn className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={handle_fit_all}
                    title="Fit all branches"
                    aria-label="Fit all shipments branches"
                    className="emil-press inline-flex cursor-pointer items-center gap-1 border-l border-[var(--border-subtle)] px-2 py-1.5 text-[var(--text-secondary)] hover:text-white"
                  >
                    <Maximize2 className="h-3 w-3" />
                    Fit
                  </button>
                  <button
                    type="button"
                    onClick={handle_focus_hub}
                    title="Center on Shipments Hub"
                    aria-label="Center shipments tree on hub"
                    className="emil-press inline-flex cursor-pointer items-center gap-1 border-l border-[var(--border-subtle)] px-2 py-1.5 text-[var(--text-secondary)] hover:text-white"
                  >
                    <Crosshair className="h-3 w-3" />
                    Hub
                  </button>
                  <button
                    type="button"
                    onClick={() => handle_focus_branch('ALL')}
                    title="Reset branch filter"
                    aria-label="Reset shipments tree view"
                    className="emil-press cursor-pointer border-l border-[var(--border-subtle)] p-1.5 text-[var(--text-secondary)] hover:text-white"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div
                ref={viewport_ref}
                onPointerDown={handle_pointer_down}
                onPointerMove={handle_pointer_move}
                onPointerUp={handle_pointer_up}
                onPointerCancel={handle_pointer_up}
                className={`blueprint-grid-bg relative h-[620px] w-full overflow-hidden rounded-xl border border-[var(--border-subtle)] select-none ${
                  is_dragging ? 'cursor-grabbing' : 'cursor-grab'
                }`}
              >
                <div
                  className="relative origin-top-left"
                  style={{
                    width: `${WORLD_WIDTH}px`,
                    height: `${WORLD_HEIGHT}px`,
                    transform: `translate3d(${camera.pan_x}px, ${camera.pan_y}px, 0) scale(${camera.zoom})`,
                    transition: is_dragging ? 'none' : 'transform 280ms var(--ease-out)',
                  }}
                >
                  <svg
                    width={WORLD_WIDTH}
                    height={WORLD_HEIGHT}
                    className="pointer-events-none absolute inset-0"
                  >
                    {connector_layers.map((connector) => {
                      const stroke_color =
                        connector.variant === 'chain'
                          ? '#fbbf24'
                          : connector.variant === 'unlock'
                            ? '#38bdf8'
                            : connector.variant === 'trunk'
                              ? 'rgba(255,255,255,0.22)'
                              : 'rgba(255,255,255,0.14)';
                      const stroke_width =
                        connector.variant === 'chain'
                          ? 3
                          : connector.variant === 'unlock'
                            ? 2.5
                            : connector.variant === 'trunk'
                              ? 1.75
                              : 1.4;
                      return (
                        <path
                          key={connector.key}
                          d={connector.path_data}
                          fill="none"
                          stroke={stroke_color}
                          strokeWidth={stroke_width}
                          strokeLinejoin="round"
                          strokeLinecap="round"
                        />
                      );
                    })}
                  </svg>

                  <button
                    type="button"
                    onClick={() => {
                      if (suppress_node_click_ref.current) return;
                      handle_focus_hub();
                    }}
                    style={{
                      left: `${map_world_x(HUB_WORLD_X)}px`,
                      top: `${map_world_y(HUB_WORLD_Y)}px`,
                    }}
                    className="absolute z-20 inline-flex h-[36px] -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center gap-2 rounded-full border border-white/25 bg-[#18181b] px-4 text-xs font-semibold text-white shadow-lg hover:border-white/45"
                  >
                    <GitBranch className="h-3.5 w-3.5 text-amber-300" />
                    Shipments Hub
                  </button>

                  {categories.map((category) => {
                    const is_branch_focused = shipment_category === category.id;
                    return (
                      <button
                        key={category.id}
                        type="button"
                        onClick={() => {
                          if (suppress_node_click_ref.current) return;
                          handle_focus_branch(category.id);
                        }}
                        style={{
                          left: `${map_world_x(category.x)}px`,
                          top: `${map_world_y(category.up ? -215 : 215)}px`,
                          height: `${BRANCH_HEADER_HALF_HEIGHT * 2}px`,
                        }}
                        className={`absolute z-20 inline-flex -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center gap-1.5 rounded-md border px-2.5 text-[11px] font-semibold tracking-wide uppercase ${
                          is_branch_focused
                            ? 'border-amber-400/60 bg-amber-500/15 text-amber-200'
                            : 'border-white/15 bg-[#141417] text-zinc-200 hover:border-white/35 hover:text-white'
                        }`}
                      >
                        {SHIPMENT_BRANCH_ICON_SLUGS[category.id] && (
                          <MetaforgeItemImage
                            icon_slug={SHIPMENT_BRANCH_ICON_SLUGS[category.id]}
                            alt_text={category.label}
                            className="h-4 w-4 shrink-0"
                          />
                        )}
                        <span>{category.label}</span>
                      </button>
                    );
                  })}

                  {all_nodes.map((node) => {
                    if (typeof node.x !== 'number' || typeof node.y !== 'number') return null;
                    const is_selected = node.id === selected_node?.id;
                    const is_in_chain = selected_chain_ids.has(node.id);
                    const is_direct_unlock = direct_unlock_ids.has(node.id);
                    const is_matching = matching_node_id_set.has(node.id);
                    const rarity_hex =
                      (node.rarity && RARITY_BORDER_HEX[node.rarity]) || '#52525b';
                    const node_border_color = is_selected
                      ? '#fafafa'
                      : is_in_chain
                        ? '#fbbf24'
                        : is_direct_unlock
                          ? '#38bdf8'
                          : rarity_hex;

                    return (
                      <button
                        key={node.id}
                        type="button"
                        data-shipment-node-id={node.id}
                        onClick={() => {
                          if (suppress_node_click_ref.current) return;
                          set_selected_node_id(node.id);
                        }}
                        onDoubleClick={() => {
                          if (suppress_node_click_ref.current) return;
                          if (node.slug) set_active_item_slug(node.slug);
                        }}
                        title={`${node.name}${node.cost !== null ? ` — $${node.cost.toLocaleString()}` : ''}${node.years > 0 ? ` · ${node.years} yrs` : ''}`}
                        style={{
                          left: `${map_world_x(node.x)}px`,
                          top: `${map_world_y(node.y)}px`,
                          width: `${CARD_WIDTH}px`,
                          height: `${CARD_HEIGHT}px`,
                          borderColor: node_border_color,
                          transition: 'opacity 150ms ease, transform 160ms var(--ease-out)',
                        }}
                        className={`absolute flex -translate-x-1/2 -translate-y-1/2 cursor-pointer flex-col items-center justify-between rounded-lg border bg-[#111113] px-1.5 py-1.5 text-center active:scale-95 ${
                          is_selected
                            ? 'z-30 ring-1 ring-white'
                            : is_in_chain || is_direct_unlock
                              ? 'z-20'
                              : 'z-10'
                        } ${is_matching ? 'opacity-100' : 'opacity-25 hover:opacity-80'}`}
                      >
                        <MetaforgeItemImage
                          icon_slug={node.item}
                          alt_text={node.name}
                          className="h-8 w-8 shrink-0"
                        />
                        <span className="line-clamp-1 w-full text-[10px] leading-tight font-medium text-white">
                          {node.name}
                        </span>
                        <span className="flex w-full items-center justify-center gap-1 font-mono-code text-[9px] leading-none text-[var(--text-secondary)] tabular-nums">
                          <span>{format_compact_cost(node.cost)}</span>
                          {node.years > 0 && (
                            <span className="rounded bg-amber-500/15 px-1 py-0.5 text-[8px] font-medium text-amber-300">
                              {node.years}y
                            </span>
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-panel)]">
              <table className="w-full min-w-[760px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--border-subtle)] bg-[var(--surface-inset)] font-medium text-[var(--text-muted)]">
                    <th className="px-3 py-2.5">Node</th>
                    <th className="px-3 py-2.5">Branch</th>
                    <th className="px-3 py-2.5">Tier</th>
                    <th className="px-3 py-2.5 text-right">Research</th>
                    <th className="px-3 py-2.5 text-right">Buy</th>
                    <th className="px-3 py-2.5 text-right">Jail yrs</th>
                    <th className="px-3 py-2.5 text-right">Prereqs</th>
                    <th className="px-3 py-2.5 text-right">Item</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered_nodes.map((node) => {
                    const branch_label =
                      categories.find((category) => category.id === node.category)?.label ??
                      node.category;
                    return (
                      <tr
                        key={node.id}
                        onClick={() => set_selected_node_id(node.id)}
                        className={`cursor-pointer border-b border-[var(--border-subtle)] last:border-b-0 hover:bg-white/[0.03] ${
                          selected_node_id === node.id ? 'bg-white/[0.05]' : ''
                        }`}
                      >
                        <td className="px-3 py-2 font-medium text-white">
                          <div className="flex items-center gap-2">
                            <MetaforgeItemImage
                              icon_slug={node.item}
                              alt_text={node.name}
                              className="h-6 w-6 shrink-0"
                            />
                            <span>{node.name}</span>
                          </div>
                        </td>
                        <td className="px-3 py-2 text-[var(--text-secondary)]">{branch_label}</td>
                        <td className="px-3 py-2 font-mono-code text-[var(--text-secondary)] tabular-nums">
                          {node.tier !== null ? `Tier ${node.tier}` : 'Base'}
                        </td>
                        <td className="px-3 py-2 text-right font-mono-code text-amber-300 tabular-nums">
                          {node.cost !== null ? `$${node.cost.toLocaleString()}` : '—'}
                        </td>
                        <td className="px-3 py-2 text-right font-mono-code text-emerald-400 tabular-nums">
                          {node.buy !== null ? `$${node.buy.toLocaleString()}` : '—'}
                        </td>
                        <td className="px-3 py-2 text-right font-mono-code text-[var(--text-secondary)] tabular-nums">
                          {node.years > 0 ? `${node.years}` : '0'}
                        </td>
                        <td className="px-3 py-2 text-right font-mono-code text-[var(--text-muted)] tabular-nums">
                          {node.requires.length}
                        </td>
                        <td className="px-3 py-2 text-right">
                          {node.slug && (
                            <button
                              type="button"
                              onClick={(event) => {
                                event.stopPropagation();
                                set_active_item_slug(node.slug);
                              }}
                              className="emil-press cursor-pointer rounded border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-white"
                            >
                              Inspect
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {filtered_heists.map((heist) => (
            <article
              key={heist.id}
              className="flex flex-col gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-panel)] p-4 text-xs"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-white">{heist.name}</h3>
                  <span className="mt-0.5 inline-block rounded border border-white/[0.08] bg-white/[0.04] px-1.5 py-0.5 font-mono-code text-[10px] text-[var(--text-secondary)] capitalize">
                    {heist.type}
                  </span>
                </div>
                {heist.potential !== null && (
                  <div className="text-right">
                    <div className="text-[10px] text-[var(--text-muted)]">Potential</div>
                    <div className="font-mono-code text-sm font-semibold text-emerald-400 tabular-nums">
                      ${heist.potential.toLocaleString()}
                    </div>
                  </div>
                )}
              </div>

              <p className="prose-measure text-[var(--text-secondary)]">{heist.description}</p>

              <div className="flex flex-wrap items-center gap-3 font-mono-code text-[11px] text-[var(--text-muted)] tabular-nums">
                <span className="inline-flex items-center gap-1">
                  <Camera className="h-3.5 w-3.5" />
                  {heist.security.cameras} {pluralize(heist.security.cameras, 'cam', 'cams')}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Bell className="h-3.5 w-3.5" />
                  {heist.security.alarms} {pluralize(heist.security.alarms, 'panel', 'panels')}
                </span>
                {heist.openSeconds !== null && (
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" />
                    {heist.openSeconds}s
                  </span>
                )}
                {heist.guaranteed?.value && (
                  <span className="text-emerald-400">
                    Guaranteed: ${heist.guaranteed.value[0].toLocaleString()}–$
                    {heist.guaranteed.value[1].toLocaleString()}
                  </span>
                )}
              </div>

              {heist.gear.length > 0 && (
                <div className="border-t border-[var(--border-subtle)] pt-2">
                  <div className="mb-1 text-[10px] font-medium text-[var(--text-muted)]">
                    Required gear &amp; keys
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {heist.gear.map((gear_item) => (
                      <button
                        key={`${heist.id}-${gear_item.id}`}
                        type="button"
                        onClick={() => set_active_item_slug(gear_item.slug)}
                        className="emil-press inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-2 py-0.5 text-[11px] text-zinc-200 hover:border-[var(--border-strong)]"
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

              {heist.bestFind && (
                <div className="flex items-center justify-between border-t border-[var(--border-subtle)] pt-2 text-[11px]">
                  <span className="text-[var(--text-muted)]">Best find</span>
                  <button
                    type="button"
                    onClick={() => set_active_item_slug(heist.bestFind!.slug)}
                    className="emil-press inline-flex cursor-pointer items-center gap-1.5 font-medium text-white hover:underline"
                  >
                    <MetaforgeItemImage
                      icon_slug={heist.bestFind.icon}
                      alt_text={heist.bestFind.name}
                      className="h-5 w-5 shrink-0"
                    />
                    {heist.bestFind.name}
                    {heist.bestFind.sell !== null ? (
                      <span className="font-mono-code text-emerald-400 tabular-nums">
                        (${heist.bestFind.sell.toLocaleString()})
                      </span>
                    ) : null}
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>
      )}

      <MetaforgeItemDetailDrawer
        item_slug={active_item_slug}
        on_close={() => set_active_item_slug(null)}
        on_select_item_slug={set_active_item_slug}
      />
    </section>
  );
}
