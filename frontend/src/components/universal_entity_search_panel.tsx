import React, { useEffect, useState } from 'react';
import { Search, AlertTriangle } from 'lucide-react';
import type { EntityRecord } from '../../../backend/src/knowledge_database_types.ts';
import {
  fetch_filtered_entities,
  get_bundled_categories,
} from '../services/companion_api_client.ts';
import { ConfidenceBadge } from './confidence_badge.tsx';

interface UniversalEntitySearchPanelProps {
  global_query: string;
  on_global_query_change: (next_query: string) => void;
  on_select_entity: (entity_id: string) => void;
}

const CONFIDENCE_OPTIONS = [
  'ALL',
  'OFFICIAL',
  'GAME-DERIVED',
  'COMMUNITY-VERIFIED',
  'COMMUNITY-REPORTED',
  'UNVERIFIED',
];

export function UniversalEntitySearchPanel({
  global_query,
  on_global_query_change,
  on_select_entity,
}: UniversalEntitySearchPanelProps): React.ReactElement {
  const categories = get_bundled_categories();
  const [category_code, set_category_code] = useState<string>('ALL');
  const [confidence_tier, set_confidence_tier] = useState<string>('ALL');
  const [only_conflicts, set_only_conflicts] = useState<boolean>(false);
  const [entities, set_entities] = useState<EntityRecord[]>([]);

  useEffect(() => {
    void fetch_filtered_entities({
      query_text: global_query,
      category_code,
      confidence_tier,
      only_conflicts,
    }).then((result) => set_entities(result.entities));
  }, [global_query, category_code, confidence_tier, only_conflicts]);

  return (
    <section className="flex flex-col gap-4">
      <div className="rounded-xl border border-[var(--hud-border)] bg-[var(--hud-panel)] p-4">
        <div>
          <h2 className="text-xl font-semibold text-white">Relational entities &amp; conflicts</h2>
          <p className="mt-1 text-sm text-[var(--hud-text-secondary)]">
            Search all normalized provenance entities across official patch notes, Phase 2 metadata,
            and ingested MetaForge records. Conflicting claims are preserved side-by-side.
          </p>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-4">
          <label className="relative md:col-span-2">
            <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[var(--hud-text-secondary)]" />
            <input
              type="search"
              value={global_query}
              onChange={(event) => on_global_query_change(event.target.value)}
              placeholder="Search entity ID, canonical name, alias, summary..."
              className="w-full rounded-lg border border-[var(--hud-border)] bg-[var(--hud-inset)] py-2 pr-3 pl-9 text-sm text-white placeholder:text-slate-500"
            />
          </label>

          <select
            value={category_code}
            onChange={(event) => set_category_code(event.target.value)}
            aria-label="Filter by category"
            className="rounded-lg border border-[var(--hud-border)] bg-[var(--hud-inset)] px-3 py-2 text-sm text-white"
          >
            <option value="ALL">All 12 categories</option>
            {categories.map((cat) => (
              <option key={cat.category_code} value={cat.category_code}>
                {cat.category_name}
              </option>
            ))}
          </select>
          <select
            value={confidence_tier}
            onChange={(event) => set_confidence_tier(event.target.value)}
            aria-label="Filter by confidence tier"
            className="rounded-lg border border-[var(--hud-border)] bg-[var(--hud-inset)] px-3 py-2 text-sm text-white"
          >
            {CONFIDENCE_OPTIONS.map((tier) => (
              <option key={tier} value={tier}>
                {tier === 'ALL' ? 'All confidence tiers' : tier}
              </option>
            ))}
          </select>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--hud-text-secondary)]">
          <label className="inline-flex cursor-pointer items-center gap-2 font-medium text-slate-200">
            <input
              type="checkbox"
              checked={only_conflicts}
              onChange={(event) => set_only_conflicts(event.target.checked)}
              className="accent-rose-500"
            />
            Show only records with preserved conflicts
          </label>
          <span className="font-mono-code">Showing {entities.length} records</span>
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-[var(--hud-border)] bg-[var(--hud-panel)]">
        <table className="w-full min-w-[720px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-[var(--hud-border)] bg-[var(--hud-inset)] text-xs font-semibold text-slate-400">
              <th className="px-4 py-2.5">Entity ID</th>
              <th className="px-4 py-2.5">Name &amp; aliases</th>
              <th className="px-4 py-2.5">Category</th>
              <th className="px-4 py-2.5">Confidence</th>
              <th className="px-4 py-2.5">Summary</th>
            </tr>
          </thead>
          <tbody>
            {entities.slice(0, 200).map((entity) => (
              <tr
                key={entity.entity_id}
                onClick={() => on_select_entity(entity.entity_id)}
                className="cursor-pointer border-b border-[var(--hud-border)] last:border-b-0 hover:bg-white/[0.04]"
              >
                <td className="px-4 py-2.5 font-mono-code text-xs text-sky-400">
                  {entity.entity_id}
                </td>
                <td className="px-4 py-2.5 font-medium text-white">
                  <div className="flex items-center gap-1.5">
                    <span>{entity.canonical_name}</span>
                    {entity.has_conflict === 1 && (
                      <span className="inline-flex items-center gap-0.5 rounded border border-rose-400/40 bg-rose-500/15 px-1.5 py-0.5 text-[10px] font-medium text-rose-300">
                        <AlertTriangle className="h-3 w-3" />
                        Conflict
                      </span>
                    )}
                  </div>
                  {entity.aliases && (
                    <div className="text-xs font-normal text-slate-400">
                      aka: {entity.aliases}
                    </div>
                  )}
                </td>
                <td className="px-4 py-2.5 text-xs text-slate-400">{entity.category_code}</td>
                <td className="px-4 py-2.5">
                  <ConfidenceBadge tier={entity.confidence_tier} />
                </td>
                <td className="max-w-md px-4 py-2.5 text-xs text-slate-300">
                  {entity.verified_summary}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {entities.length > 200 && (
          <div className="border-t border-[var(--hud-border)] px-4 py-2 text-[11px] text-slate-400">
            Showing first 200 of {entities.length} matching entities. Narrow your search or filter to see more.
          </div>
        )}
      </div>
    </section>
  );
}
