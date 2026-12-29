import React, { useEffect, useState } from 'react';
import {
  Compass,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  KeyRound,
  AlertTriangle,
  Building2,
  Layers,
  X,
} from 'lucide-react';
import {
  MetaforgeDesertStateHexMap,
  MetaforgeLootyBayHeistsMap,
} from './metaforge_realm_and_heists_maps.tsx';
import { MetaforgeLiveMapsEmbed } from './metaforge_live_maps_embed.tsx';
import type {
  MetaforgeReferenceBundle,
  SchematicMapLayerDefinition,
} from '../../../backend/src/knowledge_database_types.ts';
import {
  fetch_metaforge_reference_bundle,
  fetch_schematic_maps,
} from '../services/companion_api_client.ts';

interface InteractiveWorldExplorerMapProps {
  highlighted_entity_id?: string | null;
  on_clear_highlight?: () => void;
  on_select_entity: (entity_id: string) => void;
}

const TIER_FILL_COLORS: Record<number, string> = {
  1: 'rgba(30, 58, 76, 0.55)',
  2: 'rgba(30, 64, 96, 0.62)',
  3: 'rgba(42, 74, 128, 0.68)',
};

const TIER_STROKE_COLORS: Record<number, string> = {
  1: '#64748b',
  2: '#38bdf8',
  3: '#f59e0b',
};

const MARKER_COLOR_BY_KIND: Record<string, string> = {
  city_portal: '#38bdf8',
  keyed_building: '#f59e0b',
  building: '#10b981',
  hub: '#e2e8f0',
  infrastructure: '#2dd4bf',
  npc: '#60a5fa',
  barter: '#fbbf24',
  cargo: '#fb923c',
  workbench: '#94a3b8',
  progression: '#34d399',
  bundle_only: '#64748b',
};

