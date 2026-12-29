import React, { useEffect, useState } from 'react';
import {
  GitBranch,
  Landmark,
  Search,
  AlertTriangle,
  Camera,
  Bell,
  ArrowRight,
  Clock,
  ZoomIn,
  ZoomOut,
  RotateCcw,
} from 'lucide-react';
import type {
  MetaforgeReferenceBundle,
  MetaforgeShipmentNode,
} from '../../../backend/src/knowledge_database_types.ts';
import { fetch_metaforge_reference_bundle } from '../services/companion_api_client.ts';
import { MetaforgeItemDetailDrawer } from './metaforge_item_detail_drawer.tsx';
import { MetaforgeItemImage } from './metaforge_item_image.tsx';

interface ShipmentsAndHeistsReferenceViewProps {
  on_inspect_dossier: (entity_id: string) => void;
}

const RARITY_BORDER_HEX: Record<number, string> = {
  1: '#9A9894',
  2: '#67F835',
  4: '#E375FF',
  5: '#FFD500',
  6: '#E83030',
};

export function ShipmentsAndHeistsReferenceView({
  on_inspect_dossier,
}: ShipmentsAndHeistsReferenceViewProps): React.ReactElement {
  const [active_tab, set_active_tab] = useState<'shipments' | 'heists'>('shipments');
  const [shipment_view_mode, set_shipment_view_mode] = useState<'tree' | 'table'>('tree');
  const [tree_zoom, set_tree_zoom] = useState<number>(1);
  const [reference, set_reference] = useState<MetaforgeReferenceBundle | null>(null);
  const [search_text, set_search_text] = useState<string>('');
  const [shipment_category, set_shipment_category] = useState<string>('ALL');
  const [shipment_tier, set_shipment_tier] = useState<string>('ALL');
  const [selected_node_id, set_selected_node_id] = useState<string | null>(null);
  const [heist_type_filter, set_heist_type_filter] = useState<string>('ALL');
  const [active_item_slug, set_active_item_slug] = useState<string | null>(null);

  useEffect(() => {
    void fetch_metaforge_reference_bundle().then((payload) => {
      set_reference(payload);
      if (!selected_node_id && payload.shipments.nodes.length > 0) {
        const rc556 = payload.shipments.nodes.find((node) => node.slug === 'rc-5-56-mk1');
        set_selected_node_id(rc556?.id ?? payload.shipments.nodes[0].id);
      }
    });
  }, []);

  const normalized_search = search_text.trim().toLowerCase();

  const all_nodes = reference?.shipments.nodes ?? [];
  const node_by_id = new Map<string, MetaforgeShipmentNode>(
    all_nodes.map((node) => [node.id, node])
  );

  const filtered_nodes = all_nodes.filter((node) => {
    if (shipment_category !== 'ALL' && node.category !== shipment_category) return false;
    if (shipment_tier !== 'ALL' && String(node.tier ?? 'base') !== shipment_tier) return false;
    if (normalized_search && !node.name.toLowerCase().includes(normalized_search)) return false;
    return true;
  });
  const matching_node_id_set = new Set(filtered_nodes.map((node) => node.id));

  const selected_node = selected_node_id ? node_by_id.get(selected_node_id) ?? null : null;
  const selected_chain: MetaforgeShipmentNode[] = [];
  const selected_chain_ids = new Set<string>();
  const direct_unlock_ids = new Set<string>(selected_node?.unlocks ?? []);
  if (selected_node) {
    const visited = new Set<string>();
    const traverse = (current: MetaforgeShipmentNode) => {
      if (visited.has(current.id)) return;
      visited.add(current.id);
      for (const req_id of current.requires) {
        const req_node = node_by_id.get(req_id);
        if (req_node) traverse(req_node);
      }
      selected_chain.push(current);
      selected_chain_ids.add(current.id);
    };
    traverse(selected_node);
  }
  const chain_total_cost = selected_chain.reduce((sum, node) => sum + (node.cost ?? 0), 0);
  const chain_max_years = selected_chain.reduce((max_y, node) => Math.max(max_y, node.years ?? 0), 0);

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

  // Coordinate transform for visual Shipments tech tree
  const tree_min_x = -1680;
  const tree_max_x = 3200;
  const tree_min_y = -1240;
  const tree_max_y = 1420;
  const canvas_width = 2400;
  const canvas_height = 1320;
  const map_x = (raw_x: number) =>
    ((raw_x - tree_min_x) / (tree_max_x - tree_min_x)) * canvas_width;
  const map_y = (raw_y: number) =>
    ((raw_y - tree_min_y) / (tree_max_y - tree_min_y)) * canvas_height;

  return (
    <section className="flex flex-col gap-4">
      <div className="rounded-xl border border-[var(--hud-border)] bg-[var(--hud-panel)] p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold text-white">Shipments &amp; Heists Reference</h2>
            <p className="mt-1 text-xs text-[var(--hud-text-secondary)]">
              Cached from MetaForge official API: {all_nodes.length || 173} shipment unlock nodes &amp;{' '}
              {reference?.heists.length ?? 28} heist blueprints.
            </p>
          </div>
          <div className="inline-flex rounded-lg border border-[var(--hud-border)] bg-[var(--hud-inset)] p-1 text-xs">
            <button
              type="button"
              onClick={() => set_active_tab('shipments')}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-1.5 font-medium ${
                active_tab === 'shipments'
                  ? 'bg-amber-500/20 text-amber-200'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <GitBranch className="h-3.5 w-3.5" />
              Shipments (173)
            </button>
            <button
              type="button"
              onClick={() => set_active_tab('heists')}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-1.5 font-medium ${
                active_tab === 'heists'
                  ? 'bg-emerald-500/20 text-emerald-200'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Landmark className="h-3.5 w-3.5" />
              Heists (28)
            </button>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2.5">
          <label className="relative min-w-[200px] flex-1">
            <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
            <input
              type="search"
              value={search_text}
              onChange={(event) => set_search_text(event.target.value)}
              placeholder={
                active_tab === 'shipments'
                  ? 'Search shipment nodes...'
                  : 'Search heists, keys, loot...'
              }
              className="w-full rounded-lg border border-[var(--hud-border)] bg-[var(--hud-inset)] py-1.5 pr-3 pl-9 text-sm text-white placeholder:text-slate-500"
            />
          </label>

          {active_tab === 'shipments' ? (
            <>
              <select
                value={shipment_category}
                onChange={(event) => set_shipment_category(event.target.value)}
                aria-label="Filter shipment category"
                className="rounded-lg border border-[var(--hud-border)] bg-[var(--hud-inset)] px-3 py-1.5 text-xs text-white"
              >
                <option value="ALL">All 8 branches</option>
                {reference?.shipments.categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.label}
                  </option>
                ))}
              </select>
              <select
                value={shipment_tier}
                onChange={(event) => set_shipment_tier(event.target.value)}
                aria-label="Filter shipment tier"
                className="rounded-lg border border-[var(--hud-border)] bg-[var(--hud-inset)] px-3 py-1.5 text-xs text-white"
              >
                <option value="ALL">All tiers</option>
                <option value="base">Base tier</option>
                <option value="1">Tier I</option>
                <option value="2">Tier II</option>
                <option value="3">Tier III</option>
              </select>
              <div className="inline-flex rounded-lg border border-[var(--hud-border)] bg-[var(--hud-inset)] p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => set_shipment_view_mode('tree')}
                  className={`cursor-pointer rounded px-2.5 py-1 font-medium ${
                    shipment_view_mode === 'tree'
                      ? 'bg-amber-500/20 text-amber-200'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Visual tree
                </button>
                <button
                  type="button"
                  onClick={() => set_shipment_view_mode('table')}
                  className={`cursor-pointer rounded px-2.5 py-1 font-medium ${
                    shipment_view_mode === 'table'
                      ? 'bg-amber-500/20 text-amber-200'
                      : 'text-slate-400 hover:text-white'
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
              className="rounded-lg border border-[var(--hud-border)] bg-[var(--hud-inset)] px-3 py-1.5 text-xs text-white"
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

        {active_tab === 'shipments' && (
          <div className="mt-3 flex items-start gap-2 rounded-lg border border-rose-400/35 bg-rose-500/10 p-2.5 text-xs text-rose-100">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-300" />
            <span>
              <strong>Name conflict preserved:</strong> Official Nov 17 Steam patch notes call this
              vendor <strong>Lenny</strong>; MetaForge lists him as <strong>Larry</strong>. Both
              are kept side-by-side inside the relational provenance drawer.
            </span>
          </div>
        )}
      </div>

      {active_tab === 'shipments' ? (
        <div className="flex flex-col gap-3">
          {selected_node && (
            <div className="rounded-xl border border-amber-400/40 bg-amber-500/10 p-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="flex items-center gap-2 text-sm font-semibold text-amber-200">
                  <MetaforgeItemImage
                    icon_slug={selected_node.item}
                    alt_text={selected_node.name}
                    className="h-6 w-6"
                  />
                  Unlock path for {selected_node.name}
                </h3>
                <div className="flex flex-wrap items-center gap-3 font-mono-code text-amber-100">
                  <span>Total: ${chain_total_cost.toLocaleString()}</span>
                  {chain_max_years > 0 && <span>Jail req: {chain_max_years} yrs</span>}
                  {selected_node.slug && (
                    <button
                      type="button"
                      onClick={() => set_active_item_slug(selected_node.slug)}
                      className="cursor-pointer rounded border border-amber-400/60 bg-amber-500/20 px-2.5 py-0.5 font-sans text-[11px] font-medium text-amber-100 hover:bg-amber-500/30"
                    >
                      Inspect item
                    </button>
                  )}
                </div>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                {selected_chain.map((chain_node, chain_index) => (
                  <React.Fragment key={chain_node.id}>
                    <button
                      type="button"
                      onClick={() => set_selected_node_id(chain_node.id)}
                      className={`inline-flex cursor-pointer items-center gap-1 rounded border px-2 py-1 text-[11px] ${
                        chain_node.id === selected_node.id
                          ? 'border-amber-400 bg-amber-500/30 font-semibold text-white'
                          : 'border-white/15 bg-[#141923] text-slate-200'
                      }`}
                    >
                      <MetaforgeItemImage
                        icon_slug={chain_node.item}
                        alt_text={chain_node.name}
                        className="h-4 w-4"
                      />
                      {chain_node.name}
                    </button>
                    {chain_index < selected_chain.length - 1 && (
                      <ArrowRight className="h-3 w-3 text-slate-400" />
                    )}
                  </React.Fragment>
                ))}
              </div>
            </div>
          )}

          {shipment_view_mode === 'tree' ? (
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span>
                  Interactive Shipments tree ({all_nodes.length} nodes) · Amber = prerequisite chain
                  · Sky = direct unlocks
                </span>
                <div className="inline-flex items-center rounded-lg border border-[var(--hud-border)] bg-[var(--hud-panel)]">
                  <button
                    type="button"
                    onClick={() => set_tree_zoom((prev) => Math.max(0.55, Number((prev - 0.15).toFixed(2))))}
                    aria-label="Zoom out shipments tree"
                    className="cursor-pointer p-1 text-slate-300 hover:text-white"
                  >
                    <ZoomOut className="h-3.5 w-3.5" />
                  </button>
                  <span className="min-w-10 text-center font-mono-code text-white">
                    {Math.round(tree_zoom * 100)}%
                  </span>
                  <button
                    type="button"
                    onClick={() => set_tree_zoom((prev) => Math.min(1.6, Number((prev + 0.15).toFixed(2))))}
                    aria-label="Zoom in shipments tree"
                    className="cursor-pointer p-1 text-slate-300 hover:text-white"
                  >
                    <ZoomIn className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => set_tree_zoom(1)}
                    aria-label="Reset shipments tree zoom"
                    className="cursor-pointer border-l border-[var(--hud-border)] p-1 text-slate-300 hover:text-white"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="blueprint-grid-bg max-h-[640px] overflow-auto rounded-xl border border-[var(--hud-border)] p-2">
                <div
                  className="relative"
                  style={{
                    width: `${canvas_width * tree_zoom}px`,
                    height: `${canvas_height * tree_zoom}px`,
                  }}
                >
                  <div
                    className="relative origin-top-left"
                    style={{
                      width: `${canvas_width}px`,
                      height: `${canvas_height}px`,
                      transform: `scale(${tree_zoom})`,
                    }}
                  >
                    <svg
                      width={canvas_width}
                      height={canvas_height}
                      className="pointer-events-none absolute inset-0"
                    >
                      {all_nodes.map((node) => {
                        const node_x = node.x;
                        const node_y = node.y;
                        if (typeof node_x !== 'number' || typeof node_y !== 'number') return null;
                        return node.requires.map((req_id) => {
                          const req_node = node_by_id.get(req_id);
                          if (!req_node || typeof req_node.x !== 'number' || typeof req_node.y !== 'number') {
                            return null;
                          }
                          const is_chain_edge =
                            selected_chain_ids.has(node.id) && selected_chain_ids.has(req_node.id);
                          const is_unlock_edge =
                            selected_node?.id === req_node.id && direct_unlock_ids.has(node.id);
                          return (
                            <line
                              key={`${req_id}->${node.id}`}
                              x1={map_x(req_node.x)}
                              y1={map_y(req_node.y)}
                              x2={map_x(node_x)}
                              y2={map_y(node_y)}
                              stroke={
                                is_chain_edge
                                  ? '#fbbf24'
                                  : is_unlock_edge
                                    ? '#38bdf8'
                                    : 'rgba(148,163,184,0.28)'
                              }
                              strokeWidth={is_chain_edge ? 3 : is_unlock_edge ? 2.5 : 1.2}
                            />
                          );
                        });
                      })}
                    </svg>

                    <div
                      style={{ left: `${map_x(-30)}px`, top: `${map_y(0)}px` }}
                      className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full border border-rose-400/60 bg-rose-500/20 px-3 py-1 font-display text-xs font-bold text-rose-100"
                    >
                      Larry / Lenny Hub
                    </div>

                    {reference?.shipments.categories.map((cat) => (
                      <div
                        key={cat.id}
                        style={{
                          left: `${map_x(cat.x)}px`,
                          top: `${map_y(cat.up ? -1140 : 1320)}px`,
                        }}
                        className="absolute -translate-x-1/2 -translate-y-1/2 rounded border border-white/15 bg-[#141923]/95 px-2.5 py-0.5 text-[11px] font-bold tracking-wide text-amber-200 uppercase"
                      >
                        {cat.label}
                      </div>
                    ))}

                    {all_nodes.map((node) => {
                      if (typeof node.x !== 'number' || typeof node.y !== 'number') return null;
                      const is_selected = node.id === selected_node?.id;
                      const is_in_chain = selected_chain_ids.has(node.id);
                      const is_direct_unlock = direct_unlock_ids.has(node.id);
                      const is_matching = matching_node_id_set.has(node.id);
                      const rarity_hex =
                        (node.rarity && RARITY_BORDER_HEX[node.rarity]) || '#64748b';
                      return (
                        <button
                          key={node.id}
                          type="button"
                          onClick={() => set_selected_node_id(node.id)}
                          title={`${node.name}${node.cost !== null ? ` — $${node.cost.toLocaleString()}` : ''}`}
                          style={{
                            left: `${map_x(node.x)}px`,
                            top: `${map_y(node.y)}px`,
                            borderColor: is_selected
                              ? '#facc15'
                              : is_in_chain
                                ? '#fbbf24'
                                : is_direct_unlock
                                  ? '#38bdf8'
                                  : rarity_hex,
                          }}
                          className={`absolute flex w-[92px] -translate-x-1/2 -translate-y-1/2 cursor-pointer flex-col items-center rounded-md border bg-[#161c28]/95 p-1 text-center transition-opacity ${
                            is_selected
                              ? 'z-20 ring-2 ring-amber-300'
                              : is_in_chain || is_direct_unlock
                                ? 'z-10'
                                : 'z-0'
                          } ${is_matching ? 'opacity-100' : 'opacity-25 hover:opacity-80'}`}
                        >
                          <MetaforgeItemImage
                            icon_slug={node.item}
                            alt_text={node.name}
                            className="h-7 w-7"
                          />
                          <span className="mt-0.5 line-clamp-1 w-full text-[9px] font-medium text-white">
                            {node.name}
                          </span>
                          <span className="font-mono-code text-[8px] text-amber-300">
                            {node.cost !== null
                              ? `$${Math.round(node.cost / 1000)}k`
                              : 'free'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-[var(--hud-border)] bg-[var(--hud-panel)]">
              <table className="w-full min-w-[700px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--hud-border)] bg-[var(--hud-inset)] font-semibold text-slate-400">
                    <th className="px-3 py-2.5">Node</th>
                    <th className="px-3 py-2.5">Branch</th>
                    <th className="px-3 py-2.5">Tier</th>
                    <th className="px-3 py-2.5 text-right">Research cost</th>
                    <th className="px-3 py-2.5 text-right">Item buy</th>
                    <th className="px-3 py-2.5 text-right">Jail yrs</th>
                    <th className="px-3 py-2.5 text-right">Prereqs</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered_nodes.map((node) => {
                    const branch_label =
                      reference?.shipments.categories.find((cat) => cat.id === node.category)
                        ?.label ?? node.category;
                    return (
                      <tr
                        key={node.id}
                        onClick={() => set_selected_node_id(node.id)}
                        className={`cursor-pointer border-b border-[var(--hud-border)] last:border-b-0 hover:bg-white/[0.04] ${
                          selected_node_id === node.id ? 'bg-amber-500/10' : ''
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
                        <td className="px-3 py-2 text-slate-300">{branch_label}</td>
                        <td className="px-3 py-2 font-mono-code text-sky-300">
                          {node.tier !== null ? `Tier ${node.tier}` : 'Base'}
                        </td>
                        <td className="px-3 py-2 text-right font-mono-code text-amber-300">
                          {node.cost !== null ? `$${node.cost.toLocaleString()}` : '—'}
                        </td>
                        <td className="px-3 py-2 text-right font-mono-code text-emerald-300">
                          {node.buy !== null ? `$${node.buy.toLocaleString()}` : '—'}
                        </td>
                        <td className="px-3 py-2 text-right font-mono-code text-slate-300">
                          {node.years > 0 ? `${node.years}` : '0'}
                        </td>
                        <td className="px-3 py-2 text-right font-mono-code text-slate-400">
                          {node.requires.length}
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
              className="flex flex-col gap-2.5 rounded-xl border border-[var(--hud-border)] bg-[var(--hud-panel)] p-4 text-xs"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-white">{heist.name}</h3>
                  <span className="mt-0.5 inline-block rounded border border-sky-400/35 bg-sky-500/15 px-1.5 py-0.5 font-mono-code text-[10px] text-sky-200">
                    {heist.type}
                  </span>
                </div>
                {heist.potential !== null && (
                  <div className="text-right">
                    <div className="text-[10px] text-slate-400">Potential haul</div>
                    <div className="font-mono-code text-sm font-semibold text-emerald-300">
                      ${heist.potential.toLocaleString()}
                    </div>
                  </div>
                )}
              </div>

              <p className="text-slate-300">{heist.description}</p>

              <div className="flex flex-wrap items-center gap-3 font-mono-code text-[11px] text-slate-400">
                <span className="inline-flex items-center gap-1">
                  <Camera className="h-3.5 w-3.5 text-amber-300" />
                  {heist.security.cameras} cams
                </span>
                <span className="inline-flex items-center gap-1">
                  <Bell className="h-3.5 w-3.5 text-rose-300" />
                  {heist.security.alarms} panels
                </span>
                {heist.openSeconds !== null && (
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5 text-sky-300" />
                    {heist.openSeconds}s open
                  </span>
                )}
                {heist.guaranteed?.value && (
                  <span className="text-emerald-300">
                    Guaranteed: ${heist.guaranteed.value[0].toLocaleString()}–$
                    {heist.guaranteed.value[1].toLocaleString()}
                  </span>
                )}
              </div>

              {heist.gear.length > 0 && (
                <div className="border-t border-[var(--hud-border)] pt-2">
                  <div className="mb-1 text-[10px] font-semibold text-slate-400">
                    Required gear &amp; keys
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {heist.gear.map((gear_item) => (
                      <button
                        key={`${heist.id}-${gear_item.id}`}
                        type="button"
                        onClick={() => set_active_item_slug(gear_item.slug)}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded border border-amber-400/35 bg-amber-500/10 px-2 py-0.5 text-[11px] text-amber-200 hover:bg-amber-500/20"
                      >
                        <MetaforgeItemImage
                          icon_slug={gear_item.icon}
                          alt_text={gear_item.name}
                          className="h-4 w-4"
                        />
                        {gear_item.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {heist.bestFind && (
                <div className="flex items-center justify-between border-t border-[var(--hud-border)] pt-2 text-[11px]">
                  <span className="text-slate-400">Best find</span>
                  <button
                    type="button"
                    onClick={() => set_active_item_slug(heist.bestFind!.slug)}
                    className="inline-flex cursor-pointer items-center gap-1.5 font-medium text-sky-300 hover:underline"
                  >
                    <MetaforgeItemImage
                      icon_slug={heist.bestFind.icon}
                      alt_text={heist.bestFind.name}
                      className="h-5 w-5"
                    />
                    {heist.bestFind.name}
                    {heist.bestFind.sell !== null
                      ? ` ($${heist.bestFind.sell.toLocaleString()})`
                      : ''}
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
        on_inspect_dossier={on_inspect_dossier}
      />
    </section>
  );
}
