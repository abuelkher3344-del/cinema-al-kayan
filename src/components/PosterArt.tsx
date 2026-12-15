import { useState } from 'react';
import { Clapperboard, Film, Tv, Sparkles, Compass } from 'lucide-react';
import type { MediaItem } from '../types/cinema';

interface PosterArtProps {
  item: MediaItem;
  className?: string;
  compact?: boolean;
}

export function PosterArt({ item, className = '', compact = false }: PosterArtProps) {
  const [imgError, setImgError] = useState(false);

  const KindIcon =
    item.kind === 'series'
      ? Tv
      : item.kind === 'play'
        ? Sparkles
        : item.kind === 'documentary'
          ? Compass
          : item.kind === 'program'
            ? Clapperboard
            : Film;

  if (item.posterUrl && !imgError) {
    return (
      <div
        className={`relative overflow-hidden bg-[#121826] ${className}`}
        style={{
          background: `linear-gradient(155deg, ${item.accentFrom} 0%, ${item.accentTo} 100%)`,
        }}
      >
        <img
          src={item.posterUrl}
          alt={item.title}
          loading="lazy"
          onError={() => setImgError(true)}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B0F17] via-transparent to-black/25" />
      </div>
    );
  }

  return (
    <div
      className={`relative flex flex-col justify-between overflow-hidden p-4 select-none ${className}`}
      style={{
        background: `radial-gradient(circle at 20% 18%, rgba(229,169,60,0.22), transparent 52%), linear-gradient(155deg, ${item.accentFrom} 0%, ${item.accentTo} 100%)`,
      }}
    >
      <div className="flex items-center justify-between text-white/75">
        <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-black/30 backdrop-blur-sm border border-white/10">
          <KindIcon className="h-4 w-4 text-[#E5A93C]" />
        </span>
        <span className="rounded-lg bg-black/35 px-2 py-0.5 text-xs font-bold text-[#F8FAFC] border border-white/10">
          {item.year}
        </span>
      </div>

      <div className="my-auto py-3 text-center">
        <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full border border-[#E5A93C]/35 bg-black/25 text-[#E5A93C]">
          <KindIcon className="h-6 w-6" />
        </div>
        {!compact && (
          <p className="line-clamp-2 text-sm font-extrabold leading-snug text-white drop-shadow">
            {item.title}
          </p>
        )}
      </div>

      <div className="flex items-center justify-between text-[11px] font-semibold text-white/70">
        <span className="truncate">{item.genres[0] || 'سينما الكيان'}</span>
        <span>★ {item.rating.toFixed(1)}</span>
      </div>
    </div>
  );
}