export function InteractiveWorldExplorerMap({
  highlighted_entity_id = null,
  on_clear_highlight,
  on_select_entity,
}: InteractiveWorldExplorerMapProps): React.ReactElement {
  const [maps, set_maps] = useState<SchematicMapLayerDefinition[]>([]);
  const [active_map_id, set_active_map_id] = useState<string>('MF-LIVE-MAPS');
  const [zoom_scale, set_zoom_scale] = useState<number>(1);
  const [show_links, set_show_links] = useState<boolean>(true);
  const [show_labels, set_show_labels] = useState<boolean>(true);
  const [keyed_only, set_keyed_only] = useState<boolean>(false);
  const [disclaimer, set_disclaimer] = useState<string>(
    'SCHEMATIC TOPOLOGY — NOT EXTRACTED UNITY COORDINATES'
  );
  const [reference_bundle, set_reference_bundle] = useState<MetaforgeReferenceBundle | null>(null);
  const realm_reference = reference_bundle?.realm ?? null;
  const [show_realm_panel, set_show_realm_panel] = useState<boolean>(false);

  useEffect(() => {
    void fetch_schematic_maps().then((payload) => {
      set_maps(payload.maps);
      set_disclaimer(payload.coordinate_disclaimer);
    });
    void fetch_metaforge_reference_bundle().then((bundle) => {
      set_reference_bundle(bundle);
    });
  }, []);

  useEffect(() => {
    if (!highlighted_entity_id || maps.length === 0) return;
    const owning_map = maps.find((map_item) =>
      map_item.markers.some((marker) => marker.entity_id === highlighted_entity_id) ||
      map_item.zones.some((zone) => zone.location_id === highlighted_entity_id)
    );
    if (owning_map) {
      set_active_map_id(owning_map.map_id);
      set_keyed_only(false);
    }
  }, [highlighted_entity_id, maps]);

  const current_map = maps.find((map_item) => map_item.map_id === active_map_id) ?? maps[0];

  const handle_zoom_change = (delta: number) => {
    set_zoom_scale((previous) => Math.max(0.75, Math.min(2.2, Number((previous + delta).toFixed(2)))));
  };

  if (!current_map) {
    return (
      <div className="rounded-xl border border-[var(--hud-border)] bg-[var(--hud-panel)] p-8 text-sm text-[var(--hud-text-secondary)]">
        Loading schematic world layers...
      </div>
    );
  }

  const zone_centers = new Map(
    current_map.zones.map((zone) => [zone.location_id, { x: zone.schematic_x, y: zone.schematic_y }])
  );
  const marker_centers = new Map(
    current_map.markers.map((marker) => [marker.entity_id, { x: marker.schematic_x, y: marker.schematic_y }])
  );

  const visible_markers = current_map.markers.filter((marker) => {
    if (keyed_only && current_map.map_id === 'MAP-LOOTY-BAY') {
      return marker.marker_kind === 'keyed_building';
    }
    return true;
  });

  const highlighted_marker = current_map.markers.find(
    (marker) => marker.entity_id === highlighted_entity_id
  );

  const is_metaforge_live = active_map_id === 'MF-LIVE-MAPS';
  const is_metaforge_realm = active_map_id === 'MF-REALM-HEX';
  const is_metaforge_heists = active_map_id === 'MF-HEISTS-MAP';
  const is_metaforge_mode = is_metaforge_live || is_metaforge_realm || is_metaforge_heists;

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--hud-border)] bg-[var(--hud-panel)] p-4">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <Compass className="h-5 w-5 text-sky-400" />
            <h2 className="text-xl font-semibold tracking-tight text-white">
              {is_metaforge_live
                ? 'MetaForge Live Interactive Maps (5 Maps · 2D/3D)'
                : is_metaforge_realm
                  ? 'Desert State Hex Map (Offline API)'
                  : is_metaforge_heists
                    ? 'Looty Bay Heists Map (Offline API)'
                    : current_map.map_name}
            </h2>
          </div>
          <p className="max-w-3xl text-sm text-[var(--hud-text-secondary)]">
            {is_metaforge_live ? (
              <>
                All 5 official interactive maps linked directly from{' '}
                <a
                  href="https://metaforge.app/rob-run/map"
                  target="_blank"
                  rel="noreferrer"
                  className="text-sky-400 hover:underline"
                >
                  metaforge.app/rob-run/map
                </a>{' '}
                (Looty Bay, Settlements, Sales Center, Lenny&apos;s Motel, Prison).
              </>
            ) : is_metaforge_realm
              ? 'Official MetaForge /api/rob-run/realm hex geometry: 10 districts, settlement hexes, 27 infrastructure buildings with buff coverage, 3 hubs, and 9 roads.'
              : is_metaforge_heists
                ? 'Official MetaForge /api/rob-run/heists relative coordinates across all 28 heists with security, haul values, and real item gear icons.'
                : current_map.notes}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 rounded-md border border-amber-400/40 bg-amber-500/15 px-3 py-1.5 text-xs font-medium text-amber-200">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
          <span className="font-mono-code">
            {is_metaforge_live
              ? 'LIVE METAFORGE EMBED — LOCAL PERSONAL USE'
              : is_metaforge_mode
                ? 'METAFORGE API GEOMETRY — NOT EXTRACTED UNITY COORDS'
                : disclaimer}
          </span>
        </div>
      </div>

      {highlighted_marker && !is_metaforge_mode && (
        <div className="flex items-center justify-between gap-2 rounded-lg border border-amber-400/60 bg-amber-500/15 px-4 py-2 text-xs text-amber-100">
          <span>
            Highlighted from Keys Vault:{' '}
            <strong className="font-semibold text-white">{highlighted_marker.label}</strong> (
            <span className="font-mono-code">{highlighted_marker.entity_id}</span>)
          </span>
          {on_clear_highlight && (
            <button
              type="button"
              onClick={on_clear_highlight}
              className="inline-flex cursor-pointer items-center gap-1 rounded border border-amber-300/40 px-2 py-0.5 hover:bg-white/10"
            >
              <X className="h-3 w-3" /> Clear
            </button>
          )}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="World map layers">
          <button
            type="button"
            role="tab"
            aria-selected={is_metaforge_live}
            onClick={() => {
              set_active_map_id('MF-LIVE-MAPS');
              set_zoom_scale(1);
            }}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors ${
              is_metaforge_live
                ? 'border-amber-400/70 bg-amber-500/20 text-amber-200'
                : 'border-[var(--hud-border)] bg-[var(--hud-panel)] text-[var(--hud-text-secondary)] hover:text-white'
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            MetaForge Live Maps (5)
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={is_metaforge_realm}
            onClick={() => {
              set_active_map_id('MF-REALM-HEX');
              set_zoom_scale(1);
            }}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors ${
              is_metaforge_realm
                ? 'border-amber-400/70 bg-amber-500/20 text-amber-200'
                : 'border-[var(--hud-border)] bg-[var(--hud-panel)] text-[var(--hud-text-secondary)] hover:text-white'
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            Desert State Hex Map (Offline API)
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={is_metaforge_heists}
            onClick={() => {
              set_active_map_id('MF-HEISTS-MAP');
              set_zoom_scale(1);
            }}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors ${
              is_metaforge_heists
                ? 'border-amber-400/70 bg-amber-500/20 text-amber-200'
                : 'border-[var(--hud-border)] bg-[var(--hud-panel)] text-[var(--hud-text-secondary)] hover:text-white'
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            Looty Bay Heists Map (Offline API)
          </button>
          {maps.map((map_option) => {
            const is_active = !is_metaforge_mode && map_option.map_id === current_map.map_id;
            return (
              <button
                key={map_option.map_id}
                role="tab"
                aria-selected={is_active}
                onClick={() => {
                  set_active_map_id(map_option.map_id);
                  set_zoom_scale(1);
                }}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors ${
                  is_active
                    ? 'border-sky-400/60 bg-sky-500/20 text-sky-200'
                    : 'border-[var(--hud-border)] bg-[var(--hud-panel)] text-[var(--hud-text-secondary)] hover:text-white'
                }`}
              >
                <Layers className="h-3.5 w-3.5" />
                {map_option.map_id === 'MAP-DESERT-STATE'
                  ? 'Schematic: Desert State'
                  : map_option.map_id === 'MAP-LOOTY-BAY'
                    ? 'Schematic: Looty Bay'
                    : 'Schematic: Hubs'}
              </button>
            );
          })}
        </div>

        {!is_metaforge_mode && (
        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--hud-border)] bg-[var(--hud-panel)] px-2.5 py-1.5 text-xs font-medium text-slate-300">
            <input
              type="checkbox"
              checked={show_links}
              onChange={(event) => set_show_links(event.target.checked)}
              className="accent-sky-400"
            />
            Corridors
          </label>
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--hud-border)] bg-[var(--hud-panel)] px-2.5 py-1.5 text-xs font-medium text-slate-300">
            <input
              type="checkbox"
              checked={show_labels}
              onChange={(event) => set_show_labels(event.target.checked)}
              className="accent-sky-400"
            />
            Labels
          </label>
          {current_map.map_id === 'MAP-LOOTY-BAY' && (
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--hud-border)] bg-[var(--hud-panel)] px-2.5 py-1.5 text-xs font-medium text-slate-300">
              <input
                type="checkbox"
                checked={keyed_only}
                onChange={(event) => set_keyed_only(event.target.checked)}
                className="accent-amber-400"
              />
              Keyed buildings only
            </label>
          )}
          <div className="inline-flex items-center rounded-lg border border-[var(--hud-border)] bg-[var(--hud-panel)]">
            <button
              type="button"
              onClick={() => handle_zoom_change(-0.25)}
              aria-label="Zoom out"
              className="cursor-pointer p-1.5 text-slate-300 hover:text-white"
            >
              <ZoomOut className="h-4 w-4" />
            </button>
            <span className="min-w-12 text-center font-mono-code text-xs text-white">
              {Math.round(zoom_scale * 100)}%
            </span>
            <button
              type="button"
              onClick={() => handle_zoom_change(0.25)}
              aria-label="Zoom in"
              className="cursor-pointer p-1.5 text-slate-300 hover:text-white"
            >
              <ZoomIn className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => set_zoom_scale(1)}
              aria-label="Reset zoom"
              className="cursor-pointer border-l border-[var(--hud-border)] p-1.5 text-slate-300 hover:text-white"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>
        </div>
        )}
      </div>

      {is_metaforge_live && (
        <MetaforgeLiveMapsEmbed
          on_switch_offline_tab={(tab_id) => set_active_map_id(tab_id)}
        />
      )}

      {is_metaforge_realm && realm_reference && (
        <MetaforgeDesertStateHexMap realm={realm_reference} />
      )}

      {is_metaforge_heists && reference_bundle && (
        <MetaforgeLootyBayHeistsMap
          heists={reference_bundle.heists}
          on_inspect_dossier={on_select_entity}
        />
      )}

      {!is_metaforge_mode && (
      <>
      <div className="blueprint-grid-bg relative overflow-auto rounded-xl border border-[var(--hud-border)]">
        <div style={{ width: `${zoom_scale * 100}%`, transition: 'width 180ms ease-out' }}>
          <svg
            viewBox={`0 0 ${current_map.viewbox_width} ${current_map.viewbox_height}`}
            className="block h-auto w-full"
            role="img"
            aria-label={`${current_map.map_name} schematic vector map`}
          >
            {current_map.zones.map((zone) => {
              const fill = TIER_FILL_COLORS[zone.tier] ?? 'rgba(30,58,76,0.55)';
              const stroke = TIER_STROKE_COLORS[zone.tier] ?? '#64748b';
              return (
                <polygon
                  key={zone.location_id}
                  points={zone.polygon}
                  fill={fill}
                  stroke={stroke}
                  strokeWidth={zone.tier === 3 ? 2.5 : 1.5}
                  className="cursor-pointer transition-opacity hover:opacity-85"
                  onClick={() => on_select_entity(zone.location_id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      on_select_entity(zone.location_id);
                    }
                  }}
                />
              );
            })}

            {show_links &&
              current_map.links.map((link, link_index) => {
                const start = zone_centers.get(link.from_id) ?? marker_centers.get(link.from_id);
                const end = zone_centers.get(link.to_id) ?? marker_centers.get(link.to_id);
                if (!start || !end) return null;
                return (
                  <line
                    key={`${link.from_id}-${link.to_id}-${link_index}`}
                    x1={start.x}
                    y1={start.y}
                    x2={end.x}
                    y2={end.y}
                    stroke="#94a3b8"
                    strokeWidth={1.5}
                    strokeDasharray="6 4"
                    opacity={0.4}
                    pointerEvents="none"
                  />
                );
              })}

            {show_labels &&
              current_map.zones.map((zone) => (
                <g key={`label-${zone.location_id}`} pointerEvents="none">
                  <text
                    x={zone.schematic_x}
                    y={zone.schematic_y - 4}
                    textAnchor="middle"
                    fill="#f8fafc"
                    fontSize={zone.tier === 3 ? 16 : 14}
                    fontWeight={600}
                    fontFamily="Space Grotesk, sans-serif"
                    paintOrder="stroke"
                    stroke="#0f172a"
                    strokeWidth={4}
                  >
                    {zone.label}
                  </text>
                  <text
                    x={zone.schematic_x}
                    y={zone.schematic_y + 13}
                    textAnchor="middle"
                    fill="#cbd5e1"
                    fontSize={10.5}
                    fontFamily="IBM Plex Sans, sans-serif"
                    paintOrder="stroke"
                    stroke="#0f172a"
                    strokeWidth={3.5}
                  >
                    {zone.sublabel}
                  </text>
                </g>
              ))}

            {visible_markers.map((marker) => {
              const marker_color = MARKER_COLOR_BY_KIND[marker.marker_kind] ?? '#e2e8f0';
              const is_portal = Boolean(marker.drill_map_id);
              const is_highlighted = marker.entity_id === highlighted_entity_id;
              return (
                <g
                  key={marker.entity_id}
                  transform={`translate(${marker.schematic_x}, ${marker.schematic_y})`}
                  onClick={(event) => {
                    event.stopPropagation();
                    on_select_entity(marker.entity_id);
                    if (marker.drill_map_id) {
                      set_active_map_id(marker.drill_map_id);
                      set_zoom_scale(1);
                    }
                  }}
                  className="cursor-pointer"
                  role="button"
                  tabIndex={0}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      on_select_entity(marker.entity_id);
                      if (marker.drill_map_id) {
                        set_active_map_id(marker.drill_map_id);
                      }
                    }
                  }}
                >
                  {is_highlighted && (
                    <>
                      <circle r={22} fill="rgba(250,204,21,0.22)" stroke="#facc15" strokeWidth={2.5} className="animate-pulse" />
                      <circle r={14} fill="none" stroke="#fde047" strokeWidth={1.6} />
                    </>
                  )}
                  <circle
                    r={is_portal ? 11 : marker.marker_kind === 'keyed_building' ? 7.5 : 6}
                    fill={is_highlighted ? '#facc15' : marker_color}
                    stroke="#0f172a"
                    strokeWidth={2}
                  />
                  {show_labels && (
                    <g transform={`translate(0, ${is_portal ? 24 : -13})`}>
                      <rect
                        x={-(marker.label.length * 3.05 + 7)}
                        y={-10}
                        width={marker.label.length * 6.1 + 14}
                        height={15}
                        rx={3}
                        fill={is_highlighted ? '#facc15' : 'rgba(15,23,42,0.92)'}
                        stroke={is_highlighted ? '#fef08a' : 'rgba(148,163,184,0.35)'}
                        strokeWidth={0.9}
                      />
                      <text
                        x={0}
                        y={1}
                        textAnchor="middle"
                        fill={is_highlighted ? '#0f172a' : '#f1f5f9'}
                        fontSize={9.4}
                        fontWeight={is_highlighted ? 700 : 500}
                        fontFamily="IBM Plex Sans, sans-serif"
                      >
                        {marker.label}
                      </text>
                    </g>
                  )}
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--hud-border)] bg-[var(--hud-panel)] px-4 py-3 text-xs text-slate-300">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
            <KeyRound className="h-3.5 w-3.5 text-amber-300" />
            Keyed building / barter
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
            <Building2 className="h-3.5 w-3.5 text-emerald-300" />
            Standard building / buff
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-sky-400" />
            Portal / NPC hub
          </span>
        </div>
        <span className="font-mono-code text-[11px] text-[var(--hud-text-secondary)]">
          Layer: {current_map.map_id} · Coord sys: {current_map.coordinate_system}
        </span>
      </div>
      </>
      )}

      {realm_reference && (
        <div className="rounded-xl border border-[var(--hud-border)] bg-[var(--hud-panel)]">
          <button
            type="button"
            onClick={() => set_show_realm_panel((prev) => !prev)}
            className="flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3 text-left text-sm font-semibold text-white hover:bg-white/[0.03]"
          >
            <span>
              MetaForge Realm Tiers, Building Bonuses (8) &amp; Conquest Venues (
              {realm_reference.conquest.length})
            </span>
            <span className="font-mono-code text-[11px] font-normal text-amber-300">
              MetaForge Realm Build {realm_reference.build} ·{' '}
              {show_realm_panel ? 'Hide' : 'Expand'}
            </span>
          </button>

          {show_realm_panel && (
            <div className="space-y-4 border-t border-[var(--hud-border)] p-4 text-xs">
              <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                {realm_reference.tiers.map((tier_info) => (
                  <div
                    key={tier_info.tier}
                    className="rounded-lg border border-[var(--hud-border)] bg-[var(--hud-inset)] p-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-white">{tier_info.name}</span>
                      <span className="font-mono-code text-amber-300">Tier {tier_info.symbol}</span>
                    </div>
                    <p className="mt-1 text-[11px] text-slate-400">{tier_info.description}</p>
                    <dl className="mt-2 space-y-1 font-mono-code text-[11px] text-slate-300">
                      <div className="flex justify-between">
                        <dt className="text-slate-500">Plot price</dt>
                        <dd>${tier_info.plotPrice.toLocaleString()}</dd>
                      </div>
                      <div className="flex justify-between">
                        <dt className="text-slate-500">Settlement</dt>
                        <dd>${tier_info.settlementPrice.toLocaleString()}</dd>
                      </div>
                      <div className="flex justify-between">
                        <dt className="text-slate-500">Laundering</dt>
                        <dd>{Math.round(tier_info.laundering * 100)}%</dd>
                      </div>
                      <div className="flex justify-between">
                        <dt className="text-slate-500">Clan bet min</dt>
                        <dd>${tier_info.clanBetMin.toLocaleString()}</dd>
                      </div>
                    </dl>
                  </div>
                ))}
              </div>

              <div>
                <h4 className="mb-2 font-semibold text-white">
                  Infrastructure building bonuses (8 types, {realm_reference.buildings.length} placed)
                </h4>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
                  {Object.entries(realm_reference.building_types).map(([type_key, type_info]) => (
                    <div
                      key={type_key}
                      className="rounded-lg border border-[var(--hud-border)] bg-[var(--hud-inset)] p-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-slate-100">{type_info.name}</span>
                        <span
                          className={`rounded px-1.5 py-0.5 text-[9px] font-medium ${
                            type_info.live
                              ? 'bg-emerald-500/15 text-emerald-300'
                              : 'bg-slate-500/20 text-slate-400'
                          }`}
                        >
                          {type_info.live ? 'Live' : 'WIP'}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-slate-400">{type_info.bonus}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h4 className="mb-2 font-semibold text-white">
                  Conquest venues ({realm_reference.conquest.length})
                </h4>
                <div className="overflow-x-auto rounded-lg border border-[var(--hud-border)]">
                  <table className="w-full min-w-[600px] border-collapse text-left text-[11px]">
                    <thead>
                      <tr className="border-b border-[var(--hud-border)] bg-[var(--hud-inset)] text-slate-400">
                        <th className="px-3 py-2">Venue</th>
                        <th className="px-3 py-2">Teams</th>
                        <th className="px-3 py-2 text-right">Min bet</th>
                        <th className="px-3 py-2 text-right">Cash reward</th>
                        <th className="px-3 py-2 text-right">Laundering</th>
                      </tr>
                    </thead>
                    <tbody>
                      {realm_reference.conquest.map((venue) => (
                        <tr
                          key={venue.key}
                          className="border-b border-white/5 last:border-b-0 hover:bg-white/[0.03]"
                        >
                          <td className="px-3 py-1.5 font-medium text-white">{venue.name}</td>
                          <td className="px-3 py-1.5 font-mono-code text-sky-300">{venue.teams}</td>
                          <td className="px-3 py-1.5 text-right font-mono-code text-amber-300">
                            ${venue.betMin.toLocaleString()}
                          </td>
                          <td className="px-3 py-1.5 text-right font-mono-code text-emerald-300">
                            ${venue.cashReward.toLocaleString()}
                          </td>
                          <td className="px-3 py-1.5 text-right font-mono-code text-slate-300">
                            {venue.laundering > 0 ? `${Math.round(venue.laundering * 100)}%` : '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
