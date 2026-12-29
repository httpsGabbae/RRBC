import React, { useEffect, useState } from 'react';
import {
  KeyRound,
  Info,
  Search,
  MapPin,
  TrendingUp,
  Pin,
  FileSearch,
  AlertTriangle,
  ArrowUpDown,
} from 'lucide-react';
import type {
  KeyVaultEntry,
  KeyVaultFilterCategory,
  KeyVaultRarity,
} from '../../../backend/src/knowledge_database_types.ts';
import { fetch_keys_vault } from '../services/companion_api_client.ts';
import { MetaforgeItemImage } from './metaforge_item_image.tsx';

interface KeysVaultLootExplorerProps {
  on_locate_on_map: (building_entity_id: string) => void;
  on_inspect_dossier: (entity_id: string) => void;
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
  keys: KeyVaultEntry[];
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
    dot_class: 'bg-rose-500',
    label_class: 'text-rose-400',
    slot_border: 'border-rose-400/50 hover:border-rose-300',
    slot_bg: 'bg-gradient-to-br from-rose-500/20 via-slate-800/80 to-slate-900',
    card_header: 'bg-gradient-to-br from-rose-600/35 via-purple-900/25 to-[#1a202c]',
    pill_class: 'bg-rose-500/25 text-rose-200 border-rose-400/50',
    haul_class: 'haul-gradient-exotic',
    selected_ring: 'ring-2 ring-amber-400 border-amber-300 shadow-[0_0_20px_rgba(250,204,21,0.35)]',
  },
  LEGENDARY: {
    dot_class: 'bg-amber-400',
    label_class: 'text-amber-400',
    slot_border: 'border-amber-400/45 hover:border-amber-300',
    slot_bg: 'bg-gradient-to-br from-amber-500/18 via-slate-800/80 to-slate-900',
    card_header: 'bg-gradient-to-br from-amber-500/35 via-amber-900/20 to-[#1a202c]',
    pill_class: 'bg-amber-500/25 text-amber-200 border-amber-400/50',
    haul_class: 'haul-gradient-legendary',
    selected_ring: 'ring-2 ring-amber-300 border-amber-300 shadow-[0_0_20px_rgba(251,191,36,0.35)]',
  },
  EPIC: {
    dot_class: 'bg-purple-400',
    label_class: 'text-purple-400',
    slot_border: 'border-purple-400/40 hover:border-purple-300',
    slot_bg: 'bg-gradient-to-br from-purple-500/18 via-slate-800/80 to-slate-900',
    card_header: 'bg-gradient-to-br from-purple-500/35 via-indigo-900/20 to-[#1a202c]',
    pill_class: 'bg-purple-500/25 text-purple-200 border-purple-400/50',
    haul_class: 'haul-gradient-epic',
    selected_ring: 'ring-2 ring-purple-300 border-purple-300 shadow-[0_0_20px_rgba(192,132,252,0.35)]',
  },
  UNCOMMON: {
    dot_class: 'bg-emerald-400',
    label_class: 'text-emerald-400',
    slot_border: 'border-emerald-400/40 hover:border-emerald-300',
    slot_bg: 'bg-gradient-to-br from-emerald-500/18 via-slate-800/80 to-slate-900',
    card_header: 'bg-gradient-to-br from-emerald-500/30 via-teal-900/20 to-[#1a202c]',
    pill_class: 'bg-emerald-500/25 text-emerald-200 border-emerald-400/50',
    haul_class: 'haul-gradient-uncommon',
    selected_ring: 'ring-2 ring-emerald-300 border-emerald-300 shadow-[0_0_20px_rgba(52,211,153,0.35)]',
  },
};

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

