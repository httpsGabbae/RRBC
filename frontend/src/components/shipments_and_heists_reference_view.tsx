import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  GitBranch,
  Landmark,
  Search,
  Camera,
  Bell,
  Clock,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Check,
  Trash2,
  X,
  Banknote,
  Info,
} from 'lucide-react';
import type {
  MetaforgeReferenceBundle,
  MetaforgeShipmentNode,
} from '../../../backend/src/knowledge_database_types.ts';
import {
  calculate_shipment_plan_totals,
  toggle_shipment_plan_node,
} from '../../../backend/src/knowledge_database_service.ts';
import { fetch_metaforge_reference_bundle } from '../services/companion_api_client.ts';
import { MetaforgeItemDetailDrawer } from './metaforge_item_detail_drawer.tsx';
import { MetaforgeItemImage } from './metaforge_item_image.tsx';

// shortcut: hotlinks static.metaforge.app shipment branch artwork for private preview use; replace with licensed local assets before public publish
const SHIPMENTS_ART_BASE_URL = 'https://static.metaforge.app/rob-run/shipments';
const SHIPMENTS_PLAN_STORAGE_KEY = 'rob_run_shipments_plan_v1';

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

const TIER_ROMAN_NUMERALS: Record<number, string> = {
  1: 'I',
  2: 'II',
  3: 'III',
};

const WORLD_MIN_X = -1700;
const WORLD_MAX_X = 3200;
const WORLD_MIN_Y = -1260;
const WORLD_MAX_Y = 1440;
const WORLD_SCALE_Y = 0.86;
const WORLD_WIDTH = WORLD_MAX_X - WORLD_MIN_X;
const WORLD_HEIGHT = (WORLD_MAX_Y - WORLD_MIN_Y) * WORLD_SCALE_Y;

const CARD_WIDTH = 104;
const CARD_HEIGHT = 82;
const BRANCH_HEADER_HALF_HEIGHT = 28;
const HUB_WORLD_X = -30;
const HUB_WORLD_Y = 0;
const MIN_ZOOM = 0.2;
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

