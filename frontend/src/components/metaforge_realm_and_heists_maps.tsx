import React, { useState } from 'react';
import {
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Camera,
  Bell,
  Clock,
  Building2,
  Shield,
} from 'lucide-react';
import type {
  MetaforgeHeistRecord,
  MetaforgeReferenceBundle,
} from '../../../backend/src/knowledge_database_types.ts';
import { MetaforgeItemImage } from './metaforge_item_image.tsx';
import { MetaforgeItemDetailDrawer } from './metaforge_item_detail_drawer.tsx';

function build_hexagon_points(center_x: number, center_y: number, radius: number): string {
  const points: string[] = [];
  for (let corner_index = 0; corner_index < 6; corner_index += 1) {
    const angle_radians = ((60 * corner_index - 30) * Math.PI) / 180;
    const corner_x = center_x + radius * Math.cos(angle_radians);
    const corner_y = center_y + radius * Math.sin(angle_radians);
    points.push(`${corner_x.toFixed(2)},${corner_y.toFixed(2)}`);
  }
  return points.join(' ');
}

const REALM_TIER_FILL: Record<number, string> = {
  1: 'rgba(51, 65, 85, 0.72)',
  2: 'rgba(14, 116, 144, 0.42)',
  3: 'rgba(180, 83, 9, 0.44)',
};

const REALM_TIER_STROKE: Record<number, string> = {
  1: '#64748b',
  2: '#38bdf8',
  3: '#fbbf24',
};

const BUILDING_BADGE_COLOR: Record<string, string> = {
  reservoir: '#22d3ee',
  laboratory: '#c084fc',
  'arms-factory': '#f87171',
  'gear-factory': '#60a5fa',
  bunker: '#facc15',
  'abandoned-checkpoint': '#fb923c',
  'black-market': '#34d399',
  'power-line': '#94a3b8',
};

interface MetaforgeDesertStateHexMapProps {
  realm: MetaforgeReferenceBundle['realm'];
}

