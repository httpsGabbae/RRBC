import React, { useEffect, useState } from 'react';
import { X, AlertTriangle, GitBranch, ExternalLink, HelpCircle } from 'lucide-react';
import { fetch_entity_dossier } from '../services/companion_api_client.ts';
import { ConfidenceBadge } from './confidence_badge.tsx';

interface EntityDetailsDrawerProps {
  entity_id: string | null;
  on_close: () => void;
  on_select_entity: (entity_id: string) => void;
}

interface DossierResponse {
  entity: {
    entity_id: string;
    canonical_name: string;
    aliases: string | null;
    category_code: string;
    type_code: string;
    confidence_tier: string;
    game_version_id: string;
    verification_date: string;
    spawn_classification: string;
    verified_summary: string;
    unknown_fields: string | null;
    has_conflict: number;
  };
  category: { category_name: string } | null;
  detail_item: Record<string, string | number | null> | null;
  detail_vehicle: Record<string, string | number | null> | null;
  detail_key: Record<string, string | number | null> | null;
  detail_building: Record<string, string | number | null> | null;
  detail_location: Record<string, string | number | null> | null;
  detail_npc: Record<string, string | number | null> | null;
  detail_mechanic: Record<string, string | number | null> | null;
  detail_mission: Record<string, string | number | null> | null;
  detail_cargo: Record<string, string | number | null> | null;
  outgoing_relationships: Array<{
    relationship_id: string;
    edge_type: string;
    target_entity_id: string;
    target_entity_name: string;
    confidence_tier: string;
  }>;
  incoming_relationships: Array<{
    relationship_id: string;
    edge_type: string;
    source_entity_id: string;
    source_entity_name: string;
    confidence_tier: string;
  }>;
  observations: Array<{
    observation_id: string;
    source_id: string;
    game_version_id: string;
    confidence_tier: string;
    observation_text: string;
    is_conflicting_claim: number;
  }>;
  sources: Array<{
    source_id: string;
    title: string;
    canonical_url: string | null;
    licensing_status: string;
  }>;
}