function read_saved_plan_ids(): string[] {
  try {
    const raw = window.localStorage.getItem(SHIPMENTS_PLAN_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((entry): entry is string => typeof entry === 'string')
      : [];
  } catch {
    return [];
  }
}

interface ViewportCamera {
  pan_x: number;
  pan_y: number;
  zoom: number;
}

interface ConnectorPathItem {
  key: string;
  path_data: string;
  variant: 'trunk' | 'default' | 'plan' | 'hover';
}

function ShipmentArtImage({
  art_slug,
  fallback_icon_slug,
  alt_text,
  className,
}: {
  art_slug: string;
  fallback_icon_slug?: string;
  alt_text: string;
  className: string;
}): React.ReactElement {
  const [failed, set_failed] = useState<boolean>(false);
  if (failed && fallback_icon_slug) {
    return (
      <MetaforgeItemImage
        icon_slug={fallback_icon_slug}
        alt_text={alt_text}
        className={className}
      />
    );
  }
  return (
    <img
      src={`${SHIPMENTS_ART_BASE_URL}/${art_slug}.webp`}
      alt={alt_text}
      referrerPolicy="no-referrer"
      onError={() => set_failed(true)}
      className={className}
    />
  );
}

interface ShipmentsAndHeistsReferenceViewProps {
  mode?: 'shipments' | 'heists';
}

export function ShipmentsAndHeistsReferenceView({
  mode = 'shipments',
}: ShipmentsAndHeistsReferenceViewProps): React.ReactElement {
  const active_tab = mode;
  const [shipment_view_mode, set_shipment_view_mode] = useState<'tree' | 'table'>('tree');
  const [reference, set_reference] = useState<MetaforgeReferenceBundle | null>(null);
  const [search_text, set_search_text] = useState<string>('');
  const [shipment_category, set_shipment_category] = useState<string>('ALL');
  const [shipment_tier, set_shipment_tier] = useState<string>('ALL');
  const [only_plan_visible, set_only_plan_visible] = useState<boolean>(false);
  const [plan_node_ids, set_plan_node_ids] = useState<string[]>(() =>
    typeof window !== 'undefined' ? read_saved_plan_ids() : []
  );
  const [hovered_node_id, set_hovered_node_id] = useState<string | null>(null);
  const [heist_type_filter, set_heist_type_filter] = useState<string>('ALL');
  const [active_item_slug, set_active_item_slug] = useState<string | null>(null);

  const [camera, set_camera] = useState<ViewportCamera>({ pan_x: 0, pan_y: 0, zoom: 0.45 });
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
    });
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(SHIPMENTS_PLAN_STORAGE_KEY, JSON.stringify(plan_node_ids));
    } catch {
      // Ignore storage quota errors
    }
  }, [plan_node_ids]);

  const all_nodes = reference?.shipments.nodes ?? [];
  const categories = reference?.shipments.categories ?? [];
  const larry_info = reference?.shipments.larry ?? {
    name: 'Larry',
    text: 'A Black Market legend. Can bribe anyone and set up Shipments of any goods.',
  };

  const node_by_id = useMemo(
    () => new Map<string, MetaforgeShipmentNode>(all_nodes.map((node) => [node.id, node])),
    [all_nodes]
  );

  const plan_totals = useMemo(
    () => calculate_shipment_plan_totals(plan_node_ids, all_nodes),
    [plan_node_ids, all_nodes]
  );

  const planned_id_set = useMemo(
    () => new Set(plan_totals.ordered_nodes.map((node) => node.id)),
    [plan_totals.ordered_nodes]
  );

  const hovered_node = hovered_node_id ? (node_by_id.get(hovered_node_id) ?? null) : null;

  const hovered_chain_ids = useMemo(() => {
    const id_set = new Set<string>();
    if (!hovered_node) return id_set;
    const visit = (current: MetaforgeShipmentNode) => {
      if (id_set.has(current.id)) return;
      id_set.add(current.id);
      for (const req_id of current.requires) {
        const parent = node_by_id.get(req_id);
        if (parent) visit(parent);
      }
    };
    visit(hovered_node);
    return id_set;
  }, [hovered_node, node_by_id]);

  const hovered_total_to_reach = useMemo(() => {
    let total = 0;
    for (const node_id of hovered_chain_ids) {
      total += node_by_id.get(node_id)?.cost ?? 0;
    }
    return total;
  }, [hovered_chain_ids, node_by_id]);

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

      const padding_px = 42;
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
    set_shipment_category('ALL');
    frame_world_bounds(80, WORLD_WIDTH - 80, 60, WORLD_HEIGHT - 60, 0.9, MIN_ZOOM);
  }, [frame_world_bounds]);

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
        min_world_y = Math.min(min_world_y, node_world_y - CARD_HEIGHT / 2 - 20);
        max_world_y = Math.max(max_world_y, node_world_y + CARD_HEIGHT / 2 + 12);
      }

      if (category_meta) {
        const header_world_x = map_world_x(category_meta.x);
        const header_world_y = map_world_y(category_meta.up ? -215 : 215);
        min_world_x = Math.min(min_world_x, header_world_x - 68);
        max_world_x = Math.max(max_world_x, header_world_x + 68);
        min_world_y = Math.min(min_world_y, header_world_y - BRANCH_HEADER_HALF_HEIGHT - 12);
        max_world_y = Math.max(max_world_y, header_world_y + BRANCH_HEADER_HALF_HEIGHT + 12);
      }

      frame_world_bounds(min_world_x, max_world_x, min_world_y, max_world_y, 0.95, 0.36);
    },
    [all_nodes, categories, frame_world_bounds, handle_fit_all]
  );

  // Frame the Weapons branch & Larry hub cleanly on first open so cards are sharp immediately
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
      center_on_world_point(map_world_x(420), map_world_y(160), 0.48);
    });
    return () => window.cancelAnimationFrame(frame_id);
  }, [active_tab, shipment_view_mode, all_nodes.length, center_on_world_point]);

  // Non-passive wheel zoom centered on cursor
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

  const handle_toggle_node_in_plan = (node_id: string) => {
    set_plan_node_ids((previous_ids) =>
      toggle_shipment_plan_node(previous_ids, node_id, all_nodes)
    );
  };

  const normalized_search = search_text.trim().toLowerCase();

  const filtered_nodes = all_nodes.filter((node) => {
    if (only_plan_visible && plan_totals.shipment_count > 0 && !planned_id_set.has(node.id)) {
      return false;
    }
    if (shipment_category !== 'ALL' && node.category !== shipment_category) return false;
    if (shipment_tier !== 'ALL' && String(node.tier ?? 'base') !== shipment_tier) return false;
    if (normalized_search && !node.name.toLowerCase().includes(normalized_search)) return false;
    return true;
  });

  const search_matched_ids = useMemo(() => {
    const matched = new Set<string>();
    for (const node of all_nodes) {
      if (normalized_search && !node.name.toLowerCase().includes(normalized_search)) continue;
      if (shipment_tier !== 'ALL' && String(node.tier ?? 'base') !== shipment_tier) continue;
      matched.add(node.id);
    }
    return matched;
  }, [all_nodes, normalized_search, shipment_tier]);

  const connector_layers = useMemo(() => {
    const trunk_paths: ConnectorPathItem[] = [];
    const default_paths: ConnectorPathItem[] = [];
    const hover_paths: ConnectorPathItem[] = [];
    const plan_paths: ConnectorPathItem[] = [];

    const hub_x = map_world_x(HUB_WORLD_X);
    const hub_y = map_world_y(HUB_WORLD_Y);
    const upper_bus_y = map_world_y(-155);
    const lower_bus_y = map_world_y(155);

    const upper_categories = categories.filter((category) => category.up);
    const lower_categories = categories.filter((category) => !category.up);

    if (upper_categories.length > 0) {
      const upper_min_x = Math.min(...upper_categories.map((cat) => map_world_x(cat.x)));
      const upper_max_x = Math.max(...upper_categories.map((cat) => map_world_x(cat.x)));
      trunk_paths.push({
        key: 'hub-spine-upper',
        path_data: `M ${hub_x} ${hub_y - 32} L ${hub_x} ${upper_bus_y}`,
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
        path_data: `M ${hub_x} ${hub_y + 32} L ${hub_x} ${lower_bus_y}`,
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
        const root_edge_y =
          map_world_y(node.y) + (category.up ? CARD_HEIGHT / 2 : -CARD_HEIGHT / 2);
        const path_data =
          root_x === category_x
            ? `M ${category_x} ${header_tree_edge_y} L ${root_x} ${root_edge_y}`
            : `M ${category_x} ${header_tree_edge_y} L ${category_x} ${root_elbow_y} L ${root_x} ${root_elbow_y} L ${root_x} ${root_edge_y}`;
        if (planned_id_set.has(node.id)) {
          plan_paths.push({ key: `${category.id}->${node.id}`, path_data, variant: 'plan' });
        } else {
          trunk_paths.push({ key: `${category.id}->${node.id}`, path_data, variant: 'trunk' });
        }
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
        const elbow_y = parent_center_y + (goes_up ? -77 : 77);
        const path_data =
          parent_center_x === child_center_x
            ? `M ${parent_center_x} ${start_y} L ${child_center_x} ${end_y}`
            : `M ${parent_center_x} ${start_y} L ${parent_center_x} ${elbow_y} L ${child_center_x} ${elbow_y} L ${child_center_x} ${end_y}`;

        const is_plan_edge = planned_id_set.has(node.id) && planned_id_set.has(parent_node.id);
        const is_hover_edge =
          hovered_chain_ids.has(node.id) && hovered_chain_ids.has(parent_node.id);

        if (is_plan_edge) {
          plan_paths.push({ key: `${required_id}->${node.id}`, path_data, variant: 'plan' });
        } else if (is_hover_edge) {
          hover_paths.push({ key: `${required_id}->${node.id}`, path_data, variant: 'hover' });
        } else {
          default_paths.push({ key: `${required_id}->${node.id}`, path_data, variant: 'default' });
        }
      }
    }

    return [...trunk_paths, ...default_paths, ...hover_paths, ...plan_paths];
  }, [all_nodes, categories, node_by_id, planned_id_set, hovered_chain_ids]);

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

  const handle_search_enter = (event: React.FormEvent) => {
    event.preventDefault();
    if (!normalized_search) return;
    const first_match = all_nodes.find(
      (node) =>
        node.name.toLowerCase().includes(normalized_search) &&
        typeof node.x === 'number' &&
        typeof node.y === 'number'
    );
    if (first_match && typeof first_match.x === 'number' && typeof first_match.y === 'number') {
      center_on_world_point(map_world_x(first_match.x), map_world_y(first_match.y), 0.72);
    }
  };

  return (
    <section className="flex flex-col gap-4">
      <div className="vault-panel flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3">
        <div className="flex items-center gap-2 text-white">
          {active_tab === 'shipments' ? (
            <>
              <GitBranch className="h-4 w-4 text-amber-300" />
              <h2 className="text-lg font-semibold">Shipments</h2>
            </>
          ) : (
            <>
              <Landmark className="h-4 w-4 text-amber-300" />
              <h2 className="text-lg font-semibold">Heists</h2>
              <span className="rounded-md border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-2 py-0.5 font-mono-code text-[11px] text-[var(--text-secondary)] tabular-nums">
                {filtered_heists.length}
              </span>
            </>
          )}
        </div>

        {active_tab === 'shipments' ? (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <select
              value={shipment_tier}
              onChange={(event) => set_shipment_tier(event.target.value)}
              aria-label="Filter shipment tier"
              className="emil-press cursor-pointer rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-2.5 py-1.5 text-xs text-white"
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
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            <label className="relative min-w-[200px]">
              <Search className="pointer-events-none absolute top-2 left-2.5 h-3.5 w-3.5 text-[var(--text-muted)]" />
              <input
                type="search"
                value={search_text}
                onChange={(event) => set_search_text(event.target.value)}
                placeholder="Search heists, keys, loot..."
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-inset)] py-1.5 pr-3 pl-8 text-xs text-white placeholder:text-[var(--text-muted)] focus:border-[var(--border-strong)]"
              />
            </label>
            <select
              value={heist_type_filter}
              onChange={(event) => set_heist_type_filter(event.target.value)}
              aria-label="Filter heist type"
              className="emil-press cursor-pointer rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-2.5 py-1.5 text-xs text-white"
            >
              <option value="ALL">All heist types</option>
              {heist_types.map((type_name) => (
                <option key={type_name} value={type_name}>
                  {type_name}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {active_tab === 'shipments' ? (
        <div className="vault-panel grid grid-cols-1 overflow-hidden rounded-2xl lg:grid-cols-[320px_1fr]">
          <aside className="flex max-h-[680px] flex-col gap-3 overflow-y-auto border-b border-[var(--border-subtle)] bg-[#0f0f12] p-4 text-xs lg:border-r lg:border-b-0">
            <div>
              <h2 className="text-xl font-bold tracking-tight text-white">Shipments</h2>
              <p className="mt-0.5 text-[11px] text-[var(--text-secondary)] tabular-nums">
                {all_nodes.length || 173} nodes · $
                {(plan_totals.all_tree_research_usd || 36_372_000).toLocaleString()} total
              </p>
            </div>

            <form onSubmit={handle_search_enter} className="relative">
              <Search className="pointer-events-none absolute top-2.5 left-3 h-3.5 w-3.5 text-[var(--text-muted)]" />
              <input
                type="search"
                value={search_text}
                onChange={(event) => set_search_text(event.target.value)}
                placeholder="Find a shipment"
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-inset)] py-2 pr-10 pl-9 text-xs text-white placeholder:text-[var(--text-muted)] focus:border-[var(--border-strong)]"
              />
              {normalized_search && (
                <span className="absolute top-2 right-2.5 rounded bg-white/[0.1] px-1.5 py-0.5 font-mono-code text-[10px] font-medium text-white tabular-nums">
                  {search_matched_ids.size}
                </span>
              )}
            </form>

            {categories.length > 0 && (
              <div className="grid grid-cols-4 gap-1.5">
                {categories.map((category) => {
                  const is_active = shipment_category === category.id;
                  return (
                    <button
                      key={category.id}
                      type="button"
                      onClick={() => handle_focus_branch(category.id)}
                      className={`emil-press flex cursor-pointer flex-col items-center overflow-hidden rounded-lg border bg-[var(--surface-inset)] p-1 text-center ${
                        is_active
                          ? 'border-[#67f835]/70 ring-1 ring-[#67f835]/40'
                          : 'border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                      }`}
                    >
                      <ShipmentArtImage
                        art_slug={category.art}
                        fallback_icon_slug={SHIPMENT_BRANCH_ICON_SLUGS[category.id]}
                        alt_text={category.label}
                        className="h-11 w-full rounded object-cover"
                      />
                      <span className="mt-1 line-clamp-1 w-full text-[9px] font-medium text-zinc-200">
                        {category.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            <div className="flex flex-1 flex-col gap-2.5 border-t border-[var(--border-subtle)] pt-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-white">My plan</h3>
                {plan_totals.shipment_count > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      set_plan_node_ids([]);
                      set_only_plan_visible(false);
                    }}
                    className="emil-press inline-flex cursor-pointer items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] text-[var(--text-secondary)] hover:bg-white/[0.06] hover:text-white"
                  >
                    <Trash2 className="h-3 w-3" />
                    Reset
                  </button>
                )}
              </div>

              <div className="vault-inset overflow-hidden rounded-xl border-[var(--border-strong)]">
                <div className="h-0.5 w-full bg-gradient-to-r from-amber-500 via-orange-400 to-amber-300" />
                <div className="space-y-3 p-3.5">
                  <div className="flex items-start gap-2.5">
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-amber-400/30 bg-amber-500/10 text-amber-300">
                      <Banknote className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-[11px] text-[var(--text-muted)]">Cash for research</div>
                      <div className="font-mono-code text-2xl font-bold tracking-tight text-white tabular-nums">
                        ${plan_totals.research_cash_usd.toLocaleString()}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-1.5">
                    <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--surface-inset)] p-2">
                      <div className="text-[9px] text-[var(--text-muted)]">Shipments</div>
                      <div className="mt-0.5 font-mono-code text-sm font-semibold text-white tabular-nums">
                        {plan_totals.shipment_count}
                      </div>
                    </div>
                    <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--surface-inset)] p-2">
                      <div className="text-[9px] text-[var(--text-muted)]">Settlement</div>
                      <div className="mt-0.5 font-mono-code text-sm font-semibold text-white tabular-nums">
                        {plan_totals.max_settlement_level !== null
                          ? `lvl ${plan_totals.max_settlement_level}`
                          : '-'}
                      </div>
                    </div>
                    <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--surface-inset)] p-2">
                      <div className="text-[9px] text-[var(--text-muted)]">Jail time</div>
                      <div className="mt-0.5 font-mono-code text-sm font-semibold text-white tabular-nums">
                        # {plan_totals.max_jail_years}
                      </div>
                    </div>
                  </div>

                  {plan_totals.shipment_count > 0 && (
                    <div className="border-t border-[var(--border-subtle)] pt-2 text-[11px] text-[var(--text-secondary)] tabular-nums">
                      Buying the items{' '}
                      <strong className="font-mono-code font-medium text-white">
                        ${plan_totals.endpoint_buy_cash_usd.toLocaleString()}
                      </strong>{' '}
                      · total{' '}
                      <strong className="font-mono-code font-semibold text-amber-300">
                        ${plan_totals.grand_total_usd.toLocaleString()}
                      </strong>
                    </div>
                  )}
                </div>
              </div>

              {plan_totals.shipment_count === 0 ? (
                <p className="rounded-lg border border-dashed border-[var(--border-subtle)] bg-[var(--surface-inset)]/60 p-3 text-[11px] leading-relaxed text-[var(--text-muted)]">
                  Click any node to add it and its prerequisites.
                </p>
              ) : (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-medium text-white">Unlock order</span>
                    <label className="inline-flex cursor-pointer items-center gap-1.5 text-[var(--text-secondary)] hover:text-white">
                      <span>Only the plan</span>
                      <input
                        type="checkbox"
                        checked={only_plan_visible}
                        onChange={(event) => set_only_plan_visible(event.target.checked)}
                        className="accent-amber-400"
                      />
                    </label>
                  </div>

                  <ol className="max-h-[260px] space-y-1 overflow-y-auto pr-0.5">
                    {plan_totals.ordered_nodes.map((plan_node, step_index) => (
                      <li
                        key={plan_node.id}
                        className="flex items-center gap-2 rounded-md border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-2 py-1.5"
                      >
                        <span className="w-4 shrink-0 font-mono-code text-[10px] text-[var(--text-muted)] tabular-nums">
                          {step_index + 1}
                        </span>
                        <button
                          type="button"
                          onClick={() => plan_node.slug && set_active_item_slug(plan_node.slug)}
                          className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 text-left hover:text-amber-200"
                        >
                          <MetaforgeItemImage
                            icon_slug={plan_node.item}
                            alt_text={plan_node.name}
                            className="h-5 w-5 shrink-0"
                          />
                          <span className="truncate font-medium text-white">{plan_node.name}</span>
                        </button>
                        <span className="shrink-0 font-mono-code text-[10px] text-[var(--text-secondary)] tabular-nums">
                          {plan_node.cost !== null ? `$${plan_node.cost.toLocaleString()}` : 'Free'}
                        </span>
                        <button
                          type="button"
                          onClick={() => handle_toggle_node_in_plan(plan_node.id)}
                          aria-label={`Remove ${plan_node.name}`}
                          className="cursor-pointer rounded p-0.5 text-[var(--text-muted)] hover:bg-white/[0.08] hover:text-rose-300"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </li>
                    ))}
                  </ol>
                </div>
              )}
            </div>
          </aside>

          {shipment_view_mode === 'tree' ? (
            <div className="relative h-[680px] w-full overflow-hidden">
              <div
                ref={viewport_ref}
                onPointerDown={handle_pointer_down}
                onPointerMove={handle_pointer_move}
                onPointerUp={handle_pointer_up}
                onPointerCancel={handle_pointer_up}
                className={`blueprint-grid-bg relative h-full w-full overflow-hidden select-none ${
                  is_dragging ? 'cursor-grabbing' : 'cursor-grab'
                }`}
              >
                <div
                  className="relative origin-top-left"
                  style={{
                    width: `${WORLD_WIDTH}px`,
                    height: `${WORLD_HEIGHT}px`,
                    transform: `translate3d(${camera.pan_x}px, ${camera.pan_y}px, 0) scale(${camera.zoom})`,
                    transition: is_dragging ? 'none' : 'transform 260ms var(--ease-out)',
                  }}
                >
                  <svg
                    width={WORLD_WIDTH}
                    height={WORLD_HEIGHT}
                    className="pointer-events-none absolute inset-0"
                  >
                    {connector_layers.map((connector) => {
                      const is_dimmed =
                        only_plan_visible &&
                        plan_totals.shipment_count > 0 &&
                        connector.variant !== 'plan';
                      const stroke_color =
                        connector.variant === 'plan'
                          ? '#f59e0b'
                          : connector.variant === 'hover'
                            ? '#38bdf8'
                            : connector.variant === 'trunk'
                              ? 'rgba(255,255,255,0.22)'
                              : 'rgba(255,255,255,0.14)';
                      const stroke_width =
                        connector.variant === 'plan'
                          ? 3.2
                          : connector.variant === 'hover'
                            ? 2.4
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
                          opacity={is_dimmed ? 0.14 : 1}
                        />
                      );
                    })}
                  </svg>

                  <div
                    style={{
                      left: `${map_world_x(HUB_WORLD_X)}px`,
                      top: `${map_world_y(HUB_WORLD_Y)}px`,
                    }}
                    className="absolute z-20 flex w-[180px] -translate-x-1/2 -translate-y-1/2 items-center gap-2.5 rounded-xl border border-white/25 bg-[#16161a] p-2 shadow-xl"
                  >
                    <ShipmentArtImage
                      art_slug="larry"
                      alt_text={larry_info.name}
                      className="h-12 w-12 shrink-0 rounded-lg object-cover"
                    />
                    <div className="min-w-0 text-left">
                      <div className="text-xs font-bold text-white">{larry_info.name}</div>
                      <div className="mt-0.5 line-clamp-2 text-[9px] leading-snug text-[var(--text-secondary)]">
                        {larry_info.text}
                      </div>
                    </div>
                  </div>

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
                        className={`absolute z-20 inline-flex -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center gap-2 rounded-lg border bg-[#141418] p-1 pr-3 text-[11px] font-bold tracking-wide uppercase shadow-md ${
                          is_branch_focused
                            ? 'border-[#67f835]/70 text-[#8bff63]'
                            : 'border-white/20 text-white hover:border-white/40'
                        }`}
                      >
                        <ShipmentArtImage
                          art_slug={category.art}
                          fallback_icon_slug={SHIPMENT_BRANCH_ICON_SLUGS[category.id]}
                          alt_text={category.label}
                          className="h-10 w-10 shrink-0 rounded object-cover"
                        />
                        <span>{category.label}</span>
                      </button>
                    );
                  })}

                  {all_nodes.map((node) => {
                    if (typeof node.x !== 'number' || typeof node.y !== 'number') return null;
                    const is_in_plan = planned_id_set.has(node.id);
                    const is_in_hover_chain = hovered_chain_ids.has(node.id);
                    const is_search_match = search_matched_ids.has(node.id);
                    const is_hidden_by_plan_filter =
                      only_plan_visible && plan_totals.shipment_count > 0 && !is_in_plan;
                    const rarity_hex =
                      (node.rarity && RARITY_BORDER_HEX[node.rarity]) || '#52525b';
                    const card_border_color = is_in_plan
                      ? '#67f835'
                      : is_in_hover_chain
                        ? '#fbbf24'
                        : 'rgba(255,255,255,0.14)';

                    return (
                      <button
                        key={node.id}
                        type="button"
                        data-shipment-node-id={node.id}
                        aria-label={`${node.name}${is_in_plan ? ', in plan' : ''}`}
                        onMouseEnter={() => set_hovered_node_id(node.id)}
                        onMouseLeave={() => set_hovered_node_id((prev) => (prev === node.id ? null : prev))}
                        onClick={() => {
                          if (suppress_node_click_ref.current) return;
                          handle_toggle_node_in_plan(node.id);
                        }}
                        onDoubleClick={() => {
                          if (suppress_node_click_ref.current) return;
                          if (node.slug) set_active_item_slug(node.slug);
                        }}
                        style={{
                          left: `${map_world_x(node.x)}px`,
                          top: `${map_world_y(node.y)}px`,
                          width: `${CARD_WIDTH}px`,
                          height: `${CARD_HEIGHT}px`,
                          borderTopColor: card_border_color,
                          borderRightColor: card_border_color,
                          borderLeftColor: card_border_color,
                          borderBottomWidth: '3px',
                          borderBottomColor: is_in_plan ? '#67f835' : rarity_hex,
                          transition: 'opacity 140ms ease, transform 140ms var(--ease-out)',
                        }}
                        className={`absolute flex -translate-x-1/2 -translate-y-1/2 cursor-pointer flex-col items-center justify-between rounded-lg border bg-[#111114] px-1.5 pt-2 pb-1.5 text-center active:scale-95 ${
                          is_in_plan
                            ? 'z-20 ring-1 ring-[#67f835]/35'
                            : is_in_hover_chain
                              ? 'z-20'
                              : 'z-10'
                        } ${
                          is_hidden_by_plan_filter
                            ? 'opacity-10 hover:opacity-75'
                            : is_search_match
                              ? 'opacity-100'
                              : 'opacity-20 hover:opacity-80'
                        }`}
                      >
                        {node.years > 0 && (
                          <span className="absolute -top-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded border border-white/15 bg-[#09090b] px-1.5 py-0.5 font-mono-code text-[8px] font-semibold leading-none text-zinc-200 tabular-nums">
                            # {node.years}
                          </span>
                        )}

                        {node.tier !== null && TIER_ROMAN_NUMERALS[node.tier] && (
                          <span className="absolute top-1 left-1.5 font-mono-code text-[9px] font-bold text-zinc-400">
                            {TIER_ROMAN_NUMERALS[node.tier]}
                          </span>
                        )}

                        {is_in_plan ? (
                          <span className="absolute top-1 right-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-[#67f835] text-zinc-950">
                            <Check className="h-2.5 w-2.5 stroke-[3]" />
                          </span>
                        ) : (
                          node.isNew && (
                            <span className="absolute top-1 right-1 rounded bg-amber-500/20 px-1 py-0.5 text-[7px] font-bold text-amber-300">
                              NEW
                            </span>
                          )
                        )}

                        <MetaforgeItemImage
                          icon_slug={node.item}
                          alt_text={node.name}
                          className="h-9 w-9 shrink-0"
                        />
                        <span className="line-clamp-1 w-full text-[9px] leading-tight font-medium text-white">
                          {node.name}
                        </span>
                        <span className="font-mono-code text-[8px] leading-none text-[var(--text-secondary)] tabular-nums">
                          {format_compact_cost(node.cost)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {hovered_node && (
                <div className="pointer-events-auto absolute bottom-3 left-3 z-30 flex w-72 flex-col gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[#0f0f12]/95 p-3 text-xs shadow-2xl backdrop-blur-md">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <MetaforgeItemImage
                        icon_slug={hovered_node.item}
                        alt_text={hovered_node.name}
                        className="h-9 w-9 shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="truncate font-semibold text-white">{hovered_node.name}</div>
                        <div className="font-mono-code text-[10px] text-[var(--text-muted)]">
                          {hovered_node.tier !== null ? `Settlement lvl ${hovered_node.tier}` : 'Base tier'}
                          {hovered_node.years > 0 ? ` · # ${hovered_node.years} jail` : ''}
                        </div>
                      </div>
                    </div>
                    {hovered_node.slug && (
                      <button
                        type="button"
                        onClick={() => set_active_item_slug(hovered_node.slug)}
                        className="emil-press inline-flex shrink-0 cursor-pointer items-center gap-1 rounded border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-1.5 py-0.5 text-[10px] text-zinc-200 hover:text-white"
                      >
                        <Info className="h-3 w-3" />
                        Stats
                      </button>
                    )}
                  </div>
                  <dl className="grid grid-cols-3 gap-1 border-t border-[var(--border-subtle)] pt-1.5 font-mono-code text-[10px] tabular-nums">
                    <div>
                      <dt className="text-[var(--text-muted)]">Price</dt>
                      <dd className="text-white">
                        {hovered_node.cost !== null ? `$${hovered_node.cost.toLocaleString()}` : 'Free'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[var(--text-muted)]">Total reach</dt>
                      <dd className="text-amber-300">${hovered_total_to_reach.toLocaleString()}</dd>
                    </div>
                    <div>
                      <dt className="text-[var(--text-muted)]">Buy</dt>
                      <dd className="text-emerald-400">
                        {hovered_node.buy !== null ? `$${hovered_node.buy.toLocaleString()}` : '—'}
                      </dd>
                    </div>
                  </dl>
                  <div className="text-[10px] font-medium text-[#8bff63]">
                    {planned_id_set.has(hovered_node.id)
                      ? 'Click to remove'
                      : 'Click to add'}
                  </div>
                </div>
              )}

              <div className="pointer-events-none absolute right-3 bottom-3 z-30 flex items-center gap-2">
                <div className="pointer-events-auto rounded-lg border border-[var(--border-subtle)] bg-[#0f0f12]/90 px-2.5 py-1.5 font-mono-code text-[10px] text-[var(--text-secondary)] backdrop-blur-md tabular-nums">
                  {Math.round(camera.zoom * 100)}% · Click node to toggle
                </div>
                <div className="pointer-events-auto inline-flex flex-col overflow-hidden rounded-lg border border-[var(--border-strong)] bg-[#0f0f12]/90 backdrop-blur-md">
                  <button
                    type="button"
                    onClick={() => handle_zoom_button(0.15)}
                    aria-label="Zoom in"
                    className="emil-press cursor-pointer p-2 text-[var(--text-secondary)] hover:bg-white/[0.06] hover:text-white"
                  >
                    <ZoomIn className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handle_zoom_button(-0.15)}
                    aria-label="Zoom out"
                    className="emil-press cursor-pointer border-t border-[var(--border-subtle)] p-2 text-[var(--text-secondary)] hover:bg-white/[0.06] hover:text-white"
                  >
                    <ZoomOut className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={handle_fit_all}
                    aria-label="Show the whole tree"
                    title="Show the whole tree"
                    className="emil-press cursor-pointer border-t border-[var(--border-subtle)] p-2 text-[var(--text-secondary)] hover:bg-white/[0.06] hover:text-white"
                  >
                    <Maximize2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="max-h-[680px] overflow-auto">
              <table className="w-full min-w-[700px] border-collapse text-left text-xs">
                <thead className="sticky top-0 z-10 bg-[var(--surface-inset)]">
                  <tr className="border-b border-[var(--border-subtle)] font-medium text-[var(--text-muted)]">
                    <th className="px-3 py-2.5">Plan</th>
                    <th className="px-3 py-2.5">Node</th>
                    <th className="px-3 py-2.5">Branch</th>
                    <th className="px-3 py-2.5">Tier</th>
                    <th className="px-3 py-2.5 text-right">Research</th>
                    <th className="px-3 py-2.5 text-right">Buy</th>
                    <th className="px-3 py-2.5 text-right">Jail</th>
                    <th className="px-3 py-2.5 text-right">Item</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered_nodes.map((node) => {
                    const is_in_plan = planned_id_set.has(node.id);
                    const branch_label =
                      categories.find((category) => category.id === node.category)?.label ??
                      node.category;
                    return (
                      <tr
                        key={node.id}
                        className={`border-b border-[var(--border-subtle)] last:border-b-0 hover:bg-white/[0.03] ${
                          is_in_plan ? 'bg-[#67f835]/[0.06]' : ''
                        }`}
                      >
                        <td className="px-3 py-2">
                          <button
                            type="button"
                            onClick={() => handle_toggle_node_in_plan(node.id)}
                            className={`emil-press inline-flex cursor-pointer items-center gap-1 rounded border px-2 py-0.5 text-[10px] font-medium ${
                              is_in_plan
                                ? 'border-[#67f835]/50 bg-[#67f835]/15 text-[#8bff63]'
                                : 'border-[var(--border-subtle)] bg-[var(--surface-inset)] text-[var(--text-secondary)] hover:text-white'
                            }`}
                          >
                            {is_in_plan ? <Check className="h-3 w-3" /> : null}
                            {is_in_plan ? 'In plan' : 'Add'}
                          </button>
                        </td>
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
                          {node.tier !== null ? `lvl ${node.tier}` : 'Base'}
                        </td>
                        <td className="px-3 py-2 text-right font-mono-code text-amber-300 tabular-nums">
                          {node.cost !== null ? `$${node.cost.toLocaleString()}` : 'Free'}
                        </td>
                        <td className="px-3 py-2 text-right font-mono-code text-emerald-400 tabular-nums">
                          {node.buy !== null ? `$${node.buy.toLocaleString()}` : '—'}
                        </td>
                        <td className="px-3 py-2 text-right font-mono-code text-[var(--text-secondary)] tabular-nums">
                          {node.years > 0 ? `# ${node.years}` : '0'}
                        </td>
                        <td className="px-3 py-2 text-right">
                          {node.slug && (
                            <button
                              type="button"
                              onClick={() => set_active_item_slug(node.slug)}
                              className="emil-press cursor-pointer rounded border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-white"
                            >
                              Stats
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
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
          {filtered_heists.length === 0 ? (
            <div className="vault-panel col-span-full flex flex-col items-center gap-3 rounded-2xl p-8 text-center text-xs text-[var(--text-secondary)]">
              <span>No heists match your filter.</span>
              <button
                type="button"
                onClick={() => {
                  set_search_text('');
                  set_heist_type_filter('ALL');
                }}
                className="emil-press cursor-pointer rounded-lg border border-[var(--border-strong)] bg-white/[0.06] px-3.5 py-1.5 font-medium text-white hover:bg-white/[0.12]"
              >
                Reset filters
              </button>
            </div>
          ) : (
            filtered_heists.map((heist) => (
              <article
                key={heist.id}
                className="vault-card relative flex flex-col gap-2.5 overflow-hidden rounded-2xl p-4 text-xs"
              >
                <div
                  aria-hidden="true"
                  className="absolute top-0 right-0 left-0 h-[2px] bg-gradient-to-r from-amber-500/70 via-emerald-400/50 to-transparent"
                />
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
                    Gear &amp; keys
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
            ))
          )}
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
