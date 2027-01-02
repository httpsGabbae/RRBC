import React, { Suspense, lazy, useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { fetch_live_player_count } from './services/companion_api_client.ts';
import { MainMenuHubView } from './components/main_menu_hub_view.tsx';

const MetaforgeItemDatabaseView = lazy(() =>
  import('./components/metaforge_item_database_view.tsx').then((loaded_module) => ({
    default: loaded_module.MetaforgeItemDatabaseView,
  }))
);

const KeysVaultLootExplorer = lazy(() =>
  import('./components/keys_vault_loot_explorer.tsx').then((loaded_module) => ({
    default: loaded_module.KeysVaultLootExplorer,
  }))
);

const ShipmentsAndHeistsReferenceView = lazy(() =>
  import('./components/shipments_and_heists_reference_view.tsx').then((loaded_module) => ({
    default: loaded_module.ShipmentsAndHeistsReferenceView,
  }))
);

const InteractiveWorldExplorerMap = lazy(() =>
  import('./components/interactive_world_explorer_map.tsx').then((loaded_module) => ({
    default: loaded_module.InteractiveWorldExplorerMap,
  }))
);

const LiveServerTrackerView = lazy(() =>
  import('./components/live_server_tracker_view.tsx').then((loaded_module) => ({
    default: loaded_module.LiveServerTrackerView,
  }))
);

export type ActiveModuleKey =
  | 'home'
  | 'items_db'
  | 'keys'
  | 'shipments'
  | 'heists'
  | 'maps'
  | 'servers';

export interface MapNavigationFocusRequest {
  map_id: 'looty-bay' | 'settlements' | 'sales-center' | 'lennys-motel' | 'prison';
  heist_slug?: string | null;
  key_slot_id?: string | null;
  mode: 'target_building' | 'key_obtainment';
  request_nonce: number;
}

const NAV_ITEMS: Array<{
  key: ActiveModuleKey;
  label: string;
}> = [
  { key: 'home', label: 'Menu' },
  { key: 'items_db', label: 'Items' },
  { key: 'keys', label: 'Keys' },
  { key: 'shipments', label: 'Shipments' },
  { key: 'heists', label: 'Heists' },
  { key: 'maps', label: 'Maps' },
  { key: 'servers', label: 'Servers' },
];

function ModuleLoadingPanel(): React.ReactElement {
  return (
    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-panel)] px-5 py-10 text-center text-xs text-[var(--text-muted)]">
      Loading...
    </div>
  );
}

