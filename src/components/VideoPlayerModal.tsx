import { useCallback, useEffect, useRef, useState } from 'react';
import Hls from 'hls.js';
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Clapperboard,
  ExternalLink,
  Heart,
  Maximize2,
  Minimize2,
  Radio,
  RefreshCw,
  X,
  Zap,
} from 'lucide-react';
import type { Episode, MediaItem, PlayerEngineId } from '../types/cinema';
import { fetchTmdbTrailerKey, fetchYoutubeVideoId } from '../services/externalApiService';

interface VideoPlayerModalProps {
  item: MediaItem;
  episode?: Episode;
  initialEngine: PlayerEngineId;
  tmdbApiKey: string;
  youtubeApiKey: string;
  autoNextEpisode: boolean;
  isFavoriteMedia: boolean;
  isFavoriteEpisode: boolean;
  onToggleFavoriteMedia: (id: string) => void;
  onToggleFavoriteEpisode: (episodeId: string) => void;
  onSwitchEpisode: (episode: Episode) => void;
  onEngineChange: (engine: PlayerEngineId) => void;
  onClose: () => void;
}

const ENGINE_TABS: Array<{
  id: PlayerEngineId;
  title: string;
  subtitle: string;
  icon: typeof Radio;
}> = [
  {
    id: 'hls',
    title: 'المشغّل الأول: بث مباشر / HLS',
    subtitle: 'محرك Hls.js التكيّفي للبث السلس',
    icon: Radio,
  },
  {
    id: 'media',
    title: 'المشغّل الثاني: الوسائط والملفات',
    subtitle: 'مشغّل HTML5 مع التحكم بالسرعة والجودة',
    icon: Clapperboard,
  },
  {
    id: 'fast',
    title: 'المشغّل الثالث: البديل السريع / التضمين',
    subtitle: 'سيرفر احتياطي منخفض التأخير + YouTube الرسمي',
    icon: Zap,
  },
];

