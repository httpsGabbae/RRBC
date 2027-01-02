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
}

interface CatalogResponsePayload {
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

const DATABASE_CATEGORY_ICON_SLUGS: Record<string, string> = {
  weapons: 'rc556_m1',
  'ammo-grenades': 'rifle_ammo_1',
  'armor-bags': 'vest5_m1',
  medicine: 'injector_1',
  'keys-tools': 'safe_key_1',
  drugs: 'drugs_1',
  valuables: 'gold_bar_1',
  vehicles: 'fukurou_tensa',
  'car-upgrades': 'car_ecu_2',
  base: 'home_2',
};

export function MetaforgeItemDatabaseView({
  global_query,
  on_global_query_change,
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
      <div className="vault-panel rounded-2xl p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 className="text-lg font-semibold text-white">Items</h2>
          <span className="font-mono-code text-xs text-[var(--text-secondary)] tabular-nums">
            {catalog_data?.filtered_count ?? 495} items · {catalog_data?.page ?? 1}/
            {catalog_data?.total_pages ?? 13}
          </span>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <label className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute top-2.5 left-3 h-3.5 w-3.5 text-[var(--text-muted)]" />
            <input
              type="search"
              value={global_query}
              onChange={(event) => on_global_query_change(event.target.value)}
              placeholder="Search items..."
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-inset)] py-2 pr-3 pl-9 text-xs text-white placeholder:text-[var(--text-muted)] focus:border-[var(--border-strong)]"
            />
          </label>

          <select
            value={sort_by}
            onChange={(event) => set_sort_by(event.target.value as MetaforgeCatalogSortOption)}
            aria-label="Sort items by"
            className="emil-press cursor-pointer rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-3 py-2 text-xs text-white hover:border-[var(--border-strong)]"
          >
            <option value="rarity">Rarity</option>
            <option value="name">Name</option>
            <option value="sell_desc">Sell price</option>
            <option value="buy_desc">Buy price</option>
            <option value="per_slot_desc">Value / slot</option>
          </select>

