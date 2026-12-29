import React, { useEffect, useState } from 'react';
import {
  X,
  ExternalLink,
  GitBranch,
  Shield,
  Crosshair,
  Database,
  ArrowRight,
  Landmark,
} from 'lucide-react';
import type {
  MetaforgeArmorRecord,
  MetaforgeCatalogItem,
  MetaforgeShipmentNode,
  MetaforgeWeaponRecord,
} from '../../../backend/src/knowledge_database_types.ts';
import { calculate_weapon_knockdown_table } from '../../../backend/src/knowledge_database_service.ts';
import { fetch_metaforge_item_detail } from '../services/companion_api_client.ts';
import {
  MetaforgeItemImage,
  METAFORGE_RARITY_STYLE,
} from './metaforge_item_image.tsx';

interface MetaforgeItemDetailDrawerProps {
  item_slug: string | null;
  on_close: () => void;
  on_select_item_slug: (slug: string) => void;
  on_inspect_dossier: (entity_id: string) => void;
}

interface ItemDetailPayload {
  item: MetaforgeCatalogItem;
  weapon: MetaforgeWeaponRecord | null;
  armor_list: MetaforgeArmorRecord[];
  family_variants: MetaforgeWeaponRecord[];
  same_type_weapons: Array<{
    slug: string;
    name: string;
    tier: number;
    rarity: number;
    damage: number;
    dps: number;
    ttk_seconds: number;
  }>;
  shipment_node: MetaforgeShipmentNode | null;
  prerequisite_chain: MetaforgeShipmentNode[];
  total_unlock_cost_usd: number;
  max_required_years: number;
  downstream_unlocks: MetaforgeShipmentNode[];
  related_heists: Array<{
    slug: string;
    name: string;
    type: string;
    relation: string;
  }>;
  linked_entity_id: string | null;
  source_reference_url: string;
}