export function KeysVaultLootExplorer({
  on_locate_on_map,
  on_inspect_dossier,
}: KeysVaultLootExplorerProps): React.ReactElement {
  const [vault, set_vault] = useState<VaultPayload | null>(null);
  const [search_text, set_search_text] = useState<string>('');
  const [active_category, set_active_category] = useState<'all' | KeyVaultFilterCategory>('all');
  const [area_name, set_area_name] = useState<string>('ALL');
  const [sort_by, set_sort_by] = useState<'rarity' | 'net_haul'>('rarity');
  const [hovered_key_id, set_hovered_key_id] = useState<string | null>(null);
  const [pinned_key_id, set_pinned_key_id] = useState<string>('KEY-BANK-GOLD-VAULT');
  const [show_info_popover, set_show_info_popover] = useState<boolean>(false);

  useEffect(() => {
    void fetch_keys_vault({
      query_text: search_text,
      filter_category: active_category,
      area_name,
      sort_by,
    }).then((payload) => {
      const typed = payload as VaultPayload;
      set_vault(typed);
    });
  }, [search_text, active_category, area_name, sort_by]);

  if (!vault) {
    return (
      <div className="rounded-xl border border-[var(--hud-border)] bg-[var(--hud-panel)] p-8 text-sm text-[var(--hud-text-secondary)]">
        Loading 36-key vault catalog...
      </div>
    );
  }

  const displayed_key =
    vault.keys.find((item) => item.key_slot_id === hovered_key_id) ??
    vault.keys.find((item) => item.key_slot_id === pinned_key_id) ??
    vault.keys[0] ??
    null;

  const is_hover_preview = Boolean(hovered_key_id && hovered_key_id !== pinned_key_id);

  const filter_tabs: Array<{ id: 'all' | KeyVaultFilterCategory; label: string; count: number }> = [
    { id: 'all', label: 'All', count: vault.counts.all },
    { id: 'room', label: 'Room', count: vault.counts.room },
    { id: 'safe', label: 'Safe', count: vault.counts.safe },
    { id: 'keycard', label: 'Keycard', count: vault.counts.keycard },
    { id: 'id_card', label: 'ID card', count: vault.counts.id_card },
    { id: 'bank', label: 'Bank', count: vault.counts.bank },
  ];

  const grouped_sections = RARITY_ORDER.map((rarity) => ({
    rarity,
    entries: vault.keys.filter((entry) => entry.rarity === rarity),
  })).filter((group) => group.entries.length > 0);

  return (
    <section className="flex flex-col gap-4">
      {/* Main dark tactical HUD container */}
      <div className="rounded-xl border border-[var(--hud-border)] bg-[var(--hud-panel)]/95 shadow-2xl backdrop-blur">
        {/* Top bar matching reference HUD */}
        <div className="relative flex flex-wrap items-center justify-between gap-3 border-b border-[var(--hud-border)] px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-amber-400/50 bg-amber-500/20 text-amber-300">
              <KeyRound className="h-4 w-4" />
            </span>
            <h2 className="text-lg font-semibold tracking-tight text-white">Keys</h2>
            <button
              type="button"
              onClick={() => set_show_info_popover((previous) => !previous)}
              aria-label="About haul estimates and attribution"
              className="cursor-pointer rounded-full p-1 text-[var(--hud-text-secondary)] hover:bg-white/10 hover:text-white"
            >
              <Info className="h-4 w-4" />
            </button>
          </div>
          <span className="font-mono-code text-[11px] text-[var(--hud-text-secondary)]">
            Hover to preview · Click to pin · Mini Drill = $18,000
          </span>

          {show_info_popover && (
            <div className="absolute top-14 left-5 z-20 max-w-md rounded-lg border border-[var(--hud-border-strong)] bg-[#141923] p-3.5 text-xs text-slate-300 shadow-2xl">
              <div className="font-semibold text-white">Data Provenance & Drill Math</div>
              <p className="mt-1 leading-relaxed">
                35 of 36 haul ranges match the reference clip (<span className="text-amber-300">COMMUNITY-REPORTED</span>);
                all 36 key identities, rarities, descriptions, buy/sell values, and the{' '}
                <span className="font-mono-code text-white">$18,000</span> Mini Drill cost are corroborated via{' '}
                <a href="https://metaforge.app" target="_blank" rel="noreferrer" className="text-sky-400 underline">
                  metaforge.app
                </a>{' '}
                public API. Slot <span className="font-mono-code">room-key-10</span> (Downtown North Convenience Store) was skipped in the video and stays honestly <span className="text-amber-300">unverified</span>.
              </p>
            </div>
          )}
        </div>

        {/* Search + Area + Sort controls */}
        <div className="flex flex-col gap-3 border-b border-[var(--hud-border)] px-5 py-3.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <label className="relative min-w-[220px] flex-1">
              <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[var(--hud-text-secondary)]" />
              <input
                type="search"
                value={search_text}
                onChange={(event) => set_search_text(event.target.value)}
                placeholder="Search keys or places"
                className="w-full rounded-lg border border-[var(--hud-border)] bg-[var(--hud-inset)] py-2 pr-3 pl-9 text-sm text-white placeholder:text-slate-500"
              />
            </label>
            <select
              value={area_name}
              onChange={(event) => set_area_name(event.target.value)}
              aria-label="Filter by area"
              className="rounded-lg border border-[var(--hud-border)] bg-[var(--hud-inset)] px-3 py-2 text-sm text-white"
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
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--hud-border)] bg-[var(--hud-inset)] px-3 py-2 text-xs font-medium text-slate-200 hover:border-amber-400/50"
            >
              <ArrowUpDown className="h-3.5 w-3.5 text-amber-300" />
              {sort_by === 'rarity' ? 'Rarity order' : 'Highest net haul'}
            </button>
          </div>

          {/* Inline Category Filter Tabs */}
          <div className="flex flex-wrap items-center gap-1.5 text-sm">
            {filter_tabs.map((tab) => {
              const is_selected = active_category === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => set_active_category(tab.id)}
                  className={`cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                    is_selected
                      ? 'bg-sky-500/20 text-sky-300 ring-1 ring-sky-400/50'
                      : 'text-[var(--hud-text-secondary)] hover:bg-white/5 hover:text-white'
                  }`}
                >
                  {tab.label}{' '}
                  <span className="ml-0.5 font-mono-code text-[11px] opacity-80">{tab.count}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Two-column split: 6-col rarity grid left + sticky live haul popover right */}
        <div className="grid grid-cols-1 gap-5 p-5 xl:grid-cols-[minmax(0,1fr)_390px]">
          {/* Left: Rarity-grouped square slot grid */}
          <div className="space-y-5">
            {sort_by === 'rarity' ? (
              grouped_sections.map((section) => {
                const meta = RARITY_META[section.rarity];
                return (
                  <div key={section.rarity} className="space-y-2.5">
                    <div className="flex items-center gap-2 text-xs font-semibold tracking-wider">
                      <span className={`h-2 w-2 rounded-full ${meta.dot_class}`} />
                      <span className={meta.label_class}>{section.rarity}</span>
                      <span className="font-mono-code text-[var(--hud-text-secondary)]">
                        {section.entries.length}
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 md:grid-cols-6">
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
                            title={`${entry.building_name} — ${entry.room_label} (${entry.area_name})`}
                            aria-label={`${entry.building_name} ${entry.room_label} ${entry.type_badge}`}
                            className={`group relative flex aspect-square cursor-pointer flex-col items-center justify-center rounded-lg border p-2 transition-all ${meta.slot_bg} ${
                              is_pinned || is_hovered ? meta.selected_ring : meta.slot_border
                            }`}
                          >
                            <MetaforgeItemImage
                              icon_slug={entry.icon_slug}
                              alt_text={`${entry.building_name} ${entry.type_badge}`}
                              fallback_kind="key"
                              className="h-12 w-12 transition-transform group-hover:scale-105"
                            />
                            {entry.usb_charges !== null && (
                              <span className="absolute top-1 right-1 rounded bg-sky-500/25 px-1 py-0.2 font-mono-code text-[8px] font-semibold text-sky-300 ring-1 ring-sky-400/40">
                                +{entry.usb_charges}
                              </span>
                            )}
                            {entry.haul_status === 'unverified' && (
                              <span className="absolute bottom-1 right-1 h-2 w-2 rounded-full bg-amber-400" />
                            )}
                            {is_pinned && (
                              <span className="absolute top-1 left-1 text-amber-300">
                                <Pin className="h-2.5 w-2.5" />
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="space-y-2.5">
                <div className="text-xs font-semibold text-amber-300">
                  Sorted by highest net haul ({vault.keys.length})
                </div>
                <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 md:grid-cols-6">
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
                        className={`relative flex aspect-square cursor-pointer flex-col items-center justify-center rounded-lg border p-2 ${meta.slot_bg} ${
                          is_pinned ? meta.selected_ring : meta.slot_border
                        }`}
                      >
                        <MetaforgeItemImage
                          icon_slug={entry.icon_slug}
                          alt_text={`${entry.building_name} ${entry.type_badge}`}
                          fallback_kind="key"
                          className="h-11 w-11"
                        />
                        <span className="mt-0.5 font-mono-code text-[9px] text-slate-200">
                          {entry.net_haul_max_usd !== null
                            ? format_compact_usd(entry.net_haul_max_usd)
                            : 'N/A'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {vault.keys.length === 0 && (
              <div className="rounded-lg border border-[var(--hud-border)] bg-[var(--hud-inset)] p-8 text-center text-sm text-[var(--hud-text-secondary)]">
                No keys match your search/area filter. Clear filters to view all 36 keys.
              </div>
            )}
          </div>

          {/* Right: Sticky Live Loot-Value Popover Card */}
          <div className="xl:sticky xl:top-20 xl:self-start">
            {displayed_key && (() => {
              const meta = RARITY_META[displayed_key.rarity];
              return (
                <div className="overflow-hidden rounded-xl border border-[var(--hud-border-strong)] bg-[#1a202c] shadow-2xl">
                  {/* Gradient Header */}
                  <div className={`flex items-start gap-4 border-b border-[var(--hud-border)] p-4 ${meta.card_header}`}>
                    <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-black/25 p-1.5">
                      <MetaforgeItemImage
                        icon_slug={displayed_key.icon_slug}
                        alt_text={`${displayed_key.building_name} ${displayed_key.type_badge}`}
                        fallback_kind="key"
                        className="h-16 w-16"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded bg-white/10 px-1.5 py-0.5 font-mono-code text-[10px] font-semibold text-slate-200">
                          {displayed_key.type_badge}
                        </span>
                        <span className={`rounded border px-1.5 py-0.5 font-mono-code text-[10px] font-semibold ${meta.pill_class}`}>
                          {displayed_key.rarity}
                        </span>
                        {displayed_key.usb_charges !== null && (
                          <span className="rounded border border-sky-400/50 bg-sky-500/20 px-1.5 py-0.5 font-mono-code text-[10px] font-semibold text-sky-300">
                            USB+{displayed_key.usb_charges}
                          </span>
                        )}
                      </div>

                      <h3 className="mt-2 text-xl font-bold leading-tight text-white">
                        {displayed_key.building_name}
                      </h3>
                      <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-300">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                        <span>
                          {displayed_key.room_label}, {displayed_key.area_name}
                          {displayed_key.area_name === 'Parkside' ? ' / Palmside*' : ''}
                        </span>
                      </div>
                      <div className="mt-2 flex items-center gap-1.5 text-[10px] font-mono-code text-slate-400">
                        <Pin className="h-3 w-3" />
                        {is_hover_preview ? 'Hover preview (click slot to pin)' : 'Pinned selection'}
                      </div>
                    </div>
                  </div>

                  {/* Recessed Haul Value Box */}
                  <div className="space-y-4 p-4">
                    <div className="rounded-lg border border-[var(--hud-border)] bg-[var(--hud-inset)] p-3.5">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="inline-flex items-center gap-1.5 text-slate-300">
                          <TrendingUp className="h-3.5 w-3.5 text-slate-400" />
                          {displayed_key.haul_label}
                        </span>
                        <span className="rounded border border-white/15 bg-white/5 px-2 py-0.5 font-mono-code text-[10px] text-slate-300">
                          {displayed_key.haul_status}
                        </span>
                      </div>

                      {displayed_key.haul_min_usd !== null && displayed_key.haul_max_usd !== null ? (
                        <>
                          <div className={`mt-2 text-3xl font-extrabold tracking-tight font-display ${meta.haul_class}`}>
                            {format_compact_usd(displayed_key.haul_min_usd)} –{' '}
                            {format_compact_usd(displayed_key.haul_max_usd)}
                          </div>
                          {displayed_key.mini_drills_required > 0 &&
                            displayed_key.net_haul_min_usd !== null &&
                            displayed_key.net_haul_max_usd !== null && (
                              <div className="mt-1.5 text-xs text-slate-300">
                                <span className="font-mono-code font-semibold text-white">
                                  {format_compact_usd(displayed_key.net_haul_min_usd)} –{' '}
                                  {format_compact_usd(displayed_key.net_haul_max_usd)}
                                </span>{' '}
                                after {displayed_key.mini_drills_required} Mini Drill
                                {displayed_key.mini_drills_required > 1 ? 's' : ''} (
                                {format_compact_usd(displayed_key.mini_drills_required * 18000)})
                              </div>
                            )}
                        </>
                      ) : (
                        <div className="mt-2 flex items-start gap-2 rounded border border-amber-400/30 bg-amber-500/10 p-2.5 text-xs text-amber-200">
                          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                          <span>
                            Unverified haul — cursor skipped this slot in reference video. Kept explicitly <code className="font-mono-code">null</code> (no guess).
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Vendor MetaForge Metadata */}
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[var(--hud-border)] bg-white/[0.03] px-3 py-2 text-xs text-slate-300">
                      <span>
                        Vendor sell:{' '}
                        <strong className="font-mono-code text-white">
                          {displayed_key.vendor_sell_usd !== null
                            ? `$${displayed_key.vendor_sell_usd.toLocaleString()}`
                            : 'unknown'}
                        </strong>
                      </span>
                      {displayed_key.vendor_buy_usd !== null && (
                        <span>
                          Buy:{' '}
                          <strong className="font-mono-code text-amber-300">
                            ${displayed_key.vendor_buy_usd.toLocaleString()}
                          </strong>
                        </span>
                      )}
                      <span className="font-mono-code text-[10px] text-slate-400">
                        {displayed_key.metaforge_slug}
                      </span>
                    </div>

                    {/* INSIDE & Prep */}
                    <div className="space-y-2 border-t border-[var(--hud-border)] pt-3">
                      <div className="text-[11px] font-semibold tracking-wider text-slate-400">
                        INSIDE &amp; VERIFIED PREP
                      </div>
                      <p className="text-xs italic text-slate-300">
                        &ldquo;{displayed_key.in_game_description}&rdquo;
                      </p>
                      <ul className="space-y-1 text-xs text-slate-300">
                        {displayed_key.inside_verified_notes.map((note, idx) => (
                          <li key={idx} className="flex gap-2">
                            <span className="text-sky-400">•</span>
                            <span>{note}</span>
                          </li>
                        ))}
                      </ul>
                      <div className="rounded border border-white/10 bg-black/20 px-2.5 py-1.5 text-[11px] text-slate-400">
                        <strong className="text-slate-300">Unknown:</strong> {displayed_key.unknown_details}
                      </div>
                    </div>

                    {/* 1-Click Actions (User A4) */}
                    <div className="grid grid-cols-1 gap-2 pt-1 sm:grid-cols-2">
                      <button
                        type="button"
                        onClick={() => on_locate_on_map(displayed_key.building_entity_id)}
                        className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-amber-500 px-3 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-400"
                      >
                        <MapPin className="h-3.5 w-3.5" />
                        Locate on map
                      </button>
                      <button
                        type="button"
                        onClick={() => on_inspect_dossier(displayed_key.key_slot_id)}
                        className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[var(--hud-border-strong)] bg-white/5 px-3 py-2 text-xs font-semibold text-white hover:bg-white/10"
                      >
                        <FileSearch className="h-3.5 w-3.5" />
                        Provenance dossier
                      </button>
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      </div>
    </section>
  );
}
