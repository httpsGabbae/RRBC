import React, { useEffect, useState } from 'react';
import { KeyRound, MapPin, ShieldAlert } from 'lucide-react';
import { fetch_location_intelligence } from '../services/companion_api_client.ts';
import { ConfidenceBadge } from './confidence_badge.tsx';

interface LocationSpawnProps {
  on_select_entity: (entity_id: string) => void;
}

interface IntelligencePayload {
  spawn_points: Array<{
    spawn_point_id: string;
    entity_id: string;
    entity_name: string;
    location_id: string;
    location_name: string;
    spawn_classification: string;
    drop_probability: number | null;
    notes: string;
    confidence_tier: string;
  }>;
  key_lock_matrix: Array<{
    key_id: string;
    key_name: string;
    key_class: string;
    color_or_tag: string | null;
    acquisition_method: string;
    target_building_id: string | null;
    target_building_name: string | null;
    direct_sell_value_usd: number | null;
    triggers_citywide_alert: number;
    confidence_tier: string;
  }>;
  desert_districts: Array<{
    location_id: string;
    district_name: string;
    tier_level: number | null;
    settlement_count_note: string | null;
    confidence_tier: string;
  }>;
}

const SPAWN_FILTERS = [
  'ALL',
  'FIXED_SPAWN',
  'RANDOM_SPAWN',
  'BARTER_ACQUISITION',
  'CONFIRMED_OCCUPIED',
  'EMPTY_OBSERVED',
  'UNVERIFIED_COMMUNITY_REPORT',
];

