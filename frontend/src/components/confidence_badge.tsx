import React from 'react';
import type { ConfidenceTier } from '../../../backend/src/knowledge_database_types.ts';

interface ConfidenceBadgeProps {
  tier: ConfidenceTier | string;
}

const BADGE_STYLE_BY_TIER: Record<string, string> = {
  OFFICIAL: 'bg-teal-500/15 text-teal-300 border-teal-400/40',
  'GAME-DERIVED': 'bg-sky-500/15 text-sky-300 border-sky-400/40',
  'COMMUNITY-VERIFIED': 'bg-emerald-500/15 text-emerald-300 border-emerald-400/40',
  'COMMUNITY-REPORTED': 'bg-amber-500/15 text-amber-300 border-amber-400/40',
  UNVERIFIED: 'bg-slate-500/15 text-slate-300 border-slate-400/35',
};

export function ConfidenceBadge({ tier }: ConfidenceBadgeProps): React.ReactElement {
  const style_class = BADGE_STYLE_BY_TIER[tier] ?? 'bg-slate-500/15 text-slate-300 border-slate-400/35';
  return (
    <span
      className={`inline-flex items-center rounded border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap ${style_class}`}
    >
      {tier}
    </span>
  );
}
