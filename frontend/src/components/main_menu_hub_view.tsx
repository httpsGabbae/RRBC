import React, { useState } from 'react';
import { Search, Server } from 'lucide-react';
import { MetaforgeItemImage } from './metaforge_item_image.tsx';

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

export function MainMenuHubView({
  live_players_online,
  on_select_module,
  on_search_items,
}: MainMenuHubViewProps): React.ReactElement {
  const [search_input, set_search_input] = useState<string>('');

  const handle_submit_search = (form_event: React.FormEvent<HTMLFormElement>) => {
    form_event.preventDefault();
    on_search_items(search_input.trim());
  };

  return (
    <section className="mx-auto flex w-full max-w-5xl flex-col gap-6 py-4 md:py-8">
      <div className="flex flex-col gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-white md:text-3xl">ROB RUN</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Pick a tool or search any item.
          </p>
        </div>

        <form onSubmit={handle_submit_search} className="flex w-full max-w-lg items-center gap-2">
          <label className="relative flex-1">
            <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[var(--text-muted)]" />
            <input
              type="search"
              value={search_input}
              onChange={(input_event) => set_search_input(input_event.target.value)}
              placeholder="Search items, weapons, keys..."
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-panel)] py-2 pr-3 pl-9 text-sm text-white placeholder:text-[var(--text-muted)] focus:border-[var(--border-strong)]"
            />
          </label>
          <button
            type="submit"
            className="emil-press shrink-0 cursor-pointer rounded-lg border border-[var(--border-strong)] bg-white/[0.08] px-4 py-2 text-sm font-medium text-white hover:bg-white/[0.14]"
          >
            Search
          </button>
        </form>
      </div>

      <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
        <button
          type="button"
          onClick={() => on_select_module('maps')}
          className="emil-card-hover group flex cursor-pointer flex-col overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-panel)] text-left"
        >
          <div className="relative h-32 w-full overflow-hidden bg-[#5098a6]/30">
            <img
              src={LOOTY_BAY_PREVIEW_URL}
              alt="Looty Bay map preview"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.03]"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#111113] via-[#111113]/25 to-transparent"
            />
          </div>
          <div className="flex items-start justify-between gap-3 p-4">
            <div>
              <h2 className="text-base font-semibold text-white">Maps</h2>
              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                Looty Bay, Settlements &amp; 3 hubs
              </p>
            </div>
            <span className="shrink-0 rounded-md border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-2 py-0.5 font-mono-code text-[11px] text-[var(--text-secondary)] tabular-nums">
              5 maps
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => on_select_module('keys')}
          className="emil-card-hover group flex cursor-pointer flex-col overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-panel)] text-left"
        >
          <div className="flex h-32 w-full items-center justify-center gap-6 bg-[var(--surface-inset)] px-6">
            <MetaforgeItemImage
              icon_slug="vip_key_5"
              alt_text="Exotic ID card"
              fallback_kind="key"
              className="h-16 w-16 transition-transform duration-300 group-hover:-translate-y-0.5"
            />
            <MetaforgeItemImage
              icon_slug="safe_key_1"
              alt_text="Green safe key"
              fallback_kind="key"
              className="h-16 w-16 transition-transform duration-300 group-hover:-translate-y-1"
            />
            <MetaforgeItemImage
              icon_slug="drill_1"
              alt_text="Bank drill"
              fallback_kind="key"
              className="h-16 w-16 transition-transform duration-300 group-hover:-translate-y-0.5"
            />
          </div>
          <div className="flex items-start justify-between gap-3 p-4">
            <div>
              <h2 className="text-base font-semibold text-white">Keys</h2>
              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                Loot values, drills &amp; drop spots
              </p>
            </div>
            <span className="shrink-0 rounded-md border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-2 py-0.5 font-mono-code text-[11px] text-[var(--text-secondary)] tabular-nums">
              36 keys
            </span>
          </div>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <button
          type="button"
          onClick={() => on_select_module('items_db')}
          className="emil-card-hover flex cursor-pointer flex-col gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-panel)] p-4 text-left"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg border border-white/[0.06] bg-[var(--surface-inset)]">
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
            <h2 className="text-base font-semibold text-white">Items</h2>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              Prices, stats &amp; damage
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => on_select_module('shipments')}
          className="emil-card-hover flex cursor-pointer flex-col gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-panel)] p-4 text-left"
        >
          <div className="flex items-start justify-between gap-2">
            <img
              src={LARRY_PORTRAIT_URL}
              alt="Larry shipments broker"
              referrerPolicy="no-referrer"
              className="h-12 w-12 rounded-lg border border-white/[0.06] object-cover"
            />
            <span className="rounded-md border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-2 py-0.5 font-mono-code text-[11px] text-[var(--text-secondary)] tabular-nums">
              173
            </span>
          </div>
          <div>
            <h2 className="text-base font-semibold text-white">Shipments</h2>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              Unlock tree &amp; total cost
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => on_select_module('heists')}
          className="emil-card-hover flex cursor-pointer flex-col gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-panel)] p-4 text-left"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg border border-white/[0.06] bg-[var(--surface-inset)]">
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
            <h2 className="text-base font-semibold text-white">Heists</h2>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              Security, gear &amp; payouts
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => on_select_module('servers')}
          className="emil-card-hover flex cursor-pointer flex-col gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-panel)] p-4 text-left"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="relative flex h-12 w-12 items-center justify-center rounded-lg border border-white/[0.06] bg-[var(--surface-inset)] text-emerald-400">
              <Server className="h-6 w-6" />
              <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-emerald-400" />
            </div>
            <span className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono-code text-[11px] text-emerald-300 tabular-nums">
              {live_players_online !== null
                ? `${live_players_online.toLocaleString()} online`
                : 'Live'}
            </span>
          </div>
          <div>
            <h2 className="text-base font-semibold text-white">Servers</h2>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              Live players &amp; wipe timer
            </p>
          </div>
        </button>
      </div>
    </section>
  );
}
