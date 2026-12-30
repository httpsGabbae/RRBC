import React, { useEffect, useState } from 'react';
import {
  X,
  GitBranch,
  Shield,
  Crosshair,
  ArrowRight,
  Landmark,
  Compass,
} from 'lucide-react';
import type {
  KeyObtainmentGuide,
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
  key_obtainment?: KeyObtainmentGuide | null;
  source_reference_url: string;
}

export function MetaforgeItemDetailDrawer({
  item_slug,
  on_close,
  on_select_item_slug,
}: MetaforgeItemDetailDrawerProps): React.ReactElement | null {
  const [detail, set_detail] = useState<ItemDetailPayload | null>(null);
  const [selected_distance_meters, set_selected_distance_meters] = useState<number>(10);
  const [is_mounted_open, set_is_mounted_open] = useState<boolean>(false);

  useEffect(() => {
    if (!item_slug) {
      set_detail(null);
      set_is_mounted_open(false);
      return;
    }
    const frame_id = window.requestAnimationFrame(() => set_is_mounted_open(true));
    void fetch_metaforge_item_detail(item_slug).then((payload) => {
      const typed_payload = payload as ItemDetailPayload | null;
      set_detail(typed_payload);
      if (typed_payload?.weapon) {
        set_selected_distance_meters(Math.min(25, typed_payload.weapon.fullRange));
      }
    });
    return () => window.cancelAnimationFrame(frame_id);
  }, [item_slug]);

  useEffect(() => {
    if (!item_slug) return;
    const handle_key_down = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        on_close();
      }
    };
    window.addEventListener('keydown', handle_key_down);
    return () => window.removeEventListener('keydown', handle_key_down);
  }, [item_slug, on_close]);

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

  const knockdown_result = detail?.weapon
    ? calculate_weapon_knockdown_table(detail.weapon, detail.armor_list, selected_distance_meters)
    : null;

  return (
    <div className="fixed inset-0 z-40 flex justify-end">
      <div
        data-open={is_mounted_open}
        onClick={on_close}
        aria-hidden="true"
        className="emil-drawer-backdrop fixed inset-0 bg-black/60 backdrop-blur-[2px]"
      />

      <aside
        data-open={is_mounted_open}
        role="dialog"
        aria-modal="true"
        aria-label="Item details"
        className="emil-drawer-panel relative z-50 flex h-full w-full max-w-xl flex-col border-l border-[var(--border-strong)] bg-[var(--surface-panel)] text-[var(--text-primary)] shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3 border-b border-[var(--border-subtle)] p-4">
          <div className="flex min-w-0 items-center gap-3">
            {detail && (
              <div
                style={{
                  background: rarity_style.bg_tint,
                  borderBottom: `2px solid ${rarity_style.hex}`,
                }}
                className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg border border-white/[0.08]"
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
                {detail?.item.name ?? 'Loading...'}
              </h3>
              {detail && (
                <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs">
                  <span className={`font-medium ${rarity_style.text_class}`}>
                    {detail.item.rarity_label}
                  </span>
                  <span className="text-[var(--text-muted)]">·</span>
                  <span className="text-[var(--text-secondary)]">
                    {detail.item.type ?? detail.item.category}
                  </span>
                  {detail.item.tier !== null && (
                    <span className="font-mono-code text-[var(--text-secondary)] tabular-nums">
                      Mk{detail.item.tier}
                    </span>
                  )}
                  {detail.item.size && (
                    <span className="font-mono-code text-[var(--text-muted)] tabular-nums">
                      {detail.item.size}
                    </span>
                  )}
                  {detail.item.stack !== null && (
                    <span className="font-mono-code text-[var(--text-muted)] tabular-nums">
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
            className="emil-press cursor-pointer rounded-md border border-[var(--border-subtle)] p-1.5 text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-4 text-xs">
          {detail && (
            <>
              <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-inset)] p-3">
                <p className="prose-measure text-sm leading-relaxed text-zinc-200">
                  {detail.item.description && detail.item.description.length > 0
                    ? detail.item.description.map((segment, segment_index) => (
                        <span
                          key={segment_index}
                          className={segment.hl ? 'font-medium text-white' : undefined}
                        >
                          {segment.t}
                        </span>
                      ))
                    : (detail.item.text ?? 'No description available.')}
                </p>
                {detail.item.note && (
                  <div className="mt-2 inline-block rounded border border-white/[0.1] bg-white/[0.04] px-2 py-0.5 text-[11px] text-[var(--text-secondary)]">
                    {detail.item.note}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-inset)] p-2.5">
                  <div className="text-[10px] text-[var(--text-muted)]">Buy</div>
                  <div className="mt-0.5 font-mono-code text-sm font-medium text-white tabular-nums">
                    {detail.item.buy !== null ? `$${detail.item.buy.toLocaleString()}` : '—'}
                  </div>
                </div>
                <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-inset)] p-2.5">
                  <div className="text-[10px] text-[var(--text-muted)]">Sell</div>
                  <div className="mt-0.5 font-mono-code text-sm font-medium text-emerald-400 tabular-nums">
                    {detail.item.sell !== null ? `$${detail.item.sell.toLocaleString()}` : '—'}
                  </div>
                </div>
                <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-inset)] p-2.5">
                  <div className="text-[10px] text-[var(--text-muted)]">Value / slot</div>
                  <div className="mt-0.5 font-mono-code text-sm font-medium text-white tabular-nums">
                    {detail.item.sell_per_slot_usd !== null
                      ? `$${detail.item.sell_per_slot_usd.toLocaleString()}`
                      : '—'}
                  </div>
                </div>
                <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-inset)] p-2.5">
                  <div className="text-[10px] text-[var(--text-muted)]">Unlock</div>
                  <div className="mt-0.5 font-mono-code text-sm font-medium text-amber-300 tabular-nums">
                    {detail.item.shipment?.price !== null &&
                    detail.item.shipment?.price !== undefined
                      ? `$${detail.item.shipment.price.toLocaleString()}`
                      : '—'}
                  </div>
                </div>
              </div>

              {detail.family_variants.length > 1 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="mr-1 text-[var(--text-muted)]">Variants</span>
                  {detail.family_variants.map((variant) => (
                    <button
                      key={variant.slug}
                      type="button"
                      onClick={() => on_select_item_slug(variant.slug)}
                      className={`emil-press inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-2.5 py-1 font-mono-code text-[11px] tabular-nums ${
                        variant.slug === detail.item.slug
                          ? 'border-white/35 bg-white/[0.1] font-medium text-white'
                          : 'border-[var(--border-subtle)] bg-[var(--surface-inset)] text-[var(--text-secondary)] hover:text-white'
                      }`}
                    >
                      <MetaforgeItemImage
                        icon_slug={variant.icon}
                        alt_text={variant.name}
                        className="h-4 w-4 shrink-0"
                      />
                      Mk{variant.tier}
                    </button>
                  ))}
                </div>
              )}

              {detail.item.stats && detail.item.stats.length > 0 && (
                <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-inset)] p-3">
                  <h4 className="mb-2 flex items-center gap-1.5 font-medium text-white">
                    <Shield className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                    Characteristics ({detail.item.stats.length})
                  </h4>
                  <dl className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                    {detail.item.stats.map(([stat_label, stat_value]) => (
                      <div
                        key={stat_label}
                        className="flex items-center justify-between gap-2 rounded border border-white/[0.04] bg-white/[0.02] px-2.5 py-1.5"
                      >
                        <dt className="text-[var(--text-muted)]">{stat_label}</dt>
                        <dd className="font-mono-code font-medium text-white tabular-nums">
                          {stat_value}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>
              )}

              {detail.weapon && knockdown_result && (
                <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-inset)] p-3">
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <h4 className="flex items-center gap-1.5 font-medium text-white">
                      <Crosshair className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                      Damage &amp; knockdown
                    </h4>
                    <div className="flex items-center gap-1">
                      {distance_options.map((distance_val) => (
                        <button
                          key={distance_val}
                          type="button"
                          onClick={() => set_selected_distance_meters(distance_val)}
                          className={`emil-press cursor-pointer rounded border px-2 py-0.5 font-mono-code text-[10px] tabular-nums ${
                            selected_distance_meters === distance_val
                              ? 'border-white/35 bg-white/[0.1] text-white'
                              : 'border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-white'
                          }`}
                        >
                          {distance_val} m
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="mb-3 grid grid-cols-3 gap-2 text-center">
                    <div className="rounded border border-white/[0.04] bg-white/[0.02] p-2">
                      <div className="text-[10px] text-[var(--text-muted)]">Per hit</div>
                      <div className="font-mono-code text-sm font-medium text-white tabular-nums">
                        {knockdown_result.per_hit_damage}
                      </div>
                    </div>
                    <div className="rounded border border-white/[0.04] bg-white/[0.02] p-2">
                      <div className="text-[10px] text-[var(--text-muted)]">DPS</div>
                      <div className="font-mono-code text-sm font-medium text-amber-300 tabular-nums">
                        {knockdown_result.damage_per_second}
                      </div>
                    </div>
                    <div className="rounded border border-white/[0.04] bg-white/[0.02] p-2">
                      <div className="text-[10px] text-[var(--text-muted)]">Reload</div>
                      <div className="font-mono-code text-sm font-medium text-white tabular-nums">
                        {(detail.weapon.reloadMs / 1000).toFixed(1)} s
                      </div>
                    </div>
                  </div>

                  <table className="w-full border-collapse text-left text-[11px]">
                    <thead>
                      <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
                        <th className="py-1.5 font-medium">Armor</th>
                        <th className="py-1.5 text-right font-medium">Eff. HP</th>
                        <th className="py-1.5 text-right font-medium">Body</th>
                        <th className="py-1.5 text-right font-medium">Head</th>
                      </tr>
                    </thead>
                    <tbody>
                      {knockdown_result.rows.map((target_row) => (
                        <tr
                          key={target_row.target_name}
                          className="border-b border-white/[0.04] last:border-b-0"
                        >
                          <td className="py-1.5 text-zinc-200">{target_row.target_name}</td>
                          <td className="py-1.5 text-right font-mono-code text-[var(--text-muted)] tabular-nums">
                            {target_row.effective_hp}
                          </td>
                          <td className="py-1.5 text-right font-mono-code text-white tabular-nums">
                            {target_row.body_shots} · {target_row.body_ttk_seconds}s
                          </td>
                          <td className="py-1.5 text-right font-mono-code text-emerald-400 tabular-nums">
                            {target_row.head_shots} · {target_row.head_ttk_seconds}s
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {detail.shipment_node && (
                <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-inset)] p-3">
                  <h4 className="mb-2 flex items-center gap-1.5 font-medium text-white">
                    <GitBranch className="h-3.5 w-3.5 text-amber-300" />
                    Shipments path (Tier {detail.item.shipment?.tier ?? 'Base'})
                  </h4>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {detail.prerequisite_chain.map((chain_node, chain_index) => (
                      <React.Fragment key={chain_node.id}>
                        <button
                          type="button"
                          disabled={!chain_node.slug}
                          onClick={() => chain_node.slug && on_select_item_slug(chain_node.slug)}
                          className={`emil-press inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-2 py-1 text-[11px] ${
                            chain_node.slug === detail.item.slug
                              ? 'border-amber-400/50 bg-amber-500/10 font-medium text-amber-200'
                              : 'border-[var(--border-subtle)] bg-[var(--surface-panel)] text-[var(--text-secondary)] hover:text-white'
                          }`}
                        >
                          <MetaforgeItemImage
                            icon_slug={chain_node.item}
                            alt_text={chain_node.name}
                            className="h-4 w-4 shrink-0"
                          />
                          {chain_node.name}
                        </button>
                        {chain_index < detail.prerequisite_chain.length - 1 && (
                          <ArrowRight className="h-3 w-3 text-[var(--text-muted)]" />
                        )}
                      </React.Fragment>
                    ))}
                  </div>
                  <div className="mt-2 flex flex-wrap gap-3 font-mono-code text-[11px] text-[var(--text-secondary)] tabular-nums">
                    <span>Total: ${detail.total_unlock_cost_usd.toLocaleString()}</span>
                    {detail.max_required_years > 0 && (
                      <span>Jail: {detail.max_required_years} yrs</span>
                    )}
                  </div>

                  {detail.downstream_unlocks.length > 0 && (
                    <div className="mt-2.5 border-t border-[var(--border-subtle)] pt-2">
                      <div className="mb-1 text-[10px] text-[var(--text-muted)]">Unlocks next</div>
                      <div className="flex flex-wrap gap-1.5">
                        {detail.downstream_unlocks.map((next_node) => (
                          <button
                            key={next_node.id}
                            type="button"
                            disabled={!next_node.slug}
                            onClick={() => next_node.slug && on_select_item_slug(next_node.slug)}
                            className="emil-press inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--surface-panel)] px-2 py-0.5 text-[11px] text-[var(--text-secondary)] hover:text-white"
                          >
                            <MetaforgeItemImage
                              icon_slug={next_node.item}
                              alt_text={next_node.name}
                              className="h-4 w-4 shrink-0"
                            />
                            {next_node.name}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {detail.key_obtainment && (
                <div className="rounded-lg border border-[#67f835]/30 bg-[var(--surface-inset)] p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="flex items-center gap-1.5 font-medium text-white">
                      <Compass className="h-3.5 w-3.5 text-[#8bff63]" />
                      Where to obtain
                    </h4>
                    <span className="rounded border border-[#67f835]/30 bg-[#67f835]/10 px-1.5 py-0.5 text-[10px] font-medium text-[#8bff63]">
                      {detail.key_obtainment.badge_label}
                    </span>
                  </div>
                  <p className="prose-measure mt-1.5 text-[11px] leading-relaxed text-[var(--text-secondary)]">
                    {detail.key_obtainment.summary}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {detail.key_obtainment.possible_locations.slice(0, 6).map((loc, loc_index) => (
                      <span
                        key={`${loc.map_id}-${loc.heist_slug ?? loc_index}`}
                        className="rounded border border-white/[0.08] bg-white/[0.03] px-2 py-0.5 text-[10px] text-zinc-200"
                      >
                        {loc.location_name}
                        {loc.safe_key_slug !== null ? ' (Green Safe)' : ''}
                      </span>
                    ))}
                    {detail.key_obtainment.possible_locations.length > 6 && (
                      <span className="px-1 py-0.5 text-[10px] text-[var(--text-muted)]">
                        +{detail.key_obtainment.possible_locations.length - 6} more (check Keys tab)
                      </span>
                    )}
                  </div>
                </div>
              )}

              {detail.related_heists.length > 0 && (
                <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-inset)] p-3">
                  <h4 className="mb-2 flex items-center gap-1.5 font-medium text-white">
                    <Landmark className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                    Heists ({detail.related_heists.length})
                  </h4>
                  <ul className="space-y-1">
                    {detail.related_heists.map((heist_ref) => (
                      <li
                        key={`${heist_ref.slug}-${heist_ref.relation}`}
                        className="flex items-center justify-between gap-2 rounded border border-white/[0.04] bg-white/[0.02] px-2.5 py-1.5"
                      >
                        <span className="text-zinc-200">{heist_ref.name}</span>
                        <span className="rounded border border-white/[0.08] px-1.5 py-0.5 text-[10px] text-[var(--text-secondary)]">
                          {heist_ref.relation}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {detail.same_type_weapons.length > 1 && (
                <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-inset)] p-3">
                  <h4 className="mb-2 font-medium text-white">
                    Compare {detail.item.type}s (no armor)
                  </h4>
                  <div className="max-h-52 overflow-y-auto">
                    <table className="w-full border-collapse text-left text-[11px]">
                      <thead>
                        <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
                          <th className="py-1 font-medium">Weapon</th>
                          <th className="py-1 text-right font-medium">DMG</th>
                          <th className="py-1 text-right font-medium">DPS</th>
                          <th className="py-1 text-right font-medium">TTK</th>
                        </tr>
                      </thead>
                      <tbody>
                        {detail.same_type_weapons.map((weapon_row) => (
                          <tr
                            key={weapon_row.slug}
                            onClick={() => on_select_item_slug(weapon_row.slug)}
                            className={`cursor-pointer border-b border-white/[0.04] last:border-b-0 hover:bg-white/[0.04] ${
                              weapon_row.slug === detail.item.slug ? 'bg-white/[0.06]' : ''
                            }`}
                          >
                            <td className="py-1.5 font-medium text-white">{weapon_row.name}</td>
                            <td className="py-1.5 text-right font-mono-code text-[var(--text-secondary)] tabular-nums">
                              {weapon_row.damage}
                            </td>
                            <td className="py-1.5 text-right font-mono-code text-amber-300 tabular-nums">
                              {weapon_row.dps}
                            </td>
                            <td className="py-1.5 text-right font-mono-code text-emerald-400 tabular-nums">
                              {weapon_row.ttk_seconds}s
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </aside>
    </div>
  );
}
