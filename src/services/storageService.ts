import type {
  ApiSettings,
  FavoritesState,
  MediaItem,
  SubscriptionConfig,
  WatchHistoryEntry,
} from '../types/cinema';

const KEYS = {
  FAVORITES: 'kayan_favorites_v1',
  SUBSCRIPTION: 'kayan_subscription_v1',
  IMPORTED_ITEMS: 'kayan_imported_media_v1',
  API_SETTINGS: 'kayan_api_settings_v1',
  WATCH_HISTORY: 'kayan_watch_history_v1',
} as const;

export const DEFAULT_FAVORITES: FavoritesState = {
  mediaIds: [],
  episodeIds: [],
  actorIds: [],
};

export const DEFAULT_SUBSCRIPTION: SubscriptionConfig = {
  mode: 'xtream',
  label: 'اشتراكي السنوي',
  serverUrl: '',
  username: '',
  password: '',
  m3uUrl: '',
  m3uRawText: '',
};

export const DEFAULT_API_SETTINGS: ApiSettings = {
  tmdbApiKey: (import.meta.env.VITE_TMDB_API_KEY as string | undefined) || '',
  youtubeApiKey: (import.meta.env.VITE_YOUTUBE_API_KEY as string | undefined) || '',
  preferredEngine: 'hls',
  tvMode: false,
  autoNextEpisode: true,
};

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota / private browsing errors gracefully
  }
}

function obfuscateSecret(value: string): string {
  if (!value) return '';
  try {
    const bytes = new TextEncoder().encode(value);
    let binary = '';
    for (const byte of bytes) {
      binary += String.fromCharCode(byte);
    }
    return `b64:${btoa(binary)}`;
  } catch {
    return value;
  }
}

function deobfuscateSecret(value: string): string {
  if (!value) return '';
  if (!value.startsWith('b64:')) return value;
  try {
    const binary = atob(value.slice(4));
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new TextDecoder().decode(bytes);
  } catch {
    return '';
  }
}

export function loadFavorites(): FavoritesState {
  const data = safeRead<Partial<FavoritesState>>(KEYS.FAVORITES, DEFAULT_FAVORITES);
  return {
    mediaIds: Array.isArray(data.mediaIds) ? data.mediaIds : [],
    episodeIds: Array.isArray(data.episodeIds) ? data.episodeIds : [],
    actorIds: Array.isArray(data.actorIds) ? data.actorIds : [],
  };
}

export function saveFavorites(favorites: FavoritesState): void {
  safeWrite(KEYS.FAVORITES, favorites);
}

export function loadSubscription(): SubscriptionConfig {
  const raw = safeRead<Partial<SubscriptionConfig>>(KEYS.SUBSCRIPTION, DEFAULT_SUBSCRIPTION);
  return {
    ...DEFAULT_SUBSCRIPTION,
    ...raw,
    password: deobfuscateSecret(raw.password || ''),
  };
}

export function saveSubscription(config: SubscriptionConfig): void {
  safeWrite(KEYS.SUBSCRIPTION, {
    ...config,
    password: obfuscateSecret(config.password),
  });
}

export function clearSubscription(): void {
  try {
    window.localStorage.removeItem(KEYS.SUBSCRIPTION);
    window.localStorage.removeItem(KEYS.IMPORTED_ITEMS);
  } catch {
    // Ignore
  }
}

export function loadImportedItems(): MediaItem[] {
  const items = safeRead<MediaItem[]>(KEYS.IMPORTED_ITEMS, []);
  return Array.isArray(items) ? items : [];
}

export function saveImportedItems(items: MediaItem[]): void {
  safeWrite(KEYS.IMPORTED_ITEMS, items.slice(0, 400));
}

export function loadApiSettings(): ApiSettings {
  const raw = safeRead<Partial<ApiSettings>>(KEYS.API_SETTINGS, DEFAULT_API_SETTINGS);
  return {
    ...DEFAULT_API_SETTINGS,
    ...raw,
  };
}

export function saveApiSettings(settings: ApiSettings): void {
  safeWrite(KEYS.API_SETTINGS, settings);
}

export function loadWatchHistory(): WatchHistoryEntry[] {
  const items = safeRead<WatchHistoryEntry[]>(KEYS.WATCH_HISTORY, []);
  return Array.isArray(items) ? items : [];
}

export function recordWatchHistory(entry: WatchHistoryEntry): WatchHistoryEntry[] {
  const existing = loadWatchHistory().filter(
    (item) => !(item.mediaId === entry.mediaId && item.episodeId === entry.episodeId),
  );
  const next = [entry, ...existing].slice(0, 24);
  safeWrite(KEYS.WATCH_HISTORY, next);
  return next;
}

/**
 * توحيد الحروف العربية لتسهيل البحث السريع دون التأثر بالهمزات أو التشكيل.
 */
export function normalizeArabic(text: string): string {
  return text
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .trim();
}
