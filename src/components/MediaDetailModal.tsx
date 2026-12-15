import { useEffect } from 'react';
import {
  Clapperboard,
  Heart,
  Play,
  Radio,
  Star,
  Tv,
  Users,
  X,
  Zap,
} from 'lucide-react';
import type { Actor, Episode, MediaItem, PlayerEngineId } from '../types/cinema';
import { ACTORS_BY_ID } from '../data/actors';
import { PosterArt } from './PosterArt';

interface MediaDetailModalProps {
  item: MediaItem;
  isFavoriteMedia: boolean;
  favoriteEpisodeIds: string[];
  onToggleFavoriteMedia: (id: string) => void;
  onToggleFavoriteEpisode: (episodeId: string) => void;
  onPlay: (item: MediaItem, engine: PlayerEngineId, episode?: Episode) => void;
  onOpenActor: (actor: Actor) => void;
  onClose: () => void;
}

export function MediaDetailModal({
  item,
  isFavoriteMedia,
  favoriteEpisodeIds,
  onToggleFavoriteMedia,
  onToggleFavoriteEpisode,
  onPlay,
  onOpenActor,
  onClose,
}: MediaDetailModalProps) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const actors = item.actorIds.map((id) => ACTORS_BY_ID[id]).filter(Boolean);
  const episodes = item.episodes || [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 backdrop-blur-sm sm:p-6">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={item.title}
        className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border border-white/15 bg-[#0F1522] shadow-2xl"
      >
        {/* Top Hero Section */}
        <div
          className="relative flex flex-col gap-5 border-b border-white/10 p-5 sm:flex-row sm:p-6"
          style={{
            background: `linear-gradient(135deg, ${item.accentFrom}99 0%, #0F1522 80%)`,
          }}
        >
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق نافذة العمل"
            className="absolute top-4 left-4 flex h-10 w-10 items-center justify-center rounded-2xl border border-white/20 bg-black/50 text-white hover:bg-white/15"
          >
            <X className="h-5 w-5" />
          </button>

          <div className="mx-auto h-56 w-40 shrink-0 overflow-hidden rounded-2xl border border-white/15 shadow-xl sm:mx-0">
            <PosterArt item={item} className="h-full w-full" />
          </div>

          <div className="flex flex-1 flex-col justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2 pl-12">
                <span className="rounded-lg bg-[#E5A93C] px-2.5 py-0.5 text-xs font-black text-[#0B0F17]">
                  {item.year}
                </span>
                {item.ramadanYear && (
                  <span className="rounded-lg bg-amber-500/20 border border-amber-400/40 px-2.5 py-0.5 text-xs font-bold text-amber-200">
                    موسم رمضان {item.ramadanYear}
                  </span>
                )}
                <span className="inline-flex items-center gap-1 rounded-lg bg-black/40 px-2.5 py-0.5 text-xs font-bold text-amber-300">
                  <Star className="h-3.5 w-3.5 fill-current" />
                  {item.rating.toFixed(1)}
                </span>
                <span className="rounded-lg bg-black/40 px-2.5 py-0.5 text-xs font-semibold text-slate-200">
                  {item.duration}
                </span>
              </div>

              <h2 className="mt-3 text-2xl font-black text-white sm:text-3xl">{item.title}</h2>
              <p className="mt-1 text-xs font-semibold text-slate-300">{item.englishTitle}</p>
              <p className="mt-3 text-sm leading-relaxed text-slate-200">{item.synopsis}</p>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {item.genres.map((genre) => (
                  <span
                    key={genre}
                    className="rounded-xl border border-white/10 bg-black/35 px-2.5 py-1 text-xs font-bold text-slate-200"
                  >
                    {genre}
                  </span>
                ))}
              </div>
            </div>

            {/* Action Buttons: 3 Players + Favorite */}
            <div className="flex flex-wrap items-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => onPlay(item, 'hls', episodes[0])}
                className="inline-flex items-center gap-2 rounded-2xl bg-[#E5A93C] px-4 py-2.5 text-xs font-black text-[#0B0F17] shadow-lg transition hover:bg-[#f2bb54]"
              >
                <Radio className="h-4 w-4" />
                <span>المشغّل 1: بث مباشر / HLS</span>
              </button>

              <button
                type="button"
                onClick={() => onPlay(item, 'media', episodes[0])}
                className="inline-flex items-center gap-2 rounded-2xl border border-sky-400/40 bg-sky-500/20 px-4 py-2.5 text-xs font-extrabold text-sky-200 transition hover:bg-sky-500/30"
              >
                <Clapperboard className="h-4 w-4" />
                <span>المشغّل 2: وسائط وملفات</span>
              </button>

              <button
                type="button"
                onClick={() => onPlay(item, 'fast', episodes[0])}
                className="inline-flex items-center gap-2 rounded-2xl border border-emerald-400/40 bg-emerald-500/20 px-4 py-2.5 text-xs font-extrabold text-emerald-200 transition hover:bg-emerald-500/30"
              >
                <Zap className="h-4 w-4" />
                <span>المشغّل 3: البديل السريع</span>
              </button>

              <button
                type="button"
                onClick={() => onToggleFavoriteMedia(item.id)}
                className={`inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-extrabold transition ${
                  isFavoriteMedia
                    ? 'bg-rose-500 text-white'
                    : 'border border-white/20 bg-black/40 text-white hover:bg-rose-500/80'
                }`}
              >
                <Heart className={`h-4 w-4 ${isFavoriteMedia ? 'fill-current' : ''}`} />
                <span>{isFavoriteMedia ? 'مضاف للمفضلة' : 'أضف للمفضلة'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Scrollable Body: Actors + Ordered Episodes */}
        <div className="flex-1 space-y-6 overflow-y-auto p-5 sm:p-6">
          {/* Linked Actors */}
          {actors.length > 0 && (
            <section>
              <h3 className="mb-3 flex items-center gap-2 text-sm font-extrabold text-white">
                <Users className="h-4 w-4 text-[#E5A93C]" />
                <span>طاقم النجوم والممثلين (اضغط لعرض كل أعمال النجم):</span>
              </h3>
              <div className="flex flex-wrap gap-2.5">
                {actors.map((actor) => (
                  <button
                    key={actor.id}
                    type="button"
                    onClick={() => onOpenActor(actor)}
                    className="inline-flex items-center gap-2 rounded-2xl border border-white/15 bg-[#161F30] px-3.5 py-2 text-xs font-bold text-white transition hover:border-[#E5A93C] hover:text-[#E5A93C]"
                  >
                    <span>{actor.name}</span>
                    <span className="text-[11px] text-slate-400">({actor.englishName})</span>
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* Ordered Episodes */}
          {episodes.length > 0 && (
            <section>
              <div className="mb-3 flex items-center justify-between">
                <h3 className="flex items-center gap-2 text-base font-black text-white">
                  <Tv className="h-5 w-5 text-[#E5A93C]" />
                  <span>جميع الحلقات مرتبة ({episodes.length} حلقة)</span>
                </h3>
                <span className="text-xs font-semibold text-slate-400">
                  اختر أي مشغّل للتشغيل الفوري أو احفظ الحلقة في المفضلة
                </span>
              </div>

              <div className="space-y-2.5">
                {episodes.map((ep) => {
                  const epFav = favoriteEpisodeIds.includes(ep.id);
                  return (
                    <div
                      key={ep.id}
                      className="flex flex-col justify-between gap-3 rounded-2xl border border-white/10 bg-[#141C2B] p-3.5 transition hover:border-[#E5A93C]/40 sm:flex-row sm:items-center"
                    >
                      <div className="flex items-start gap-3">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E5A93C]/15 text-sm font-black text-[#E5A93C] border border-[#E5A93C]/30">
                          {ep.number}
                        </span>
                        <div>
                          <h4 className="text-sm font-extrabold text-white">{ep.title}</h4>
                          <p className="mt-0.5 text-xs text-slate-400">
                            {ep.duration} • {ep.summary}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onPlay(item, 'hls', ep)}
                          className="inline-flex items-center gap-1 rounded-xl bg-[#E5A93C] px-3 py-1.5 text-xs font-black text-[#0B0F17] hover:bg-[#f2bb54]"
                        >
                          <Play className="h-3.5 w-3.5 fill-current" />
                          <span>مشغّل 1</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onPlay(item, 'media', ep)}
                          className="rounded-xl bg-[#1E293E] px-2.5 py-1.5 text-xs font-bold text-sky-200 hover:bg-[#283652]"
                        >
                          مشغّل 2
                        </button>
                        <button
                          type="button"
                          onClick={() => onPlay(item, 'fast', ep)}
                          className="rounded-xl bg-[#1E293E] px-2.5 py-1.5 text-xs font-bold text-emerald-200 hover:bg-[#283652]"
                        >
                          مشغّل 3
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleFavoriteEpisode(ep.id)}
                          aria-label={epFav ? 'إزالة الحلقة من المفضلة' : 'إضافة الحلقة للمفضلة'}
                          className={`flex h-8 w-8 items-center justify-center rounded-xl border transition ${
                            epFav
                              ? 'border-rose-400 bg-rose-500 text-white'
                              : 'border-white/15 bg-[#1E293E] text-slate-300 hover:bg-rose-500/80'
                          }`}
                        >
                          <Heart className={`h-4 w-4 ${epFav ? 'fill-current' : ''}`} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
