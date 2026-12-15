import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Clapperboard,
  Film,
  Flame,
  Menu,
  MoonStar,
  Play,
  Radio,
  Search,
  Sparkles,
  Tv,
  Users,
  X,
} from 'lucide-react';
import type {
  Actor,
  ApiSettings,
  Episode,
  FavoritesState,
  ForeignGenre,
  MediaItem,
  PlayerEngineId,
  ProgramSubCategory,
  RamadanGenre,
  SectionId,
  SubscriptionConfig,
  WatchHistoryEntry,
} from './types/cinema';
import { ACTORS } from './data/actors';
import { CATALOG, RAMADAN_YEARS } from './data/catalog';
import {
  clearSubscription,
  loadApiSettings,
  loadFavorites,
  loadImportedItems,
  loadSubscription,
  loadWatchHistory,
  normalizeArabic,
  recordWatchHistory,
  saveApiSettings,
  saveFavorites,
  saveImportedItems,
  saveSubscription,
} from './services/storageService';
import { Sidebar } from './components/Sidebar';
import { MobileNav } from './components/MobileNav';
import { MediaCard } from './components/MediaCard';
import { ActorCard } from './components/ActorCard';
import { MediaDetailModal } from './components/MediaDetailModal';
import { ActorDetailModal } from './components/ActorDetailModal';
import { VideoPlayerModal } from './components/VideoPlayerModal';
import { SettingsView } from './components/SettingsView';
import { PosterArt } from './components/PosterArt';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const SECTION_TITLES: Record<SectionId, { title: string; subtitle: string }> = {
  home: {
    title: 'سينما الكيان — الواجهة الرئيسية',
    subtitle: 'منصتك العربية الشاملة للأفلام والمسلسلات ومواسم رمضان والبرامج والمسرحيات بـ 3 مشغّلات مدمجة.',
  },
  favorites: {
    title: 'المفضلة المحفوظة',
    subtitle: 'وصول سريع لجميع الأعمال والحلقات والممثلين المحفوظين محلياً على جهازك.',
  },
  'new-2026': {
    title: 'جديد إصدارات 2026',
    subtitle: 'أحدث الأعمال المصرية والأجنبية والهندية والتركية لعام 2026 مقسمة بوضوح.',
  },
  ramadan: {
    title: 'مواسم رمضان المصرية (2018 – 2026)',
    subtitle: 'كل موسم رمضاني في تبويب مستقل لآخر 9 سنوات مع فلترة سريعة حسب نوع العمل.',
  },
  egyptian: {
    title: 'الأفلام والمسلسلات المصرية',
    subtitle: 'أحدث الأفلام المصرية والكلاسيكيات الخالدة ومسلسلات خارج السباق الرمضاني.',
  },
  'programs-plays': {
    title: 'البرامج والمسرحيات المصرية',
    subtitle: 'برامج تلفزيونية، كوميديا وSitcom، وثائقيات ناشونال جيوغرافيك أبوظبي، وأشهر المسرحيات ومسرح مصر.',
  },
  turkish: {
    title: 'المحتوى التركي (مدبلج ومترجم)',
    subtitle: 'مسلسلات وأفلام تركية مميزة مع فلترة وتمييز واضح بين المدبلج والمترجم.',
  },
  indian: {
    title: 'المحتوى الهندي وبوليوود',
    subtitle: 'مسلسلات هندية مدبلجة وأفلام بوليوود مترجمة ومدبلجة بشارات واضحة.',
  },
  foreign: {
    title: 'الأفلام الأجنبية المترجمة',
    subtitle: 'باقات مستقلة لأفلام الأكشن والإثارة والمتعة والخيال العلمي والرعب المترجمة.',
  },
  actors: {
    title: 'قائمة الممثلين والنجوم',
    subtitle: 'نجوم مصر والهند والعالم (ممثلون وممثلات فقط) — افتح أي نجم لعرض جميع أعماله.',
  },
  'subscription-library': {
    title: 'مكتبة اشتراكي السنوي',
    subtitle: 'القنوات والأفلام والمسلسلات المستوردة مباشرة من اشتراك Xtream أو ملف M3U.',
  },
  settings: {
    title: 'الاشتراك السنوي والإعدادات',
    subtitle: 'ربط حساب Xtream Codes أو M3U، إعدادات TMDB/YouTube، وتخصيص شاشة التلفزيون.',
  },
};

