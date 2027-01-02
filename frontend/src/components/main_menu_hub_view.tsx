import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, GitBranch, Search, Server } from 'lucide-react';
import type { MetaforgeCatalogItem } from '../../../backend/src/knowledge_database_types.ts';
import { fetch_metaforge_catalog } from '../services/companion_api_client.ts';
import {
  METAFORGE_RARITY_STYLE,
  MetaforgeItemImage,
} from './metaforge_item_image.tsx';
import { MetaforgeItemDetailDrawer } from './metaforge_item_detail_drawer.tsx';

export type MainMenuModuleTarget =
  | 'items_db'
  | 'keys'
  | 'shipments'
  | 'heists'
  | 'maps'
  | 'servers';

export interface MainMenuHubViewProps {
  live_players_online: number | null;
  on_select_module: (module_key: MainMenuModuleTarget) => void;
  on_search_items: (query_text: string) => void;
}

const LOOTY_BAY_PREVIEW_URL =
  'https://static.metaforge.app/rob-run/maptiles-game/looty-bay/tiles/0/0/0.webp';
const LARRY_PORTRAIT_URL = 'https://static.metaforge.app/rob-run/shipments/larry.webp';
const SHIPMENTS_PLAN_STORAGE_KEY = 'rob_run_shipments_plan_v1';
const WATCHLIST_STORAGE_KEY = 'looty_bay_tracked_servers_v1';

function read_saved_array_length(storage_key: string): number {
  if (typeof window === 'undefined') return 0;
  try {
    const raw_text = window.localStorage.getItem(storage_key);
    if (!raw_text) return 0;
    const parsed_value: unknown = JSON.parse(raw_text);
    return Array.isArray(parsed_value) ? parsed_value.length : 0;
  } catch {
    return 0;
  }
}

