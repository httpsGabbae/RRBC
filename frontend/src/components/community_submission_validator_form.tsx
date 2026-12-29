import React, { useState } from 'react';
import { ShieldCheck, CheckCircle2, AlertCircle, Copy } from 'lucide-react';
import {
  get_bundled_categories,
  validate_submission_via_api,
} from '../services/companion_api_client.ts';
import type {
  CommunitySubmissionValidationResult,
  ConfidenceTier,
  SpawnClassification,
} from '../../../backend/src/knowledge_database_types.ts';

export function CommunitySubmissionValidatorForm(): React.ReactElement {
  const categories = get_bundled_categories();
  const [entity_id, set_entity_id] = useState<string>('BLD-LB-BANK');
  const [canonical_name_if_new, set_canonical_name_if_new] = useState<string>('');
  const [category_code, set_category_code] = useState<string>('CAT-LOOTYBAY');
  const [game_build_id, set_game_build_id] = useState<string>('27754565');
  const [confidence_tier, set_confidence_tier] = useState<ConfidenceTier>('COMMUNITY-REPORTED');
  const [spawn_classification, set_spawn_classification] =
    useState<SpawnClassification>('CONFIRMED_OCCUPIED');
  const [observation_text, set_observation_text] = useState<string>('');
  const [source_reference_url, set_source_reference_url] = useState<string>('');
  const [validation_result, set_validation_result] =
    useState<CommunitySubmissionValidationResult | null>(null);
  const [copied_flag, set_copied_flag] = useState<boolean>(false);

  const handle_submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const result = await validate_submission_via_api({
      entity_id,
      canonical_name_if_new,
      category_code,
      game_build_id,
      confidence_tier,
      spawn_classification,
      observation_text,
      source_reference_url,
    });
    set_validation_result(result);
    set_copied_flag(false);
  };

  const handle_copy_markdown = async () => {
    if (!validation_result?.github_pr_markdown) return;
    await navigator.clipboard.writeText(validation_result.github_pr_markdown);
    set_copied_flag(true);
  };

  return (
    <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <form
        onSubmit={handle_submit}
        className="space-y-3 rounded-xl border border-[var(--hud-border)] bg-[var(--hud-panel)] p-4"
      >
        <div className="flex items-start gap-2">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
          <div>
            <h2 className="text-xl font-semibold text-white">Anonymous observation validator</h2>
            <p className="mt-1 text-xs text-[var(--hud-text-secondary)]">
              Zero-PII workflow (RA 10173 &amp; GDPR safe): no accounts, emails, SteamID64s, or IP logs are stored. Validated records produce a copyable GitHub PR payload.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="text-xs font-medium text-slate-200">
            Entity ID
            <input
              type="text"
              value={entity_id}
              onChange={(event) => set_entity_id(event.target.value)}
              className="mt-1 w-full rounded-lg border border-[var(--hud-border)] bg-[var(--hud-inset)] px-3 py-1.5 font-mono-code text-xs text-white"
            />
          </label>
          <label className="text-xs font-medium text-slate-200">
            Game build ID
            <input
              type="text"
              value={game_build_id}
              onChange={(event) => set_game_build_id(event.target.value)}
              className="mt-1 w-full rounded-lg border border-[var(--hud-border)] bg-[var(--hud-inset)] px-3 py-1.5 font-mono-code text-xs text-white"
            />
          </label>
          <label className="text-xs font-medium text-slate-200">
            Category
            <select
              value={category_code}
              onChange={(event) => set_category_code(event.target.value)}
              className="mt-1 w-full rounded-lg border border-[var(--hud-border)] bg-[var(--hud-inset)] px-2.5 py-1.5 text-xs text-white"
            >
              {categories.map((cat) => (
                <option key={cat.category_code} value={cat.category_code}>
                  {cat.category_name}
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs font-medium text-slate-200">
            Confidence tier
            <select
              value={confidence_tier}
              onChange={(event) => set_confidence_tier(event.target.value as ConfidenceTier)}
              className="mt-1 w-full rounded-lg border border-[var(--hud-border)] bg-[var(--hud-inset)] px-2.5 py-1.5 text-xs text-white"
            >
              <option value="COMMUNITY-REPORTED">COMMUNITY-REPORTED</option>
              <option value="COMMUNITY-VERIFIED">COMMUNITY-VERIFIED</option>
              <option value="OFFICIAL">OFFICIAL</option>
              <option value="GAME-DERIVED">GAME-DERIVED</option>
              <option value="UNVERIFIED">UNVERIFIED</option>
            </select>
          </label>
          <label className="text-xs font-medium text-slate-200 sm:col-span-2">
            Spawn classification
            <select
              value={spawn_classification}
              onChange={(event) => set_spawn_classification(event.target.value as SpawnClassification)}
              className="mt-1 w-full rounded-lg border border-[var(--hud-border)] bg-[var(--hud-inset)] px-2.5 py-1.5 text-xs text-white"
            >
              <option value="CONFIRMED_OCCUPIED">CONFIRMED_OCCUPIED</option>
              <option value="EMPTY_OBSERVED">EMPTY_OBSERVED</option>
              <option value="FIXED_SPAWN">FIXED_SPAWN</option>
              <option value="RANDOM_SPAWN">RANDOM_SPAWN</option>
              <option value="BARTER_ACQUISITION">BARTER_ACQUISITION</option>
              <option value="UNVERIFIED_COMMUNITY_REPORT">UNVERIFIED_COMMUNITY_REPORT</option>
              <option value="NOT_APPLICABLE">NOT_APPLICABLE</option>
            </select>
          </label>
          <label className="text-xs font-medium text-slate-200 sm:col-span-2">
            New entity name (optional)
            <input
              type="text"
              value={canonical_name_if_new}
              onChange={(event) => set_canonical_name_if_new(event.target.value)}
              placeholder="Leave blank if proposing an observation for an existing entity"
              className="mt-1 w-full rounded-lg border border-[var(--hud-border)] bg-[var(--hud-inset)] px-3 py-1.5 text-xs text-white placeholder:text-slate-500"
            />
          </label>
          <label className="text-xs font-medium text-slate-200 sm:col-span-2">
            Canonical source URL (optional, https://)
            <input
              type="url"
              value={source_reference_url}
              onChange={(event) => set_source_reference_url(event.target.value)}
              placeholder="https://store.steampowered.com/news/app/4262460"
              className="mt-1 w-full rounded-lg border border-[var(--hud-border)] bg-[var(--hud-inset)] px-3 py-1.5 text-xs text-white placeholder:text-slate-500"
            />
          </label>
          <label className="text-xs font-medium text-slate-200 sm:col-span-2">
            Observation details (no emails, SteamIDs, or IP addresses)
            <textarea
              rows={4}
              value={observation_text}
              onChange={(event) => set_observation_text(event.target.value)}
              placeholder="Describe what was observed (e.g., room-key-10 haul range, Mini Drills, USB computers, or patch changes)."
              className="mt-1 w-full rounded-lg border border-[var(--hud-border)] bg-[var(--hud-inset)] px-3 py-2 text-xs text-white placeholder:text-slate-500"
            />
          </label>
        </div>

        <button
          type="submit"
          className="cursor-pointer rounded-lg bg-amber-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-amber-400"
        >
          Validate proposal
        </button>
      </form>

      <div className="rounded-xl border border-[var(--hud-border)] bg-[var(--hud-panel)] p-4">
        <h3 className="text-base font-semibold text-white">
          Validation output &amp; GitHub PR payload
        </h3>
        {!validation_result && (
          <p className="mt-2 text-sm text-[var(--hud-text-secondary)]">
            Submit a draft observation on the left to test the schema &amp; privacy validator and generate a ready-to-paste GitHub PR snippet.
          </p>
        )}

        {validation_result && !validation_result.is_valid && (
          <div className="mt-3 rounded-lg border border-rose-400/40 bg-rose-500/15 p-3 text-xs text-rose-100">
            <div className="flex items-center gap-1.5 font-semibold text-rose-200">
              <AlertCircle className="h-4 w-4" />
              Validation rejected
            </div>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              {validation_result.validation_errors.map((err, idx) => (
                <li key={idx}>{err}</li>
              ))}
            </ul>
          </div>
        )}

        {validation_result?.is_valid && validation_result.github_pr_markdown && (
          <div className="mt-3 space-y-3">
            <div className="flex items-center justify-between gap-2 rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-3 py-2 text-xs font-medium text-emerald-200">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4" />
                Passed schema &amp; zero-PII checks
              </span>
              <button
                type="button"
                onClick={handle_copy_markdown}
                className="inline-flex cursor-pointer items-center gap-1 rounded border border-emerald-400/40 bg-black/20 px-2 py-1 text-[11px] text-emerald-100 hover:bg-white/10"
              >
                <Copy className="h-3 w-3" />
                {copied_flag ? 'Copied' : 'Copy Markdown'}
              </button>
            </div>
            <pre className="max-h-96 overflow-auto rounded-lg border border-[var(--hud-border)] bg-[var(--hud-inset)] p-3 font-mono-code text-[11px] leading-relaxed text-slate-200">
              {validation_result.github_pr_markdown}
            </pre>
          </div>
        )}
      </div>
    </section>
  );
}
