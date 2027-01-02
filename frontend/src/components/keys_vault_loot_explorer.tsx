import React, { useEffect, useState } from 'react';
import {
  KeyRound,
  Search,
  MapPin,
  TrendingUp,
  Pin,
  ArrowUpDown,
  Wrench,
  Camera,
  Bell,
  Compass,
  Crosshair,
  ChevronDown,
} from 'lucide-react';
import type {
  EnrichedKeyVaultEntry,
  KeyObtainmentGuide,
  KeyVaultFilterCategory,
  KeyVaultRarity,
} from '../../../backend/src/knowledge_database_types.ts';
import type { MapNavigationFocusRequest } from '../app_shell.tsx';
import { fetch_keys_vault } from '../services/companion_api_client.ts';
import { MetaforgeItemImage } from './metaforge_item_image.tsx';
import { MetaforgeItemDetailDrawer } from './metaforge_item_detail_drawer.tsx';

interface KeysVaultLootExplorerProps {
  on_open_map_focus: (focus_request: Omit<MapNavigationFocusRequest, 'request_nonce'>) => void;
}

interface VaultPayload {
  counts: {
    all: number;
    room: number;
    safe: number;
    keycard: number;
    id_card: number;
    bank: number;
  };
  areas: string[];
  mini_drill_unit_cost_usd: number;
  keys: EnrichedKeyVaultEntry[];
}

const RARITY_ORDER: KeyVaultRarity[] = ['EXOTIC', 'LEGENDARY', 'EPIC', 'UNCOMMON'];

const RARITY_META: Record<
  KeyVaultRarity,
  {
    dot_class: string;
    label_class: string;
    slot_border: string;
    slot_bg: string;
    card_header: string;
    pill_class: string;
    haul_class: string;
    selected_ring: string;
  }
> = {
  EXOTIC: {
    dot_class: 'bg-[#e83030]',
    label_class: 'text-[#ff5959]',
    slot_border: 'border-[#e83030]/35',
    slot_bg: 'bg-gradient-to-b from-[#e83030]/[0.05] to-[#e83030]/[0.18]',
    card_header: 'bg-gradient-to-b from-[#e83030]/[0.18] to-[#111113]',
    pill_class: 'bg-[#e83030]/15 text-[#ff7373] border-[#e83030]/40',
    haul_class: 'haul-gradient-exotic',
    selected_ring: 'ring-2 ring-amber-400/80 border-amber-300/70',
  },
  LEGENDARY: {
    dot_class: 'bg-[#ffd500]',
    label_class: 'text-[#ffd500]',
    slot_border: 'border-[#ffd500]/35',
    slot_bg: 'bg-gradient-to-b from-[#ffd500]/[0.04] to-[#ffd500]/[0.16]',
    card_header: 'bg-gradient-to-b from-[#ffd500]/[0.16] to-[#111113]',
    pill_class: 'bg-[#ffd500]/15 text-[#ffe14d] border-[#ffd500]/40',
    haul_class: 'haul-gradient-legendary',
    selected_ring: 'ring-2 ring-amber-400/80 border-amber-300/70',
  },
  EPIC: {
    dot_class: 'bg-[#e375ff]',
    label_class: 'text-[#e375ff]',
    slot_border: 'border-[#e375ff]/30',
    slot_bg: 'bg-gradient-to-b from-[#e375ff]/[0.04] to-[#e375ff]/[0.15]',
    card_header: 'bg-gradient-to-b from-[#e375ff]/[0.15] to-[#111113]',
    pill_class: 'bg-[#e375ff]/15 text-[#eb9dff] border-[#e375ff]/40',
    haul_class: 'haul-gradient-epic',
    selected_ring: 'ring-2 ring-amber-400/80 border-amber-300/70',
  },
  UNCOMMON: {
    dot_class: 'bg-[#67f835]',
    label_class: 'text-[#67f835]',
    slot_border: 'border-[#67f835]/30',
    slot_bg: 'bg-gradient-to-b from-[#67f835]/[0.04] to-[#67f835]/[0.14]',
    card_header: 'bg-gradient-to-b from-[#67f835]/[0.14] to-[#111113]',
    pill_class: 'bg-[#67f835]/15 text-[#8bff63] border-[#67f835]/35',
    haul_class: 'haul-gradient-uncommon',
    selected_ring: 'ring-2 ring-amber-400/80 border-amber-300/70',
  },
};