export function App() {
  const [activeSection, setActiveSection] = useState<SectionId>('home');
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  // Persistent States
  const [favorites, setFavorites] = useState<FavoritesState>(() => loadFavorites());
  const [subscription, setSubscription] = useState<SubscriptionConfig>(() => loadSubscription());
  const [importedSubItems, setImportedSubItems] = useState<MediaItem[]>(() => loadImportedItems());
  const [tmdbItems, setTmdbItems] = useState<MediaItem[]>([]);
  const [apiSettings, setApiSettings] = useState<ApiSettings>(() => loadApiSettings());
  const [watchHistory, setWatchHistory] = useState<WatchHistoryEntry[]>(() => loadWatchHistory());

  // Sub-filters per section
  const [favTab, setFavTab] = useState<'media' | 'episodes' | 'actors'>('media');
  const [new2026Region, setNew2026Region] = useState<'all' | 'egyptian' | 'foreign' | 'indian' | 'turkish'>('all');
  const [ramadanYear, setRamadanYear] = useState<number>(2026);
  const [ramadanGenre, setRamadanGenre] = useState<'all' | RamadanGenre>('all');
  const [egyptianTab, setEgyptianTab] = useState<'all' | 'modern-movies' | 'classics' | 'off-ramadan'>('all');
  const [programTab, setProgramTab] = useState<'all' | ProgramSubCategory>('all');
  const [turkishAudio, setTurkishAudio] = useState<'all' | 'dubbed' | 'subtitled'>('all');
  const [turkishKind, setTurkishKind] = useState<'all' | 'series' | 'movie'>('all');
  const [indianTab, setIndianTab] = useState<'all' | 'dubbed-series' | 'subtitled-movies' | 'dubbed-movies'>('all');
  const [foreignGenre, setForeignGenre] = useState<'all' | ForeignGenre>('all');
  const [actorRegion, setActorRegion] = useState<'all' | 'egyptian' | 'indian' | 'foreign'>('all');

  // Modals State
  const [selectedMedia, setSelectedMedia] = useState<MediaItem | null>(null);
  const [selectedActor, setSelectedActor] = useState<Actor | null>(null);
  const [playerState, setPlayerState] = useState<{
    item: MediaItem;
    episode?: Episode;
    engine: PlayerEngineId;
  } | null>(null);

  const allMedia = useMemo(
    () => [...importedSubItems, ...tmdbItems, ...CATALOG],
    [importedSubItems, tmdbItems],
  );

  // Sync TV Mode attribute on HTML root
  useEffect(() => {
    document.documentElement.setAttribute('data-tv-mode', apiSettings.tvMode ? 'true' : 'false');
  }, [apiSettings.tvMode]);

  // Listen for PWA install prompt & Fullscreen changes
  useEffect(() => {
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    document.addEventListener('fullscreenchange', onFsChange);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      document.removeEventListener('fullscreenchange', onFsChange);
    };
  }, []);

  const toggleFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore fullscreen denial
    }
  }, []);

  const handleInstallPwa = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    await installPrompt.userChoice;
    setInstallPrompt(null);
  };

  // Favorites toggles
  const toggleFavoriteMedia = useCallback((mediaId: string) => {
    setFavorites((prev) => {
      const exists = prev.mediaIds.includes(mediaId);
      const next: FavoritesState = {
        ...prev,
        mediaIds: exists
          ? prev.mediaIds.filter((id) => id !== mediaId)
          : [mediaId, ...prev.mediaIds],
      };
      saveFavorites(next);
      return next;
    });
  }, []);

  const toggleFavoriteEpisode = useCallback((episodeId: string) => {
    setFavorites((prev) => {
      const exists = prev.episodeIds.includes(episodeId);
      const next: FavoritesState = {
        ...prev,
        episodeIds: exists
          ? prev.episodeIds.filter((id) => id !== episodeId)
          : [episodeId, ...prev.episodeIds],
      };
      saveFavorites(next);
      return next;
    });
  }, []);

  const toggleFavoriteActor = useCallback((actorId: string) => {
    setFavorites((prev) => {
      const exists = prev.actorIds.includes(actorId);
      const next: FavoritesState = {
        ...prev,
        actorIds: exists
          ? prev.actorIds.filter((id) => id !== actorId)
          : [actorId, ...prev.actorIds],
      };
      saveFavorites(next);
      return next;
    });
  }, []);

  const startPlayback = useCallback(
    (item: MediaItem, engine?: PlayerEngineId, episode?: Episode) => {
      const chosenEngine = engine || apiSettings.preferredEngine;
      const targetEpisode = episode || item.episodes?.[0];
      setPlayerState({ item, episode: targetEpisode, engine: chosenEngine });
      const updatedHistory = recordWatchHistory({
        mediaId: item.id,
        episodeId: targetEpisode?.id,
        engine: chosenEngine,
        watchedAt: new Date().toISOString(),
      });
      setWatchHistory(updatedHistory);
    },
    [apiSettings.preferredEngine],
  );

  // Episode map for Favorites view
  const allEpisodesMap = useMemo(() => {
    const map = new Map<string, { item: MediaItem; episode: Episode }>();
    for (const item of allMedia) {
      for (const ep of item.episodes || []) {
        map.set(ep.id, { item, episode: ep });
      }
    }
    return map;
  }, [allMedia]);

  // Global search filter
  const normalizedSearch = normalizeArabic(searchQuery);
  const searchResults = useMemo(() => {
    if (!normalizedSearch) return { media: [] as MediaItem[], actors: [] as Actor[] };
    const media = allMedia.filter((item) => {
      const haystack = normalizeArabic(
        `${item.title} ${item.englishTitle} ${item.synopsis} ${item.genres.join(' ')}`,
      );
      return haystack.includes(normalizedSearch);
    });
    const actors = ACTORS.filter((actor) => {
      const haystack = normalizeArabic(
        `${actor.name} ${actor.englishName} ${actor.roleLabel} ${actor.highlights.join(' ')}`,
      );
      return haystack.includes(normalizedSearch);
    });
    return { media, actors };
  }, [allMedia, normalizedSearch]);

  // Section filtered items
  const new2026Items = useMemo(
    () =>
      allMedia.filter((item) => {
        if (!item.isNew2026 && item.year !== 2026) return false;
        if (new2026Region !== 'all' && item.origin !== new2026Region) return false;
        return true;
      }),
    [allMedia, new2026Region],
  );

  const ramadanItems = useMemo(
    () =>
      allMedia.filter((item) => {
        if (item.ramadanYear !== ramadanYear) return false;
        if (ramadanGenre !== 'all' && item.ramadanGenre !== ramadanGenre) return false;
        return true;
      }),
    [allMedia, ramadanGenre, ramadanYear],
  );

  const egyptianItems = useMemo(
    () =>
      allMedia.filter((item) => {
        if (item.origin !== 'egyptian' || item.programSubCategory) return false;
        if (egyptianTab === 'modern-movies') {
          return item.kind === 'movie' && !item.isClassicEgyptian;
        }
        if (egyptianTab === 'classics') {
          return Boolean(item.isClassicEgyptian);
        }
        if (egyptianTab === 'off-ramadan') {
          return Boolean(item.isOffRamadanEgyptian) || (item.kind === 'series' && !item.ramadanYear);
        }
        return true;
      }),
    [allMedia, egyptianTab],
  );

  const programPlayItems = useMemo(
    () =>
      allMedia.filter((item) => {
        if (!item.programSubCategory) return false;
        if (programTab !== 'all' && item.programSubCategory !== programTab) return false;
        return true;
      }),
    [allMedia, programTab],
  );

  const turkishItems = useMemo(
    () =>
      allMedia.filter((item) => {
        if (item.origin !== 'turkish') return false;
        if (turkishAudio !== 'all' && item.audioMode !== turkishAudio) return false;
        if (turkishKind !== 'all' && item.kind !== turkishKind) return false;
        return true;
      }),
    [allMedia, turkishAudio, turkishKind],
  );

  const indianItems = useMemo(
    () =>
      allMedia.filter((item) => {
        if (item.origin !== 'indian') return false;
        if (indianTab === 'dubbed-series') {
          return item.kind === 'series' && item.audioMode === 'dubbed';
        }
        if (indianTab === 'subtitled-movies') {
          return item.kind === 'movie' && item.audioMode === 'subtitled';
        }
        if (indianTab === 'dubbed-movies') {
          return item.kind === 'movie' && item.audioMode === 'dubbed';
        }
        return true;
      }),
    [allMedia, indianTab],
  );

  const foreignItems = useMemo(
    () =>
      allMedia.filter((item) => {
        if (item.origin !== 'foreign') return false;
        if (foreignGenre !== 'all') {
          return item.foreignGenres?.includes(foreignGenre) ?? false;
        }
        return true;
      }),
    [allMedia, foreignGenre],
  );

  const filteredActors = useMemo(
    () =>
      ACTORS.filter((actor) => {
        if (actorRegion !== 'all' && actor.region !== actorRegion) return false;
        return true;
      }),
    [actorRegion],
  );

  const favoriteMediaItems = useMemo(
    () => allMedia.filter((item) => favorites.mediaIds.includes(item.id)),
    [allMedia, favorites.mediaIds],
  );
  const favoriteActors = useMemo(
    () => ACTORS.filter((actor) => favorites.actorIds.includes(actor.id)),
    [favorites.actorIds],
  );
  const favoriteEpisodesList = useMemo(
    () =>
      favorites.episodeIds
        .map((id) => allEpisodesMap.get(id))
        .filter((entry): entry is { item: MediaItem; episode: Episode } => Boolean(entry)),
    [allEpisodesMap, favorites.episodeIds],
  );

  const totalFavoritesCount =
    favorites.mediaIds.length + favorites.episodeIds.length + favorites.actorIds.length;
  const subscriptionActive = Boolean(
    (subscription.serverUrl && subscription.username) ||
      subscription.m3uUrl ||
      subscription.m3uRawText,
  );

  const heroFeatured = CATALOG[0];
  const headerInfo = SECTION_TITLES[activeSection];

  const renderMediaGrid = (items: MediaItem[], emptyText: string) => {
    if (items.length === 0) {
      return (
        <div className="rounded-3xl border border-white/10 bg-[#121826] p-10 text-center text-sm font-bold text-slate-400">
          {emptyText}
        </div>
      );
    }
    return (
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
        {items.map((item) => (
          <MediaCard
            key={item.id}
            item={item}
            isFavorite={favorites.mediaIds.includes(item.id)}
            onToggleFavorite={toggleFavoriteMedia}
            onOpenDetails={setSelectedMedia}
            onQuickPlay={(media) => startPlayback(media)}
          />
        ))}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#0B0F17] text-[#F1F5F9] lg:flex">
      <Sidebar
        activeSection={activeSection}
        onSelectSection={(sec) => {
          setActiveSection(sec);
          setSearchQuery('');
        }}
        favoritesCount={totalFavoritesCount}
        importedCount={importedSubItems.length}
        subscriptionActive={subscriptionActive}
        tvMode={apiSettings.tvMode}
        onToggleTvMode={() => {
          const next = { ...apiSettings, tvMode: !apiSettings.tvMode };
          setApiSettings(next);
          saveApiSettings(next);
        }}
        isFullscreen={isFullscreen}
        onToggleFullscreen={toggleFullscreen}
        canInstallPwa={Boolean(installPrompt)}
        onInstallPwa={handleInstallPwa}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col pb-20 lg:pb-8">
        {/* Top Bar with Search & Mobile Drawer Trigger */}
        <header className="sticky top-0 z-30 border-b border-white/10 bg-[#0B0F17]/90 px-4 py-3.5 backdrop-blur-md sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="فتح القائمة الجانبية"
                className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/10 bg-[#121826] text-white lg:hidden"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div>
                <h2 className="text-base font-black text-white sm:text-xl">{headerInfo.title}</h2>
                <p className="hidden text-xs text-slate-400 sm:block">{headerInfo.subtitle}</p>
              </div>
            </div>

            {/* Unified Smart Search */}
            <div className="relative w-full sm:w-80 lg:w-96">
              <Search className="pointer-events-none absolute top-1/2 right-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ابحث عن فيلم، مسلسل، مسرحية، أو ممثل..."
                className="w-full rounded-2xl border border-white/15 bg-[#121826] py-2.5 pr-10 pl-9 text-sm text-white placeholder:text-slate-400"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="مسح البحث"
                  className="absolute top-1/2 left-2.5 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 space-y-8 p-4 sm:p-6">
          {normalizedSearch ? (
            <section className="space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-black text-white">
                  نتائج البحث عن: «{searchQuery}» ({searchResults.media.length + searchResults.actors.length})
                </h3>
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="rounded-xl bg-[#1A2234] px-3 py-1.5 text-xs font-bold text-[#E5A93C]"
                >
                  العودة للقسم
                </button>
              </div>

              {searchResults.actors.length > 0 && (
                <div>
                  <h4 className="mb-3 text-sm font-extrabold text-[#E5A93C]">الممثلون والنجوم</h4>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {searchResults.actors.map((actor) => (
                      <ActorCard
                        key={actor.id}
                        actor={actor}
                        worksCount={allMedia.filter((m) => m.actorIds.includes(actor.id)).length}
                        isFavorite={favorites.actorIds.includes(actor.id)}
                        onToggleFavorite={toggleFavoriteActor}
                        onOpenActor={setSelectedActor}
                      />
                    ))}
                  </div>
                </div>
              )}

              <div>
                <h4 className="mb-3 text-sm font-extrabold text-[#E5A93C]">الأفلام والمسلسلات والبرامج</h4>
                {renderMediaGrid(searchResults.media, 'لم يتم العثور على أعمال مطابقة لبحثك.')}
              </div>
            </section>
          ) : (
            <>
              {/* HOME SECTION */}
              {activeSection === 'home' && (
                <div className="space-y-8">
                  {/* Hero Banner */}
                  <section className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-l from-[#1A243B] via-[#121826] to-[#0B0F17] p-6 sm:p-8">
                    <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
                      <div className="space-y-4 lg:col-span-8">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E5A93C] px-3 py-1 text-xs font-black text-[#0B0F17]">
                            <Flame className="h-3.5 w-3.5" />
                            <span>منصة سينما الكيان المتكاملة</span>
                          </span>
                          <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-bold text-slate-200">
                            3 مشغّلات فيديو مدمجة + دعم الريموت
                          </span>
                        </div>

                        <h3 className="text-2xl font-black leading-tight text-white sm:text-4xl">
                          {heroFeatured.title} وجميع مواسم رمضان والسينما في مكان واحد
                        </h3>
                        <p className="max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
                          استمتع بتشغيل فوري بدون اشتراك مسبق، أو اربط اشتراكك السنوي (Xtream / M3U)
                          من الإعدادات مع تبديل لحظي بين 3 مشغّلات لتفادي أي تقطيع على التلفزيون والكمبيوتر والهاتف.
                        </p>

                        <div className="flex flex-wrap gap-3 pt-1">
                          <button
                            type="button"
                            onClick={() => startPlayback(heroFeatured, 'hls')}
                            className="inline-flex items-center gap-2 rounded-2xl bg-[#E5A93C] px-5 py-3 text-sm font-black text-[#0B0F17] shadow-lg transition hover:bg-[#f2bb54]"
                          >
                            <Play className="h-4 w-4 fill-current" />
                            <span>تشغيل فوري بالمشغّل 1</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setActiveSection('ramadan')}
                            className="inline-flex items-center gap-2 rounded-2xl border border-white/15 bg-[#1A2234] px-5 py-3 text-sm font-extrabold text-white transition hover:border-[#E5A93C]"
                          >
                            <MoonStar className="h-4 w-4 text-[#E5A93C]" />
                            <span>مواسم رمضان (9 سنوات)</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setActiveSection('settings')}
                            className="inline-flex items-center gap-2 rounded-2xl border border-emerald-400/35 bg-emerald-500/15 px-5 py-3 text-sm font-extrabold text-emerald-200 transition hover:bg-emerald-500/25"
                          >
                            <Radio className="h-4 w-4" />
                            <span>ربط الاشتراك السنوي</span>
                          </button>
                        </div>
                      </div>

                      <div className="hidden lg:col-span-4 lg:block">
                        <div className="mx-auto h-72 w-52 overflow-hidden rounded-3xl border border-[#E5A93C]/35 shadow-2xl">
                          <PosterArt item={heroFeatured} className="h-full w-full" />
                        </div>
                      </div>
                    </div>
                  </section>

                  {/* Quick Category Shortcuts */}
                  <section className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
                    {(
                      [
                        { id: 'new-2026', label: 'جديد 2026', icon: Flame, color: 'text-rose-400' },
                        { id: 'ramadan', label: 'رمضان 2018-2026', icon: MoonStar, color: 'text-[#E5A93C]' },
                        { id: 'egyptian', label: 'سينما ودراما مصر', icon: Film, color: 'text-amber-300' },
                        { id: 'programs-plays', label: 'مسرحيات وبرامج', icon: Clapperboard, color: 'text-emerald-300' },
                        { id: 'turkish', label: 'التركي مدبلج/مترجم', icon: Tv, color: 'text-sky-300' },
                        { id: 'actors', label: 'قائمة الممثلين', icon: Users, color: 'text-violet-300' },
                      ] as const
                    ).map((card) => {
                      const Icon = card.icon;
                      return (
                        <button
                          key={card.id}
                          type="button"
                          onClick={() => setActiveSection(card.id)}
                          className="tv-focus-card flex flex-col items-center justify-center gap-2 rounded-2xl border border-white/10 bg-[#121826] p-4 text-center transition hover:border-[#E5A93C]/60 hover:bg-[#172033]"
                        >
                          <Icon className={`h-6 w-6 ${card.color}`} />
                          <span className="text-xs font-extrabold text-white">{card.label}</span>
                        </button>
                      );
                    })}
                  </section>

                  {/* Continue Watching */}
                  {watchHistory.length > 0 && (
                    <section className="space-y-3">
                      <h3 className="text-lg font-black text-white">استكمل المشاهدة</h3>
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                        {watchHistory.slice(0, 3).map((entry) => {
                          const media = allMedia.find((m) => m.id === entry.mediaId);
                          if (!media) return null;
                          const ep = media.episodes?.find((e) => e.id === entry.episodeId);
                          return (
                            <button
                              key={`${entry.mediaId}-${entry.episodeId || 'movie'}`}
                              type="button"
                              onClick={() => startPlayback(media, entry.engine, ep)}
                              className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#121826] p-3 text-right transition hover:border-[#E5A93C]"
                            >
                              <div className="min-w-0">
                                <p className="truncate text-sm font-extrabold text-white">{media.title}</p>
                                <p className="truncate text-xs text-slate-400">
                                  {ep ? ep.title : media.duration}
                                </p>
                              </div>
                              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E5A93C] text-[#0B0F17]">
                                <Play className="h-4 w-4 fill-current" />
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </section>
                  )}

                  {/* Home Curated Rows */}
                  <section className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-lg font-black text-white">أبرز إصدارات 2026</h3>
                      <button
                        type="button"
                        onClick={() => setActiveSection('new-2026')}
                        className="text-xs font-extrabold text-[#E5A93C] hover:underline"
                      >
                        عرض القسم الكامل ←
                      </button>
                    </div>
                    {renderMediaGrid(allMedia.filter((m) => m.isNew2026).slice(0, 5), '')}
                  </section>

                  <section className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-lg font-black text-white">مسلسلات رمضان المصرية</h3>
                      <button
                        type="button"
                        onClick={() => setActiveSection('ramadan')}
                        className="text-xs font-extrabold text-[#E5A93C] hover:underline"
                      >
                        تصفح الـ 9 مواسم ←
                      </button>
                    </div>
                    {renderMediaGrid(allMedia.filter((m) => Boolean(m.ramadanYear)).slice(0, 5), '')}
                  </section>

                  <section className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-lg font-black text-white">نجوم السينما المعتمدون (بدون مطربين)</h3>
                      <button
                        type="button"
                        onClick={() => setActiveSection('actors')}
                        className="text-xs font-extrabold text-[#E5A93C] hover:underline"
                      >
                        جميع الممثلين ←
                      </button>
                    </div>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                      {ACTORS.slice(0, 4).map((actor) => (
                        <ActorCard
                          key={actor.id}
                          actor={actor}
                          worksCount={allMedia.filter((m) => m.actorIds.includes(actor.id)).length}
                          isFavorite={favorites.actorIds.includes(actor.id)}
                          onToggleFavorite={toggleFavoriteActor}
                          onOpenActor={setSelectedActor}
                        />
                      ))}
                    </div>
                  </section>
                </div>
              )}

              {/* FAVORITES SECTION */}
              {activeSection === 'favorites' && (
                <div className="space-y-6">
                  <div className="flex flex-wrap gap-2">
                    {(
                      [
                        { id: 'media', label: `الأعمال (${favoriteMediaItems.length})` },
                        { id: 'episodes', label: `الحلقات (${favoriteEpisodesList.length})` },
                        { id: 'actors', label: `الممثلون (${favoriteActors.length})` },
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setFavTab(tab.id)}
                        className={`rounded-2xl px-4 py-2.5 text-xs font-extrabold transition ${
                          favTab === tab.id
                            ? 'bg-[#E5A93C] text-[#0B0F17]'
                            : 'bg-[#121826] text-slate-300 border border-white/10 hover:bg-[#1A2234]'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>

                  {favTab === 'media' &&
                    renderMediaGrid(
                      favoriteMediaItems,
                      'لم تضف أي أعمال للمفضلة بعد. اضغط على أيقونة القلب في أي فيلم أو مسلسل لإضافته هنا فوراً.',
                    )}

                  {favTab === 'episodes' &&
                    (favoriteEpisodesList.length === 0 ? (
                      <div className="rounded-3xl border border-white/10 bg-[#121826] p-10 text-center text-sm font-bold text-slate-400">
                        لا توجد حلقات محفوظة بعد. افتح أي مسلسل واضغط على القلب بجانب الحلقة التي تريد حفظها.
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {favoriteEpisodesList.map(({ item, episode }) => (
                          <div
                            key={episode.id}
                            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#121826] p-4"
                          >
                            <div>
                              <h4 className="text-sm font-extrabold text-white">
                                {item.title} — {episode.title}
                              </h4>
                              <p className="text-xs text-slate-400">{episode.duration}</p>
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => startPlayback(item, 'hls', episode)}
                                className="inline-flex items-center gap-1.5 rounded-xl bg-[#E5A93C] px-3.5 py-2 text-xs font-black text-[#0B0F17]"
                              >
                                <Play className="h-3.5 w-3.5 fill-current" />
                                <span>تشغيل</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => toggleFavoriteEpisode(episode.id)}
                                className="rounded-xl bg-rose-500/20 px-3 py-2 text-xs font-bold text-rose-300"
                              >
                                إزالة
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    ))}

                  {favTab === 'actors' &&
                    (favoriteActors.length === 0 ? (
                      <div className="rounded-3xl border border-white/10 bg-[#121826] p-10 text-center text-sm font-bold text-slate-400">
                        لم تضف أي ممثلين للمفضلة بعد.
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {favoriteActors.map((actor) => (
                          <ActorCard
                            key={actor.id}
                            actor={actor}
                            worksCount={allMedia.filter((m) => m.actorIds.includes(actor.id)).length}
                            isFavorite={true}
                            onToggleFavorite={toggleFavoriteActor}
                            onOpenActor={setSelectedActor}
                          />
                        ))}
                      </div>
                    ))}
                </div>
              )}

              {/* NEW 2026 SECTION */}
              {activeSection === 'new-2026' && (
                <div className="space-y-6">
                  <div className="flex flex-wrap gap-2">
                    {(
                      [
                        { id: 'all', label: 'كل جديد 2026' },
                        { id: 'egyptian', label: 'مصري 2026' },
                        { id: 'foreign', label: 'أجنبي 2026' },
                        { id: 'indian', label: 'هندي 2026' },
                        { id: 'turkish', label: 'تركي 2026' },
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setNew2026Region(tab.id)}
                        className={`rounded-2xl px-4 py-2.5 text-xs font-extrabold transition ${
                          new2026Region === tab.id
                            ? 'bg-[#E5A93C] text-[#0B0F17]'
                            : 'border border-white/10 bg-[#121826] text-slate-300 hover:bg-[#1A2234]'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                  {renderMediaGrid(new2026Items, 'لا توجد أعمال ضمن هذا القسم.')}
                </div>
              )}

              {/* RAMADAN SEASONS (9 YEARS) */}
              {activeSection === 'ramadan' && (
                <div className="space-y-6">
                  {/* Independent Tab per Ramadan Year */}
                  <div className="flex gap-2 overflow-x-auto pb-2 no-scrollbar">
                    {RAMADAN_YEARS.map((yr) => (
                      <button
                        key={yr}
                        type="button"
                        onClick={() => setRamadanYear(yr)}
                        className={`shrink-0 rounded-2xl px-4 py-2.5 text-xs font-black transition ${
                          ramadanYear === yr
                            ? 'bg-[#E5A93C] text-[#0B0F17] shadow-lg'
                            : 'border border-white/10 bg-[#121826] text-slate-200 hover:bg-[#1A2234]'
                        }`}
                      >
                        رمضان {yr}
                      </button>
                    ))}
                  </div>

                  {/* Genre Filter inside Ramadan Season */}
                  <div className="flex flex-wrap gap-2">
                    {(
                      [
                        { id: 'all', label: 'جميع الأنواع' },
                        { id: 'drama', label: 'دراما اجتماعية' },
                        { id: 'action', label: 'أكشن وإثارة' },
                        { id: 'comedy', label: 'كوميديا' },
                        { id: 'thriller', label: 'تشويق وغموض' },
                        { id: 'historical', label: 'تاريخي ووطني' },
                        { id: 'saidi', label: 'صعيدي وشعبي' },
                      ] as const
                    ).map((g) => (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => setRamadanGenre(g.id)}
                        className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                          ramadanGenre === g.id
                            ? 'bg-sky-500 text-[#0B0F17]'
                            : 'bg-[#121826] text-slate-300 border border-white/10 hover:bg-[#1A2234]'
                        }`}
                      >
                        {g.label}
                      </button>
                    ))}
                  </div>

                  {renderMediaGrid(
                    ramadanItems,
                    `لا توجد مسلسلات مطابقة لنوع العمل المحدد في موسم رمضان ${ramadanYear}. اختر «جميع الأنواع».`,
                  )}
                </div>
              )}

              {/* EGYPTIAN MOVIES & SERIES */}
              {activeSection === 'egyptian' && (
                <div className="space-y-6">
                  <div className="flex flex-wrap gap-2">
                    {(
                      [
                        { id: 'all', label: 'كل الأعمال المصرية' },
                        { id: 'modern-movies', label: 'أفلام مصرية حديثة' },
                        { id: 'classics', label: 'كلاسيكيات السينما المصرية' },
                        { id: 'off-ramadan', label: 'مسلسلات مصرية خارج رمضان' },
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setEgyptianTab(tab.id)}
                        className={`rounded-2xl px-4 py-2.5 text-xs font-extrabold transition ${
                          egyptianTab === tab.id
                            ? 'bg-[#E5A93C] text-[#0B0F17]'
                            : 'border border-white/10 bg-[#121826] text-slate-300 hover:bg-[#1A2234]'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                  {renderMediaGrid(egyptianItems, 'لا توجد أعمال ضمن هذا التبويب.')}
                </div>
              )}

              {/* EGYPTIAN PROGRAMS & PLAYS */}
              {activeSection === 'programs-plays' && (
                <div className="space-y-6">
                  <div className="flex flex-wrap gap-2">
                    {(
                      [
                        { id: 'all', label: 'كل البرامج والمسرحيات' },
                        { id: 'tv-show', label: 'برامج تلفزيونية مصرية' },
                        { id: 'comedy-sitcom', label: 'كوميديا و Sitcom' },
                        { id: 'natgeo', label: 'وثائقيات ناشونال جيوغرافيك أبوظبي' },
                        { id: 'egyptian-play', label: 'المسرحيات المصرية ومسرح مصر' },
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setProgramTab(tab.id)}
                        className={`rounded-2xl px-4 py-2.5 text-xs font-extrabold transition ${
                          programTab === tab.id
                            ? 'bg-[#E5A93C] text-[#0B0F17]'
                            : 'border border-white/10 bg-[#121826] text-slate-300 hover:bg-[#1A2234]'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                  {renderMediaGrid(programPlayItems, 'لا توجد برامج أو مسرحيات ضمن هذا الفلتر.')}
                </div>
              )}

              {/* TURKISH CONTENT */}
              {activeSection === 'turkish' && (
                <div className="space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap gap-2">
                      {(
                        [
                          { id: 'all', label: 'الكل (مدبلج + مترجم)' },
                          { id: 'dubbed', label: 'مدبلج للعربية فقط' },
                          { id: 'subtitled', label: 'مترجم للعربية فقط' },
                        ] as const
                      ).map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setTurkishAudio(tab.id)}
                          className={`rounded-2xl px-4 py-2.5 text-xs font-extrabold transition ${
                            turkishAudio === tab.id
                              ? 'bg-[#E5A93C] text-[#0B0F17]'
                              : 'border border-white/10 bg-[#121826] text-slate-300 hover:bg-[#1A2234]'
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>

                    <div className="flex gap-2">
                      {(
                        [
                          { id: 'all', label: 'الكل' },
                          { id: 'series', label: 'مسلسلات' },
                          { id: 'movie', label: 'أفلام' },
                        ] as const
                      ).map((k) => (
                        <button
                          key={k.id}
                          type="button"
                          onClick={() => setTurkishKind(k.id)}
                          className={`rounded-xl px-3 py-2 text-xs font-bold ${
                            turkishKind === k.id
                              ? 'bg-emerald-500 text-[#0B0F17]'
                              : 'bg-[#121826] text-slate-300 border border-white/10'
                          }`}
                        >
                          {k.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  {renderMediaGrid(turkishItems, 'لا توجد أعمال تركية مطابقة.')}
                </div>
              )}

              {/* INDIAN CONTENT */}
              {activeSection === 'indian' && (
                <div className="space-y-6">
                  <div className="flex flex-wrap gap-2">
                    {(
                      [
                        { id: 'all', label: 'كل المحتوى الهندي' },
                        { id: 'dubbed-series', label: 'مسلسلات هندية مدبلجة' },
                        { id: 'subtitled-movies', label: 'أفلام هندية مترجمة' },
                        { id: 'dubbed-movies', label: 'أفلام هندية مدبلجة' },
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setIndianTab(tab.id)}
                        className={`rounded-2xl px-4 py-2.5 text-xs font-extrabold transition ${
                          indianTab === tab.id
                            ? 'bg-[#E5A93C] text-[#0B0F17]'
                            : 'border border-white/10 bg-[#121826] text-slate-300 hover:bg-[#1A2234]'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                  {renderMediaGrid(indianItems, 'لا توجد أعمال هندية ضمن هذا التصنيف.')}
                </div>
              )}

              {/* FOREIGN SUBTITLED PACKAGES */}
              {activeSection === 'foreign' && (
                <div className="space-y-6">
                  <div className="flex flex-wrap gap-2">
                    {(
                      [
                        { id: 'all', label: 'كل الباقات الأجنبية' },
                        { id: 'action', label: 'باقة الأكشن' },
                        { id: 'thriller', label: 'باقة الإثارة والمتعة' },
                        { id: 'scifi', label: 'باقة الخيال العلمي' },
                        { id: 'horror', label: 'باقة الرعب' },
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setForeignGenre(tab.id)}
                        className={`rounded-2xl px-4 py-2.5 text-xs font-extrabold transition ${
                          foreignGenre === tab.id
                            ? 'bg-[#E5A93C] text-[#0B0F17]'
                            : 'border border-white/10 bg-[#121826] text-slate-300 hover:bg-[#1A2234]'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                  {renderMediaGrid(foreignItems, 'لا توجد أفلام ضمن هذه الباقة.')}
                </div>
              )}

              {/* ACTORS LIST (NO SINGERS) */}
              {activeSection === 'actors' && (
                <div className="space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap gap-2">
                      {(
                        [
                          { id: 'all', label: `كل الممثلين (${ACTORS.length})` },
                          { id: 'egyptian', label: 'نجوم مصر' },
                          { id: 'indian', label: 'نجوم الهند' },
                          { id: 'foreign', label: 'نجوم الأجانب' },
                        ] as const
                      ).map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setActorRegion(tab.id)}
                          className={`rounded-2xl px-4 py-2.5 text-xs font-extrabold transition ${
                            actorRegion === tab.id
                              ? 'bg-[#E5A93C] text-[#0B0F17]'
                              : 'border border-white/10 bg-[#121826] text-slate-300 hover:bg-[#1A2234]'
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>

                    <span className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-bold text-emerald-300">
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>قسم مخصص للممثلين والممثلات فقط بدون مطربين</span>
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    {filteredActors.map((actor) => (
                      <ActorCard
                        key={actor.id}
                        actor={actor}
                        worksCount={allMedia.filter((m) => m.actorIds.includes(actor.id)).length}
                        isFavorite={favorites.actorIds.includes(actor.id)}
                        onToggleFavorite={toggleFavoriteActor}
                        onOpenActor={setSelectedActor}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* SUBSCRIPTION LIBRARY */}
              {activeSection === 'subscription-library' &&
                renderMediaGrid(
                  importedSubItems,
                  'لم يتم استيراد قنوات أو أفلام بعد من اشتراك Xtream أو M3U.',
                )}

              {/* SETTINGS & SUBSCRIPTION */}
              {activeSection === 'settings' && (
                <SettingsView
                  subscription={subscription}
                  onSaveSubscription={(cfg) => {
                    setSubscription(cfg);
                    saveSubscription(cfg);
                  }}
                  onClearSubscription={() => {
                    clearSubscription();
                    setSubscription(loadSubscription());
                    setImportedSubItems([]);
                  }}
                  onImportSubscriptionItems={(items) => {
                    setImportedSubItems(items);
                    saveImportedItems(items);
                  }}
                  importedSubCount={importedSubItems.length}
                  apiSettings={apiSettings}
                  onSaveApiSettings={(settings) => {
                    setApiSettings(settings);
                    saveApiSettings(settings);
                  }}
                  onImportTmdbItems={(items) => setTmdbItems(items)}
                  tmdbImportedCount={tmdbItems.length}
                />
              )}
            </>
          )}
        </main>
      </div>

      {/* Bottom Mobile Navigation */}
      <MobileNav activeSection={activeSection} onSelectSection={setActiveSection} />

      {/* Modals */}
      {selectedActor && (
        <ActorDetailModal
          actor={selectedActor}
          allMedia={allMedia}
          tmdbApiKey={apiSettings.tmdbApiKey}
          isFavorite={favorites.actorIds.includes(selectedActor.id)}
          onToggleFavorite={toggleFavoriteActor}
          onSelectMedia={(item) => {
            setSelectedActor(null);
            setSelectedMedia(item);
          }}
          onPlayMedia={(item) => {
            setSelectedActor(null);
            startPlayback(item);
          }}
          onClose={() => setSelectedActor(null)}
        />
      )}

      {selectedMedia && (
        <MediaDetailModal
          item={selectedMedia}
          isFavoriteMedia={favorites.mediaIds.includes(selectedMedia.id)}
          favoriteEpisodeIds={favorites.episodeIds}
          onToggleFavoriteMedia={toggleFavoriteMedia}
          onToggleFavoriteEpisode={toggleFavoriteEpisode}
          onPlay={(item, engine, ep) => startPlayback(item, engine, ep)}
          onOpenActor={(actor) => {
            setSelectedMedia(null);
            setSelectedActor(actor);
          }}
          onClose={() => setSelectedMedia(null)}
        />
      )}

      {playerState && (
        <VideoPlayerModal
          key={`${playerState.item.id}-${playerState.episode?.id || 'main'}`}
          item={playerState.item}
          episode={playerState.episode}
          initialEngine={playerState.engine}
          tmdbApiKey={apiSettings.tmdbApiKey}
          youtubeApiKey={apiSettings.youtubeApiKey}
          autoNextEpisode={apiSettings.autoNextEpisode}
          isFavoriteMedia={favorites.mediaIds.includes(playerState.item.id)}
          isFavoriteEpisode={
            playerState.episode ? favorites.episodeIds.includes(playerState.episode.id) : false
          }
          onToggleFavoriteMedia={toggleFavoriteMedia}
          onToggleFavoriteEpisode={toggleFavoriteEpisode}
          onSwitchEpisode={(ep) => {
            setPlayerState((prev) => (prev ? { ...prev, episode: ep } : prev));
          }}
          onEngineChange={(engine) => {
            const next = { ...apiSettings, preferredEngine: engine };
            setApiSettings(next);
            saveApiSettings(next);
          }}
          onClose={() => setPlayerState(null)}
        />
      )}
    </div>
  );
}

export default App;