export function MainMenuHubView({
  live_players_online,
  on_select_module,
  on_search_items,
}: MainMenuHubViewProps): React.ReactElement {
  const [search_input, set_search_input] = useState<string>('');
  const [preview_items, set_preview_items] = useState<MetaforgeCatalogItem[]>([]);
  const [preview_total, set_preview_total] = useState<number>(0);
  const [is_preview_open, set_is_preview_open] = useState<boolean>(false);
  const [active_item_slug, set_active_item_slug] = useState<string | null>(null);
  const [saved_plan_count, set_saved_plan_count] = useState<number>(() =>
    read_saved_array_length(SHIPMENTS_PLAN_STORAGE_KEY)
  );
  const [saved_server_count, set_saved_server_count] = useState<number>(() =>
    read_saved_array_length(WATCHLIST_STORAGE_KEY)
  );

  const search_input_ref = useRef<HTMLInputElement | null>(null);
  const search_container_ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    set_saved_plan_count(read_saved_array_length(SHIPMENTS_PLAN_STORAGE_KEY));
    set_saved_server_count(read_saved_array_length(WATCHLIST_STORAGE_KEY));
  }, []);

  useEffect(() => {
    const handle_global_shortcut = (keyboard_event: KeyboardEvent) => {
      if (keyboard_event.key !== '/' || keyboard_event.metaKey || keyboard_event.ctrlKey) {
        return;
      }
      const active_tag = document.activeElement?.tagName.toLowerCase();
      if (active_tag === 'input' || active_tag === 'textarea' || active_tag === 'select') {
        return;
      }
      keyboard_event.preventDefault();
      search_input_ref.current?.focus();
    };
    window.addEventListener('keydown', handle_global_shortcut);
    return () => window.removeEventListener('keydown', handle_global_shortcut);
  }, []);

  useEffect(() => {
    const handle_outside_click = (mouse_event: MouseEvent) => {
      if (
        search_container_ref.current &&
        !search_container_ref.current.contains(mouse_event.target as Node)
      ) {
        set_is_preview_open(false);
      }
    };
    document.addEventListener('mousedown', handle_outside_click);
    return () => document.removeEventListener('mousedown', handle_outside_click);
  }, []);

  useEffect(() => {
    const trimmed_query = search_input.trim();
    if (trimmed_query.length < 2) {
      set_preview_items([]);
      set_preview_total(0);
      return;
    }

    let is_cancelled = false;
    const debounce_timer = window.setTimeout(() => {
      void fetch_metaforge_catalog({
        query_text: trimmed_query,
        page: 1,
        page_size: 5,
        sort_by: 'rarity',
      }).then((payload) => {
        if (is_cancelled || !payload) return;
        set_preview_items(payload.items);
        set_preview_total(payload.filtered_count);
      });
    }, 160);

    return () => {
      is_cancelled = true;
      window.clearTimeout(debounce_timer);
    };
  }, [search_input]);

  const handle_submit_search = (form_event: React.FormEvent<HTMLFormElement>) => {
    form_event.preventDefault();
    set_is_preview_open(false);
    on_search_items(search_input.trim());
  };

  const has_saved_progress = saved_plan_count > 0 || saved_server_count > 0;
  const should_show_preview = is_preview_open && search_input.trim().length >= 2;

  return (
    <section className="mx-auto flex w-full max-w-5xl flex-col gap-6 py-4 md:gap-7 md:py-10">
      <div className="flex flex-col gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-white md:text-4xl">
            ROB RUN
          </h1>
          <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
            Pick a tool or search any item.
          </p>
        </div>

        <div ref={search_container_ref} className="relative w-full max-w-xl">
          <form onSubmit={handle_submit_search} className="flex items-center gap-2">
            <label className="relative flex-1">
              <Search className="pointer-events-none absolute top-3 left-3.5 h-4 w-4 text-[var(--text-muted)]" />
              <input
                ref={search_input_ref}
                type="search"
                value={search_input}
                onFocus={() => set_is_preview_open(true)}
                onChange={(input_event) => {
                  set_search_input(input_event.target.value);
                  set_is_preview_open(true);
                }}
                placeholder="Search items, weapons, keys..."
                className="vault-inset min-h-[44px] w-full rounded-xl py-2.5 pr-11 pl-10 text-sm text-white placeholder:text-[var(--text-muted)] focus:border-[var(--accent-vault)]/60"
              />
              {search_input.length === 0 && (
                <kbd className="pointer-events-none absolute top-2.5 right-3 hidden rounded border border-[var(--border-subtle)] bg-white/[0.04] px-1.5 py-0.5 font-mono-code text-[11px] text-[var(--text-muted)] sm:inline-block">
                  /
                </kbd>
              )}
            </label>
            <button
              type="submit"
              className="emil-press min-h-[44px] shrink-0 cursor-pointer rounded-xl border border-[var(--accent-vault)]/45 bg-[var(--accent-vault)]/15 px-5 py-2 text-sm font-semibold text-amber-200 hover:border-[var(--accent-vault)]/70 hover:bg-[var(--accent-vault)]/22"
            >
              Search
            </button>
          </form>

          {should_show_preview && (
            <div className="vault-panel absolute right-0 left-0 z-30 mt-2 overflow-hidden rounded-xl backdrop-blur-xl">
              {preview_items.length > 0 ? (
                <div className="divide-y divide-[var(--border-subtle)]">
                  {preview_items.map((matched_item) => {
                    const rarity_style = METAFORGE_RARITY_STYLE[matched_item.rarity_label];
                    return (
                      <button
                        key={matched_item.slug}
                        type="button"
                        onClick={() => {
                          set_is_preview_open(false);
                          set_active_item_slug(matched_item.slug);
                        }}
                        className="emil-press flex min-h-[48px] w-full cursor-pointer items-center justify-between gap-3 px-3.5 py-2 text-left hover:bg-white/[0.05]"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <div
                            style={{
                              background: rarity_style.bg_tint,
                              borderBottom: `2px solid ${rarity_style.hex}`,
                            }}
                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-white/[0.08]"
                          >
                            <MetaforgeItemImage
                              icon_slug={matched_item.icon}
                              alt_text={matched_item.name}
                              fallback_kind={matched_item.type === 'Key' ? 'key' : 'item'}
                              className="h-7 w-7"
                            />
                          </div>
                          <div className="min-w-0">
                            <div className="truncate text-sm font-medium text-white">
                              {matched_item.name}
                            </div>
                            <div className="flex items-center gap-1.5 text-xs">
                              <span className={rarity_style.text_class}>
                                {matched_item.rarity_label}
                              </span>
                              <span className="text-[var(--text-muted)]">·</span>
                              <span className="truncate text-[var(--text-secondary)]">
                                {matched_item.type ?? matched_item.category}
                              </span>
                            </div>
                          </div>
                        </div>
                        {matched_item.sell !== null && (
                          <span className="shrink-0 font-mono-code text-xs font-medium text-emerald-400 tabular-nums">
                            ${matched_item.sell.toLocaleString()}
                          </span>
                        )}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => {
                      set_is_preview_open(false);
                      on_search_items(search_input.trim());
                    }}
                    className="emil-press flex min-h-[44px] w-full cursor-pointer items-center justify-between bg-[var(--surface-inset)] px-3.5 py-2 text-xs font-medium text-amber-200 hover:bg-white/[0.04]"
                  >
                    <span className="tabular-nums">View all {preview_total} matches in Items</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : (
                <div className="px-4 py-3.5 text-xs text-[var(--text-secondary)]">
                  No quick matches for &ldquo;{search_input.trim()}&rdquo;. Press Enter to search
                  all items.
                </div>
              )}
            </div>
          )}
        </div>

        {has_saved_progress && (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-[var(--text-muted)]">Resume</span>
            {saved_plan_count > 0 && (
              <button
                type="button"
                onClick={() => on_select_module('shipments')}
                className="emil-press inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-500/10 px-3 py-1 font-medium text-amber-200 tabular-nums hover:border-amber-400/55"
              >
                <GitBranch className="h-3.5 w-3.5" />
                Saved plan · {saved_plan_count} nodes
              </button>
            )}
            {saved_server_count > 0 && (
              <button
                type="button"
                onClick={() => on_select_module('servers')}
                className="emil-press inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 font-medium text-emerald-300 tabular-nums hover:border-emerald-400/55"
              >
                <Server className="h-3.5 w-3.5" />
                Tracked · {saved_server_count}{' '}
                {saved_server_count === 1 ? 'server' : 'servers'}
              </button>
            )}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <button
          type="button"
          onClick={() => on_select_module('maps')}
          className="vault-card group flex cursor-pointer flex-col overflow-hidden rounded-2xl text-left"
        >
          <div className="relative h-40 w-full overflow-hidden bg-[#1e3c47]">
            <img
              src={LOOTY_BAY_PREVIEW_URL}
              alt="Looty Bay map preview"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.03]"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#11161e] via-[#11161e]/25 to-transparent"
            />
            <div aria-hidden="true" className="vault-corner-ticks pointer-events-none absolute inset-0" />
            <span className="absolute top-3 left-3 rounded-md border border-white/15 bg-[#07090c]/75 px-2 py-0.5 font-mono-code text-[10px] font-medium tracking-wider text-zinc-200 backdrop-blur-md">
              LOOTY BAY
            </span>
          </div>
          <div className="flex items-start justify-between gap-3 p-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-white">Maps</h2>
              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                Looty Bay, Settlements &amp; 3 hubs
              </p>
            </div>
            <span className="shrink-0 rounded-md border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-2.5 py-0.5 font-mono-code text-[11px] text-[var(--text-secondary)] tabular-nums">
              5 maps
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => on_select_module('keys')}
          className="vault-card group flex cursor-pointer flex-col overflow-hidden rounded-2xl text-left"
        >
          <div className="relative flex h-40 w-full items-center justify-center gap-4 overflow-hidden bg-[radial-gradient(ellipse_at_50%_60%,rgba(234,179,8,0.12),#090c10_72%)] px-6">
            <div aria-hidden="true" className="vault-corner-ticks pointer-events-none absolute inset-0" />
            <div className="flex h-20 w-20 items-center justify-center rounded-xl border border-[#e83030]/35 border-b-2 border-b-[#e83030] bg-gradient-to-b from-[#e83030]/[0.06] to-[#e83030]/[0.18] transition-transform duration-300 group-hover:-translate-y-1">
              <MetaforgeItemImage
                icon_slug="vip_key_5"
                alt_text="Exotic ID card"
                fallback_kind="key"
                className="h-14 w-14"
              />
            </div>
            <div className="flex h-22 w-22 items-center justify-center rounded-xl border border-[#67f835]/35 border-b-2 border-b-[#67f835] bg-gradient-to-b from-[#67f835]/[0.06] to-[#67f835]/[0.16] shadow-lg transition-transform duration-300 group-hover:-translate-y-1.5">
              <MetaforgeItemImage
                icon_slug="safe_key_1"
                alt_text="Green safe key"
                fallback_kind="key"
                className="h-16 w-16"
              />
            </div>
            <div className="flex h-20 w-20 items-center justify-center rounded-xl border border-[#ffd500]/35 border-b-2 border-b-[#ffd500] bg-gradient-to-b from-[#ffd500]/[0.06] to-[#ffd500]/[0.18] transition-transform duration-300 group-hover:-translate-y-1">
              <MetaforgeItemImage
                icon_slug="drill_1"
                alt_text="Bank drill"
                fallback_kind="key"
                className="h-14 w-14"
              />
            </div>
          </div>
          <div className="flex items-start justify-between gap-3 p-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-white">Keys</h2>
              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                Loot values, drills &amp; drop spots
              </p>
            </div>
            <span className="shrink-0 rounded-md border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-2.5 py-0.5 font-mono-code text-[11px] text-[var(--text-secondary)] tabular-nums">
              36 keys
            </span>
          </div>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <button
          type="button"
          onClick={() => on_select_module('items_db')}
          className="vault-card flex cursor-pointer flex-col gap-3.5 rounded-2xl p-4 text-left"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="vault-inset flex h-12 w-12 items-center justify-center rounded-xl border-b-2 border-b-[#e375ff]">
              <MetaforgeItemImage
                icon_slug="rc556_m1"
                alt_text="Items catalog"
                className="h-10 w-10"
              />
            </div>
            <span className="rounded-md border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-2 py-0.5 font-mono-code text-[11px] text-[var(--text-secondary)] tabular-nums">
              495
            </span>
          </div>
          <div>
            <h2 className="font-display text-base font-semibold text-white">Items</h2>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              Prices, stats &amp; damage
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => on_select_module('shipments')}
          className="vault-card flex cursor-pointer flex-col gap-3.5 rounded-2xl p-4 text-left"
        >
          <div className="flex items-start justify-between gap-2">
            <img
              src={LARRY_PORTRAIT_URL}
              alt="Larry shipments broker"
              referrerPolicy="no-referrer"
              className="h-12 w-12 rounded-xl border border-amber-400/25 border-b-2 border-b-amber-400 object-cover"
            />
            <span className="rounded-md border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-2 py-0.5 font-mono-code text-[11px] text-[var(--text-secondary)] tabular-nums">
              173
            </span>
          </div>
          <div>
            <h2 className="font-display text-base font-semibold text-white">Shipments</h2>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              Unlock tree &amp; total cost
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => on_select_module('heists')}
          className="vault-card flex cursor-pointer flex-col gap-3.5 rounded-2xl p-4 text-left"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="vault-inset flex h-12 w-12 items-center justify-center rounded-xl border-b-2 border-b-[#ffd500]">
              <MetaforgeItemImage
                icon_slug="gold_bar_1"
                alt_text="Heist gold bar"
                className="h-10 w-10"
              />
            </div>
            <span className="rounded-md border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-2 py-0.5 font-mono-code text-[11px] text-[var(--text-secondary)] tabular-nums">
              28
            </span>
          </div>
          <div>
            <h2 className="font-display text-base font-semibold text-white">Heists</h2>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              Security, gear &amp; payouts
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => on_select_module('servers')}
          className="vault-card flex cursor-pointer flex-col gap-3.5 rounded-2xl p-4 text-left"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="vault-inset relative flex h-12 w-12 items-center justify-center rounded-xl border-b-2 border-b-emerald-400 text-emerald-400">
              <Server className="h-6 w-6" />
              <span className="vault-live-dot absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-emerald-400" />
            </div>
            <span className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono-code text-[11px] text-emerald-300 tabular-nums">
              {live_players_online !== null
                ? `${live_players_online.toLocaleString()} online`
                : 'Live'}
            </span>
          </div>
          <div>
            <h2 className="font-display text-base font-semibold text-white">Servers</h2>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              Live players &amp; wipe timer
            </p>
          </div>
        </button>
      </div>

      <MetaforgeItemDetailDrawer
        item_slug={active_item_slug}
        on_close={() => set_active_item_slug(null)}
        on_select_item_slug={set_active_item_slug}
      />
    </section>
  );
}