const plural_rules = new Intl.PluralRules('en-US');

function format_compact_usd(amount: number): string {
  if (amount >= 1_000_000) {
    const millions = amount / 1_000_000;
    return `$${Number.isInteger(millions) ? millions : Number(millions.toFixed(2))}M`;
  }
  if (amount >= 1_000) {
    return `$${Math.round(amount / 1_000)}k`;
  }
  return `$${amount}`;
}

function get_obtainment_badge_style(method_kind: KeyObtainmentGuide['method_kind']): string {
  if (method_kind === 'green_safe_and_containers') {
    return 'border-[#67f835]/35 bg-[#67f835]/10 text-[#8bff63]';
  }
  if (method_kind === 'containers_random') {
    return 'border-emerald-400/35 bg-emerald-500/10 text-emerald-300';
  }
  if (method_kind === 'barter_lennys_motel') {
    return 'border-amber-400/35 bg-amber-500/10 text-amber-200';
  }
  return 'border-sky-400/35 bg-sky-500/10 text-sky-200';
}

function get_obtainment_short_summary(obtainment: KeyObtainmentGuide): string {
  if (obtainment.method_kind === 'green_safe_and_containers') {
    return 'Random drop from Green Safes (14) and containers.';
  }
  if (obtainment.method_kind === 'containers_random') {
    return 'Random drop from containers across Looty Bay.';
  }
  if (obtainment.method_kind === 'barter_lennys_motel') {
    return "Guaranteed barter at Lenny's Motel.";
  }
  return obtainment.summary;
}

