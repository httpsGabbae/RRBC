import React, { useEffect, useState } from 'react';
import {
  LayoutGrid,
  List,
  Search,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  LockOpen,
} from 'lucide-react';
import type {
  MetaforgeCatalogItem,
  MetaforgeRarityLabel,
} from '../../../backend/src/knowledge_database_types.ts';
import type { MetaforgeCatalogSortOption } from '../../../backend/src/knowledge_database_service.ts';
import { fetch_metaforge_catalog } from '../services/companion_api_client.ts';
import {
  MetaforgeItemImage,
  METAFORGE_RARITY_STYLE,
} from './metaforge_item_image.tsx';
import { MetaforgeItemDetailDrawer } from './metaforge_item_detail_drawer.tsx';

interface MetaforgeItemDatabaseViewProps {
  global_query: string;
  on_global_query_change: (next_query: string) => void;
  on_inspect_dossier: (entity_id: string) => void;
}

interface CatalogResponsePayload {
  source_website: string;
  source_url: string;
  attribution_required: string;
  categories: Record<string, string>;
  category_counts: Record<string, number>;
  sub_types_by_category: Record<string, Array<{ type_name: string; count: number }>>;
  shipments_unlockable_count: number;
  total_catalog_count: number;
  filtered_count: number;
  count: number;
  page: number;
  total_pages: number;
  page_size: number;
  items: MetaforgeCatalogItem[];
}

const RARITY_FILTERS: Array<{ value: number | 'unrated'; label: MetaforgeRarityLabel }> = [
  { value: 1, label: 'Common' },
  { value: 2, label: 'Uncommon' },
  { value: 4, label: 'Epic' },
  { value: 5, label: 'Legendary' },
  { value: 6, label: 'Exotic' },
  { value: 'unrated', label: 'Unrated' },
];

const WEAPON_TIER_FILTERS = [1, 2, 3];

