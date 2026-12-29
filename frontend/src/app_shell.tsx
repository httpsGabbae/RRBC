import React, { useEffect, useState } from 'react';
import {
  Package,
  KeyRound,
  GitBranch,
  Compass,
  Search,
  MapPin,
  Database,
  ShieldCheck,
  History,
  Menu,
  X,
} from 'lucide-react';
import { fetch_overview_metrics } from './services/companion_api_client.ts';
import { MetaforgeItemDatabaseView } from './components/metaforge_item_database_view.tsx';
import { KeysVaultLootExplorer } from './components/keys_vault_loot_explorer.tsx';
import { ShipmentsAndHeistsReferenceView } from './components/shipments_and_heists_reference_view.tsx';
import { InteractiveWorldExplorerMap } from './components/interactive_world_explorer_map.tsx';
import { UniversalEntitySearchPanel } from './components/universal_entity_search_panel.tsx';
import { EntityDetailsAndProvenanceDrawer } from './components/entity_details_and_provenance_drawer.tsx';
import { LocationAndSpawnIntelligenceView } from './components/location_and_spawn_intelligence_view.tsx';
import { RelationalDatabaseExplorerTable } from './components/relational_database_explorer_table.tsx';
import { CommunitySubmissionValidatorForm } from './components/community_submission_validator_form.tsx';
import { GameVersionHistoryTimeline } from './components/game_version_history_timeline.tsx';

type ActiveModuleKey =
  | 'items_db'
  | 'keys'
  | 'shipments_heists'
  | 'explorer'
  | 'search'
  | 'spawns'
  | 'database'
  | 'submit'
  | 'versions';

interface OverviewMetrics {
  active_build_id: string;
  total_entities: number;
  total_relationships: number;
  total_tables: number;
  total_conflicts: number;
  runtime: string;
}

const NAV_ITEMS: Array<{
  key: ActiveModuleKey;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { key: 'items_db', label: 'Item database (495)', icon: Package },
  { key: 'keys', label: 'Keys vault (36)', icon: KeyRound },
  { key: 'shipments_heists', label: 'Shipments & heists', icon: GitBranch },
  { key: 'explorer', label: 'World & realm', icon: Compass },
  { key: 'search', label: 'Entities & conflicts', icon: Search },
  { key: 'spawns', label: 'Spawns & barters', icon: MapPin },
  { key: 'database', label: 'Database tables', icon: Database },
  { key: 'submit', label: 'Contribute (no PII)', icon: ShieldCheck },
  { key: 'versions', label: 'Version history', icon: History },
];