export function MetaforgeItemDetailDrawer({
  item_slug,
  on_close,
  on_select_item_slug,
  on_inspect_dossier,
}: MetaforgeItemDetailDrawerProps): React.ReactElement | null {
  const [detail, set_detail] = useState<ItemDetailPayload | null>(null);
  const [selected_distance_meters, set_selected_distance_meters] = useState<number>(10);

  useEffect(() => {
    if (!item_slug) {
      set_detail(null);
      return;
    }
    void fetch_metaforge_item_detail(item_slug).then((payload) => {
      const typed_payload = payload as ItemDetailPayload | null;
      set_detail(typed_payload);
      if (typed_payload?.weapon) {
        set_selected_distance_meters(Math.min(25, typed_payload.weapon.fullRange));
      }
    });
  }, [item_slug]);

  if (!item_slug) return null;

  const rarity_style = detail
    ? METAFORGE_RARITY_STYLE[detail.item.rarity_label]
    : METAFORGE_RARITY_STYLE.Unrated;

  const distance_options: number[] = [];
  if (detail?.weapon) {
    const close_range = Math.min(10, detail.weapon.fullRange);
    const full_range = detail.weapon.fullRange;
    const total_span = detail.weapon.intervals.reduce(
      (running_sum, interval_pair) => running_sum + interval_pair[0],
      0
    );
    const far_range = full_range + Math.round(total_span * 0.65);
    distance_options.push(close_range);
    if (!distance_options.includes(full_range)) distance_options.push(full_range);
    if (far_range > full_range && !distance_options.includes(far_range)) {
      distance_options.push(far_range);
    }
  }

  const knockdown_result =
    detail?.weapon
      ? calculate_weapon_knockdown_table(
          detail.weapon,
          detail.armor_list,
          selected_distance_meters
        )
      : null;

  return (
    <aside
      aria-label="Item reference detail drawer"
      className="fixed inset-y-0 right-0 z-40 flex w-full max-w-xl flex-col border-l border-[var(--hud-border-strong)] bg-[#141923] text-slate-100 shadow-2xl"
    >
      <div className="flex items-start justify-between gap-3 border-b border-[var(--hud-border)] p-4">
        <div className="flex min-w-0 items-center gap-3">
          {detail && (
            <div
              style={{
                background: rarity_style.bg_tint,
                borderBottom: `3px solid ${rarity_style.hex}`,
              }}
              className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg border border-white/10"
            >
              <MetaforgeItemImage
                icon_slug={detail.item.icon}
                alt_text={detail.item.name}
                fallback_kind={detail.item.type === 'Key' ? 'key' : 'item'}
                className="h-14 w-14"
              />
            </div>
          )}
          <div className="min-w-0">
            <h3 className="truncate text-lg font-semibold text-white">
              {detail?.item.name ?? 'Loading item...'}
            </h3>
            {detail && (
              <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs">
                <span className={`font-semibold ${rarity_style.text_class}`}>
                  {detail.item.rarity_label}
                </span>
                <span className="text-slate-500">·</span>
                <span className="text-slate-300">{detail.item.type ?? detail.item.category}</span>
                {detail.item.tier !== null && (
                  <span className="font-mono-code text-sky-300">Mk{detail.item.tier}</span>
                )}
                {detail.item.size && (
                  <span className="font-mono-code text-slate-400">{detail.item.size}</span>
                )}
                {detail.item.stack !== null && (
                  <span className="font-mono-code text-slate-400">
                    Stack {detail.item.stack}
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
        <button
          type="button"
          onClick={on_close}
          aria-label="Close item detail drawer"
          className="cursor-pointer rounded-md border border-[var(--hud-border)] p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto p-4 text-xs">
        {detail && (
          <>
            <div className="rounded-lg border border-[var(--hud-border)] bg-[var(--hud-inset)] p-3">
              <p className="text-sm leading-relaxed text-slate-200">
                {detail.item.description && detail.item.description.length > 0
                  ? detail.item.description.map((segment, segment_index) => (
                      <span
                        key={segment_index}
                        className={segment.hl ? 'font-semibold text-amber-300' : undefined}
                      >
                        {segment.t}
                      </span>
                    ))
                  : (detail.item.text ?? 'No description available.')}
              </p>
              {detail.item.note && (
                <div className="mt-2 inline-block rounded border border-sky-400/35 bg-sky-500/15 px-2 py-0.5 text-[11px] text-sky-200">
                  {detail.item.note}
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              <div className="rounded-lg border border-[var(--hud-border)] bg-[var(--hud-inset)] p-2.5">
                <div className="text-[10px] text-slate-400">Buy price</div>
                <div className="mt-0.5 font-mono-code text-sm font-semibold text-amber-300">
                  {detail.item.buy !== null ? `$${detail.item.buy.toLocaleString()}` : '—'}
                </div>
              </div>
              <div className="rounded-lg border border-[var(--hud-border)] bg-[var(--hud-inset)] p-2.5">
                <div className="text-[10px] text-slate-400">Sell price</div>
                <div className="mt-0.5 font-mono-code text-sm font-semibold text-emerald-300">
                  {detail.item.sell !== null ? `$${detail.item.sell.toLocaleString()}` : '—'}
                </div>
              </div>
              <div className="rounded-lg border border-[var(--hud-border)] bg-[var(--hud-inset)] p-2.5">
                <div className="text-[10px] text-slate-400">Value / slot</div>
                <div className="mt-0.5 font-mono-code text-sm font-semibold text-sky-300">
                  {detail.item.sell_per_slot_usd !== null
                    ? `$${detail.item.sell_per_slot_usd.toLocaleString()}`
                    : '—'}
                </div>
              </div>
              <div className="rounded-lg border border-[var(--hud-border)] bg-[var(--hud-inset)] p-2.5">
                <div className="text-[10px] text-slate-400">Unlock cost</div>
                <div className="mt-0.5 font-mono-code text-sm font-semibold text-purple-300">
                  {detail.item.shipment?.price !== null && detail.item.shipment?.price !== undefined
                    ? `$${detail.item.shipment.price.toLocaleString()}`
                    : '—'}
                </div>
              </div>
            </div>

            {detail.family_variants.length > 1 && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-slate-400">Tier variants:</span>
                {detail.family_variants.map((variant) => (
                    <button
                      key={variant.slug}
                      type="button"
                      onClick={() => on_select_item_slug(variant.slug)}
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded border px-2.5 py-1 font-mono-code text-[11px] ${
                        variant.slug === detail.item.slug
                          ? 'border-amber-400 bg-amber-500/20 font-semibold text-amber-200'
                          : 'border-[var(--hud-border)] bg-[var(--hud-inset)] text-slate-300 hover:text-white'
                      }`}
                    >
                      <MetaforgeItemImage icon_slug={variant.icon} alt_text={variant.name} className="h-4 w-4" />
                      Mk{variant.tier} · {variant.name}
                    </button>
                ))}
              </div>
            )}

            {detail.item.stats && detail.item.stats.length > 0 && (
              <div className="rounded-lg border border-[var(--hud-border)] bg-[var(--hud-inset)] p-3">
                <h4 className="mb-2 flex items-center gap-1.5 font-semibold text-white">
                  <Shield className="h-3.5 w-3.5 text-sky-400" />
                  Characteristics ({detail.item.stats.length})
                </h4>
                <dl className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                  {detail.item.stats.map(([stat_label, stat_value]) => (
                    <div
                      key={stat_label}
                      className="flex items-center justify-between gap-2 rounded border border-white/5 bg-white/[0.02] px-2.5 py-1.5"
                    >
                      <dt className="text-slate-400">{stat_label}</dt>
                      <dd className="font-mono-code font-medium text-white">{stat_value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}

            {detail.weapon && knockdown_result && (
              <div className="rounded-lg border border-[var(--hud-border)] bg-[var(--hud-inset)] p-3">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <h4 className="flex items-center gap-1.5 font-semibold text-white">
                    <Crosshair className="h-3.5 w-3.5 text-rose-400" />
                    Damage &amp; knockdown calculator
                  </h4>
                  <div className="flex items-center gap-1">
                    {distance_options.map((distance_val) => (
                      <button
                        key={distance_val}
                        type="button"
                        onClick={() => set_selected_distance_meters(distance_val)}
                        className={`cursor-pointer rounded border px-2 py-0.5 font-mono-code text-[10px] ${
                          selected_distance_meters === distance_val
                            ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                            : 'border-[var(--hud-border)] text-slate-400 hover:text-white'
                        }`}
                      >
                        {distance_val} m
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mb-3 grid grid-cols-3 gap-2 text-center">
                  <div className="rounded bg-white/[0.04] p-2">
                    <div className="text-[10px] text-slate-400">Per hit</div>
                    <div className="font-mono-code text-sm font-semibold text-white">
                      {knockdown_result.per_hit_damage}
                    </div>
                  </div>
                  <div className="rounded bg-white/[0.04] p-2">
                    <div className="text-[10px] text-slate-400">DPS</div>
                    <div className="font-mono-code text-sm font-semibold text-amber-300">
                      {knockdown_result.damage_per_second}
                    </div>
                  </div>
                  <div className="rounded bg-white/[0.04] p-2">
                    <div className="text-[10px] text-slate-400">Reload</div>
                    <div className="font-mono-code text-sm font-semibold text-sky-300">
                      {(detail.weapon.reloadMs / 1000).toFixed(1)} s
                    </div>
                  </div>
                </div>

                <table className="w-full border-collapse text-left text-[11px]">
                  <thead>
                    <tr className="border-b border-[var(--hud-border)] text-slate-400">
                      <th className="py-1.5">Armor target</th>
                      <th className="py-1.5 text-right">Eff. HP</th>
                      <th className="py-1.5 text-right">Body</th>
                      <th className="py-1.5 text-right">Head</th>
                    </tr>
                  </thead>
                  <tbody>
                    {knockdown_result.rows.map((target_row) => (
                      <tr key={target_row.target_name} className="border-b border-white/5 last:border-b-0">
                        <td className="py-1.5 text-slate-200">{target_row.target_name}</td>
                        <td className="py-1.5 text-right font-mono-code text-slate-400">
                          {target_row.effective_hp}
                        </td>
                        <td className="py-1.5 text-right font-mono-code text-white">
                          {target_row.body_shots} · {target_row.body_ttk_seconds}s
                        </td>
                        <td className="py-1.5 text-right font-mono-code text-emerald-300">
                          {target_row.head_shots} · {target_row.head_ttk_seconds}s
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {detail.shipment_node && (
              <div className="rounded-lg border border-amber-400/35 bg-amber-500/10 p-3">
                <h4 className="mb-2 flex items-center gap-1.5 font-semibold text-amber-200">
                  <GitBranch className="h-3.5 w-3.5" />
                  Shipments unlock path (Tier {detail.item.shipment?.tier ?? 'Base'})
                </h4>
                <div className="flex flex-wrap items-center gap-1.5">
                  {detail.prerequisite_chain.map((chain_node, chain_index) => (
                    <React.Fragment key={chain_node.id}>
                      <button
                        type="button"
                        disabled={!chain_node.slug}
                        onClick={() => chain_node.slug && on_select_item_slug(chain_node.slug)}
                        className={`inline-flex cursor-pointer items-center gap-1.5 rounded border px-2 py-1 text-[11px] ${
                          chain_node.slug === detail.item.slug
                            ? 'border-amber-400 bg-amber-500/25 font-semibold text-amber-100'
                            : 'border-white/15 bg-[#141923] text-slate-200 hover:border-amber-400/60'
                        }`}
                      >
                        <MetaforgeItemImage icon_slug={chain_node.item} alt_text={chain_node.name} className="h-4 w-4" />
                        {chain_node.name}
                      </button>
                      {chain_index < detail.prerequisite_chain.length - 1 && (
                        <ArrowRight className="h-3 w-3 text-slate-400" />
                      )}
                    </React.Fragment>
                  ))}
                </div>
                <div className="mt-2 flex flex-wrap gap-3 font-mono-code text-[11px] text-amber-100">
                  <span>Total path: ${detail.total_unlock_cost_usd.toLocaleString()}</span>
                  {detail.max_required_years > 0 && (
                    <span>Jail req: {detail.max_required_years} yrs</span>
                  )}
                </div>

                {detail.downstream_unlocks.length > 0 && (
                  <div className="mt-2.5 border-t border-amber-400/20 pt-2">
                    <div className="mb-1 text-[10px] text-amber-200/80">Unlocks next:</div>
                    <div className="flex flex-wrap gap-1.5">
                      {detail.downstream_unlocks.map((next_node) => (
                        <button
                          key={next_node.id}
                          type="button"
                          disabled={!next_node.slug}
                          onClick={() => next_node.slug && on_select_item_slug(next_node.slug)}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded border border-white/15 bg-[#141923] px-2 py-0.5 text-[11px] text-slate-200 hover:border-sky-400/60"
                        >
                          <MetaforgeItemImage icon_slug={next_node.item} alt_text={next_node.name} className="h-4 w-4" />
                          {next_node.name}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {detail.related_heists.length > 0 && (
              <div className="rounded-lg border border-[var(--hud-border)] bg-[var(--hud-inset)] p-3">
                <h4 className="mb-2 flex items-center gap-1.5 font-semibold text-white">
                  <Landmark className="h-3.5 w-3.5 text-emerald-400" />
                  Heist cross-references ({detail.related_heists.length})
                </h4>
                <ul className="space-y-1">
                  {detail.related_heists.map((heist_ref) => (
                    <li
                      key={`${heist_ref.slug}-${heist_ref.relation}`}
                      className="flex items-center justify-between gap-2 rounded bg-white/[0.03] px-2.5 py-1.5"
                    >
                      <span className="text-slate-200">{heist_ref.name}</span>
                      <span className="rounded border border-emerald-400/35 bg-emerald-500/15 px-1.5 py-0.5 text-[10px] text-emerald-200">
                        {heist_ref.relation}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {detail.same_type_weapons.length > 1 && (
              <div className="rounded-lg border border-[var(--hud-border)] bg-[var(--hud-inset)] p-3">
                <h4 className="mb-2 font-semibold text-white">
                  Compare {detail.item.type}s (no armor)
                </h4>
                <div className="max-h-52 overflow-y-auto">
                  <table className="w-full border-collapse text-left text-[11px]">
                    <thead>
                      <tr className="border-b border-[var(--hud-border)] text-slate-400">
                        <th className="py-1">Weapon</th>
                        <th className="py-1 text-right">DMG</th>
                        <th className="py-1 text-right">DPS</th>
                        <th className="py-1 text-right">TTK</th>
                      </tr>
                    </thead>
                    <tbody>
                      {detail.same_type_weapons.map((weapon_row) => (
                        <tr
                          key={weapon_row.slug}
                          onClick={() => on_select_item_slug(weapon_row.slug)}
                          className={`cursor-pointer border-b border-white/5 last:border-b-0 hover:bg-white/[0.05] ${
                            weapon_row.slug === detail.item.slug ? 'bg-amber-500/15' : ''
                          }`}
                        >
                          <td className="py-1.5 font-medium text-white">{weapon_row.name}</td>
                          <td className="py-1.5 text-right font-mono-code text-slate-300">
                            {weapon_row.damage}
                          </td>
                          <td className="py-1.5 text-right font-mono-code text-amber-300">
                            {weapon_row.dps}
                          </td>
                          <td className="py-1.5 text-right font-mono-code text-emerald-300">
                            {weapon_row.ttk_seconds}s
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2 pt-1">
              {detail.linked_entity_id && (
                <button
                  type="button"
                  onClick={() => on_inspect_dossier(detail.linked_entity_id!)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-sky-400/50 bg-sky-500/15 px-3 py-1.5 font-medium text-sky-200 hover:bg-sky-500/25"
                >
                  <Database className="h-3.5 w-3.5" />
                  Open provenance dossier
                </button>
              )}
              <a
                href={detail.source_reference_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--hud-border)] bg-[var(--hud-inset)] px-3 py-1.5 text-slate-300 hover:text-white"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                View on MetaForge
              </a>
            </div>
          </>
        )}
      </div>
    </aside>
  );
}
