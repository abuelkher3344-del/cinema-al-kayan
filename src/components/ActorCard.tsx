import { Film, Heart, UserRound } from 'lucide-react';
import type { Actor } from '../types/cinema';

interface ActorCardProps {
  actor: Actor;
  worksCount: number;
  isFavorite: boolean;
  onToggleFavorite: (actorId: string) => void;
  onOpenActor: (actor: Actor) => void;
}

function regionLabel(region: Actor['region']): string {
  if (region === 'egyptian') return 'نجوم مصر';
  if (region === 'indian') return 'نجوم الهند';
  return 'نجوم الأجانب';
}

export function ActorCard({
  actor,
  worksCount,
  isFavorite,
  onToggleFavorite,
  onOpenActor,
}: ActorCardProps) {
  return (
    <article className="tv-focus-card group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-white/10 bg-[#121826] transition hover:border-[#E5A93C]/60 hover:bg-[#172033]">
      <div
        className="relative flex h-40 flex-col justify-between p-4"
        style={{
          background: `radial-gradient(circle at 80% 20%, rgba(229,169,60,0.22), transparent 55%), linear-gradient(145deg, ${actor.accentFrom} 0%, ${actor.accentTo} 100%)`,
        }}
      >
        <div className="flex items-center justify-between">
          <span className="rounded-lg bg-black/45 px-2.5 py-1 text-[11px] font-bold text-amber-200 border border-white/10">
            {regionLabel(actor.region)}
          </span>
          <button
            type="button"
            onClick={() => onToggleFavorite(actor.id)}
            aria-label={isFavorite ? `إزالة ${actor.name} من المفضلة` : `إضافة ${actor.name} إلى المفضلة`}
            className={`flex h-9 w-9 items-center justify-center rounded-full border transition ${
              isFavorite
                ? 'border-rose-400 bg-rose-500 text-white'
                : 'border-white/20 bg-black/45 text-slate-200 hover:bg-rose-500/80'
            }`}
          >
            <Heart className={`h-4 w-4 ${isFavorite ? 'fill-current' : ''}`} />
          </button>
        </div>

        <button
          type="button"
          onClick={() => onOpenActor(actor)}
          className="flex items-center gap-3 text-right"
        >
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-[#E5A93C]/50 bg-black/35 text-[#E5A93C]">
            <UserRound className="h-7 w-7" />
          </div>
          <div className="min-w-0">
            <h3 className="truncate text-base font-extrabold text-white group-hover:text-[#E5A93C]">
              {actor.name}
            </h3>
            <p className="truncate text-xs text-slate-300">{actor.englishName}</p>
          </div>
        </button>
      </div>

      <button
        type="button"
        onClick={() => onOpenActor(actor)}
        className="flex flex-1 flex-col justify-between gap-3 p-4 text-right"
      >
        <div>
          <p className="text-xs font-bold text-[#E5A93C]">{actor.roleLabel}</p>
          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-400">{actor.bio}</p>
        </div>

        <div className="flex items-center justify-between border-t border-white/10 pt-2.5 text-xs font-bold text-slate-300">
          <span className="inline-flex items-center gap-1.5">
            <Film className="h-4 w-4 text-[#E5A93C]" />
            <span>{worksCount} أعمال متاحة</span>
          </span>
          <span className="text-[#E5A93C]">عرض الأعمال ←</span>
        </div>
      </button>
    </article>
  );
}