export function KeysVaultLootExplorer({
  on_open_map_focus,
}: KeysVaultLootExplorerProps): React.ReactElement {
  const [vault, set_vault] = useState<VaultPayload | null>(null);
  const [search_text, set_search_text] = useState<string>('');
  const [active_category, set_active_category] = useState<'all' | KeyVaultFilterCategory>('all');
  const [area_name, set_area_name] = useState<string>('ALL');
  const [sort_by, set_sort_by] = useState<'rarity' | 'net_haul'>('rarity');
  const [hovered_key_id, set_hovered_key_id] = useState<string | null>(null);
  const [pinned_key_id, set_pinned_key_id] = useState<string>('KEY-BANK-GOLD-VAULT');
  const [active_tool_slug, set_active_tool_slug] = useState<string | null>(null);
  const [show_all_obtainment_spots, set_show_all_obtainment_spots] = useState<boolean>(false);
  const [show_key_notes, set_show_key_notes] = useState<boolean>(false);

  useEffect(() => {
    void fetch_keys_vault({
      query_text: search_text,
      filter_category: active_category,
      area_name,
      sort_by,
    }).then((payload) => {
      set_vault(payload as VaultPayload);
    });
  }, [search_text, active_category, area_name, sort_by]);

  const active_displayed_key_id = hovered_key_id ?? pinned_key_id;

  useEffect(() => {
    set_show_all_obtainment_spots(false);
    set_show_key_notes(false);
  }, [active_displayed_key_id]);

  if (!vault) {
    return (
      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-panel)] p-8 text-xs text-[var(--text-muted)]">
        Loading keys...
      </div>
    );
  }

  const displayed_key =
    vault.keys.find((item) => item.key_slot_id === hovered_key_id) ??
    vault.keys.find((item) => item.key_slot_id === pinned_key_id) ??
    vault.keys[0] ??
    null;

  const filter_tabs: Array<{
    id: 'all' | KeyVaultFilterCategory;
    label: string;
    count: number;
    icon_slug: string | null;
  }> = [
    { id: 'all', label: 'All', count: vault.counts.all, icon_slug: null },
    { id: 'room', label: 'Room', count: vault.counts.room, icon_slug: 'room_key_13' },
    { id: 'safe', label: 'Safe', count: vault.counts.safe, icon_slug: 'safe_key_1' },
    { id: 'keycard', label: 'Keycard', count: vault.counts.keycard, icon_slug: 'vip_key_2' },
    { id: 'id_card', label: 'ID card', count: vault.counts.id_card, icon_slug: 'vip_key_5' },
    { id: 'bank', label: 'Bank', count: vault.counts.bank, icon_slug: 'drill_1' },
  ];

  const grouped_sections = RARITY_ORDER.map((rarity) => ({
    rarity,
    entries: vault.keys.filter((entry) => entry.rarity === rarity),
  })).filter((group) => group.entries.length > 0);

  return (
    <section className="vault-panel overflow-hidden rounded-2xl">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] px-5 py-3.5">
        <div className="flex items-center gap-2.5">
          <KeyRound className="h-4 w-4 text-amber-300" />
          <h2 className="text-lg font-semibold text-white">Keys</h2>
        </div>
        <span className="font-mono-code text-[11px] text-[var(--text-muted)] tabular-nums">
          Mini Drill $18k
        </span>
      </div>

      <div className="flex flex-col gap-3 border-b border-[var(--border-subtle)] px-5 py-3.5">
        <div className="flex flex-wrap items-center gap-2">
          <label className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute top-2.5 left-3 h-3.5 w-3.5 text-[var(--text-muted)]" />
            <input
              type="search"
              value={search_text}
              onChange={(event) => set_search_text(event.target.value)}
              placeholder="Search keys or buildings..."
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-inset)] py-2 pr-3 pl-9 text-xs text-white placeholder:text-[var(--text-muted)] focus:border-[var(--border-strong)]"
            />
          </label>
          <select
            value={area_name}
            onChange={(event) => set_area_name(event.target.value)}
            aria-label="Filter by area"
            className="emil-press cursor-pointer rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-3 py-2 text-xs text-white"
          >
            <option value="ALL">All areas</option>
            {vault.areas.map((area) => (
              <option key={area} value={area}>
                {area}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => set_sort_by((prev) => (prev === 'rarity' ? 'net_haul' : 'rarity'))}
            className="emil-press inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-3 py-2 text-xs font-medium text-[var(--text-secondary)] hover:text-white"
          >
            <ArrowUpDown className="h-3.5 w-3.5" />
            {sort_by === 'rarity' ? 'Rarity' : 'Net haul'}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {filter_tabs.map((tab) => {
            const is_selected = active_category === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => set_active_category(tab.id)}
                className={`emil-press inline-flex cursor-pointer items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium ${
                  is_selected
                    ? 'bg-white/[0.1] text-white'
                    : 'text-[var(--text-secondary)] hover:bg-white/[0.04] hover:text-white'
                }`}
              >
                {tab.icon_slug ? (
                  <MetaforgeItemImage
                    icon_slug={tab.icon_slug}
                    alt_text={tab.label}
                    fallback_kind="key"
                    className="h-4 w-4 shrink-0"
                  />
                ) : (
                  <KeyRound className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
                )}
                <span>{tab.label}</span>
                <span className="font-mono-code text-[11px] text-[var(--text-muted)] tabular-nums">
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 p-5 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-5">
          {sort_by === 'rarity' ? (
            grouped_sections.map((section) => {
              const meta = RARITY_META[section.rarity];
              return (
                <div key={section.rarity} className="space-y-2">
                  <div className="flex items-center gap-2 text-[11px] font-semibold tracking-wider">
                    <span className={`h-1.5 w-1.5 rounded-full ${meta.dot_class}`} />
                    <span className={meta.label_class}>{section.rarity}</span>
                    <span className="font-mono-code text-[var(--text-muted)] tabular-nums">
                      {section.entries.length}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6">
                    {section.entries.map((entry) => {
                      const is_pinned = entry.key_slot_id === pinned_key_id;
                      const is_hovered = entry.key_slot_id === hovered_key_id;
                      return (
                        <button
                          key={entry.key_slot_id}
                          type="button"
                          onMouseEnter={() => set_hovered_key_id(entry.key_slot_id)}
                          onMouseLeave={() => set_hovered_key_id(null)}
                          onFocus={() => set_hovered_key_id(entry.key_slot_id)}
                          onBlur={() => set_hovered_key_id(null)}
                          onClick={() => set_pinned_key_id(entry.key_slot_id)}
                          title={`${entry.building_name} — ${entry.room_label}`}
                          aria-label={`${entry.building_name} ${entry.room_label} ${entry.type_badge}`}
                          className={`emil-press relative flex aspect-square cursor-pointer flex-col items-center justify-center rounded-lg border p-2 ${meta.slot_bg} ${
                            is_pinned || is_hovered ? meta.selected_ring : meta.slot_border
                          }`}
                        >
                          <MetaforgeItemImage
                            icon_slug={entry.icon_slug}
                            alt_text={`${entry.building_name} ${entry.type_badge}`}
                            fallback_kind="key"
                            className="h-12 w-12"
                          />
                          {entry.usb_charges !== null && (
                            <span className="absolute top-1 right-1 rounded bg-sky-500/20 px-1 font-mono-code text-[9px] font-medium text-sky-300 tabular-nums">
                              +{entry.usb_charges}
                            </span>
                          )}
                          {entry.key_slot_id === 'KEY-BANK-GOLD-VAULT' ||
                          entry.key_slot_id === 'ITM-BANK-DRILL' ? (
                            <span className="absolute bottom-1 left-1 rounded bg-rose-500/25 px-1 font-mono-code text-[8px] font-medium text-rose-200">
                              DRILL
                            </span>
                          ) : entry.requirements.mini_drills_needed > 0 ? (
                            <span
                              title={`${entry.requirements.mini_drills_needed} Mini Drill${entry.requirements.mini_drills_needed === 1 ? '' : 's'} required`}
                              className="absolute bottom-1 left-1 rounded bg-amber-500/25 px-1 font-mono-code text-[8px] font-medium text-amber-200 tabular-nums"
                            >
                              D×{entry.requirements.mini_drills_needed}
                            </span>
                          ) : null}
                          {is_pinned && (
                            <Pin className="absolute top-1 left-1 h-2.5 w-2.5 text-white/80" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })
          ) : (
            <div className="space-y-2">
              <div className="text-xs font-medium text-[var(--text-secondary)] tabular-nums">
                Highest net haul ({vault.keys.length})
              </div>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6">
                {vault.keys.map((entry) => {
                  const meta = RARITY_META[entry.rarity];
                  const is_pinned = entry.key_slot_id === pinned_key_id;
                  return (
                    <button
                      key={entry.key_slot_id}
                      type="button"
                      onMouseEnter={() => set_hovered_key_id(entry.key_slot_id)}
                      onMouseLeave={() => set_hovered_key_id(null)}
                      onClick={() => set_pinned_key_id(entry.key_slot_id)}
                      title={`${entry.building_name} — ${entry.room_label}`}
                      className={`emil-press relative flex aspect-square cursor-pointer flex-col items-center justify-center rounded-lg border p-2 ${meta.slot_bg} ${
                        is_pinned ? meta.selected_ring : meta.slot_border
                      }`}
                    >
                      <MetaforgeItemImage
                        icon_slug={entry.icon_slug}
                        alt_text={`${entry.building_name} ${entry.type_badge}`}
                        fallback_kind="key"
                        className="h-11 w-11"
                      />
                      <span className="mt-0.5 font-mono-code text-[9px] text-white tabular-nums">
                        {entry.net_haul_max_usd !== null
                          ? format_compact_usd(entry.net_haul_max_usd)
                          : '—'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {vault.keys.length === 0 && (
            <div className="vault-inset flex flex-col items-center gap-3 rounded-xl p-8 text-center text-xs text-[var(--text-secondary)]">
              <span>No keys match your filter.</span>
              <button
                type="button"
                onClick={() => {
                  set_search_text('');
                  set_active_category('all');
                  set_area_name('ALL');
                }}
                className="emil-press cursor-pointer rounded-lg border border-[var(--border-strong)] bg-white/[0.06] px-3.5 py-1.5 font-medium text-white hover:bg-white/[0.12]"
              >
                Reset filters
              </button>
            </div>
          )}
        </div>

        <div className="xl:sticky xl:top-20 xl:self-start">
          {displayed_key &&
            (() => {
              const meta = RARITY_META[displayed_key.rarity];
              const drill_noun =
                plural_rules.select(displayed_key.requirements.mini_drills_needed) === 'one'
                  ? 'Mini Drill'
                  : 'Mini Drills';
              return (
                <div className="vault-panel overflow-hidden rounded-2xl">
                  <div className={`flex items-start gap-3.5 border-b border-[var(--border-subtle)] p-4 ${meta.card_header}`}>
                    <div className="flex h-[74px] w-[74px] shrink-0 items-center justify-center rounded-lg border border-white/10 bg-black/30 p-1.5">
                      <MetaforgeItemImage
                        icon_slug={displayed_key.icon_slug}
                        alt_text={`${displayed_key.building_name} ${displayed_key.type_badge}`}
                        fallback_kind="key"
                        className="h-14 w-14"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded bg-white/10 px-1.5 py-0.5 font-mono-code text-[10px] font-medium text-white">
                          {displayed_key.type_badge}
                        </span>
                        <span className={`rounded border px-1.5 py-0.5 font-mono-code text-[10px] font-medium ${meta.pill_class}`}>
                          {displayed_key.rarity}
                        </span>
                        {displayed_key.usb_charges !== null && (
                          <span className="rounded border border-sky-400/40 bg-sky-500/15 px-1.5 py-0.5 font-mono-code text-[10px] font-medium text-sky-300 tabular-nums">
                            USB+{displayed_key.usb_charges}
                          </span>
                        )}
                      </div>

                      <h3 className="mt-2 text-lg font-semibold leading-tight text-white">
                        {displayed_key.building_name}
                      </h3>
                      <div className="mt-1 flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
                        <span>
                          {displayed_key.room_label}, {displayed_key.area_name}
                        </span>
                      </div>
                      <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[10px] tabular-nums">
                        <span className="rounded border border-white/[0.08] bg-black/25 px-2 py-0.5 text-[var(--text-secondary)]">
                          Sell{' '}
                          <strong className="font-mono-code font-medium text-emerald-400">
                            {displayed_key.vendor_sell_usd !== null
                              ? `$${displayed_key.vendor_sell_usd.toLocaleString()}`
                              : '—'}
                          </strong>
                        </span>
                        {displayed_key.vendor_buy_usd !== null && (
                          <span className="rounded border border-white/[0.08] bg-black/25 px-2 py-0.5 text-[var(--text-secondary)]">
                            Buy{' '}
                            <strong className="font-mono-code font-medium text-white">
                              ${displayed_key.vendor_buy_usd.toLocaleString()}
                            </strong>
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-3.5 p-4">
                    <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-panel)] p-3.5">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
                          <TrendingUp className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                          {displayed_key.haul_label}
                        </span>
                        <span className="rounded border border-white/[0.08] px-2 py-0.5 font-mono-code text-[10px] text-[var(--text-muted)]">
                          {displayed_key.haul_status}
                        </span>
                      </div>

                      {displayed_key.haul_min_usd !== null && displayed_key.haul_max_usd !== null ? (
                        <>
                          <div className={`mt-2 text-2xl font-bold tracking-tight tabular-nums ${meta.haul_class}`}>
                            {format_compact_usd(displayed_key.haul_min_usd)} –{' '}
                            {format_compact_usd(displayed_key.haul_max_usd)}
                          </div>
                          {displayed_key.mini_drills_required > 0 &&
                            displayed_key.net_haul_min_usd !== null &&
                            displayed_key.net_haul_max_usd !== null && (
                              <div className="mt-1 text-xs text-[var(--text-secondary)] tabular-nums">
                                <span className="font-mono-code font-medium text-white">
                                  {format_compact_usd(displayed_key.net_haul_min_usd)} –{' '}
                                  {format_compact_usd(displayed_key.net_haul_max_usd)}
                                </span>{' '}
                                net · {displayed_key.mini_drills_required} {drill_noun}
                              </div>
                            )}
                        </>
                      ) : (
                        <div className="mt-2 text-sm font-medium text-[var(--text-muted)]">
                          Haul unverified
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          on_open_map_focus({
                            map_id: displayed_key.requirements.obtainment.recommended_map_id,
                            heist_slug: displayed_key.requirements.obtainment.target_heist_slug,
                            key_slot_id: displayed_key.key_slot_id,
                            mode: 'key_obtainment',
                          })
                        }
                        className="emil-press inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-[#67f835] px-3 py-2 text-xs font-semibold text-zinc-950 hover:bg-[#84ff59]"
                      >
                        <Compass className="h-3.5 w-3.5" />
                        Find on Map
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          on_open_map_focus({
                            map_id: 'looty-bay',
                            heist_slug: displayed_key.requirements.obtainment.target_heist_slug,
                            key_slot_id: displayed_key.key_slot_id,
                            mode: 'target_building',
                          })
                        }
                        className="emil-press inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-white/25 bg-white/[0.08] px-3 py-2 text-xs font-semibold text-white hover:bg-white/[0.14]"
                      >
                        <Crosshair className="h-3.5 w-3.5" />
                        Target on Map
                      </button>
                    </div>

                    <div className="space-y-2.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-panel)] p-3.5">
                      <div className="flex items-center gap-1.5 text-[11px] font-medium text-white">
                        <Wrench className="h-3.5 w-3.5 text-amber-300" />
                        What to bring
                      </div>

                      <div className="flex flex-wrap gap-1.5 text-[10px] font-medium tabular-nums">
                        {displayed_key.requirements.requires_bank_drill && (
                          <span className="rounded border border-rose-500/35 bg-rose-500/15 px-2 py-0.5 text-rose-200">
                            Bank Drill
                          </span>
                        )}
                        {displayed_key.requirements.mini_drills_needed > 0 && (
                          <span className="rounded border border-amber-500/35 bg-amber-500/15 px-2 py-0.5 text-amber-200">
                            {displayed_key.requirements.mini_drills_needed} {drill_noun} (
                            {format_compact_usd(displayed_key.requirements.mini_drills_cost_usd)})
                          </span>
                        )}
                        {!displayed_key.requirements.requires_bank_drill &&
                          displayed_key.requirements.mini_drills_needed === 0 && (
                            <span className="rounded border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-emerald-300">
                              No drills
                            </span>
                          )}
                        {displayed_key.requirements.usb_charges_needed !== null && (
                          <span className="rounded border border-sky-500/30 bg-sky-500/10 px-2 py-0.5 text-sky-300">
                            USB+{displayed_key.requirements.usb_charges_needed}
                          </span>
                        )}
                        {displayed_key.requirements.security_cameras > 0 && (
                          <span className="inline-flex items-center gap-1 rounded border border-white/[0.08] bg-white/[0.03] px-2 py-0.5 text-[var(--text-secondary)]">
                            <Camera className="h-3 w-3 text-[var(--text-muted)]" />
                            {displayed_key.requirements.security_cameras}{' '}
                            {plural_rules.select(displayed_key.requirements.security_cameras) === 'one'
                              ? 'cam'
                              : 'cams'}
                          </span>
                        )}
                        {displayed_key.requirements.security_alarms > 0 && (
                          <span className="inline-flex items-center gap-1 rounded border border-white/[0.08] bg-white/[0.03] px-2 py-0.5 text-[var(--text-secondary)]">
                            <Bell className="h-3 w-3 text-[var(--text-muted)]" />
                            {displayed_key.requirements.security_alarms}{' '}
                            {plural_rules.select(displayed_key.requirements.security_alarms) === 'one'
                              ? 'panel'
                              : 'panels'}
                          </span>
                        )}
                      </div>

                      {displayed_key.requirements.tools_to_bring.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {displayed_key.requirements.tools_to_bring.map((tool_item) => (
                            <button
                              key={`${tool_item.slug}-${tool_item.role}`}
                              type="button"
                              onClick={() => set_active_tool_slug(tool_item.slug)}
                              className="emil-press inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-2 py-1 text-[11px] text-white hover:border-[var(--border-strong)]"
                            >
                              <MetaforgeItemImage
                                icon_slug={tool_item.icon}
                                alt_text={tool_item.name}
                                className="h-4 w-4 shrink-0"
                              />
                              <span className="font-medium tabular-nums">
                                {tool_item.quantity}× {tool_item.name}
                              </span>
                              <span className="text-[10px] text-[var(--text-muted)] tabular-nums">
                                {tool_item.total_buy_usd !== null
                                  ? `$${tool_item.total_buy_usd.toLocaleString()}`
                                  : tool_item.role === 'required_tool'
                                    ? 'Required'
                                    : tool_item.role === 'building_tool'
                                      ? 'Building'
                                      : 'Optional'}
                              </span>
                            </button>
                          ))}
                        </div>
                      )}

                      <div className="space-y-1 border-t border-[var(--border-subtle)] pt-2 text-[11px]">
                        <div className="text-[var(--text-muted)]">
                          Use:{' '}
                          <span className="text-zinc-200">
                            {displayed_key.requirements.how_to_use}
                          </span>
                        </div>
                        {displayed_key.requirements.barter_items.length > 0 && (
                          <div className="flex flex-wrap items-center gap-1.5 pt-1">
                            {displayed_key.requirements.barter_items.map((barter_part) => (
                              <button
                                key={barter_part.slug}
                                type="button"
                                onClick={() => set_active_tool_slug(barter_part.slug)}
                                className="emil-press inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-2 py-1 text-[10px] text-white tabular-nums hover:border-[var(--border-strong)]"
                              >
                                <MetaforgeItemImage
                                  icon_slug={barter_part.icon}
                                  alt_text={barter_part.name}
                                  className="h-4 w-4 shrink-0"
                                />
                                {barter_part.quantity}× {barter_part.name}
                              </button>
                            ))}
                            {displayed_key.requirements.barter_cash_usd > 0 && (
                              <span className="rounded-md border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-2 py-1 font-mono-code text-[10px] text-emerald-400 tabular-nums">
                                +${displayed_key.requirements.barter_cash_usd.toLocaleString()}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="space-y-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-panel)] p-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-white">
                          <Compass className="h-3.5 w-3.5 text-[#8bff63]" />
                          Where to find
                        </span>
                        <span
                          className={`rounded border px-2 py-0.5 text-[10px] font-medium ${get_obtainment_badge_style(displayed_key.requirements.obtainment.method_kind)}`}
                        >
                          {displayed_key.requirements.obtainment.badge_label}
                        </span>
                      </div>

                      <p className="text-[11px] text-[var(--text-secondary)]">
                        {get_obtainment_short_summary(displayed_key.requirements.obtainment)}
                      </p>

                      <div className="space-y-1">
                        {(show_all_obtainment_spots
                          ? displayed_key.requirements.obtainment.possible_locations
                          : displayed_key.requirements.obtainment.possible_locations.slice(0, 4)
                        ).map((location_entry, loc_index) => (
                          <button
                            key={`${location_entry.map_id}-${location_entry.heist_slug ?? loc_index}`}
                            type="button"
                            onClick={() =>
                              on_open_map_focus({
                                map_id: location_entry.map_id,
                                heist_slug: location_entry.heist_slug,
                                key_slot_id: displayed_key.key_slot_id,
                                mode: location_entry.heist_slug
                                  ? 'target_building'
                                  : 'key_obtainment',
                              })
                            }
                            className="emil-card-hover flex w-full cursor-pointer items-center justify-between gap-2 rounded-md border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-2.5 py-1.5 text-left text-[11px]"
                          >
                            <span className="flex min-w-0 items-center gap-1.5 font-medium text-white">
                              <span className="truncate">{location_entry.location_name}</span>
                              {location_entry.safe_key_slug !== null && (
                                <span className="shrink-0 rounded border border-[#67f835]/35 bg-[#67f835]/10 px-1 py-0.5 font-mono-code text-[8px] font-semibold text-[#8bff63]">
                                  GREEN SAFE
                                </span>
                              )}
                            </span>
                            <span className="shrink-0 font-mono-code text-[10px] text-[var(--text-secondary)]">
                              Map
                            </span>
                          </button>
                        ))}
                      </div>

                      {displayed_key.requirements.obtainment.possible_locations.length > 4 && (
                        <button
                          type="button"
                          onClick={() => set_show_all_obtainment_spots((prev) => !prev)}
                          className="emil-press inline-flex w-full cursor-pointer items-center justify-center gap-1 rounded-md border border-[var(--border-subtle)] py-1 text-[10px] font-medium text-[var(--text-secondary)] hover:text-white"
                        >
                          <ChevronDown
                            className={`h-3.5 w-3.5 ${show_all_obtainment_spots ? 'rotate-180' : ''}`}
                          />
                          {show_all_obtainment_spots
                            ? 'Show less'
                            : `+${displayed_key.requirements.obtainment.possible_locations.length - 4} more`}
                        </button>
                      )}
                    </div>

                    <div className="overflow-hidden rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-panel)]">
                      <button
                        type="button"
                        onClick={() => set_show_key_notes((prev) => !prev)}
                        className="emil-press flex w-full cursor-pointer items-center justify-between px-3.5 py-2 text-left text-[11px] font-medium text-[var(--text-secondary)] hover:bg-white/[0.03] hover:text-white"
                      >
                        <span>Notes</span>
                        <ChevronDown
                          className={`h-3.5 w-3.5 text-[var(--text-muted)] ${show_key_notes ? 'rotate-180' : ''}`}
                        />
                      </button>
                      {show_key_notes && (
                        <div className="space-y-1.5 border-t border-[var(--border-subtle)] px-3.5 py-2.5">
                          <p className="prose-measure text-xs text-zinc-300">
                            {displayed_key.in_game_description}
                          </p>
                          <ul className="space-y-1 text-xs text-[var(--text-secondary)]">
                            {displayed_key.inside_verified_notes.map((note, note_index) => (
                              <li key={note_index} className="flex gap-2">
                                <span className="text-[var(--text-muted)]">·</span>
                                <span>{note}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })()}
        </div>
      </div>

      <MetaforgeItemDetailDrawer
        item_slug={active_tool_slug}
        on_close={() => set_active_tool_slug(null)}
        on_select_item_slug={set_active_tool_slug}
      />
    </section>
  );
}