export function VideoPlayerModal({
  item,
  episode,
  initialEngine,
  tmdbApiKey,
  youtubeApiKey,
  autoNextEpisode,
  isFavoriteMedia,
  isFavoriteEpisode,
  onToggleFavoriteMedia,
  onToggleFavoriteEpisode,
  onSwitchEpisode,
  onEngineChange,
  onClose,
}: VideoPlayerModalProps) {
  const [activeEngine, setActiveEngine] = useState<PlayerEngineId>(initialEngine);
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [fetchedYoutubeId, setFetchedYoutubeId] = useState<string | undefined>(undefined);
  const [manualYoutubeToggle, setManualYoutubeToggle] = useState<boolean | null>(null);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const streams = episode ? episode.streams : item.streams;
  const baseYoutubeId = episode?.streams.youtubeId || item.streams.youtubeId;
  const resolvedYoutubeId = baseYoutubeId || fetchedYoutubeId;
  const useYoutubeEmbed = manualYoutubeToggle ?? Boolean(resolvedYoutubeId);
  const episodes = item.episodes || [];
  const currentEpisodeIndex = episode
    ? episodes.findIndex((ep) => ep.id === episode.id)
    : -1;
  const prevEpisode = currentEpisodeIndex > 0 ? episodes[currentEpisodeIndex - 1] : undefined;
  const nextEpisode =
    currentEpisodeIndex >= 0 && currentEpisodeIndex < episodes.length - 1
      ? episodes[currentEpisodeIndex + 1]
      : undefined;

  const switchEngine = useCallback(
    (next: PlayerEngineId) => {
      setErrorMessage('');
      setActiveEngine(next);
      onEngineChange(next);
    },
    [onEngineChange],
  );

  // Resolve YouTube video ID automatically when API key is configured
  useEffect(() => {
    let cancelled = false;
    if (baseYoutubeId) return;

    const loadTrailer = async () => {
      let id: string | null = null;
      if (youtubeApiKey.trim()) {
        id = await fetchYoutubeVideoId(youtubeApiKey, streams.youtubeQuery);
      }
      if (!id && tmdbApiKey.trim()) {
        id = await fetchTmdbTrailerKey(tmdbApiKey, item.englishTitle || item.title, item.kind);
      }
      if (!cancelled && id) {
        setFetchedYoutubeId(id);
      }
    };

    void loadTrailer();
    return () => {
      cancelled = true;
    };
  }, [
    baseYoutubeId,
    item.englishTitle,
    item.kind,
    item.title,
    streams.youtubeQuery,
    tmdbApiKey,
    youtubeApiKey,
  ]);

  // Manage HLS.js and HTML5 Video Mounting
  useEffect(() => {
    const videoEl = videoRef.current;
    if (!videoEl) return;

    if (activeEngine === 'fast' && useYoutubeEmbed && resolvedYoutubeId) {
      return;
    }

    let hlsInstance: Hls | null = null;
    const clearErr = () => setErrorMessage('');
    videoEl.addEventListener('canplay', clearErr);

    const sourceUrl =
      activeEngine === 'hls'
        ? streams.hlsUrl
        : activeEngine === 'media'
          ? streams.mediaUrl
          : streams.fastUrl;

    const isHlsUrl = sourceUrl.toLowerCase().includes('.m3u8');

    if (activeEngine === 'hls' || isHlsUrl) {
      if (Hls.isSupported()) {
        hlsInstance = new Hls({
          enableWorker: true,
          lowLatencyMode: true,
          backBufferLength: 60,
        });
        hlsInstance.loadSource(sourceUrl);
        hlsInstance.attachMedia(videoEl);
        hlsInstance.on(Hls.Events.MANIFEST_PARSED, () => {
          videoEl.play().catch(() => {});
        });
        hlsInstance.on(Hls.Events.ERROR, (_evt, data) => {
          if (data.fatal) {
            if (data.type === Hls.ErrorTypes.NETWORK_ERROR) {
              hlsInstance?.startLoad();
            } else if (data.type === Hls.ErrorTypes.MEDIA_ERROR) {
              hlsInstance?.recoverMediaError();
            } else {
              setErrorMessage(
                'تعذّر تشغيل البث عبر المشغّل الأول (HLS). اضغط للتبديل الفوري إلى المشغّل الثاني.',
              );
            }
          }
        });
      } else if (videoEl.canPlayType('application/vnd.apple.mpegurl')) {
        videoEl.src = sourceUrl;
        videoEl.play().catch(() => {});
      } else {
        setErrorMessage('متصفحك لا يدعم HLS مباشرة، انتقل إلى المشغّل الثاني أو الثالث.');
      }
    } else {
      videoEl.src = sourceUrl;
      videoEl.playbackRate = playbackRate;
      videoEl.play().catch(() => {});
    }

    return () => {
      videoEl.removeEventListener('canplay', clearErr);
      if (hlsInstance) {
        hlsInstance.destroy();
      }
    };
  }, [activeEngine, playbackRate, resolvedYoutubeId, streams, useYoutubeEmbed]);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.playbackRate = playbackRate;
    }
  }, [playbackRate]);

  // Fullscreen state listener + Remote / Keyboard shortcuts
  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !document.fullscreenElement) {
        onClose();
      } else if (e.key === '1') {
        switchEngine('hls');
      } else if (e.key === '2') {
        switchEngine('media');
      } else if (e.key === '3') {
        switchEngine('fast');
      }
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('fullscreenchange', handleFsChange);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose, switchEngine]);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement && containerRef.current) {
        await containerRef.current.requestFullscreen();
      } else if (document.fullscreenElement) {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore fullscreen denial
    }
  };

  const handleVideoEnded = () => {
    if (autoNextEpisode && nextEpisode) {
      onSwitchEpisode(nextEpisode);
    }
  };

  const nextFallbackEngine: PlayerEngineId =
    activeEngine === 'hls' ? 'media' : activeEngine === 'media' ? 'fast' : 'hls';

  const youtubeSearchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(
    streams.youtubeQuery,
  )}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-2 backdrop-blur-md sm:p-5">
      <div
        ref={containerRef}
        role="dialog"
        aria-modal="true"
        aria-label={`مشغّل سينما الكيان: ${item.title}`}
        className="flex max-h-[96vh] w-full max-w-6xl flex-col overflow-hidden rounded-3xl border border-white/15 bg-[#0B0F17] shadow-2xl"
      >
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#111827] px-4 py-3">
          <div className="min-w-0">
            <h2 className="truncate text-base font-black text-white sm:text-lg">
              {item.title}
              {episode ? ` — ${episode.title}` : ''}
            </h2>
            <p className="text-xs text-slate-400">
              تبديل فوري بالريموت أو الأرقام (1 / 2 / 3) لتفادي التوقف أو البطء
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onToggleFavoriteMedia(item.id)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition ${
                isFavoriteMedia
                  ? 'bg-rose-500 text-white'
                  : 'bg-[#1A2234] text-slate-200 hover:bg-rose-500/80'
              }`}
            >
              <Heart className={`h-4 w-4 ${isFavoriteMedia ? 'fill-current' : ''}`} />
              <span className="hidden sm:inline">المفضلة</span>
            </button>

            {episode && (
              <button
                type="button"
                onClick={() => onToggleFavoriteEpisode(episode.id)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition ${
                  isFavoriteEpisode
                    ? 'bg-amber-500 text-[#0B0F17]'
                    : 'bg-[#1A2234] text-slate-200 hover:bg-amber-500/30'
                }`}
              >
                <Heart className={`h-4 w-4 ${isFavoriteEpisode ? 'fill-current' : ''}`} />
                <span className="hidden sm:inline">حفظ الحلقة</span>
              </button>
            )}

            <button
              type="button"
              onClick={toggleFullscreen}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#1A2234] px-3 py-2 text-xs font-bold text-slate-200 hover:bg-[#253048]"
            >
              {isFullscreen ? (
                <Minimize2 className="h-4 w-4 text-[#E5A93C]" />
              ) : (
                <Maximize2 className="h-4 w-4 text-[#E5A93C]" />
              )}
              <span className="hidden sm:inline">ملء الشاشة</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق المشغّل"
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-500/20 text-rose-300 hover:bg-rose-500 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* 3 Integrated Players Switcher Bar */}
        <div className="grid grid-cols-1 gap-2 border-b border-white/10 bg-[#0F1522] p-3 sm:grid-cols-3">
          {ENGINE_TABS.map((tab, index) => {
            const Icon = tab.icon;
            const active = activeEngine === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => switchEngine(tab.id)}
                className={`flex items-center justify-between gap-2 rounded-2xl border px-3.5 py-2.5 text-right transition ${
                  active
                    ? 'border-[#E5A93C] bg-[#E5A93C] text-[#0B0F17] shadow-lg'
                    : 'border-white/10 bg-[#172033] text-slate-200 hover:border-[#E5A93C]/50 hover:bg-[#1E2940]'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Icon className={`h-5 w-5 shrink-0 ${active ? 'text-[#0B0F17]' : 'text-[#E5A93C]'}`} />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-black">{tab.title}</p>
                    <p
                      className={`truncate text-[11px] ${
                        active ? 'text-[#0B0F17]/80 font-semibold' : 'text-slate-400'
                      }`}
                    >
                      {tab.subtitle}
                    </p>
                  </div>
                </div>
                <span
                  className={`shrink-0 rounded-lg px-2 py-0.5 text-[11px] font-black ${
                    active ? 'bg-[#0B0F17]/20 text-[#0B0F17]' : 'bg-black/40 text-slate-300'
                  }`}
                >
                  {index + 1}
                </span>
              </button>
            );
          })}
        </div>

        {/* Video Viewport */}
        <div className="relative flex-1 bg-black min-h-[260px] sm:min-h-[420px]">
          {activeEngine === 'fast' && useYoutubeEmbed && resolvedYoutubeId ? (
            <iframe
              title={item.title}
              src={`https://www.youtube-nocookie.com/embed/${resolvedYoutubeId}?autoplay=1&rel=0`}
              className="h-full min-h-[300px] w-full border-0 sm:min-h-[440px]"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
              allowFullScreen
            />
          ) : (
            <video
              ref={videoRef}
              controls
              playsInline
              autoPlay
              onEnded={handleVideoEnded}
              onError={() =>
                setErrorMessage(
                  'تعذّر تحميل هذا المصدر حالياً. اضغط «التبديل للمشغّل التالي» للتشغيل فوراً دون انتظار.',
                )
              }
              className="h-full max-h-[60vh] w-full bg-black object-contain"
            />
          )}

          {errorMessage && (
            <div className="absolute inset-x-4 bottom-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-400/50 bg-[#121826]/95 p-3.5 shadow-xl">
              <div className="flex items-center gap-2.5 text-xs font-bold text-amber-200">
                <AlertTriangle className="h-5 w-5 shrink-0 text-amber-400" />
                <span>{errorMessage}</span>
              </div>
              <button
                type="button"
                onClick={() => switchEngine(nextFallbackEngine)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#E5A93C] px-3.5 py-2 text-xs font-black text-[#0B0F17] hover:bg-[#f2bb54]"
              >
                <RefreshCw className="h-4 w-4" />
                <span>التبديل للمشغّل التالي فوراً</span>
              </button>
            </div>
          )}
        </div>

        {/* Bottom Controls: Speed, Engine-3 Switch, Episode Navigation */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 bg-[#111827] px-4 py-3">
          <div className="flex flex-wrap items-center gap-2">
            {activeEngine !== 'fast' || !useYoutubeEmbed ? (
              <div className="flex items-center gap-1 rounded-xl bg-[#1A2234] p-1">
                <span className="px-2 text-[11px] font-bold text-slate-400">السرعة:</span>
                {[1, 1.25, 1.5].map((rate) => (
                  <button
                    key={rate}
                    type="button"
                    onClick={() => setPlaybackRate(rate)}
                    className={`rounded-lg px-2 py-1 text-xs font-bold ${
                      playbackRate === rate
                        ? 'bg-[#E5A93C] text-[#0B0F17]'
                        : 'text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    {rate}x
                  </button>
                ))}
              </div>
            ) : null}

            {activeEngine === 'fast' && resolvedYoutubeId && (
              <button
                type="button"
                onClick={() => setManualYoutubeToggle(!useYoutubeEmbed)}
                className="rounded-xl bg-[#1A2234] px-3 py-1.5 text-xs font-bold text-emerald-300 hover:bg-[#232E45]"
              >
                {useYoutubeEmbed ? 'التبديل للبث الاحتياطي المباشر' : 'التبديل لتضمين YouTube الرسمي'}
              </button>
            )}

            <a
              href={youtubeSearchUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#1A2234] px-3 py-1.5 text-xs font-bold text-slate-200 hover:bg-[#232E45]"
            >
              <ExternalLink className="h-3.5 w-3.5 text-[#E5A93C]" />
              <span>العرض الرسمي على YouTube</span>
            </a>
          </div>

          {episodes.length > 0 && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={!prevEpisode}
                onClick={() => prevEpisode && onSwitchEpisode(prevEpisode)}
                className="inline-flex items-center gap-1 rounded-xl bg-[#1A2234] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#253048] disabled:opacity-40"
              >
                <ChevronRight className="h-4 w-4" />
                <span>الحلقة السابقة</span>
              </button>
              <button
                type="button"
                disabled={!nextEpisode}
                onClick={() => nextEpisode && onSwitchEpisode(nextEpisode)}
                className="inline-flex items-center gap-1 rounded-xl bg-[#E5A93C] px-3 py-1.5 text-xs font-black text-[#0B0F17] hover:bg-[#f2bb54] disabled:opacity-40"
              >
                <span>الحلقة التالية</span>
                <ChevronLeft className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
