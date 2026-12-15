export type SectionId =
  | 'home'
  | 'favorites'
  | 'new-2026'
  | 'ramadan'
  | 'egyptian'
  | 'programs-plays'
  | 'turkish'
  | 'indian'
  | 'foreign'
  | 'actors'
  | 'subscription-library'
  | 'settings';

export type PlayerEngineId = 'hls' | 'media' | 'fast';

export type MediaKind =
  | 'movie'
  | 'series'
  | 'play'
  | 'program'
  | 'documentary'
  | 'live';

export type AudioMode = 'arabic' | 'dubbed' | 'subtitled' | 'dubbed-subtitled';

export type OriginRegion = 'egyptian' | 'foreign' | 'indian' | 'turkish';

export type ForeignGenre = 'action' | 'thriller' | 'scifi' | 'horror';

export type ProgramSubCategory =
  | 'tv-show'
  | 'comedy-sitcom'
  | 'natgeo'
  | 'egyptian-play';

export type RamadanGenre =
  | 'drama'
  | 'action'
  | 'comedy'
  | 'thriller'
  | 'historical'
  | 'saidi';

export interface StreamSources {
  hlsUrl: string;
  mediaUrl: string;
  fastUrl: string;
  youtubeId?: string;
  youtubeQuery: string;
}

export interface Episode {
  id: string;
  mediaId: string;
  season: number;
  number: number;
  title: string;
  duration: string;
  summary: string;
  streams: StreamSources;
}

export interface MediaItem {
  id: string;
  title: string;
  englishTitle: string;
  kind: MediaKind;
  origin: OriginRegion;
  year: number;
  isNew2026: boolean;
  ramadanYear?: number;
  ramadanGenre?: RamadanGenre;
  isOffRamadanEgyptian?: boolean;
  isClassicEgyptian?: boolean;
  programSubCategory?: ProgramSubCategory;
  foreignGenres?: ForeignGenre[];
  audioMode: AudioMode;
  rating: number;
  duration: string;
  synopsis: string;
  genres: string[];
  actorIds: string[];
  accentFrom: string;
  accentTo: string;
  posterUrl?: string;
  streams: StreamSources;
  episodes?: Episode[];
  sourceType?: 'builtin' | 'xtream' | 'm3u' | 'tmdb';
}

export interface Actor {
  id: string;
  name: string;
  englishName: string;
  region: 'egyptian' | 'indian' | 'foreign';
  roleLabel: string;
  bio: string;
  birthYear?: number;
  accentFrom: string;
  accentTo: string;
  avatarUrl?: string;
  highlights: string[];
}

export interface XtreamAccountInfo {
  status: string;
  expDate: string;
  activeCons: string;
  maxCons: string;
}

export interface SubscriptionConfig {
  mode: 'xtream' | 'm3u';
  label: string;
  serverUrl: string;
  username: string;
  password: string;
  m3uUrl: string;
  m3uRawText: string;
  lastTestedAt?: string;
  accountInfo?: XtreamAccountInfo;
}

export interface ApiSettings {
  tmdbApiKey: string;
  youtubeApiKey: string;
  preferredEngine: PlayerEngineId;
  tvMode: boolean;
  autoNextEpisode: boolean;
}

export interface FavoritesState {
  mediaIds: string[];
  episodeIds: string[];
  actorIds: string[];
}

export interface WatchHistoryEntry {
  mediaId: string;
  episodeId?: string;
  engine: PlayerEngineId;
  watchedAt: string;
}
