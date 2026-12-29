import React, { useEffect, useState } from 'react';
import { History } from 'lucide-react';
import type { GameVersionRecord } from '../../../backend/src/knowledge_database_types.ts';
import { fetch_version_timeline } from '../services/companion_api_client.ts';
import { ConfidenceBadge } from './confidence_badge.tsx';

export function GameVersionHistoryTimeline(): React.ReactElement {
  const [versions, set_versions] = useState<GameVersionRecord[]>([]);
  const [active_build_id, set_active_build_id] = useState<string>('27754565');

  useEffect(() => {
    void fetch_version_timeline().then(
      (payload: { active_build_id: string; versions: GameVersionRecord[] }) => {
        set_versions(payload.versions);
        set_active_build_id(payload.active_build_id);
      }
    );
  }, []);

  return (
    <section className="space-y-4">
      <div className="rounded-xl border border-[var(--hud-border)] bg-[var(--hud-panel)] p-4">
        <div className="flex items-center gap-2">
          <History className="h-5 w-5 text-sky-400" />
          <h2 className="text-xl font-semibold text-white">Version &amp; build history</h2>
        </div>
        <p className="mt-1 text-sm text-[var(--hud-text-secondary)]">
          Every record in this dossier anchors to a specific Steam build or patch date. Active baseline:{' '}
          <span className="font-mono-code font-semibold text-white">{active_build_id}</span>. Outdated build{' '}
          <span className="font-mono-code text-amber-300">26509119</span> is retained for historical comparison.
        </p>
      </div>

      <ol className="relative space-y-3 border-l-2 border-slate-600/70 pl-5">
        {versions.map((ver) => {
          const is_active = ver.status === 'ACTIVE_BASELINE';
          const is_outdated = ver.status === 'OUTDATED';
          return (
            <li
              key={ver.version_id}
              className={`rounded-xl border bg-[var(--hud-panel)] p-4 ${
                is_active
                  ? 'border-sky-400/60'
                  : is_outdated
                    ? 'border-amber-400/45 bg-amber-500/[0.06]'
                    : 'border-[var(--hud-border)]'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono-code text-xs text-slate-400">{ver.release_date}</span>
                  <h3 className="text-base font-semibold text-white">{ver.version_label}</h3>
                  {ver.steam_build_id && (
                    <span className="rounded border border-[var(--hud-border)] bg-[var(--hud-inset)] px-2 py-0.5 font-mono-code text-[11px] text-slate-200">
                      Build {ver.steam_build_id}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <ConfidenceBadge tier={ver.confidence_tier} />
                  <span
                    className={`rounded px-2 py-0.5 text-[11px] font-medium ${
                      is_active
                        ? 'bg-sky-500/20 text-sky-200'
                        : is_outdated
                          ? 'bg-amber-500/25 text-amber-200'
                          : 'bg-white/10 text-slate-300'
                    }`}
                  >
                    {ver.status.replaceAll('_', ' ')}
                  </span>
                </div>
              </div>
              <p className="mt-2 text-sm text-slate-300">{ver.changelog_summary}</p>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