export function LocationAndSpawnIntelligenceView({
  on_select_entity,
}: LocationSpawnProps): React.ReactElement {
  const [spawn_filter, set_spawn_filter] = useState<string>('ALL');
  const [data, set_data] = useState<IntelligencePayload | null>(null);

  useEffect(() => {
    void fetch_location_intelligence('ALL', spawn_filter).then((payload) =>
      set_data(payload as IntelligencePayload)
    );
  }, [spawn_filter]);

  if (!data) {
    return (
      <div className="rounded-xl border border-[var(--hud-border)] bg-[var(--hud-panel)] p-8 text-sm text-[var(--hud-text-secondary)]">
        Loading location and spawn intelligence...
      </div>
    );
  }

  return (
    <section className="flex flex-col gap-5">
      <div className="rounded-xl border border-[var(--hud-border)] bg-[var(--hud-panel)] p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold text-white">Spawn &amp; barter intelligence</h2>
            <p className="mt-1 text-sm text-[var(--hud-text-secondary)]">
              Strictly separates fixed spawns, random drops, barters, confirmed sightings, empty checks, and unverified reports. Unverified drop rates remain null/unknown.
            </p>
          </div>
          <select
            value={spawn_filter}
            onChange={(event) => set_spawn_filter(event.target.value)}
            aria-label="Filter by spawn classification"
            className="rounded-lg border border-[var(--hud-border)] bg-[var(--hud-inset)] px-3 py-2 text-sm text-white"
          >
            {SPAWN_FILTERS.map((label) => (
              <option key={label} value={label}>
                {label === 'ALL' ? 'All spawn classes' : label}
              </option>
            ))}
          </select>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[680px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--hud-border)] bg-[var(--hud-inset)] text-slate-400">
                <th className="px-3 py-2">Target entity</th>
                <th className="px-3 py-2">Location</th>
                <th className="px-3 py-2">Classification</th>
                <th className="px-3 py-2">Drop prob.</th>
                <th className="px-3 py-2">Confidence</th>
                <th className="px-3 py-2">Notes</th>
              </tr>
            </thead>
            <tbody>
              {data.spawn_points.map((row) => (
                <tr key={row.spawn_point_id} className="border-b border-[var(--hud-border)] last:border-b-0">
                  <td className="px-3 py-2">
                    <button
                      type="button"
                      onClick={() => on_select_entity(row.entity_id)}
                      className="cursor-pointer font-medium text-sky-400 hover:underline"
                    >
                      {row.entity_name}
                    </button>
                  </td>
                  <td className="px-3 py-2">
                    <button
                      type="button"
                      onClick={() => on_select_entity(row.location_id)}
                      className="cursor-pointer text-slate-200 hover:underline"
                    >
                      {row.location_name}
                    </button>
                  </td>
                  <td className="px-3 py-2 font-mono-code text-[11px] text-slate-300">
                    {row.spawn_classification}
                  </td>
                  <td className="px-3 py-2 font-mono-code text-slate-400">
                    {row.drop_probability === null ? 'unknown' : `${row.drop_probability}%`}
                  </td>
                  <td className="px-3 py-2">
                    <ConfidenceBadge tier={row.confidence_tier} />
                  </td>
                  <td className="px-3 py-2 text-slate-300">{row.notes}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="rounded-xl border border-[var(--hud-border)] bg-[var(--hud-panel)] p-4">
        <div className="mb-3 flex items-center gap-2">
          <KeyRound className="h-4 w-4 text-amber-400" />
          <h3 className="text-base font-semibold text-white">
            Relational keys table ({data.key_lock_matrix.length} records)
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--hud-border)] bg-[var(--hud-inset)] text-slate-400">
                <th className="px-3 py-2">Key / Card</th>
                <th className="px-3 py-2">Class &amp; tag</th>
                <th className="px-3 py-2">Acquisition</th>
                <th className="px-3 py-2">Unlocks</th>
                <th className="px-3 py-2">Alert / value</th>
              </tr>
            </thead>
            <tbody>
              {data.key_lock_matrix.map((row) => (
                <tr key={row.key_id} className="border-b border-[var(--hud-border)] last:border-b-0">
                  <td className="px-3 py-2">
                    <button
                      type="button"
                      onClick={() => on_select_entity(row.key_id)}
                      className="cursor-pointer font-medium text-sky-400 hover:underline"
                    >
                      {row.key_name}
                    </button>
                  </td>
                  <td className="px-3 py-2 text-slate-300">
                    {row.key_class} {row.color_or_tag ? `· ${row.color_or_tag}` : ''}
                  </td>
                  <td className="px-3 py-2 text-slate-200">{row.acquisition_method}</td>
                  <td className="px-3 py-2">
                    {row.target_building_id && row.target_building_name ? (
                      <button
                        type="button"
                        onClick={() => on_select_entity(row.target_building_id!)}
                        className="cursor-pointer text-emerald-400 hover:underline"
                      >
                        {row.target_building_name}
                      </button>
                    ) : (
                      <span className="italic text-slate-500">See dossier</span>
                    )}
                  </td>
                  <td className="px-3 py-2">
                    {row.triggers_citywide_alert === 1 && (
                      <span className="mr-1.5 inline-flex items-center gap-1 rounded border border-rose-400/40 bg-rose-500/15 px-1.5 py-0.5 text-[10px] font-medium text-rose-300">
                        <ShieldAlert className="h-3 w-3" /> Citywide alert
                      </span>
                    )}
                    {row.direct_sell_value_usd && (
                      <span className="font-mono-code text-emerald-300">
                        Sell: ${row.direct_sell_value_usd.toLocaleString()}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="rounded-xl border border-[var(--hud-border)] bg-[var(--hud-panel)] p-4">
        <div className="mb-3 flex items-center gap-2">
          <MapPin className="h-4 w-4 text-emerald-400" />
          <h3 className="text-base font-semibold text-white">
            Global desert districts (10 districts · ~510 reported settlements)
          </h3>
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {data.desert_districts.map((district) => (
            <button
              key={district.location_id}
              type="button"
              onClick={() => on_select_entity(district.location_id)}
              className="cursor-pointer rounded-lg border border-[var(--hud-border)] bg-[var(--hud-inset)] p-3 text-left hover:border-sky-400/60"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-medium text-white">{district.district_name}</span>
                <span className="rounded border border-amber-400/40 bg-amber-500/15 px-1.5 py-0.5 font-mono-code text-[10px] text-amber-200">
                  Tier {district.tier_level}
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-400">
                {district.settlement_count_note ?? 'Pricing unknown'}
              </p>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
