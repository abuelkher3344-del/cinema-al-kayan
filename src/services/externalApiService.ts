import type { MediaItem } from '../types/cinema';

const TMDB_BASE = 'https://api.themoviedb.org/3';
const TMDB_IMG = 'https://image.tmdb.org/t/p/w500';

const DEMO_HLS = 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8';
const DEMO_MP4 =
  'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4';
const DEMO_FAST =
  'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4';

interface TmdbResult {
  id: number;
  media_type?: 'movie' | 'tv' | 'person';
  title?: string;
  name?: string;
  original_title?: string;
  original_name?: string;
  overview?: string;
  poster_path?: string | null;
  release_date?: string;
  first_air_date?: string;
  vote_average?: number;
  original_language?: string;
}

function mapLanguageToOrigin(lang?: string): {
  origin: MediaItem['origin'];
  audioMode: MediaItem['audioMode'];
} {
  if (lang === 'ar') return { origin: 'egyptian', audioMode: 'arabic' };
  if (lang === 'tr') return { origin: 'turkish', audioMode: 'subtitled' };
  if (lang === 'hi' || lang === 'te' || lang === 'ta') {
    return { origin: 'indian', audioMode: 'subtitled' };
  }
  return { origin: 'foreign', audioMode: 'subtitled' };
}

export async function fetchTmdbTrendingAndSearch(
  apiKey: string,
  query?: string,
): Promise<MediaItem[]> {
  const cleanKey = apiKey.trim();
  if (!cleanKey) {
    throw new Error('يرجى إدخال مفتاح TMDB API أولاً أو الاعتماد على المكتبة المدمجة.');
  }

  const url = query?.trim()
    ? `${TMDB_BASE}/search/multi?api_key=${encodeURIComponent(cleanKey)}&language=ar-EG&query=${encodeURIComponent(query.trim())}`
    : `${TMDB_BASE}/trending/all/week?api_key=${encodeURIComponent(cleanKey)}&language=ar-EG`;

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`فشل الاتصال بـ TMDB (رمز ${response.status}). تأكد من صحة المفتاح.`);
  }

  const json = (await response.json()) as { results?: TmdbResult[] };
  const rows = (json.results || []).filter(
    (item) => item.media_type !== 'person' && (item.title || item.name),
  );

  return rows.slice(0, 24).map((item) => {
    const title = item.title || item.name || 'عمل سينمائي';
    const englishTitle = item.original_title || item.original_name || title;
    const dateStr = item.release_date || item.first_air_date || '2026';
    const year = Number(dateStr.slice(0, 4)) || 2026;
    const kind: MediaItem['kind'] = item.media_type === 'tv' ? 'series' : 'movie';
    const { origin, audioMode } = mapLanguageToOrigin(item.original_language);

    return {
      id: `tmdb-${kind}-${item.id}`,
      title,
      englishTitle,
      kind,
      origin,
      year,
      isNew2026: year >= 2026,
      audioMode,
      rating: Number((item.vote_average || 7.8).toFixed(1)),
      duration: kind === 'series' ? 'حلقات متعددة' : 'فيلم رسمي',
      synopsis:
        item.overview?.trim() ||
        'عمل مجلوب تلقائياً عبر قاعدة بيانات TMDB الرسمية مع دعم المشغّلات الثلاثة.',
      genres: ['جلب تلقائي TMDB'],
      actorIds: [],
      accentFrom: '#1E3A8A',
      accentTo: '#0B0F17',
      posterUrl: item.poster_path ? `${TMDB_IMG}${item.poster_path}` : undefined,
      sourceType: 'tmdb',
      streams: {
        hlsUrl: DEMO_HLS,
        mediaUrl: DEMO_MP4,
        fastUrl: DEMO_FAST,
        youtubeQuery: `${englishTitle} official trailer`,
      },
    };
  });
}

export async function fetchTmdbTrailerKey(
  apiKey: string,
  title: string,
  kind: MediaItem['kind'],
): Promise<string | null> {
  const cleanKey = apiKey.trim();
  if (!cleanKey) return null;

  try {
    const typePath = kind === 'series' ? 'tv' : 'movie';
    const searchUrl = `${TMDB_BASE}/search/${typePath}?api_key=${encodeURIComponent(cleanKey)}&query=${encodeURIComponent(title)}`;
    const searchRes = await fetch(searchUrl);
    if (!searchRes.ok) return null;
    const searchJson = (await searchRes.json()) as { results?: Array<{ id: number }> };
    const firstId = searchJson.results?.[0]?.id;
    if (!firstId) return null;

    const videosUrl = `${TMDB_BASE}/${typePath}/${firstId}/videos?api_key=${encodeURIComponent(cleanKey)}`;
    const videosRes = await fetch(videosUrl);
    if (!videosRes.ok) return null;
    const videosJson = (await videosRes.json()) as {
      results?: Array<{ site?: string; key?: string; type?: string }>;
    };

    const trailer =
      videosJson.results?.find((v) => v.site === 'YouTube' && v.type === 'Trailer') ||
      videosJson.results?.find((v) => v.site === 'YouTube');
    return trailer?.key || null;
  } catch {
    return null;
  }
}

export async function fetchYoutubeVideoId(
  youtubeApiKey: string,
  query: string,
): Promise<string | null> {
  const cleanKey = youtubeApiKey.trim();
  if (!cleanKey || !query.trim()) return null;

  try {
    const url = `https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&maxResults=1&q=${encodeURIComponent(query)}&key=${encodeURIComponent(cleanKey)}`;
    const response = await fetch(url);
    if (!response.ok) return null;
    const data = (await response.json()) as {
      items?: Array<{ id?: { videoId?: string } }>;
    };
    return data.items?.[0]?.id?.videoId || null;
  } catch {
    return null;
  }
}

export async function fetchTmdbActorCredits(
  apiKey: string,
  actorName: string,
): Promise<Array<{ id: number; title: string; year: string; mediaType: string }>> {
  const cleanKey = apiKey.trim();
  if (!cleanKey) return [];

  try {
    const personUrl = `${TMDB_BASE}/search/person?api_key=${encodeURIComponent(cleanKey)}&language=ar-EG&query=${encodeURIComponent(actorName)}`;
    const personRes = await fetch(personUrl);
    if (!personRes.ok) return [];
    const personData = (await personRes.json()) as { results?: Array<{ id: number }> };
    const personId = personData.results?.[0]?.id;
    if (!personId) return [];

    const creditsUrl = `${TMDB_BASE}/person/${personId}/combined_credits?api_key=${encodeURIComponent(cleanKey)}&language=ar-EG`;
    const creditsRes = await fetch(creditsUrl);
    if (!creditsRes.ok) return [];
    const creditsData = (await creditsRes.json()) as {
      cast?: Array<{
        id: number;
        title?: string;
        name?: string;
        release_date?: string;
        first_air_date?: string;
        media_type?: string;
      }>;
    };

    return (creditsData.cast || []).slice(0, 12).map((item) => ({
      id: item.id,
      title: item.title || item.name || 'عمل فني',
      year: (item.release_date || item.first_air_date || '—').slice(0, 4),
      mediaType: item.media_type === 'tv' ? 'مسلسل' : 'فيلم',
    }));
  } catch {
    return [];
  }
}