export function MetaforgeItemDatabaseView({
  global_query,
  on_global_query_change,
  on_inspect_dossier,
}: MetaforgeItemDatabaseViewProps): React.ReactElement {
  const [selected_category, set_selected_category] = useState<string>('ALL');
  const [selected_sub_type, set_selected_sub_type] = useState<string>('ALL');
  const [selected_rarity, set_selected_rarity] = useState<number | 'unrated' | null>(null);
  const [selected_tier, set_selected_tier] = useState<number | null>(null);
  const [only_shipments, set_only_shipments] = useState<boolean>(false);
  const [sort_by, set_sort_by] = useState<MetaforgeCatalogSortOption>('rarity');
  const [view_mode, set_view_mode] = useState<'grid' | 'list'>('grid');
  const [current_page, set_current_page] = useState<number>(1);
  const [catalog_data, set_catalog_data] = useState<CatalogResponsePayload | null>(null);
  const [active_item_slug, set_active_item_slug] = useState<string | null>(null);

  useEffect(() => {
    set_current_page(1);
  }, [
    global_query,
    selected_category,
    selected_sub_type,
    selected_rarity,
    selected_tier,
    only_shipments,
    sort_by,
  ]);

  useEffect(() => {
    void fetch_metaforge_catalog({
      query_text: global_query,
      category: selected_category,
      sub_type: selected_sub_type,
      rarity: selected_rarity,
      tier: selected_tier,
      only_shipments,
      sort_by,
      page: current_page,
      page_size: 40,
    }).then((payload) => set_catalog_data(payload as CatalogResponsePayload));
  }, [
    global_query,
    selected_category,
    selected_sub_type,
    selected_rarity,
    selected_tier,
    only_shipments,
    sort_by,
    current_page,
  ]);

  const handle_select_category = (category_slug: string) => {
    set_selected_category(category_slug);
    set_selected_sub_type('ALL');
  };

  const handle_reset_filters = () => {
    on_global_query_change('');
    set_selected_category('ALL');
    set_selected_sub_type('ALL');
    set_selected_rarity(null);
    set_selected_tier(null);
    set_only_shipments(false);
    set_sort_by('rarity');
    set_current_page(1);
  };

  const page_numbers: number[] = [];
  if (catalog_data) {
    const start_page = Math.max(1, catalog_data.page - 2);
    const end_page = Math.min(catalog_data.total_pages, start_page + 4);
    for (let page_cursor = start_page; page_cursor <= end_page; page_cursor += 1) {
      page_numbers.push(page_cursor);
    }
  }

  return (
    <section className="flex flex-col gap-4">
      <div className="rounded-xl border border-[var(--hud-border)] bg-[var(--hud-panel)] p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold text-white">ROB RUN Item Database</h2>
            <p className="mt-1 text-xs text-[var(--hud-text-secondary)]">
              Full {catalog_data?.total_catalog_count ?? 495}-item reference copied from{' '}
              <a
                href="https://metaforge.app/rob-run/database/all/page/1"
                target="_blank"
                rel="noreferrer"
                className="text-sky-400 hover:underline"
              >
                metaforge.app/rob-run/database
              </a>{' '}
              with stats, $/slot efficiency, weapon ballistics, and shipment unlocks.
            </p>
          </div>
          <span className="rounded border border-amber-400/35 bg-amber-500/10 px-2.5 py-1 font-mono-code text-[11px] text-amber-200">
            {catalog_data?.filtered_count ?? 495} items · page {catalog_data?.page ?? 1} of{' '}
            {catalog_data?.total_pages ?? 13}
          </span>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2.5">
          <label className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
            <input
              type="search"
              value={global_query}
              onChange={(event) => on_global_query_change(event.target.value)}
              placeholder="Search items, slugs, types, notes..."
              className="w-full rounded-lg border border-[var(--hud-border)] bg-[var(--hud-inset)] py-2 pr-3 pl-9 text-sm text-white placeholder:text-slate-500"
            />
          </label>

          <select
            value={sort_by}
            onChange={(event) => set_sort_by(event.target.value as MetaforgeCatalogSortOption)}
            aria-label="Sort items by"
            className="rounded-lg border border-[var(--hud-border)] bg-[var(--hud-inset)] px-3 py-2 text-xs text-white"
          >
            <option value="rarity">Sort: Rarity (high → low)</option>
            <option value="name">Sort: Name (A → Z)</option>
            <option value="sell_desc">Sort: Sell price (high → low)</option>
            <option value="buy_desc">Sort: Buy price (high → low)</option>
            <option value="per_slot_desc">Sort: Value per slot ($/slot)</option>
          </select>

          <div className="inline-flex rounded-lg border border-[var(--hud-border)] bg-[var(--hud-inset)] p-0.5 text-xs">
            <button
              type="button"
              onClick={() => set_view_mode('grid')}
              aria-label="Grid view"
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md px-2.5 py-1.5 font-medium ${
                view_mode === 'grid'
                  ? 'bg-amber-500/20 text-amber-200'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              Grid
            </button>
            <button
              type="button"
              onClick={() => set_view_mode('list')}
              aria-label="List view"
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md px-2.5 py-1.5 font-medium ${
                view_mode === 'list'
                  ? 'bg-amber-500/20 text-amber-200'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <List className="h-3.5 w-3.5" />
              List
            </button>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px]">
          <span className="text-slate-400">Rarity:</span>
          {RARITY_FILTERS.map((rarity_option) => {
            const is_active = selected_rarity === rarity_option.value;
            const style_token = METAFORGE_RARITY_STYLE[rarity_option.label];
            return (
              <button
                key={String(rarity_option.value)}
                type="button"
                onClick={() =>
                  set_selected_rarity((prev) =>
                    prev === rarity_option.value ? null : rarity_option.value
                  )
                }
                style={{
                  borderColor: is_active ? style_token.hex : 'rgba(148,163,184,0.22)',
                  color: is_active ? style_token.hex : '#cbd5e1',
                  backgroundColor: is_active ? 'rgba(255,255,255,0.08)' : 'transparent',
                }}
                className="cursor-pointer rounded-full border px-2.5 py-0.5 font-medium transition-colors hover:bg-white/10"
              >
                {rarity_option.label}
              </button>
            );
          })}

          <span className="ml-2 text-slate-400">Tier:</span>
          {WEAPON_TIER_FILTERS.map((tier_num) => {
            const is_active = selected_tier === tier_num;
            return (
              <button
                key={tier_num}
                type="button"
                onClick={() => set_selected_tier((prev) => (prev === tier_num ? null : tier_num))}
                className={`cursor-pointer rounded-full border px-2 py-0.5 font-mono-code font-medium ${
                  is_active
                    ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                    : 'border-[var(--hud-border)] text-slate-300 hover:bg-white/10'
                }`}
              >
                Mk{tier_num}
              </button>
            );
          })}

          <label className="ml-2 inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--hud-border)] px-2.5 py-0.5 text-slate-200">
            <input
              type="checkbox"
              checked={only_shipments}
              onChange={(event) => set_only_shipments(event.target.checked)}
              className="accent-amber-400"
            />
            Shipments ({catalog_data?.shipments_unlockable_count ?? 173})
          </label>

          <button
            type="button"
            onClick={handle_reset_filters}
            className="ml-auto cursor-pointer text-slate-400 hover:text-white"
          >
            Reset filters
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[230px_1fr]">
        <aside className="rounded-xl border border-[var(--hud-border)] bg-[var(--hud-panel)] p-3">
          <div className="mb-2 text-xs font-semibold text-white">Categories</div>
          <div className="space-y-1 text-xs">
            <button
              type="button"
              onClick={() => handle_select_category('ALL')}
              className={`flex w-full cursor-pointer items-center justify-between rounded-lg px-2.5 py-1.5 text-left ${
                selected_category === 'ALL'
                  ? 'bg-amber-500/20 font-semibold text-amber-200'
                  : 'text-slate-300 hover:bg-white/5'
              }`}
            >
              <span>All Items</span>
              <span className="font-mono-code text-[11px] text-slate-400">
                {catalog_data?.total_catalog_count ?? 495}
              </span>
            </button>

            {catalog_data &&
              Object.entries(catalog_data.categories).map(([category_slug, category_label]) => {
                const is_selected = selected_category === category_slug;
                const sub_types = catalog_data.sub_types_by_category[category_slug] ?? [];
                return (
                  <div key={category_slug}>
                    <button
                      type="button"
                      onClick={() => handle_select_category(category_slug)}
                      className={`flex w-full cursor-pointer items-center justify-between rounded-lg px-2.5 py-1.5 text-left ${
                        is_selected
                          ? 'bg-amber-500/20 font-semibold text-amber-200'
                          : 'text-slate-300 hover:bg-white/5'
                      }`}
                    >
                      <span className="flex items-center gap-1 truncate">
                        {sub_types.length > 1 && (
                          <ChevronDown
                            className={`h-3 w-3 shrink-0 transition-transform ${
                              is_selected ? 'rotate-0' : '-rotate-90 text-slate-500'
                            }`}
                          />
                        )}
                        <span className="truncate">{category_label}</span>
                      </span>
                      <span className="font-mono-code text-[11px] text-slate-400">
                        {catalog_data.category_counts[category_slug] ?? 0}
                      </span>
                    </button>

                    {is_selected && sub_types.length > 1 && (
                      <div className="mt-1 ml-3 space-y-0.5 border-l border-[var(--hud-border)] pl-2">
                        <button
                          type="button"
                          onClick={() => set_selected_sub_type('ALL')}
                          className={`flex w-full cursor-pointer items-center justify-between rounded px-2 py-1 text-[11px] ${
                            selected_sub_type === 'ALL'
                              ? 'bg-white/10 font-medium text-white'
                              : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          <span>All {category_label}</span>
                        </button>
                        {sub_types.map((sub_type_entry) => (
                          <button
                            key={sub_type_entry.type_name}
                            type="button"
                            onClick={() => set_selected_sub_type(sub_type_entry.type_name)}
                            className={`flex w-full cursor-pointer items-center justify-between rounded px-2 py-1 text-left text-[11px] ${
                              selected_sub_type === sub_type_entry.type_name
                                ? 'bg-sky-500/20 font-medium text-sky-200'
                                : 'text-slate-400 hover:text-white'
                            }`}
                          >
                            <span className="truncate">{sub_type_entry.type_name}</span>
                            <span className="font-mono-code text-[10px]">
                              {sub_type_entry.count}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
          </div>
        </aside>

        <div className="flex flex-col gap-3">
          {view_mode === 'grid' ? (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {catalog_data?.items.map((item) => {
                const rarity_style = METAFORGE_RARITY_STYLE[item.rarity_label];
                return (
                  <button
                    key={item.slug}
                    type="button"
                    onClick={() => set_active_item_slug(item.slug)}
                    style={{ borderColor: rarity_style.border_tint }}
                    className="group flex cursor-pointer items-stretch gap-3 rounded-xl border bg-[var(--hud-panel)] p-3 text-left transition-colors hover:bg-[var(--hud-panel-elevated)]"
                  >
                    <div
                      style={{
                        background: rarity_style.bg_tint,
                        borderBottom: `3px solid ${rarity_style.hex}`,
                      }}
                      className="flex h-20 w-20 shrink-0 items-center justify-center rounded-lg border border-white/10"
                    >
                      <MetaforgeItemImage
                        icon_slug={item.icon}
                        alt_text={item.name}
                        fallback_kind={item.type === 'Key' ? 'key' : 'item'}
                        className="h-16 w-16 transition-transform group-hover:scale-105"
                      />
                    </div>

                    <div className="flex min-w-0 flex-1 flex-col justify-between">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="truncate text-sm font-semibold text-white">
                            {item.name}
                          </h3>
                          {item.sell !== null && (
                            <span className="shrink-0 font-mono-code text-xs font-semibold text-emerald-300">
                              ${item.sell.toLocaleString()}
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px]">
                          <span className={`font-semibold ${rarity_style.text_class}`}>
                            {item.rarity_label}
                          </span>
                          <span className="text-slate-500">·</span>
                          <span className="text-slate-300">
                            {item.type ?? catalog_data.categories[item.category] ?? item.category}
                          </span>
                          {item.tier !== null && (
                            <span className="font-mono-code text-sky-300">Mk{item.tier}</span>
                          )}
                          {item.size && (
                            <span className="font-mono-code text-slate-400">{item.size}</span>
                          )}
                          {item.shipment && (
                            <span className="inline-flex items-center gap-0.5 rounded bg-amber-500/15 px-1.5 py-0.2 font-mono-code text-[10px] text-amber-300">
                              <LockOpen className="h-2.5 w-2.5" />
                              {item.shipment.tier ?? 'Base'}
                            </span>
                          )}
                        </div>
                        <p className="mt-1 line-clamp-2 text-xs text-slate-400">
                          {item.text ?? 'No description provided.'}
                        </p>
                      </div>

                      <div className="mt-1.5 flex items-center justify-between text-[10px] text-slate-500">
                        <span>{item.note ?? item.slug}</span>
                        {item.sell_per_slot_usd !== null && (
                          <span className="font-mono-code text-sky-300">
                            ${item.sell_per_slot_usd.toLocaleString()}/slot
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-[var(--hud-border)] bg-[var(--hud-panel)]">
              <table className="w-full min-w-[760px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--hud-border)] bg-[var(--hud-inset)] font-semibold text-slate-400">
                    <th className="px-3 py-2.5">Item</th>
                    <th className="px-3 py-2.5">Type</th>
                    <th className="px-3 py-2.5">Rarity</th>
                    <th className="px-3 py-2.5">Size</th>
                    <th className="px-3 py-2.5 text-right">Buy</th>
                    <th className="px-3 py-2.5 text-right">Sell</th>
                    <th className="px-3 py-2.5 text-right">Per slot</th>
                    <th className="px-3 py-2.5">Shipment</th>
                  </tr>
                </thead>
                <tbody>
                  {catalog_data?.items.map((item) => {
                    const rarity_style = METAFORGE_RARITY_STYLE[item.rarity_label];
                    return (
                      <tr
                        key={item.slug}
                        onClick={() => set_active_item_slug(item.slug)}
                        className="cursor-pointer border-b border-[var(--hud-border)] last:border-b-0 hover:bg-white/[0.04]"
                      >
                        <td className="px-3 py-2">
                          <div className="flex items-center gap-2.5">
                            <div
                              style={{
                                background: rarity_style.bg_tint,
                                borderBottom: `2px solid ${rarity_style.hex}`,
                              }}
                              className="flex h-8 w-8 shrink-0 items-center justify-center rounded border border-white/10"
                            >
                              <MetaforgeItemImage
                                icon_slug={item.icon}
                                alt_text={item.name}
                                fallback_kind={item.type === 'Key' ? 'key' : 'item'}
                                className="h-7 w-7"
                              />
                            </div>
                            <div className="min-w-0">
                              <div className="font-medium text-white">{item.name}</div>
                              {item.note && (
                                <div className="text-[10px] text-slate-400">{item.note}</div>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-2 text-slate-300">
                          {item.type ?? item.category}
                          {item.tier !== null ? ` · Mk${item.tier}` : ''}
                        </td>
                        <td className={`px-3 py-2 font-semibold ${rarity_style.text_class}`}>
                          {item.rarity_label}
                        </td>
                        <td className="px-3 py-2 font-mono-code text-slate-400">
                          {item.size ?? '—'}
                        </td>
                        <td className="px-3 py-2 text-right font-mono-code text-amber-300">
                          {item.buy !== null ? `$${item.buy.toLocaleString()}` : '—'}
                        </td>
                        <td className="px-3 py-2 text-right font-mono-code text-emerald-300">
                          {item.sell !== null ? `$${item.sell.toLocaleString()}` : '—'}
                        </td>
                        <td className="px-3 py-2 text-right font-mono-code text-sky-300">
                          {item.sell_per_slot_usd !== null
                            ? `$${item.sell_per_slot_usd.toLocaleString()}`
                            : '—'}
                        </td>
                        <td className="px-3 py-2 font-mono-code text-[11px] text-amber-200">
                          {item.shipment
                            ? `${item.shipment.tier ?? 'Base'}${
                                item.shipment.price !== null
                                  ? ` · $${item.shipment.price.toLocaleString()}`
                                  : ''
                              }`
                            : '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {catalog_data && catalog_data.items.length === 0 && (
            <div className="rounded-xl border border-[var(--hud-border)] bg-[var(--hud-panel)] p-8 text-center text-sm text-slate-400">
              No items match your active filters.
            </div>
          )}

          {catalog_data && catalog_data.total_pages > 1 && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--hud-border)] bg-[var(--hud-panel)] px-4 py-2.5 text-xs">
              <span className="text-slate-400">
                Showing {catalog_data.count} of {catalog_data.filtered_count} items (page{' '}
                {catalog_data.page}/{catalog_data.total_pages})
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={catalog_data.page <= 1}
                  onClick={() => set_current_page((prev) => Math.max(1, prev - 1))}
                  className="inline-flex cursor-pointer items-center gap-1 rounded border border-[var(--hud-border)] px-2 py-1 text-slate-200 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  Prev
                </button>
                {page_numbers.map((page_num) => (
                  <button
                    key={page_num}
                    type="button"
                    onClick={() => set_current_page(page_num)}
                    className={`cursor-pointer rounded border px-2.5 py-1 font-mono-code ${
                      page_num === catalog_data.page
                        ? 'border-amber-400 bg-amber-500/20 font-semibold text-amber-200'
                        : 'border-[var(--hud-border)] text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    {page_num}
                  </button>
                ))}
                <button
                  type="button"
                  disabled={catalog_data.page >= catalog_data.total_pages}
                  onClick={() =>
                    set_current_page((prev) => Math.min(catalog_data.total_pages, prev + 1))
                  }
                  className="inline-flex cursor-pointer items-center gap-1 rounded border border-[var(--hud-border)] px-2 py-1 text-slate-200 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Next
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <MetaforgeItemDetailDrawer
        item_slug={active_item_slug}
        on_close={() => set_active_item_slug(null)}
        on_select_item_slug={set_active_item_slug}
        on_inspect_dossier={on_inspect_dossier}
      />
    </section>
  );
}
