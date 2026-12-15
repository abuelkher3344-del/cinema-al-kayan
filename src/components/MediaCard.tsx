import { Heart, Play, Star, Tv } from 'lucide-react';
import type { MediaItem } from '../types/cinema';
import { PosterArt } from './PosterArt';

interface MediaCardProps {
  item: MediaItem;
  isFavorite: boolean;
  onToggleFavorite: (id: string) => void;
  onOpenDetails: (item: MediaItem) => void;
  onQuickPlay: (item: MediaItem) => void;
}

function getAudioBadge(audioMode: MediaItem['audioMode']): { label: string; className: string } {
  switch (audioMode) {
    case 'dubbed':
      return {
        label: 'مدبلج',
        className: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/35',
      };
    case 'subtitled':
      return {
        label: 'مترجم',
        className: 'bg-sky-500/20 text-sky-300 border-sky-400/35',
      };
    case 'dubbed-subtitled':
      return {
        label: 'مدبلج ومترجم',
        className: 'bg-violet-500/20 text-violet-300 border-violet-400/35',
      };
    default:
      return {
        label: 'عربي أصلي',
        className: 'bg-amber-500/20 text-amber-300 border-amber-400/35',
      };
  }
}

function getKindLabel(kind: MediaItem['kind']): string {
  switch (kind) {
    case 'series':
      return 'مسلسل';
    case 'play':
      return 'مسرحية';
    case 'program':
      return 'برنامج';
    case 'documentary':
      return 'وثائقي';
    case 'live':
      return 'بث مباشر';
    default:
      return 'فيلم';
  }
}

export function MediaCard({
  item,
  isFavorite,
  onToggleFavorite,
  onOpenDetails,
  onQuickPlay,
}: MediaCardProps) {
  const audioBadge = getAudioBadge(item.audioMode);

  return (
    <article className="tv-focus-card group relative flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#121826] transition duration-200 hover:border-[#E5A93C]/50 hover:bg-[#172033]">
      <div className="relative aspect-[3/4] w-full overflow-hidden">
        <button
          type="button"
          onClick={() => onOpenDetails(item)}
          className="block h-full w-full text-right focus:outline-none"
          aria-label={`عرض تفاصيل ${item.title}`}
        >
          <PosterArt item={item} className="h-full w-full" compact />
        </button>

        {/* Top Badges */}
        <div className="pointer-events-none absolute inset-x-2.5 top-2.5 flex items-start justify-between gap-2">
          <span
            className={`rounded-lg border px-2 py-0.5 text-[11px] font-extrabold backdrop-blur-sm ${audioBadge.className}`}
          >
            {audioBadge.label}
          </span>

          {item.ramadanYear ? (
            <span className="rounded-lg bg-[#E5A93C] px-2 py-0.5 text-[11px] font-black text-[#0B0F17]">
              رمضان {item.ramadanYear}
            </span>
          ) : item.isNew2026 ? (
            <span className="rounded-lg bg-rose-500 px-2 py-0.5 text-[11px] font-black text-white">
              جديد 2026
            </span>
          ) : (
            <span className="rounded-lg bg-black/55 px-2 py-0.5 text-[11px] font-bold text-slate-200 backdrop-blur-sm">
              {getKindLabel(item.kind)}
            </span>
          )}
        </div>

        {/* Favorite Button */}
        <button
          type="button"
          onClick={() => onToggleFavorite(item.id)}
          aria-label={isFavorite ? `إزالة ${item.title} من المفضلة` : `إضافة ${item.title} إلى المفضلة`}
          className={`absolute bottom-2.5 left-2.5 flex h-9 w-9 items-center justify-center rounded-full border backdrop-blur-md transition ${
            isFavorite
              ? 'border-rose-400 bg-rose-500 text-white'
              : 'border-white/20 bg-black/55 text-slate-200 hover:bg-rose-500/80 hover:text-white'
          }`}
        >
          <Heart className={`h-4 w-4 ${isFavorite ? 'fill-current' : ''}`} />
        </button>

        {/* Quick Play Overlay Button */}
        <button
          type="button"
          onClick={() => onQuickPlay(item)}
          aria-label={`تشغيل فوري: ${item.title}`}
          className="absolute bottom-2.5 right-2.5 flex items-center gap-1.5 rounded-full bg-[#E5A93C] px-3 py-1.5 text-xs font-black text-[#0B0F17] shadow-lg transition hover:bg-[#f2bb54]"
        >
          <Play className="h-3.5 w-3.5 fill-current" />
          <span>تشغيل</span>
        </button>
      </div>

      {/* Info Footer */}
      <button
        type="button"
        onClick={() => onOpenDetails(item)}
        className="flex flex-1 flex-col justify-between gap-2 p-3.5 text-right"
      >
        <div>
          <h3 className="line-clamp-1 text-sm font-extrabold text-white group-hover:text-[#E5A93C]">
            {item.title}
          </h3>
          <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-400">
            {item.synopsis}
          </p>
        </div>

        <div className="flex items-center justify-between pt-1 text-[11px] font-semibold text-slate-400">
          <span className="inline-flex items-center gap-1 text-amber-300">
            <Star className="h-3.5 w-3.5 fill-current" />
            {item.rating.toFixed(1)}
          </span>
          <span className="inline-flex items-center gap-1">
            {item.episodes && item.episodes.length > 0 && <Tv className="h-3.5 w-3.5 text-[#E5A93C]" />}
            {item.duration}
          </span>
        </div>
      </button>
    </article>
  );
}