export function AppShell(): React.ReactElement {
  const [active_module, set_active_module] = useState<ActiveModuleKey>('items_db');
  const [selected_entity_id, set_selected_entity_id] = useState<string | null>(null);
  const [highlighted_map_entity_id, set_highlighted_map_entity_id] = useState<string | null>(null);
  const [global_query, set_global_query] = useState<string>('');
  const [mobile_nav_open, set_mobile_nav_open] = useState<boolean>(false);
  const [metrics, set_metrics] = useState<OverviewMetrics | null>(null);

  useEffect(() => {
    void fetch_overview_metrics().then((payload) => set_metrics(payload as OverviewMetrics));
  }, []);

  const handle_quick_search_submit = (event: React.FormEvent) => {
    event.preventDefault();
    set_active_module('items_db');
  };

  const handle_locate_on_map = (building_entity_id: string) => {
    set_highlighted_map_entity_id(building_entity_id);
    set_active_module('explorer');
  };

  return (
    <div className="flex min-h-screen flex-col text-[var(--hud-text-primary)]">
      <header className="sticky top-0 z-30 border-b border-[var(--hud-border)] bg-[#141923]/92 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1460px] flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => set_mobile_nav_open((prev) => !prev)}
              aria-label="Toggle navigation"
              className="cursor-pointer rounded border border-[var(--hud-border)] p-1.5 text-slate-200 md:hidden"
            >
              {mobile_nav_open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-white">Looty Bay Dossier</h1>
              <p className="text-[11px] text-[var(--hud-text-secondary)]">
                Unofficial ROB RUN tactical database · Build {metrics?.active_build_id ?? '27754565'}
              </p>
            </div>
          </div>

          <form onSubmit={handle_quick_search_submit} className="relative w-full max-w-sm">
            <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[var(--hud-text-secondary)]" />
            <input
              type="search"
              value={global_query}
              onChange={(event) => {
                set_global_query(event.target.value);
                if (active_module !== 'items_db' && active_module !== 'search' && event.target.value.length > 1) {
                  set_active_module('items_db');
                }
              }}
              placeholder="Search 495 items, keys, weapons, districts..."
              className="w-full rounded-lg border border-[var(--hud-border)] bg-[var(--hud-inset)] py-1.5 pr-3 pl-9 text-sm text-white placeholder:text-slate-500"
            />
          </form>

          <div className="hidden items-center gap-2 text-xs lg:flex">
            <span className="rounded border border-amber-400/40 bg-amber-500/15 px-2.5 py-1 font-mono-code font-medium text-amber-200">
              495 Items
            </span>
            <span className="rounded border border-[var(--hud-border)] bg-[var(--hud-inset)] px-2.5 py-1 font-mono-code text-slate-300">
              {metrics?.total_entities ?? 665} entities · {metrics?.total_tables ?? 22} tables
            </span>
          </div>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-[1460px] flex-1 gap-5 px-4 py-5">
        <nav
          aria-label="Companion modules"
          className={`${
            mobile_nav_open ? 'block' : 'hidden'
          } w-full shrink-0 space-y-1 md:block md:w-56`}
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
                className={`flex w-full cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2 text-left text-sm font-medium transition-colors ${
                  is_active
                    ? 'border-amber-400/50 bg-amber-500/15 text-amber-200'
                    : 'border-transparent text-[var(--hud-text-secondary)] hover:border-[var(--hud-border)] hover:bg-white/5 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {item.label}
              </button>
            );
          })}

          {metrics && (
            <div className="mt-4 rounded-xl border border-[var(--hud-border)] bg-[var(--hud-panel)] p-3.5 text-xs">
              <div className="font-semibold text-white">Snapshot status</div>
              <dl className="mt-2 space-y-1.5 text-[var(--hud-text-secondary)]">
                <div className="flex justify-between">
                  <dt>Catalog items</dt>
                  <dd className="font-mono-code text-amber-300">495</dd>
                </div>
                <div className="flex justify-between">
                  <dt>Vault keys</dt>
                  <dd className="font-mono-code text-amber-300">36</dd>
                </div>
                <div className="flex justify-between">
                  <dt>Entities</dt>
                  <dd className="font-mono-code text-white">{metrics.total_entities}</dd>
                </div>
                <div className="flex justify-between">
                  <dt>Graph edges</dt>
                  <dd className="font-mono-code text-white">{metrics.total_relationships}</dd>
                </div>
                <div className="flex justify-between">
                  <dt>Open conflicts</dt>
                  <dd className="font-mono-code text-rose-400">{metrics.total_conflicts}</dd>
                </div>
                <div className="flex justify-between">
                  <dt>SQL tables</dt>
                  <dd className="font-mono-code text-white">{metrics.total_tables}</dd>
                </div>
              </dl>
            </div>
          )}
        </nav>

        <main className="min-w-0 flex-1">
          {active_module === 'items_db' && (
            <MetaforgeItemDatabaseView
              global_query={global_query}
              on_global_query_change={set_global_query}
              on_inspect_dossier={set_selected_entity_id}
            />
          )}
          {active_module === 'keys' && (
            <KeysVaultLootExplorer
              on_locate_on_map={handle_locate_on_map}
              on_inspect_dossier={set_selected_entity_id}
            />
          )}
          {active_module === 'shipments_heists' && (
            <ShipmentsAndHeistsReferenceView on_inspect_dossier={set_selected_entity_id} />
          )}
          {active_module === 'explorer' && (
            <InteractiveWorldExplorerMap
              highlighted_entity_id={highlighted_map_entity_id}
              on_clear_highlight={() => set_highlighted_map_entity_id(null)}
              on_select_entity={set_selected_entity_id}
            />
          )}
          {active_module === 'search' && (
            <UniversalEntitySearchPanel
              global_query={global_query}
              on_global_query_change={set_global_query}
              on_select_entity={set_selected_entity_id}
            />
          )}
          {active_module === 'spawns' && (
            <LocationAndSpawnIntelligenceView on_select_entity={set_selected_entity_id} />
          )}
          {active_module === 'database' && (
            <RelationalDatabaseExplorerTable on_select_entity={set_selected_entity_id} />
          )}
          {active_module === 'submit' && <CommunitySubmissionValidatorForm />}
          {active_module === 'versions' && <GameVersionHistoryTimeline />}
        </main>
      </div>

      <footer className="border-t border-[var(--hud-border)] bg-[#11161f]/90 px-4 py-3 text-center text-xs text-[var(--hud-text-secondary)]">
        Unofficial non-commercial research tool — not affiliated with Kefir, Valve, or Epic Online Services.
        Reference data copied from{' '}
        <a
          href="https://metaforge.app/rob-run/database/all/page/1"
          target="_blank"
          rel="noreferrer"
          className="font-medium text-sky-400 hover:underline"
        >
          MetaForge ROB RUN Database
        </a>{' '}
        (
        <a
          href="https://metaforge.app"
          target="_blank"
          rel="noreferrer"
          className="font-medium text-sky-400 hover:underline"
        >
          metaforge.app
        </a>
        ) public API, cached locally.
      </footer>

      <EntityDetailsAndProvenanceDrawer
        entity_id={selected_entity_id}
        on_close={() => set_selected_entity_id(null)}
        on_select_entity={set_selected_entity_id}
      />
    </div>
  );
}
