import React, { useState } from 'react';
import { ExternalLink, Maximize2, Minimize2, Box, Map as MapIcon } from 'lucide-react';

interface MetaforgeMapDefinition {
  id: string;
  label: string;
  subtitle: string;
  has_3d: boolean;
  url_2d: string;
  url_3d: string | null;
  preview_url: string | null;
}

const METAFORGE_MAPS: MetaforgeMapDefinition[] = [
  {
    id: 'looty-bay',
    label: 'Looty Bay',
    subtitle: 'Three islands · buildings, safes, ATMs, cameras, conquest',
    has_3d: true,
    url_2d: 'https://metaforge.app/rob-run/map/looty-bay',
    url_3d: 'https://metaforge.app/rob-run/map/looty-bay/3d',
    preview_url: 'https://static.metaforge.app/rob-run/maptiles-game/looty-bay/preview.webp',
  },
  {
    id: 'settlements',
    label: 'Settlements',
    subtitle: 'Global Desert State · 10 districts & bonuses',
    has_3d: false,
    url_2d: 'https://metaforge.app/rob-run/map/settlements',
    url_3d: null,
    preview_url: null,
  },
  {
    id: 'sales-center',
    label: 'Sales Center',
    subtitle: 'Desert hangars · buyer, informant, treasure',
    has_3d: true,
    url_2d: 'https://metaforge.app/rob-run/map/sales-center',
    url_3d: 'https://metaforge.app/rob-run/map/sales-center/3d',
    preview_url: 'https://static.metaforge.app/rob-run/maptiles-game/sales-center/preview.webp',
  },
  {
    id: 'lennys-motel',
    label: "Lenny's Motel",
    subtitle: 'Trader, money launderer, ATM & vehicles',
    has_3d: true,
    url_2d: 'https://metaforge.app/rob-run/map/lennys-motel',
    url_3d: 'https://metaforge.app/rob-run/map/lennys-motel/3d',
    preview_url: 'https://static.metaforge.app/rob-run/maptiles-game/lennys-motel/preview.webp',
  },
  {
    id: 'prison',
    label: 'Prison',
    subtitle: 'Tattoo Master, yard, gym & task board',
    has_3d: true,
    url_2d: 'https://metaforge.app/rob-run/map/prison',
    url_3d: 'https://metaforge.app/rob-run/map/prison/3d',
    preview_url: null,
  },
  {
    id: 'hub',
    label: 'All Maps Hub',
    subtitle: 'MetaForge ROB RUN maps overview',
    has_3d: false,
    url_2d: 'https://metaforge.app/rob-run/map',
    url_3d: null,
    preview_url: null,
  },
];

interface MetaforgeLiveMapsEmbedProps {
  on_switch_offline_tab: (tab_id: string) => void;
}