export function AppShell(): React.ReactElement {
  const [active_module, set_active_module] = useState<ActiveModuleKey>('home');
  const [global_query, set_global_query] = useState<string>('');
  const [mobile_nav_open, set_mobile_nav_open] = useState<boolean>(false);
  const [live_players_online, set_live_players_online] = useState<number | null>(null);
  const [map_focus_request, set_map_focus_request] = useState<MapNavigationFocusRequest | null>(
    null
  );

  useEffect(() => {
    void fetch_live_player_count().then((payload) => {
      if (payload && typeof payload.players === 'number') {
        set_live_players_online(payload.players);
      }
    });
  }, []);

  const handle_select_module = (module_key: ActiveModuleKey) => {
    set_active_module(module_key);
    set_mobile_nav_open(false);
  };

  const handle_home_item_search = (query_text: string) => {
    set_global_query(query_text);
    set_active_module('items_db');
    set_mobile_nav_open(false);
  };

  const handle_open_map_focus = (
    focus_request: Omit<MapNavigationFocusRequest, 'request_nonce'>
  ) => {
    set_map_focus_request({
      ...focus_request,
      request_nonce: Date.now() + Math.random(),
    });
    set_active_module('maps');
  };

  return (
    <div className="vault-canvas-bg flex min-h-screen flex-col text-[var(--text-primary)]">
      <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[#07090c]/82 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-3 px-4 py-2.5">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => set_mobile_nav_open((prev) => !prev)}
              aria-label="Toggle navigation"
              className="emil-press flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-inset)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-white md:hidden"
            >
              {mobile_nav_open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => handle_select_module('home')}
              className="emil-press font-display flex cursor-pointer items-center gap-2 text-base font-bold tracking-tight text-white hover:text-zinc-200"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 18 18"
                fill="none"
                aria-hidden="true"
                className="shrink-0"
              >
                <rect
                  x="9"
                  y="1.6"
                  width="10.4"
                  height="10.4"
                  rx="2"
                  transform="rotate(45 9 1.6)"
                  stroke="#eab308"
                  strokeWidth="1.6"
                />
                <circle cx="9" cy="9" r="2.1" fill="#eab308" />
              </svg>
              <span>ROB RUN</span>
            </button>
          </div>

          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-0.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-inset)] p-1 shadow-[inset_0_1px_2px_rgba(0,0,0,0.5)] md:flex"
          >
            {NAV_ITEMS.map((nav_item) => {
              const is_active = active_module === nav_item.key;
              return (
                <button
                  key={nav_item.key}
                  type="button"
                  onClick={() => handle_select_module(nav_item.key)}
                  className={`emil-press relative cursor-pointer rounded-lg px-3 py-1.5 text-xs font-medium ${
                    is_active
                      ? 'bg-[#1a222d] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]'
                      : 'text-[var(--text-secondary)] hover:bg-white/[0.04] hover:text-white'
                  }`}
                >
                  {nav_item.label}
                  {is_active && (
                    <span
                      aria-hidden="true"
                      className="absolute right-3 bottom-0.5 left-3 h-[2px] rounded-full bg-[var(--accent-vault)]"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 text-xs">
            {live_players_online !== null && (
              <button
                type="button"
                onClick={() => handle_select_module('servers')}
                className="emil-press inline-flex cursor-pointer items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 font-mono-code font-medium text-emerald-300 tabular-nums hover:border-emerald-400/50 hover:bg-emerald-500/15"
              >
                <span className="vault-live-dot h-1.5 w-1.5 rounded-full bg-emerald-400" />
                {live_players_online.toLocaleString()} online
              </button>
            )}
          </div>
        </div>

        {mobile_nav_open && (
          <nav
            aria-label="Mobile navigation"
            className="grid grid-cols-2 gap-1.5 border-t border-[var(--border-subtle)] bg-[#07090c] px-4 py-3 md:hidden"
          >
            {NAV_ITEMS.map((nav_item) => {
              const is_active = active_module === nav_item.key;
              return (
                <button
                  key={nav_item.key}
                  type="button"
                  onClick={() => handle_select_module(nav_item.key)}
                  className={`emil-press flex min-h-[44px] cursor-pointer items-center justify-between rounded-lg border px-3 py-2 text-left text-sm font-medium ${
                    is_active
                      ? 'border-[var(--accent-vault)]/45 bg-[#1a222d] text-white'
                      : 'border-[var(--border-subtle)] bg-[var(--surface-inset)] text-[var(--text-secondary)] hover:text-white'
                  }`}
                >
                  <span>{nav_item.label}</span>
                  {is_active && (
                    <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent-vault)]" />
                  )}
                </button>
              );
            })}
          </nav>
        )}
      </header>

      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-5">
        {active_module === 'home' && (
          <MainMenuHubView
            live_players_online={live_players_online}
            on_select_module={handle_select_module}
            on_search_items={handle_home_item_search}
          />
        )}
        <Suspense fallback={<ModuleLoadingPanel />}>
          {active_module === 'items_db' && (
            <MetaforgeItemDatabaseView
              global_query={global_query}
              on_global_query_change={set_global_query}
            />
          )}
          {active_module === 'keys' && (
            <KeysVaultLootExplorer on_open_map_focus={handle_open_map_focus} />
          )}
          {active_module === 'shipments' && (
            <ShipmentsAndHeistsReferenceView mode="shipments" />
          )}
          {active_module === 'heists' && <ShipmentsAndHeistsReferenceView mode="heists" />}
          {active_module === 'maps' && (
            <InteractiveWorldExplorerMap map_focus_request={map_focus_request} />
          )}
          {active_module === 'servers' && <LiveServerTrackerView />}
        </Suspense>
      </main>

      <footer className="border-t border-[var(--border-subtle)] px-4 py-3 text-center text-xs text-[var(--text-muted)]">
        © 2026 ROB RUN Companion · Unofficial · Data ©{' '}
        <a
          href="https://metaforge.app"
          target="_blank"
          rel="noreferrer"
          className="text-[var(--text-secondary)] underline decoration-white/20 underline-offset-2 hover:text-white"
        >
          MetaForge
        </a>
      </footer>
    </div>
  );
}
