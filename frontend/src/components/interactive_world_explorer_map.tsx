import React, { useEffect, useState } from 'react';
import { Map as MapIcon, ChevronDown } from 'lucide-react';
import type { MetaforgeReferenceBundle } from '../../../backend/src/knowledge_database_types.ts';
import type { MapNavigationFocusRequest } from '../app_shell.tsx';
import { fetch_metaforge_reference_bundle } from '../services/companion_api_client.ts';
import { InteractiveTileMapsExplorer } from './interactive_tile_maps_explorer.tsx';

interface InteractiveWorldExplorerMapProps {
  map_focus_request?: MapNavigationFocusRequest | null;
}

export function InteractiveWorldExplorerMap({
  map_focus_request = null,
}: InteractiveWorldExplorerMapProps): React.ReactElement {
  const [reference_bundle, set_reference_bundle] = useState<MetaforgeReferenceBundle | null>(null);
  const [show_realm_panel, set_show_realm_panel] = useState<boolean>(false);

  useEffect(() => {
    void fetch_metaforge_reference_bundle().then((bundle) => {
      set_reference_bundle(bundle);
    });
  }, []);

  const realm_reference = reference_bundle?.realm ?? null;

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-panel)] p-4">
        <div className="flex items-center gap-2.5">
          <MapIcon className="h-4 w-4 text-[var(--text-secondary)]" />
          <div>
            <h2 className="text-lg font-semibold text-white">Maps</h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Interactive 2D &amp; Satellite maps for Looty Bay, Settlements, Sales Center,
              Lenny&apos;s Motel &amp; Prison.
            </p>
          </div>
        </div>
      </div>

      <InteractiveTileMapsExplorer
        reference_bundle={reference_bundle}
        map_focus_request={map_focus_request}
      />

      {realm_reference && (
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-panel)]">
          <button
            type="button"
            onClick={() => set_show_realm_panel((prev) => !prev)}
            className="emil-press flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3 text-left text-xs font-medium text-white hover:bg-white/[0.02]"
          >
            <span className="tabular-nums">
              District Tiers, Building Bonuses (8) &amp; Conquest Venues (
              {realm_reference.conquest.length})
            </span>
            <ChevronDown
              className={`h-4 w-4 text-[var(--text-muted)] ${show_realm_panel ? 'rotate-180' : ''}`}
              style={{ transition: 'transform 180ms var(--ease-out)' }}
            />
          </button>

          {show_realm_panel && (
            <div className="space-y-4 border-t border-[var(--border-subtle)] p-4 text-xs">
              <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                {realm_reference.tiers.map((tier_info) => (
                  <div
                    key={tier_info.tier}
                    className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-inset)] p-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-white">{tier_info.name}</span>
                      <span className="font-mono-code text-amber-300">Tier {tier_info.symbol}</span>
                    </div>
                    <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                      {tier_info.description}
                    </p>
                    <dl className="mt-2.5 space-y-1 font-mono-code text-[11px] text-[var(--text-secondary)] tabular-nums">
                      <div className="flex justify-between">
                        <dt className="text-[var(--text-muted)]">Plot price</dt>
                        <dd className="text-white">${tier_info.plotPrice.toLocaleString()}</dd>
                      </div>
                      <div className="flex justify-between">
                        <dt className="text-[var(--text-muted)]">Settlement</dt>
                        <dd className="text-white">${tier_info.settlementPrice.toLocaleString()}</dd>
                      </div>
                      <div className="flex justify-between">
                        <dt className="text-[var(--text-muted)]">Laundering</dt>
                        <dd>{Math.round(tier_info.laundering * 100)}%</dd>
                      </div>
                      <div className="flex justify-between">
                        <dt className="text-[var(--text-muted)]">Clan bet min</dt>
                        <dd>${tier_info.clanBetMin.toLocaleString()}</dd>
                      </div>
                    </dl>
                  </div>
                ))}
              </div>

              <div>
                <h4 className="mb-2 font-medium text-white">
                  Infrastructure bonuses (8 types, {realm_reference.buildings.length} placed)
                </h4>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
                  {Object.entries(realm_reference.building_types).map(([type_key, type_info]) => (
                    <div
                      key={type_key}
                      className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-inset)] p-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-medium text-white">{type_info.name}</span>
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${
                            type_info.live
                              ? 'bg-emerald-500/15 text-emerald-400'
                              : 'bg-white/[0.06] text-[var(--text-muted)]'
                          }`}
                        >
                          {type_info.live ? 'Live' : 'WIP'}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-[var(--text-muted)]">{type_info.bonus}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h4 className="mb-2 font-medium text-white tabular-nums">
                  Conquest venues ({realm_reference.conquest.length})
                </h4>
                <div className="overflow-x-auto rounded-lg border border-[var(--border-subtle)]">
                  <table className="w-full min-w-[600px] border-collapse text-left text-[11px]">
                    <thead>
                      <tr className="border-b border-[var(--border-subtle)] bg-[var(--surface-inset)] text-[var(--text-muted)]">
                        <th className="px-3 py-2 font-medium">Venue</th>
                        <th className="px-3 py-2 font-medium">Teams</th>
                        <th className="px-3 py-2 text-right font-medium">Min bet</th>
                        <th className="px-3 py-2 text-right font-medium">Cash reward</th>
                        <th className="px-3 py-2 text-right font-medium">Laundering</th>
                      </tr>
                    </thead>
                    <tbody>
                      {realm_reference.conquest.map((venue) => (
                        <tr
                          key={venue.key}
                          className="border-b border-white/[0.04] last:border-b-0 hover:bg-white/[0.02]"
                        >
                          <td className="px-3 py-1.5 font-medium text-white">{venue.name}</td>
                          <td className="px-3 py-1.5 font-mono-code text-[var(--text-secondary)]">
                            {venue.teams}
                          </td>
                          <td className="px-3 py-1.5 text-right font-mono-code text-amber-300 tabular-nums">
                            ${venue.betMin.toLocaleString()}
                          </td>
                          <td className="px-3 py-1.5 text-right font-mono-code text-emerald-400 tabular-nums">
                            ${venue.cashReward.toLocaleString()}
                          </td>
                          <td className="px-3 py-1.5 text-right font-mono-code text-[var(--text-secondary)] tabular-nums">
                            {venue.laundering > 0 ? `${Math.round(venue.laundering * 100)}%` : '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
