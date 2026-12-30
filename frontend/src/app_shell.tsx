import React, { Suspense, lazy, useEffect, useState } from 'react';
import {
  Package,
  KeyRound,
  GitBranch,
  Map as MapIcon,
  Server,
  Search,
  Menu,
  X,
} from 'lucide-react';
import { fetch_live_player_count } from './services/companion_api_client.ts';
import { MetaforgeItemDatabaseView } from './components/metaforge_item_database_view.tsx';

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

type ActiveModuleKey = 'items_db' | 'keys' | 'shipments_heists' | 'maps' | 'servers';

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
  badge?: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { key: 'items_db', label: 'Database', badge: '495', icon: Package },
  { key: 'keys', label: 'Keys', badge: '36', icon: KeyRound },
  { key: 'shipments_heists', label: 'Shipments & Heists', icon: GitBranch },
  { key: 'maps', label: 'Maps', badge: '5', icon: MapIcon },
  { key: 'servers', label: 'Servers', icon: Server },
];

function ModuleLoadingPanel(): React.ReactElement {
  return (
    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-panel)] px-5 py-10 text-center text-xs text-[var(--text-muted)]">
      Loading module...
    </div>
  );
}

export function AppShell(): React.ReactElement {
  const [active_module, set_active_module] = useState<ActiveModuleKey>('items_db');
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

  const handle_quick_search_submit = (event: React.FormEvent) => {
    event.preventDefault();
    set_active_module('items_db');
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
    <div className="flex min-h-screen flex-col bg-[var(--surface-canvas)] text-[var(--text-primary)]">
      <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[#09090b]/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-2.5">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => set_mobile_nav_open((prev) => !prev)}
              aria-label="Toggle navigation"
              className="emil-press cursor-pointer rounded-md border border-[var(--border-subtle)] p-1.5 text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-white md:hidden"
            >
              {mobile_nav_open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
            <h1 className="text-base font-semibold tracking-tight text-white">ROB RUN</h1>
          </div>

          <form onSubmit={handle_quick_search_submit} className="relative w-full max-w-md">
            <Search className="pointer-events-none absolute top-2 left-3 h-4 w-4 text-[var(--text-muted)]" />
            <input
              type="search"
              value={global_query}
              onChange={(event) => {
                set_global_query(event.target.value);
                if (active_module !== 'items_db' && event.target.value.length > 1) {
                  set_active_module('items_db');
                }
              }}
              placeholder="Search items, weapons, keys..."
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-inset)] py-1.5 pr-3 pl-9 text-sm text-white placeholder:text-[var(--text-muted)] focus:border-[var(--border-strong)]"
            />
          </form>

          <div className="flex items-center gap-2 text-xs">
            {live_players_online !== null && (
              <button
                type="button"
                onClick={() => set_active_module('servers')}
                className="emil-press inline-flex cursor-pointer items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 font-medium text-emerald-300 tabular-nums hover:border-emerald-400/50 hover:bg-emerald-500/15"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                {live_players_online.toLocaleString()} online
              </button>
            )}
          </div>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-[1440px] flex-1 gap-6 px-4 py-5">
        <nav
          aria-label="Game modules"
          className={`${
            mobile_nav_open ? 'block' : 'hidden'
          } w-full shrink-0 space-y-0.5 md:block md:w-52`}
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const is_active = active_module === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  set_active_module(item.key);
                  set_mobile_nav_open(false);
                }}
                className={`emil-press flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium ${
                  is_active
                    ? 'bg-white/[0.08] text-white'
                    : 'text-[var(--text-secondary)] hover:bg-white/[0.04] hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  <Icon
                    className={`h-4 w-4 shrink-0 ${is_active ? 'text-white' : 'text-[var(--text-muted)]'}`}
                  />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.badge && (
                  <span className="font-mono-code text-[11px] text-[var(--text-muted)] tabular-nums">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <main className="min-w-0 flex-1">
          {active_module === 'items_db' && (
            <MetaforgeItemDatabaseView
              global_query={global_query}
              on_global_query_change={set_global_query}
            />
          )}
          <Suspense fallback={<ModuleLoadingPanel />}>
            {active_module === 'keys' && (
              <KeysVaultLootExplorer on_open_map_focus={handle_open_map_focus} />
            )}
            {active_module === 'shipments_heists' && <ShipmentsAndHeistsReferenceView />}
            {active_module === 'maps' && (
              <InteractiveWorldExplorerMap map_focus_request={map_focus_request} />
            )}
            {active_module === 'servers' && <LiveServerTrackerView />}
          </Suspense>
        </main>
      </div>

      <footer className="border-t border-[var(--border-subtle)] px-4 py-3 text-center text-xs text-[var(--text-muted)]">
        © 2026 ROB RUN Companion · Unofficial fan tool, not affiliated with Kefir · Game data ©{' '}
        <a
          href="https://metaforge.app"
          target="_blank"
          rel="noreferrer"
          className="text-[var(--text-secondary)] underline decoration-white/20 underline-offset-2 hover:text-white"
        >
          MetaForge
        </a>
        .
      </footer>
    </div>
  );
}
