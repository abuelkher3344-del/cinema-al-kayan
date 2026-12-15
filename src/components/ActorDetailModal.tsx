import { useEffect, useState } from 'react';
import { Film, Globe, Heart, Play, Sparkles, UserRound, X } from 'lucide-react';
import type { Actor, MediaItem } from '../types/cinema';
import { fetchTmdbActorCredits } from '../services/externalApiService';
import { PosterArt } from './PosterArt';

interface ActorDetailModalProps {
  actor: Actor;
  allMedia: MediaItem[];
  tmdbApiKey: string;
  isFavorite: boolean;
  onToggleFavorite: (actorId: string) => void;
  onSelectMedia: (item: MediaItem) => void;
  onPlayMedia: (item: MediaItem) => void;
  onClose: () => void;
}

type ActorWorkFilter = 'all' | 'movie' | 'series' | 'play-program';

export function ActorDetailModal({
  actor,
  allMedia,
  tmdbApiKey,
  isFavorite,
  onToggleFavorite,
  onSelectMedia,
  onPlayMedia,
  onClose,
}: ActorDetailModalProps) {
  const [filter, setFilter] = useState<ActorWorkFilter>('all');
  const [tmdbCredits, setTmdbCredits] = useState<
    Array<{ id: number; title: string; year: string; mediaType: string }>
  >([]);
  const [loadingTmdb, setLoadingTmdb] = useState(false);

  const actorWorks = allMedia.filter((item) => item.actorIds.includes(actor.id));
  const filteredWorks = actorWorks.filter((item) => {
    if (filter === 'all') return true;
    if (filter === 'movie') return item.kind === 'movie';
    if (filter === 'series') return item.kind === 'series';
    return item.kind === 'play' || item.kind === 'program' || item.kind === 'documentary';
  });

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleLoadTmdbCredits = async () => {
    if (!tmdbApiKey.trim()) return;
    setLoadingTmdb(true);
    try {
      const results = await fetchTmdbActorCredits(tmdbApiKey, actor.englishName || actor.name);
      setTmdbCredits(results);
    } finally {
      setLoadingTmdb(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 backdrop-blur-sm sm:p-6">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`أعمال الممثل ${actor.name}`}
        className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border border-white/15 bg-[#0F1522] shadow-2xl"
      >
        {/* Header Banner */}
        <div
          className="relative flex flex-col gap-4 border-b border-white/10 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6"
          style={{
            background: `linear-gradient(135deg, ${actor.accentFrom} 0%, #0F1522 85%)`,
          }}
        >
          <div className="flex items-start gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-[#E5A93C]/50 bg-black/40 text-[#E5A93C]">
              <UserRound className="h-9 w-9" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-2xl font-black text-white">{actor.name}</h2>
                <span className="rounded-lg bg-black/40 px-2.5 py-0.5 text-xs font-semibold text-slate-300">
                  {actor.englishName}
                </span>
              </div>
              <p className="mt-1 text-sm font-bold text-[#E5A93C]">{actor.roleLabel}</p>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-200">{actor.bio}</p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 self-end sm:self-start">
            <button
              type="button"
              onClick={() => onToggleFavorite(actor.id)}
              className={`inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-extrabold transition ${
                isFavorite
                  ? 'bg-rose-500 text-white'
                  : 'bg-black/45 text-white border border-white/20 hover:bg-rose-500/80'
              }`}
            >
              <Heart className={`h-4 w-4 ${isFavorite ? 'fill-current' : ''}`} />
              <span>{isFavorite ? 'في المفضلة' : 'إضافة للمفضلة'}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق نافذة الممثل"
              className="flex h-10 w-10 items-center justify-center rounded-2xl bg-black/45 text-white border border-white/20 hover:bg-white/15"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6">
          {/* Highlights */}
          <div className="mb-5 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-400">
              <Sparkles className="h-4 w-4 text-[#E5A93C]" />
              أبرز المحطات:
            </span>
            {actor.highlights.map((hl) => (
              <span
                key={hl}
                className="rounded-xl border border-white/10 bg-[#1A2234] px-3 py-1 text-xs font-bold text-slate-200"
              >
                {hl}
              </span>
            ))}
          </div>

          {/* Filter Tabs */}
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: 'all', label: `كل الأعمال (${actorWorks.length})` },
                  {
                    id: 'movie',
                    label: `الأفلام (${actorWorks.filter((w) => w.kind === 'movie').length})`,
                  },
                  {
                    id: 'series',
                    label: `المسلسلات (${actorWorks.filter((w) => w.kind === 'series').length})`,
                  },
                  {
                    id: 'play-program',
                    label: `المسرحيات والبرامج (${
                      actorWorks.filter(
                        (w) =>
                          w.kind === 'play' || w.kind === 'program' || w.kind === 'documentary',
                      ).length
                    })`,
                  },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`rounded-xl px-3.5 py-2 text-xs font-extrabold transition ${
                    filter === tab.id
                      ? 'bg-[#E5A93C] text-[#0B0F17]'
                      : 'bg-[#1A2234] text-slate-300 hover:bg-[#232E45]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {tmdbApiKey.trim() && (
              <button
                type="button"
                onClick={handleLoadTmdbCredits}
                disabled={loadingTmdb}
                className="inline-flex items-center gap-2 rounded-xl border border-sky-400/40 bg-sky-500/15 px-3.5 py-2 text-xs font-bold text-sky-200 hover:bg-sky-500/25 disabled:opacity-50"
              >
                <Globe className="h-4 w-4" />
                <span>{loadingTmdb ? 'جارٍ الجلب...' : 'جلب أعمال إضافية من TMDB'}</span>
              </button>
            )}
          </div>

          {/* Works List */}
          {filteredWorks.length === 0 ? (
            <div className="rounded-2xl border border-white/10 bg-[#121826] p-8 text-center text-sm text-slate-400">
              لا توجد أعمال ضمن هذا التصنيف حالياً. اختر «كل الأعمال» لعرض جميع أعمال النجم.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredWorks.map((item) => (
                <div
                  key={item.id}
                  className="flex gap-3 rounded-2xl border border-white/10 bg-[#121826] p-3 transition hover:border-[#E5A93C]/50"
                >
                  <button
                    type="button"
                    onClick={() => onSelectMedia(item)}
                    className="h-28 w-20 shrink-0 overflow-hidden rounded-xl"
                  >
                    <PosterArt item={item} className="h-full w-full" compact />
                  </button>
                  <div className="flex min-w-0 flex-1 flex-col justify-between">
                    <div>
                      <button
                        type="button"
                        onClick={() => onSelectMedia(item)}
                        className="line-clamp-2 text-right text-sm font-extrabold text-white hover:text-[#E5A93C]"
                      >
                        {item.title}
                      </button>
                      <p className="mt-1 text-[11px] font-semibold text-slate-400">
                        {item.year} • {item.duration}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => onPlayMedia(item)}
                        className="inline-flex items-center gap-1 rounded-xl bg-[#E5A93C] px-3 py-1.5 text-xs font-black text-[#0B0F17] hover:bg-[#f1b84e]"
                      >
                        <Play className="h-3.5 w-3.5 fill-current" />
                        <span>تشغيل</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onSelectMedia(item)}
                        className="inline-flex items-center gap-1 rounded-xl bg-[#1A2234] px-2.5 py-1.5 text-xs font-bold text-slate-200 hover:bg-[#253048]"
                      >
                        <Film className="h-3.5 w-3.5 text-[#E5A93C]" />
                        <span>التفاصيل</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Extra TMDB Credits if loaded */}
          {tmdbCredits.length > 0 && (
            <div className="mt-6 rounded-2xl border border-sky-500/30 bg-[#121826] p-4">
              <h3 className="mb-3 text-sm font-extrabold text-sky-300">
                أعمال إضافية من قاعدة بيانات TMDB:
              </h3>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {tmdbCredits.map((c) => (
                  <div
                    key={c.id}
                    className="flex items-center justify-between rounded-xl bg-[#1A2234] px-3 py-2 text-xs"
                  >
                    <span className="truncate font-bold text-white">{c.title}</span>
                    <span className="shrink-0 text-slate-400">
                      {c.mediaType} • {c.year}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