          <div className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-inset)] p-0.5 text-xs">
            <button
              type="button"
              onClick={() => set_view_mode('grid')}
              aria-label="Grid view"
              className={`emil-press inline-flex cursor-pointer items-center gap-1.5 rounded-md px-2.5 py-1.5 font-medium ${
                view_mode === 'grid'
                  ? 'bg-white/[0.1] text-white'
                  : 'text-[var(--text-secondary)] hover:text-white'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              Grid
            </button>
            <button
              type="button"
              onClick={() => set_view_mode('list')}
              aria-label="List view"
              className={`emil-press inline-flex cursor-pointer items-center gap-1.5 rounded-md px-2.5 py-1.5 font-medium ${
                view_mode === 'list'
                  ? 'bg-white/[0.1] text-white'
                  : 'text-[var(--text-secondary)] hover:text-white'
              }`}
            >
              <List className="h-3.5 w-3.5" />
              List
            </button>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[11px]">
          <span className="mr-1 text-[var(--text-muted)]">Rarity</span>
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
                  borderColor: is_active ? style_token.hex : 'rgba(255,255,255,0.1)',
                  color: is_active ? style_token.hex : '#a1a1aa',
                  backgroundColor: is_active ? 'rgba(255,255,255,0.06)' : 'transparent',
                }}
                className="emil-press cursor-pointer rounded-full border px-2.5 py-0.5 font-medium hover:bg-white/[0.06]"
              >
                {rarity_option.label}
              </button>
            );
          })}

          <span className="mr-1 ml-2 text-[var(--text-muted)]">Tier</span>
          {WEAPON_TIER_FILTERS.map((tier_num) => {
            const is_active = selected_tier === tier_num;
            return (
              <button
                key={tier_num}
                type="button"
                onClick={() => set_selected_tier((prev) => (prev === tier_num ? null : tier_num))}
                className={`emil-press cursor-pointer rounded-full border px-2 py-0.5 font-mono-code font-medium tabular-nums ${
                  is_active
                    ? 'border-white/40 bg-white/[0.1] text-white'
                    : 'border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-white/[0.05]'
                }`}
              >
                Mk{tier_num}
              </button>
            );
          })}

          <label className="ml-2 inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--border-subtle)] px-2.5 py-0.5 text-[var(--text-secondary)] hover:text-white">
            <input
              type="checkbox"
              checked={only_shipments}
              onChange={(event) => set_only_shipments(event.target.checked)}
              className="accent-white"
            />
            <span className="tabular-nums">
              Shipments ({catalog_data?.shipments_unlockable_count ?? 173})
            </span>
          </label>

          <button
            type="button"
            onClick={handle_reset_filters}
            className="emil-press ml-auto cursor-pointer rounded px-2 py-0.5 text-[var(--text-muted)] hover:text-white"
          >
            Reset
          </button>
        </div>
      </div>

      {catalog_data && (
        <div className="flex gap-1.5 overflow-x-auto pb-1 lg:hidden">
          <button
            type="button"
            onClick={() => handle_select_category('ALL')}
            className={`emil-press inline-flex min-h-[38px] shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${
              selected_category === 'ALL'
                ? 'border-[var(--accent-vault)]/50 bg-[#1a222d] text-white'
                : 'border-[var(--border-subtle)] bg-[var(--surface-inset)] text-[var(--text-secondary)]'
            }`}
          >
            All ({catalog_data.total_catalog_count})
          </button>
          {Object.entries(catalog_data.categories).map(([category_slug, category_label]) => {
            const is_selected = selected_category === category_slug;
            const category_icon_slug = DATABASE_CATEGORY_ICON_SLUGS[category_slug];
            return (
              <button
                key={category_slug}
                type="button"
                onClick={() => handle_select_category(category_slug)}
                className={`emil-press inline-flex min-h-[38px] shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${
                  is_selected
                    ? 'border-[var(--accent-vault)]/50 bg-[#1a222d] text-white'
                    : 'border-[var(--border-subtle)] bg-[var(--surface-inset)] text-[var(--text-secondary)]'
                }`}
              >
                {category_icon_slug && (
                  <MetaforgeItemImage
                    icon_slug={category_icon_slug}
                    alt_text={category_label}
                    className="h-4 w-4 shrink-0"
                  />
                )}
                <span>{category_label}</span>
              </button>
            );
          })}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[220px_1fr]">
        <aside className="vault-panel hidden rounded-2xl p-2.5 lg:block">
          <div className="mb-1.5 px-2 text-[11px] font-medium text-[var(--text-muted)]">
            Categories
          </div>
          <div className="space-y-0.5 text-xs">
            <button
              type="button"
              onClick={() => handle_select_category('ALL')}
              className={`emil-press flex w-full cursor-pointer items-center justify-between rounded-md px-2.5 py-1.5 text-left ${
                selected_category === 'ALL'
                  ? 'bg-white/[0.09] font-medium text-white'
                  : 'text-[var(--text-secondary)] hover:bg-white/[0.04] hover:text-white'
              }`}
            >
              <span className="flex items-center gap-2">
                <LayoutGrid className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
                <span>All Items</span>
              </span>
              <span className="font-mono-code text-[11px] text-[var(--text-muted)] tabular-nums">
                {catalog_data?.total_catalog_count ?? 495}
              </span>
            </button>

            {catalog_data &&
              Object.entries(catalog_data.categories).map(([category_slug, category_label]) => {
                const is_selected = selected_category === category_slug;
                const sub_types = catalog_data.sub_types_by_category[category_slug] ?? [];
                const category_icon_slug = DATABASE_CATEGORY_ICON_SLUGS[category_slug];
                return (
                  <div key={category_slug}>
                    <button
                      type="button"
                      onClick={() => handle_select_category(category_slug)}
                      className={`emil-press flex w-full cursor-pointer items-center justify-between rounded-md px-2.5 py-1.5 text-left ${
                        is_selected
                          ? 'bg-white/[0.09] font-medium text-white'
                          : 'text-[var(--text-secondary)] hover:bg-white/[0.04] hover:text-white'
                      }`}
                    >
                      <span className="flex items-center gap-2 truncate">
                        {category_icon_slug ? (
                          <MetaforgeItemImage
                            icon_slug={category_icon_slug}
                            alt_text={category_label}
                            className="h-4 w-4 shrink-0"
                          />
                        ) : null}
                        <span className="truncate">{category_label}</span>
                        {sub_types.length > 1 && (
                          <ChevronDown
                            className={`h-3 w-3 shrink-0 text-[var(--text-muted)] ${
                              is_selected ? 'rotate-0' : '-rotate-90'
                            }`}
                            style={{ transition: 'transform 160ms var(--ease-out)' }}
                          />
                        )}
                      </span>
                      <span className="font-mono-code text-[11px] text-[var(--text-muted)] tabular-nums">
                        {catalog_data.category_counts[category_slug] ?? 0}
                      </span>
                    </button>

                    {is_selected && sub_types.length > 1 && (
                      <div className="mt-0.5 ml-3 space-y-0.5 border-l border-[var(--border-subtle)] pl-2">
                        <button
                          type="button"
                          onClick={() => set_selected_sub_type('ALL')}
                          className={`emil-press flex w-full cursor-pointer items-center justify-between rounded px-2 py-1 text-[11px] ${
                            selected_sub_type === 'ALL'
                              ? 'bg-white/[0.08] font-medium text-white'
                              : 'text-[var(--text-muted)] hover:text-white'
                          }`}
                        >
                          <span>All {category_label}</span>
                        </button>
                        {sub_types.map((sub_type_entry) => (
                          <button
                            key={sub_type_entry.type_name}
                            type="button"
                            onClick={() => set_selected_sub_type(sub_type_entry.type_name)}
                            className={`emil-press flex w-full cursor-pointer items-center justify-between rounded px-2 py-1 text-left text-[11px] ${
                              selected_sub_type === sub_type_entry.type_name
                                ? 'bg-white/[0.08] font-medium text-white'
                                : 'text-[var(--text-muted)] hover:text-white'
                            }`}
                          >
                            <span className="truncate">{sub_type_entry.type_name}</span>
                            <span className="font-mono-code text-[10px] tabular-nums">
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
          {!catalog_data ? (
            <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
              {[0, 1, 2, 3].map((skeleton_index) => (
                <div
                  key={skeleton_index}
                  className="vault-panel flex h-[98px] animate-pulse items-center gap-3 rounded-2xl p-3"
                >
                  <div className="h-[74px] w-[74px] shrink-0 rounded-lg bg-white/[0.05]" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 w-2/3 rounded bg-white/[0.07]" />
                    <div className="h-3 w-1/2 rounded bg-white/[0.04]" />
                    <div className="h-3 w-full rounded bg-white/[0.04]" />
                  </div>
                </div>
              ))}
            </div>
          ) : view_mode === 'grid' ? (
            <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
              {catalog_data.items.map((item) => {
                const rarity_style = METAFORGE_RARITY_STYLE[item.rarity_label];
                return (
                  <button
                    key={item.slug}
                    type="button"
                    onClick={() => set_active_item_slug(item.slug)}
                    className="vault-card flex cursor-pointer items-stretch gap-3 rounded-2xl p-3 text-left"
                  >
                    <div
                      style={{
                        background: rarity_style.bg_tint,
                        borderBottom: `2px solid ${rarity_style.hex}`,
                      }}
                      className="flex h-[74px] w-[74px] shrink-0 items-center justify-center rounded-lg border border-white/[0.06]"
                    >
                      <MetaforgeItemImage
                        icon_slug={item.icon}
                        alt_text={item.name}
                        fallback_kind={item.type === 'Key' ? 'key' : 'item'}
                        className="h-14 w-14"
                      />
                    </div>

                    <div className="flex min-w-0 flex-1 flex-col justify-between">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="truncate text-sm font-medium text-white">{item.name}</h3>
                          {item.sell !== null && (
                            <span className="shrink-0 font-mono-code text-xs font-medium text-emerald-400 tabular-nums">
                              ${item.sell.toLocaleString()}
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px]">
                          <span className={`font-medium ${rarity_style.text_class}`}>
                            {item.rarity_label}
                          </span>
                          <span className="text-[var(--text-muted)]">·</span>
                          <span className="text-[var(--text-secondary)]">
                            {item.type ?? catalog_data.categories[item.category] ?? item.category}
                          </span>
                          {item.tier !== null && (
                            <span className="font-mono-code text-[var(--text-secondary)] tabular-nums">
                              Mk{item.tier}
                            </span>
                          )}
                          {item.size && (
                            <span className="font-mono-code text-[var(--text-muted)] tabular-nums">
                              {item.size}
                            </span>
                          )}
                          {item.shipment && (
                            <span className="inline-flex items-center gap-0.5 rounded bg-white/[0.06] px-1.5 py-0.5 font-mono-code text-[10px] text-amber-300 tabular-nums">
                              <LockOpen className="h-2.5 w-2.5" />
                              {item.shipment.tier ?? 'Base'}
                            </span>
                          )}
                        </div>
                        <p className="mt-1 line-clamp-2 text-xs text-[var(--text-muted)]">
                          {item.text ?? '—'}
                        </p>
                      </div>

                      <div className="mt-1.5 flex items-center justify-between text-[10px] text-[var(--text-muted)]">
                        <span className="truncate">{item.note ?? ''}</span>
                        {item.sell_per_slot_usd !== null && (
                          <span className="shrink-0 font-mono-code text-[var(--text-secondary)] tabular-nums">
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
            <div className="vault-panel overflow-x-auto rounded-2xl">
              <table className="w-full min-w-[740px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--border-subtle)] bg-[var(--surface-inset)] font-medium text-[var(--text-muted)]">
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
                        className="cursor-pointer border-b border-[var(--border-subtle)] last:border-b-0 hover:bg-white/[0.03]"
                      >
                        <td className="px-3 py-2">
                          <div className="flex items-center gap-2.5">
                            <div
                              style={{
                                background: rarity_style.bg_tint,
                                borderBottom: `2px solid ${rarity_style.hex}`,
                              }}
                              className="flex h-8 w-8 shrink-0 items-center justify-center rounded border border-white/[0.06]"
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
                                <div className="text-[10px] text-[var(--text-muted)]">{item.note}</div>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-2 text-[var(--text-secondary)]">
                          {item.type ?? item.category}
                          {item.tier !== null ? ` · Mk${item.tier}` : ''}
                        </td>
                        <td className={`px-3 py-2 font-medium ${rarity_style.text_class}`}>
                          {item.rarity_label}
                        </td>
                        <td className="px-3 py-2 font-mono-code text-[var(--text-muted)] tabular-nums">
                          {item.size ?? '—'}
                        </td>
                        <td className="px-3 py-2 text-right font-mono-code text-[var(--text-secondary)] tabular-nums">
                          {item.buy !== null ? `$${item.buy.toLocaleString()}` : '—'}
                        </td>
                        <td className="px-3 py-2 text-right font-mono-code text-emerald-400 tabular-nums">
                          {item.sell !== null ? `$${item.sell.toLocaleString()}` : '—'}
                        </td>
                        <td className="px-3 py-2 text-right font-mono-code text-white tabular-nums">
                          {item.sell_per_slot_usd !== null
                            ? `$${item.sell_per_slot_usd.toLocaleString()}`
                            : '—'}
                        </td>
                        <td className="px-3 py-2 font-mono-code text-[11px] text-amber-300 tabular-nums">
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
            <div className="vault-panel flex flex-col items-center gap-3 rounded-2xl p-8 text-center text-xs text-[var(--text-secondary)]">
              <span>No items match your active filters.</span>
              <button
                type="button"
                onClick={handle_reset_filters}
                className="emil-press cursor-pointer rounded-lg border border-[var(--border-strong)] bg-white/[0.06] px-3.5 py-1.5 font-medium text-white hover:bg-white/[0.12]"
              >
                Reset filters
              </button>
            </div>
          )}

          {catalog_data && catalog_data.total_pages > 1 && (
            <div className="vault-panel flex flex-wrap items-center justify-between gap-2 rounded-2xl px-4 py-2.5 text-xs">
              <span className="text-[var(--text-muted)] tabular-nums">
                {catalog_data.count} of {catalog_data.filtered_count}
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={catalog_data.page <= 1}
                  onClick={() => set_current_page((prev) => Math.max(1, prev - 1))}
                  className="emil-press inline-flex cursor-pointer items-center gap-1 rounded-md border border-[var(--border-subtle)] px-2.5 py-1 text-[var(--text-secondary)] hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  Prev
                </button>
                {page_numbers.map((page_num) => (
                  <button
                    key={page_num}
                    type="button"
                    onClick={() => set_current_page(page_num)}
                    className={`emil-press cursor-pointer rounded-md border px-2.5 py-1 font-mono-code tabular-nums ${
                      page_num === catalog_data.page
                        ? 'border-white/30 bg-white/[0.1] font-medium text-white'
                        : 'border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-white'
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
                  className="emil-press inline-flex cursor-pointer items-center gap-1 rounded-md border border-[var(--border-subtle)] px-2.5 py-1 text-[var(--text-secondary)] hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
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
      />
    </section>
  );
}