export function MetaforgeLiveMapsEmbed({
  on_switch_offline_tab,
}: MetaforgeLiveMapsEmbedProps): React.ReactElement {
  const [selected_map_id, set_selected_map_id] = useState<string>('looty-bay');
  const [view_dimension, set_view_dimension] = useState<'2d' | '3d'>('2d');
  const [is_tall, set_is_tall] = useState<boolean>(false);
  const [hidden_previews, set_hidden_previews] = useState<Record<string, boolean>>({});

  const selected_map =
    METAFORGE_MAPS.find((map_entry) => map_entry.id === selected_map_id) ?? METAFORGE_MAPS[0];
  const effective_dimension = selected_map.has_3d ? view_dimension : '2d';
  const active_embed_url =
    effective_dimension === '3d' && selected_map.url_3d
      ? selected_map.url_3d
      : selected_map.url_2d;

  const handle_select_map = (map_entry: MetaforgeMapDefinition) => {
    set_selected_map_id(map_entry.id);
    if (!map_entry.has_3d) {
      set_view_dimension('2d');
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-3 rounded-xl border border-[var(--hud-border)] bg-[var(--hud-panel)] p-3.5">
        <div className="flex flex-wrap items-center gap-2">
          {METAFORGE_MAPS.map((map_entry) => {
            const is_active = map_entry.id === selected_map.id;
            const show_preview = Boolean(map_entry.preview_url && !hidden_previews[map_entry.id]);
            return (
              <button
                key={map_entry.id}
                type="button"
                onClick={() => handle_select_map(map_entry)}
                title={map_entry.subtitle}
                className={`inline-flex cursor-pointer items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  is_active
                    ? 'border-amber-400/70 bg-amber-500/20 text-amber-100'
                    : 'border-[var(--hud-border)] bg-[var(--hud-inset)] text-slate-300 hover:border-slate-500 hover:text-white'
                }`}
              >
                {show_preview && map_entry.preview_url && (
                  <img
                    src={map_entry.preview_url}
                    alt={`${map_entry.label} thumbnail`}
                    referrerPolicy="no-referrer"
                    onError={() =>
                      set_hidden_previews((prev) => ({ ...prev, [map_entry.id]: true }))
                    }
                    className="h-5 w-7 rounded object-cover"
                  />
                )}
                <span>{map_entry.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--hud-border)] pt-2.5 text-xs">
          <div className="text-slate-300">
            <strong className="text-white">{selected_map.label}</strong>
            <span className="ml-2 text-slate-400">{selected_map.subtitle}</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg border border-[var(--hud-border)] bg-[var(--hud-inset)] p-0.5">
              <button
                type="button"
                onClick={() => set_view_dimension('2d')}
                className={`inline-flex cursor-pointer items-center gap-1 rounded px-2.5 py-1 font-medium ${
                  effective_dimension === '2d'
                    ? 'bg-sky-500/25 text-sky-200'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <MapIcon className="h-3.5 w-3.5" />
                2D
              </button>
              <button
                type="button"
                disabled={!selected_map.has_3d}
                onClick={() => set_view_dimension('3d')}
                className={`inline-flex items-center gap-1 rounded px-2.5 py-1 font-medium ${
                  effective_dimension === '3d'
                    ? 'cursor-pointer bg-sky-500/25 text-sky-200'
                    : selected_map.has_3d
                      ? 'cursor-pointer text-slate-400 hover:text-white'
                      : 'cursor-not-allowed text-slate-600'
                }`}
              >
                <Box className="h-3.5 w-3.5" />
                3D
              </button>
            </div>

            <button
              type="button"
              onClick={() => set_is_tall((prev) => !prev)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--hud-border)] bg-[var(--hud-inset)] px-2.5 py-1.5 text-slate-300 hover:text-white"
            >
              {is_tall ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
              {is_tall ? 'Standard height' : 'Expand height'}
            </button>

            <a
              href={active_embed_url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-sky-400/40 bg-sky-500/15 px-3 py-1.5 font-medium text-sky-200 hover:bg-sky-500/25"
            >
              Open on MetaForge
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-[var(--hud-border)] bg-[#0d1117]">
        {/* shortcut: embeds live metaforge.app maps via iframe for local personal use; switch to Offline API tabs if framing is blocked */}
        <iframe
          key={active_embed_url}
          src={active_embed_url}
          title={`MetaForge ${selected_map.label} ${effective_dimension.toUpperCase()} Map`}
          referrerPolicy="no-referrer"
          allow="fullscreen"
          className="block w-full border-0 bg-[#0d1117]"
          style={{ height: is_tall ? '90vh' : '78vh', minHeight: '680px' }}
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--hud-border)] bg-[var(--hud-panel)] px-4 py-2.5 text-xs text-slate-400">
        <span>
          Live map embedded directly from{' '}
          <a
            href="https://metaforge.app/rob-run/map"
            target="_blank"
            rel="noreferrer"
            className="text-sky-400 hover:underline"
          >
            metaforge.app/rob-run/map
          </a>{' '}
          (no tiles downloaded or copied locally).
        </span>
        <span className="flex flex-wrap items-center gap-2">
          If your browser blocks the frame, switch to:
          <button
            type="button"
            onClick={() => on_switch_offline_tab('MF-REALM-HEX')}
            className="cursor-pointer font-medium text-amber-300 hover:underline"
          >
            Offline Hex Map
          </button>
          ·
          <button
            type="button"
            onClick={() => on_switch_offline_tab('MF-HEISTS-MAP')}
            className="cursor-pointer font-medium text-amber-300 hover:underline"
          >
            Offline Heists Map
          </button>
        </span>
      </div>
    </div>
  );
}