export function MetaforgeDesertStateHexMap({
  realm,
}: MetaforgeDesertStateHexMapProps): React.ReactElement {
  const [zoom_scale, set_zoom_scale] = useState<number>(1.0);
  const [selected_district_id, set_selected_district_id] = useState<number>(realm.districts[0]?.id ?? 0);
  const [active_building_index, set_active_building_index] = useState<number | null>(null);

  const hex_radius = realm.hex_radius > 0 ? realm.hex_radius : 0.585;
  const padding = 2.6;

  let min_x = Number.POSITIVE_INFINITY;
  let max_x = Number.NEGATIVE_INFINITY;
  let min_y = Number.POSITIVE_INFINITY;
  let max_y = Number.NEGATIVE_INFINITY;

  for (const district of realm.districts) {
    for (const hex of district.hexes) {
      const plot_x = hex.at[0];
      const plot_y = -hex.at[1];
      if (plot_x < min_x) min_x = plot_x;
      if (plot_x > max_x) max_x = plot_x;
      if (plot_y < min_y) min_y = plot_y;
      if (plot_y > max_y) max_y = plot_y;
    }
  }
  for (const hub of realm.locations) {
    for (const hex_coord of hub.hexes) {
      const plot_x = hex_coord[0];
      const plot_y = -hex_coord[1];
      if (plot_x < min_x) min_x = plot_x;
      if (plot_x > max_x) max_x = plot_x;
      if (plot_y < min_y) min_y = plot_y;
      if (plot_y > max_y) max_y = plot_y;
    }
  }

  const viewbox_x = min_x - padding;
  const viewbox_y = min_y - padding;
  const viewbox_width = max_x - min_x + padding * 2;
  const viewbox_height = max_y - min_y + padding * 2;

  const active_building =
    active_building_index !== null ? realm.buildings[active_building_index] ?? null : null;
  const active_building_type = active_building
    ? realm.building_types[active_building.type] ?? null
    : null;
  const covered_hex_set = new Set<number>(active_building?.covers ?? []);
  const selected_district =
    realm.districts.find((district) => district.id === selected_district_id) ?? realm.districts[0];
  const selected_tier_info = selected_district
    ? realm.tiers.find((tier_entry) => tier_entry.tier === selected_district.tier) ?? null
    : null;

  const handle_zoom = (delta: number) => {
    set_zoom_scale((prev) => Math.max(0.75, Math.min(2.4, Number((prev + delta).toFixed(2)))));
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--hud-border)] bg-[var(--hud-panel)] px-4 py-2.5 text-xs">
        <div className="flex flex-wrap items-center gap-3 text-slate-300">
          <span className="font-semibold text-white">
            Desert State Hex Map (MetaForge Realm Build {realm.build})
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-sm bg-slate-500" /> Tier I
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-sm bg-sky-500" /> Tier II
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-sm bg-amber-500" /> Tier III
          </span>
          <span className="text-slate-400">Click a building dot to highlight buff coverage</span>
        </div>

        <div className="inline-flex items-center rounded-lg border border-[var(--hud-border)] bg-[var(--hud-inset)]">
          <button
            type="button"
            onClick={() => handle_zoom(-0.25)}
            aria-label="Zoom out hex map"
            className="cursor-pointer p-1.5 text-slate-300 hover:text-white"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <span className="min-w-11 text-center font-mono-code text-[11px] text-white">
            {Math.round(zoom_scale * 100)}%
          </span>
          <button
            type="button"
            onClick={() => handle_zoom(0.25)}
            aria-label="Zoom in hex map"
            className="cursor-pointer p-1.5 text-slate-300 hover:text-white"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => set_zoom_scale(1)}
            aria-label="Reset hex map zoom"
            className="cursor-pointer border-l border-[var(--hud-border)] p-1.5 text-slate-300 hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="blueprint-grid-bg relative overflow-auto rounded-xl border border-[var(--hud-border)]">
        <div style={{ width: `${zoom_scale * 100}%`, transition: 'width 160ms ease-out' }}>
          <svg
            viewBox={`${viewbox_x} ${viewbox_y} ${viewbox_width} ${viewbox_height}`}
            className="block h-auto w-full"
            role="img"
            aria-label="MetaForge Desert State hex grid map"
          >
            {realm.roads.map((road, road_index) => (
              <polyline
                key={`road-${road_index}`}
                points={road.line.map((pt) => `${pt[0]},${-pt[1]}`).join(' ')}
                fill="none"
                stroke="#475569"
                strokeWidth={0.28}
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity={0.75}
              />
            ))}

            {realm.districts.map((district) => {
              const is_district_selected = district.id === selected_district?.id;
              const base_fill = REALM_TIER_FILL[district.tier] ?? REALM_TIER_FILL[1];
              const base_stroke = REALM_TIER_STROKE[district.tier] ?? '#64748b';
              return (
                <g key={district.id}>
                  {district.hexes.map((hex) => {
                    const is_covered =
                      active_building !== null &&
                      active_building.district === district.id &&
                      covered_hex_set.has(hex.n);
                    return (
                      <polygon
                        key={`${district.id}-${hex.n}`}
                        points={build_hexagon_points(hex.at[0], -hex.at[1], hex_radius * 0.96)}
                        fill={is_covered ? 'rgba(250, 204, 21, 0.65)' : base_fill}
                        stroke={is_covered ? '#fef08a' : is_district_selected ? '#f8fafc' : base_stroke}
                        strokeWidth={is_covered ? 0.1 : is_district_selected ? 0.08 : 0.04}
                        className="cursor-pointer transition-colors hover:opacity-90"
                        onClick={() => set_selected_district_id(district.id)}
                      />
                    );
                  })}

                  {district.centerHexes.map((center_hex, center_index) => (
                    <polygon
                      key={`center-${district.id}-${center_index}`}
                      points={build_hexagon_points(center_hex[0], -center_hex[1], hex_radius * 0.95)}
                      fill="rgba(244, 63, 94, 0.45)"
                      stroke="#fda4af"
                      strokeWidth={0.07}
                      pointerEvents="none"
                    />
                  ))}
                </g>
              );
            })}

            {realm.locations.map((hub) => (
              <g key={hub.id}>
                {hub.hexes.map((hex_coord, hub_hex_index) => (
                  <polygon
                    key={`${hub.id}-${hub_hex_index}`}
                    points={build_hexagon_points(hex_coord[0], -hex_coord[1], hex_radius * 0.96)}
                    fill="rgba(16, 185, 129, 0.35)"
                    stroke="#34d399"
                    strokeWidth={0.08}
                  />
                ))}
                <text
                  x={hub.at[0]}
                  y={-hub.at[1] - 1.1}
                  textAnchor="middle"
                  fill="#a7f3d0"
                  fontSize={1.05}
                  fontWeight={700}
                  fontFamily="Space Grotesk, sans-serif"
                  paintOrder="stroke"
                  stroke="#0f172a"
                  strokeWidth={0.35}
                >
                  {hub.name}
                </text>
              </g>
            ))}

            {realm.buildings.map((building, building_index) => {
              const color = BUILDING_BADGE_COLOR[building.type] ?? '#e2e8f0';
              const is_active = active_building_index === building_index;
              return (
                <circle
                  key={`bld-${building_index}`}
                  cx={building.at[0]}
                  cy={-building.at[1]}
                  r={is_active ? 0.56 : 0.4}
                  fill={color}
                  stroke={is_active ? '#ffffff' : '#0f172a'}
                  strokeWidth={is_active ? 0.14 : 0.08}
                  className="cursor-pointer"
                  onMouseEnter={() => set_active_building_index(building_index)}
                  onClick={() => {
                    set_active_building_index(building_index);
                    set_selected_district_id(building.district);
                  }}
                />
              );
            })}

            {realm.districts.map((district) => (
              <text
                key={`label-${district.id}`}
                x={district.center[0]}
                y={-district.center[1] + 0.3}
                textAnchor="middle"
                fill="#f8fafc"
                fontSize={1.25}
                fontWeight={700}
                fontFamily="Space Grotesk, sans-serif"
                paintOrder="stroke"
                stroke="#0f172a"
                strokeWidth={0.42}
                pointerEvents="none"
              >
                {district.name}
              </text>
            ))}
          </svg>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {selected_district && (
          <div className="rounded-xl border border-[var(--hud-border)] bg-[var(--hud-panel)] p-3.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-white">{selected_district.name}</h3>
              <span className="rounded border border-sky-400/40 bg-sky-500/15 px-2 py-0.5 font-mono-code text-[10px] text-sky-200">
                Tier {selected_tier_info?.symbol ?? selected_district.tier}
              </span>
            </div>
            <dl className="mt-2 grid grid-cols-2 gap-1.5 font-mono-code text-[11px] text-slate-300">
              <div className="flex justify-between rounded bg-[var(--hud-inset)] px-2 py-1">
                <dt className="text-slate-500">Hexes</dt>
                <dd>{selected_district.hex_count}</dd>
              </div>
              <div className="flex justify-between rounded bg-[var(--hud-inset)] px-2 py-1">
                <dt className="text-slate-500">Fence bonus</dt>
                <dd>+{Math.round(selected_district.fence * 100)}%</dd>
              </div>
              {selected_tier_info && (
                <>
                  <div className="flex justify-between rounded bg-[var(--hud-inset)] px-2 py-1">
                    <dt className="text-slate-500">Plot</dt>
                    <dd>${selected_tier_info.plotPrice.toLocaleString()}</dd>
                  </div>
                  <div className="flex justify-between rounded bg-[var(--hud-inset)] px-2 py-1">
                    <dt className="text-slate-500">Settlement</dt>
                    <dd>${selected_tier_info.settlementPrice.toLocaleString()}</dd>
                  </div>
                  <div className="flex justify-between rounded bg-[var(--hud-inset)] px-2 py-1">
                    <dt className="text-slate-500">Launder</dt>
                    <dd>{Math.round(selected_tier_info.laundering * 100)}%</dd>
                  </div>
                  <div className="flex justify-between rounded bg-[var(--hud-inset)] px-2 py-1">
                    <dt className="text-slate-500">Clan bet</dt>
                    <dd>${selected_tier_info.clanBetMin.toLocaleString()}</dd>
                  </div>
                </>
              )}
            </dl>
          </div>
        )}

        <div className="rounded-xl border border-[var(--hud-border)] bg-[var(--hud-panel)] p-3.5 text-xs">
          {active_building && active_building_type ? (
            <>
              <div className="flex items-center justify-between gap-2">
                <h3 className="flex items-center gap-1.5 text-sm font-semibold text-white">
                  <Building2 className="h-4 w-4 text-amber-300" />
                  {active_building_type.name}
                </h3>
                <span className="font-mono-code text-[11px] text-amber-300">
                  Covers {active_building.covers.length} hexes
                </span>
              </div>
              <p className="mt-1.5 text-slate-300">{active_building_type.bonus}</p>
              <div className="mt-2 font-mono-code text-[10px] text-slate-400">
                Highlighted in yellow on the map · District:{' '}
                {realm.districts.find((d) => d.id === active_building.district)?.name ??
                  active_building.district}
              </div>
            </>
          ) : (
            <div className="flex h-full items-center gap-2 text-slate-400">
              <Shield className="h-4 w-4 shrink-0 text-sky-400" />
              Hover or click any of the {realm.buildings.length} colored infrastructure building
              dots to highlight its exact buff-coverage hexes.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

interface MetaforgeLootyBayHeistsMapProps {
  heists: MetaforgeHeistRecord[];
  on_inspect_dossier: (entity_id: string) => void;
}

export function MetaforgeLootyBayHeistsMap({
  heists,
  on_inspect_dossier,
}: MetaforgeLootyBayHeistsMapProps): React.ReactElement {
  const plottable_heists = heists.filter(
    (heist) => typeof heist.lat === 'number' && typeof heist.lng === 'number'
  );
  const heist_types = Array.from(new Set(plottable_heists.map((h) => h.type))).sort();

  const [zoom_scale, set_zoom_scale] = useState<number>(1.0);
  const [selected_type, set_selected_type] = useState<string>('ALL');
  const [selected_slug, set_selected_slug] = useState<string>(plottable_heists[0]?.slug ?? '');
  const [active_item_slug, set_active_item_slug] = useState<string | null>(null);

  let min_x = Number.POSITIVE_INFINITY;
  let max_x = Number.NEGATIVE_INFINITY;
  let min_y = Number.POSITIVE_INFINITY;
  let max_y = Number.NEGATIVE_INFINITY;
  for (const heist of plottable_heists) {
    const plot_x = heist.lng!;
    const plot_y = -heist.lat!;
    if (plot_x < min_x) min_x = plot_x;
    if (plot_x > max_x) max_x = plot_x;
    if (plot_y < min_y) min_y = plot_y;
    if (plot_y > max_y) max_y = plot_y;
  }

  const padding = 75;
  const viewbox_x = min_x - padding;
  const viewbox_y = min_y - padding;
  const viewbox_width = max_x - min_x + padding * 2;
  const viewbox_height = max_y - min_y + padding * 2;

  const visible_heists = plottable_heists.filter(
    (heist) => selected_type === 'ALL' || heist.type === selected_type
  );
  const selected_heist =
    plottable_heists.find((heist) => heist.slug === selected_slug) ?? visible_heists[0] ?? null;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--hud-border)] bg-[var(--hud-panel)] px-4 py-2.5 text-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => set_selected_type('ALL')}
            className={`cursor-pointer rounded-full border px-2.5 py-0.5 ${
              selected_type === 'ALL'
                ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                : 'border-[var(--hud-border)] text-slate-300'
            }`}
          >
            All {plottable_heists.length}
          </button>
          {heist_types.map((type_name) => (
            <button
              key={type_name}
              type="button"
              onClick={() => set_selected_type(type_name)}
              className={`cursor-pointer rounded-full border px-2.5 py-0.5 capitalize ${
                selected_type === type_name
                  ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                  : 'border-[var(--hud-border)] text-slate-300'
              }`}
            >
              {type_name}
            </button>
          ))}
        </div>

        <div className="inline-flex items-center rounded-lg border border-[var(--hud-border)] bg-[var(--hud-inset)]">
          <button
            type="button"
            onClick={() => set_zoom_scale((prev) => Math.max(0.8, Number((prev - 0.25).toFixed(2))))}
            aria-label="Zoom out heists map"
            className="cursor-pointer p-1.5 text-slate-300 hover:text-white"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <span className="min-w-11 text-center font-mono-code text-[11px] text-white">
            {Math.round(zoom_scale * 100)}%
          </span>
          <button
            type="button"
            onClick={() => set_zoom_scale((prev) => Math.min(2.4, Number((prev + 0.25).toFixed(2))))}
            aria-label="Zoom in heists map"
            className="cursor-pointer p-1.5 text-slate-300 hover:text-white"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => set_zoom_scale(1)}
            aria-label="Reset heists map zoom"
            className="cursor-pointer border-l border-[var(--hud-border)] p-1.5 text-slate-300 hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="blueprint-grid-bg relative overflow-auto rounded-xl border border-[var(--hud-border)]">
          <div style={{ width: `${zoom_scale * 100}%`, transition: 'width 160ms ease-out' }}>
            <svg
              viewBox={`${viewbox_x} ${viewbox_y} ${viewbox_width} ${viewbox_height}`}
              className="block h-auto w-full"
              role="img"
              aria-label="MetaForge Looty Bay 28-heist coordinate map"
            >
              <line
                x1={viewbox_x}
                y1={0}
                x2={viewbox_x + viewbox_width}
                y2={0}
                stroke="rgba(148,163,184,0.2)"
                strokeWidth={1.5}
                strokeDasharray="10 8"
              />
              <line
                x1={0}
                y1={viewbox_y}
                x2={0}
                y2={viewbox_y + viewbox_height}
                stroke="rgba(148,163,184,0.2)"
                strokeWidth={1.5}
                strokeDasharray="10 8"
              />

              {visible_heists.map((heist) => {
                const plot_x = heist.lng!;
                const plot_y = -heist.lat!;
                const is_selected = selected_heist?.slug === heist.slug;
                const fill_color =
                  heist.type === 'bank'
                    ? '#f43f5e'
                    : heist.gear.length > 0
                      ? '#f59e0b'
                      : '#38bdf8';
                return (
                  <g
                    key={heist.id}
                    transform={`translate(${plot_x}, ${plot_y})`}
                    className="cursor-pointer"
                    onClick={() => set_selected_slug(heist.slug)}
                  >
                    {is_selected && (
                      <circle r={24} fill="rgba(250,204,21,0.22)" stroke="#facc15" strokeWidth={3} />
                    )}
                    <circle
                      r={is_selected ? 14 : 10}
                      fill={is_selected ? '#facc15' : fill_color}
                      stroke="#0f172a"
                      strokeWidth={3}
                    />
                    <text
                      x={0}
                      y={-18}
                      textAnchor="middle"
                      fill={is_selected ? '#fef08a' : '#f1f5f9'}
                      fontSize={16}
                      fontWeight={is_selected ? 700 : 600}
                      fontFamily="IBM Plex Sans, sans-serif"
                      paintOrder="stroke"
                      stroke="#0f172a"
                      strokeWidth={5}
                    >
                      {heist.name}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        <aside className="rounded-xl border border-[var(--hud-border)] bg-[var(--hud-panel)] p-4 text-xs">
          {selected_heist && (
            <div className="space-y-3">
              <div>
                <span className="rounded border border-sky-400/35 bg-sky-500/15 px-1.5 py-0.5 font-mono-code text-[10px] capitalize text-sky-200">
                  {selected_heist.type}
                </span>
                <h3 className="mt-1.5 text-lg font-bold text-white">{selected_heist.name}</h3>
                <p className="mt-1 leading-relaxed text-slate-300">{selected_heist.description}</p>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center font-mono-code text-[11px]">
                <div className="rounded border border-[var(--hud-border)] bg-[var(--hud-inset)] p-2">
                  <Camera className="mx-auto mb-0.5 h-3.5 w-3.5 text-amber-300" />
                  {selected_heist.security.cameras} cams
                </div>
                <div className="rounded border border-[var(--hud-border)] bg-[var(--hud-inset)] p-2">
                  <Bell className="mx-auto mb-0.5 h-3.5 w-3.5 text-rose-300" />
                  {selected_heist.security.alarms} alarms
                </div>
                <div className="rounded border border-[var(--hud-border)] bg-[var(--hud-inset)] p-2">
                  <Clock className="mx-auto mb-0.5 h-3.5 w-3.5 text-sky-300" />
                  {selected_heist.openSeconds ?? '—'}s
                </div>
              </div>

              {selected_heist.potential !== null && (
                <div className="rounded-lg border border-emerald-400/35 bg-emerald-500/10 p-2.5">
                  <div className="text-[10px] text-emerald-200/80">Potential haul</div>
                  <div className="font-mono-code text-lg font-bold text-emerald-300">
                    ${selected_heist.potential.toLocaleString()}
                  </div>
                  {selected_heist.guaranteed?.value && (
                    <div className="mt-0.5 font-mono-code text-[10px] text-emerald-200">
                      Guaranteed: ${selected_heist.guaranteed.value[0].toLocaleString()}–$
                      {selected_heist.guaranteed.value[1].toLocaleString()}
                    </div>
                  )}
                </div>
              )}

              {selected_heist.gear.length > 0 && (
                <div>
                  <div className="mb-1.5 text-[10px] font-semibold text-slate-400">
                    Required gear &amp; keys
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {selected_heist.gear.map((gear_item) => (
                      <button
                        key={gear_item.id}
                        type="button"
                        onClick={() => set_active_item_slug(gear_item.slug)}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded border border-amber-400/35 bg-amber-500/10 px-2 py-1 text-[11px] text-amber-100 hover:bg-amber-500/20"
                      >
                        <MetaforgeItemImage
                          icon_slug={gear_item.icon}
                          alt_text={gear_item.name}
                          className="h-5 w-5"
                        />
                        {gear_item.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {selected_heist.bestFind && (
                <button
                  type="button"
                  onClick={() => set_active_item_slug(selected_heist.bestFind!.slug)}
                  className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg border border-[var(--hud-border)] bg-[var(--hud-inset)] p-2.5 text-left hover:border-sky-400/50"
                >
                  <div className="flex items-center gap-2">
                    <MetaforgeItemImage
                      icon_slug={selected_heist.bestFind.icon}
                      alt_text={selected_heist.bestFind.name}
                      className="h-8 w-8"
                    />
                    <div>
                      <div className="text-[10px] text-slate-400">Best find</div>
                      <div className="font-semibold text-white">{selected_heist.bestFind.name}</div>
                    </div>
                  </div>
                  {selected_heist.bestFind.sell !== null && (
                    <span className="font-mono-code font-semibold text-emerald-300">
                      ${selected_heist.bestFind.sell.toLocaleString()}
                    </span>
                  )}
                </button>
              )}

              <div className="font-mono-code text-[10px] text-slate-500">
                MetaForge coords: ({selected_heist.lng}, {selected_heist.lat}) · not extracted Unity world coords
              </div>
            </div>
          )}
        </aside>
      </div>

      <MetaforgeItemDetailDrawer
        item_slug={active_item_slug}
        on_close={() => set_active_item_slug(null)}
        on_select_item_slug={set_active_item_slug}
        on_inspect_dossier={on_inspect_dossier}
      />
    </div>
  );
}