function render_kv_block(title: string, record: Record<string, string | number | null> | null) {
  if (!record) return null;
  const entries = Object.entries(record).filter(([key]) => !key.endsWith('_id') || key === 'unlocks_lock_id');
  return (
    <div className="rounded-lg border border-[var(--hud-border)] bg-[var(--hud-inset)] p-3">
      <h4 className="mb-2 text-xs font-semibold text-white">{title}</h4>
      <dl className="grid grid-cols-1 gap-1.5 text-xs">
        {entries.map(([key, value]) => (
          <div
            key={key}
            className="flex justify-between gap-3 border-b border-white/5 pb-1 last:border-b-0"
          >
            <dt className="text-slate-400">{key.replaceAll('_', ' ')}</dt>
            <dd className="text-right font-mono-code text-slate-100">
              {value === null || value === '' ? (
                <span className="italic text-slate-500">unknown</span>
              ) : (
                String(value)
              )}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export function EntityDetailsAndProvenanceDrawer({
  entity_id,
  on_close,
  on_select_entity,
}: EntityDetailsDrawerProps): React.ReactElement | null {
  const [dossier, set_dossier] = useState<DossierResponse | null>(null);

  useEffect(() => {
    if (!entity_id) {
      set_dossier(null);
      return;
    }
    void fetch_entity_dossier(entity_id).then((payload) => set_dossier(payload as DossierResponse | null));
  }, [entity_id]);

  if (!entity_id) return null;

  return (
    <aside
      aria-label="Entity dossier and provenance drawer"
      className="fixed inset-y-0 right-0 z-40 flex w-full max-w-md flex-col border-l border-[var(--hud-border-strong)] bg-[#141923] text-slate-100 shadow-2xl"
    >
      <div className="flex items-start justify-between gap-3 border-b border-[var(--hud-border)] p-4">
        <div className="min-w-0">
          <div className="font-mono-code text-xs text-sky-400">
            {dossier?.entity.entity_id ?? entity_id}
          </div>
          <h3 className="mt-0.5 text-lg font-semibold leading-snug text-white">
            {dossier?.entity.canonical_name ?? 'Loading record...'}
          </h3>
          {dossier && (
            <div className="mt-1.5 flex flex-wrap items-center gap-2">
              <ConfidenceBadge tier={dossier.entity.confidence_tier} />
              <span className="rounded border border-[var(--hud-border)] bg-[var(--hud-inset)] px-2 py-0.5 font-mono-code text-[11px] text-slate-300">
                {dossier.entity.game_version_id}
              </span>
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={on_close}
          aria-label="Close entity drawer"
          className="cursor-pointer rounded-md border border-[var(--hud-border)] p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto p-4">
        {dossier && (
          <>
            <p className="text-sm leading-relaxed text-slate-200">{dossier.entity.verified_summary}</p>
            {dossier.entity.aliases && (
              <div className="text-xs text-slate-400">
                <strong className="text-slate-200">Known aliases:</strong> {dossier.entity.aliases}
              </div>
            )}

            {dossier.entity.has_conflict === 1 && (
              <div className="rounded-lg border border-rose-400/40 bg-rose-500/15 p-3 text-xs text-rose-100">
                <div className="flex items-center gap-1.5 font-semibold text-rose-200">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  Conflicting claims preserved side-by-side
                </div>
                <p className="mt-1 text-rose-200/90">
                  See observations below for competing source claims rather than overwritten values.
                </p>
              </div>
            )}

            {render_kv_block('Location attributes', dossier.detail_location)}
            {render_kv_block('Building details', dossier.detail_building)}
            {render_kv_block('Key details', dossier.detail_key)}
            {render_kv_block('Item & weapon stats', dossier.detail_item)}
            {render_kv_block('Vehicle specs', dossier.detail_vehicle)}
            {render_kv_block('Cargo record', dossier.detail_cargo)}
            {render_kv_block('NPC record', dossier.detail_npc)}
            {render_kv_block('Progression record', dossier.detail_mission)}
            {render_kv_block('Mechanic rule history', dossier.detail_mechanic)}

            {dossier.entity.unknown_fields && (
              <div className="rounded-lg border border-amber-400/35 bg-amber-500/10 p-3 text-xs text-amber-100">
                <div className="flex items-center gap-1.5 font-semibold text-amber-200">
                  <HelpCircle className="h-3.5 w-3.5" />
                  Explicitly unknown / unverified fields
                </div>
                <div className="mt-1 font-mono-code text-[11px] text-amber-200/90">
                  {dossier.entity.unknown_fields.split(';').join(', ')}
                </div>
              </div>
            )}

            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
                <GitBranch className="h-3.5 w-3.5 text-sky-400" />
                Relational edges ({dossier.outgoing_relationships.length + dossier.incoming_relationships.length})
              </div>
              <div className="space-y-1.5">
                {dossier.outgoing_relationships.map((edge) => (
                  <button
                    key={edge.relationship_id}
                    type="button"
                    onClick={() => on_select_entity(edge.target_entity_id)}
                    className="flex w-full cursor-pointer items-center justify-between gap-2 rounded border border-[var(--hud-border)] bg-[var(--hud-inset)] px-2.5 py-1.5 text-left text-xs hover:border-sky-400/60"
                  >
                    <span className="truncate">
                      <span className="font-mono-code text-[10px] font-semibold text-sky-400">
                        {edge.edge_type}
                      </span>{' '}
                      <span className="text-slate-100">{edge.target_entity_name}</span>
                    </span>
                    <ConfidenceBadge tier={edge.confidence_tier} />
                  </button>
                ))}
                {dossier.incoming_relationships.map((edge) => (
                  <button
                    key={edge.relationship_id}
                    type="button"
                    onClick={() => on_select_entity(edge.source_entity_id)}
                    className="flex w-full cursor-pointer items-center justify-between gap-2 rounded border border-[var(--hud-border)] bg-white/[0.03] px-2.5 py-1.5 text-left text-xs hover:border-sky-400/60"
                  >
                    <span className="truncate">
                      <span className="text-slate-100">{edge.source_entity_name}</span>{' '}
                      <span className="font-mono-code text-[10px] font-semibold text-emerald-400">
                        {edge.edge_type}
                      </span>{' '}
                      this
                    </span>
                    <ConfidenceBadge tier={edge.confidence_tier} />
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <h4 className="text-xs font-semibold text-white">
                Observations &amp; conflict log ({dossier.observations.length})
              </h4>
              <div className="space-y-2">
                {dossier.observations.map((obs) => (
                  <div
                    key={obs.observation_id}
                    className={`rounded-lg border p-2.5 text-xs ${
                      obs.is_conflicting_claim === 1
                        ? 'border-rose-400/35 bg-rose-500/10'
                        : 'border-[var(--hud-border)] bg-[var(--hud-inset)]'
                    }`}
                  >
                    <div className="mb-1 flex items-center justify-between gap-2">
                      <span className="font-mono-code text-[10px] text-slate-400">
                        {obs.source_id} · {obs.game_version_id}
                      </span>
                      <ConfidenceBadge tier={obs.confidence_tier} />
                    </div>
                    <p className="text-slate-200">{obs.observation_text}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <h4 className="text-xs font-semibold text-white">Cited sources &amp; licensing</h4>
              <ul className="space-y-1.5 text-xs">
                {dossier.sources.map((source) => (
                  <li key={source.source_id} className="rounded border border-[var(--hud-border)] bg-[var(--hud-inset)] p-2">
                    <div className="flex items-center justify-between gap-2 font-medium text-white">
                      <span>
                        <span className="font-mono-code text-[10px] text-sky-400">
                          {source.source_id}
                        </span>{' '}
                        {source.title}
                      </span>
                      {source.canonical_url && (
                        <a
                          href={source.canonical_url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-sky-400 hover:underline"
                          aria-label={`Open ${source.title}`}
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      )}
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-400">
                      License/ToS: {source.licensing_status}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </>
        )}
      </div>
    </aside>
  );
}
