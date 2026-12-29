import React, { useEffect, useState } from 'react';
import { KeyRound, Package } from 'lucide-react';
import type { MetaforgeRarityLabel } from '../../../backend/src/knowledge_database_types.ts';

export const METAFORGE_RARITY_STYLE: Record<
  MetaforgeRarityLabel,
  {
    hex: string;
    bg_tint: string;
    border_tint: string;
    text_class: string;
  }
> = {
  Common: {
    hex: '#9A9894',
    bg_tint: 'linear-gradient(180deg, rgba(154,152,148,0.06) 0%, rgba(154,152,148,0.22) 100%)',
    border_tint: 'rgba(154,152,148,0.35)',
    text_class: 'text-[#b5b3af]',
  },
  Uncommon: {
    hex: '#67F835',
    bg_tint: 'linear-gradient(180deg, rgba(103,248,53,0.06) 0%, rgba(103,248,53,0.20) 100%)',
    border_tint: 'rgba(103,248,53,0.38)',
    text_class: 'text-[#67F835]',
  },
  Epic: {
    hex: '#E375FF',
    bg_tint: 'linear-gradient(180deg, rgba(227,117,255,0.07) 0%, rgba(227,117,255,0.22) 100%)',
    border_tint: 'rgba(227,117,255,0.40)',
    text_class: 'text-[#E375FF]',
  },
  Legendary: {
    hex: '#FFD500',
    bg_tint: 'linear-gradient(180deg, rgba(255,213,0,0.07) 0%, rgba(255,213,0,0.22) 100%)',
    border_tint: 'rgba(255,213,0,0.42)',
    text_class: 'text-[#FFD500]',
  },
  Exotic: {
    hex: '#E83030',
    bg_tint: 'linear-gradient(180deg, rgba(232,48,48,0.08) 0%, rgba(232,48,48,0.24) 100%)',
    border_tint: 'rgba(232,48,48,0.44)',
    text_class: 'text-[#ff5959]',
  },
  Unrated: {
    hex: '#94A3B8',
    bg_tint: 'linear-gradient(180deg, rgba(148,163,184,0.05) 0%, rgba(148,163,184,0.16) 100%)',
    border_tint: 'rgba(148,163,184,0.28)',
    text_class: 'text-slate-300',
  },
};

export function get_metaforge_item_image_url(icon_slug: string | null | undefined): string | null {
  if (!icon_slug) {
    return null;
  }
  // shortcut: hotlinks static.metaforge.app for local-only use; replace with licensed local assets before public publish
  return `https://static.metaforge.app/rob-run/items/${icon_slug}.webp`;
}

interface MetaforgeItemImageProps {
  icon_slug: string | null | undefined;
  alt_text: string;
  className?: string;
  fallback_kind?: 'item' | 'key';
}

export function MetaforgeItemImage({
  icon_slug,
  alt_text,
  className = 'h-14 w-14',
  fallback_kind = 'item',
}: MetaforgeItemImageProps): React.ReactElement {
  const [image_failed, set_image_failed] = useState<boolean>(false);
  const image_url = get_metaforge_item_image_url(icon_slug);

  useEffect(() => {
    set_image_failed(false);
  }, [icon_slug]);

  if (!image_url || image_failed) {
    const FallbackIcon = fallback_kind === 'key' ? KeyRound : Package;
    return (
      <span
        aria-label={alt_text}
        className={`inline-flex items-center justify-center text-slate-400 ${className}`}
      >
        <FallbackIcon className="h-3/5 w-3/5" />
      </span>
    );
  }

  return (
    <img
      src={image_url}
      alt={alt_text}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => set_image_failed(true)}
      className={`object-contain ${className}`}
    />
  );
}
