import type { MediaItem, SubscriptionConfig, XtreamAccountInfo } from '../types/cinema';

export interface SubscriptionTestResult {
  ok: boolean;
  message: string;
  accountInfo?: XtreamAccountInfo;
}

function cleanServerUrl(rawUrl: string): string {
  return rawUrl.trim().replace(/\/+$/, '');
}

function formatUnixExpiration(expRaw: unknown): string {
  if (!expRaw) return 'اشتراك مفتوح أو غير محدد';
  const num = Number(expRaw);
  if (!Number.isFinite(num) || num <= 0) return String(expRaw);
  try {
    return new Date(num * 1000).toLocaleDateString('ar-EG', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  } catch {
    return String(expRaw);
  }
}

function inferOriginAndAudio(groupTitle: string, name: string): {
  origin: MediaItem['origin'];
  audioMode: MediaItem['audioMode'];
} {
  const text = `${groupTitle} ${name}`.toLowerCase();
  let origin: MediaItem['origin'] = 'egyptian';
  if (text.includes('turk') || text.includes('تركي')) origin = 'turkish';
  else if (text.includes('hind') || text.includes('indian') || text.includes('هند')) origin = 'indian';
  else if (
    text.includes('en') ||
    text.includes('usa') ||
    text.includes('action') ||
    text.includes('أجنب') ||
    text.includes('اجنب')
  ) {
    origin = 'foreign';
  }

  let audioMode: MediaItem['audioMode'] = 'arabic';
  if (text.includes('مدبلج') || text.includes('dub')) audioMode = 'dubbed';
  else if (text.includes('مترجم') || text.includes('sub')) audioMode = 'subtitled';

  return { origin, audioMode };
}

export async function testXtreamConnection(
  serverUrl: string,
  username: string,
  password: string,
): Promise<SubscriptionTestResult> {
  const base = cleanServerUrl(serverUrl);
  if (!base || !username.trim() || !password.trim()) {
    return {
      ok: false,
      message: 'يرجى إدخال رابط الخادم واسم المستخدم وكلمة المرور أولاً.',
    };
  }

  if (window.location.protocol === 'https:' && base.startsWith('http://')) {
    return {
      ok: false,
      message:
        'تنبيه أمان المتصفح: الخادم يستخدم رابط http بينما المنصة تعمل عبر https. إذا كان مزودك يدعم https فاستبدله في الرابط، أو استورد ملف M3U محلياً.',
    };
  }

  try {
    const endpoint = `${base}/player_api.php?username=${encodeURIComponent(username.trim())}&password=${encodeURIComponent(password.trim())}`;
    const response = await fetch(endpoint);
    if (!response.ok) {
      return {
        ok: false,
        message: `تعذّر الاتصال بالخادم (رمز الاستجابة ${response.status}). تأكد من صحة الرابط والبيانات.`,
      };
    }

    const data = (await response.json()) as {
      user_info?: {
        auth?: number;
        status?: string;
        exp_date?: string;
        active_cons?: string;
        max_connections?: string;
      };
    };

    const info = data.user_info;
    if (!info || info.auth === 0) {
      return {
        ok: false,
        message: 'بيانات الدخول غير صحيحة أو الاشتراك منتهي الصلاحية.',
      };
    }

    const accountInfo: XtreamAccountInfo = {
      status: info.status === 'Active' ? 'نشط ومفعّل' : info.status || 'نشط',
      expDate: formatUnixExpiration(info.exp_date),
      activeCons: info.active_cons || '0',
      maxCons: info.max_connections || '1',
    };

    return {
      ok: true,
      message: 'تم التحقق من الاشتراك السنوي بنجاح! الحساب نشط وجاهز للاستيراد والتشغيل.',
      accountInfo,
    };
  } catch {
    return {
      ok: false,
      message:
        'تعذّر الاختبار المباشر من المتصفح بسبب سياسة CORS في خادم المزود. يمكنك حفظ البيانات أو استخدام ملف/رابط M3U المدمج للتشغيل.',
    };
  }
}

export async function fetchXtreamCatalog(config: SubscriptionConfig): Promise<{
  items: MediaItem[];
  message: string;
}> {
  const base = cleanServerUrl(config.serverUrl);
  const user = encodeURIComponent(config.username.trim());
  const pass = encodeURIComponent(config.password.trim());

  if (!base || !user || !pass) {
    throw new Error('بيانات Xtream غير مكتملة.');
  }

  const vodEndpoint = `${base}/player_api.php?username=${user}&password=${pass}&action=get_vod_streams`;
  const liveEndpoint = `${base}/player_api.php?username=${user}&password=${pass}&action=get_live_streams`;

  const [vodRes, liveRes] = await Promise.allSettled([fetch(vodEndpoint), fetch(liveEndpoint)]);

  const items: MediaItem[] = [];

  if (vodRes.status === 'fulfilled' && vodRes.value.ok) {
    const vodList = (await vodRes.value.json()) as Array<{
      stream_id?: number | string;
      name?: string;
      stream_icon?: string;
      container_extension?: string;
      rating?: string | number;
      category_name?: string;
    }>;

    for (const entry of vodList.slice(0, 120)) {
      if (!entry.stream_id || !entry.name) continue;
      const ext = entry.container_extension || 'mp4';
      const { origin, audioMode } = inferOriginAndAudio(entry.category_name || '', entry.name);
      const mp4Url = `${base}/movie/${user}/${pass}/${entry.stream_id}.${ext}`;
      const hlsUrl = `${base}/movie/${user}/${pass}/${entry.stream_id}.m3u8`;

      items.push({
        id: `xtream-vod-${entry.stream_id}`,
        title: entry.name,
        englishTitle: entry.name,
        kind: 'movie',
        origin,
        year: 2026,
        isNew2026: true,
        audioMode,
        rating: Number(entry.rating) || 8.1,
        duration: 'حسب البث',
        synopsis: `عمل مستورد مباشرة من اشتراكك السنوي (${entry.category_name || 'مكتبة الأفلام'}).`,
        genres: [entry.category_name || 'اشتراك خاص'],
        actorIds: [],
        accentFrom: '#1D4ED8',
        accentTo: '#0B0F17',
        posterUrl: entry.stream_icon || undefined,
        sourceType: 'xtream',
        streams: {
          hlsUrl,
          mediaUrl: mp4Url,
          fastUrl: mp4Url,
          youtubeQuery: entry.name,
        },
      });
    }
  }

  if (liveRes.status === 'fulfilled' && liveRes.value.ok) {
    const liveList = (await liveRes.value.json()) as Array<{
      stream_id?: number | string;
      name?: string;
      stream_icon?: string;
      category_name?: string;
    }>;

    for (const channel of liveList.slice(0, 80)) {
      if (!channel.stream_id || !channel.name) continue;
      const hlsUrl = `${base}/live/${user}/${pass}/${channel.stream_id}.m3u8`;
      const tsUrl = `${base}/live/${user}/${pass}/${channel.stream_id}.ts`;
      const { origin, audioMode } = inferOriginAndAudio(channel.category_name || '', channel.name);

      items.push({
        id: `xtream-live-${channel.stream_id}`,
        title: channel.name,
        englishTitle: channel.name,
        kind: 'live',
        origin,
        year: 2026,
        isNew2026: false,
        audioMode,
        rating: 8.5,
        duration: 'بث مباشر',
        synopsis: `قناة بث مباشر من اشتراكك السنوي (${channel.category_name || 'قنوات البث'}).`,
        genres: [channel.category_name || 'بث مباشر'],
        actorIds: [],
        accentFrom: '#0F766E',
        accentTo: '#0B0F17',
        posterUrl: channel.stream_icon || undefined,
        sourceType: 'xtream',
        streams: {
          hlsUrl,
          mediaUrl: tsUrl,
          fastUrl: hlsUrl,
          youtubeQuery: channel.name,
        },
      });
    }
  }

  if (items.length === 0) {
    return {
      items: [],
      message: 'لم تُرجع استجابة الخادم عناصر قابلة للاستيراد أو أن سياسة CORS منعت القراءة المباشرة.',
    };
  }

  return {
    items,
    message: `تم استيراد ${items.length} عملاً وقناة بنجاح من اشتراك Xtream Codes.`,
  };
}

export function parseM3UContent(rawText: string): MediaItem[] {
  const lines = rawText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const items: MediaItem[] = [];
  let pendingTitle = '';
  let pendingGroup = 'قائمة M3U';
  let pendingLogo = '';

  for (const line of lines) {
    if (line.startsWith('#EXTM3U')) continue;

    if (line.startsWith('#EXTINF')) {
      const commaIndex = line.indexOf(',');
      pendingTitle = commaIndex >= 0 ? line.slice(commaIndex + 1).trim() : 'قناة بدون اسم';

      const groupMatch = line.match(/group-title="([^"]*)"/i);
      pendingGroup = groupMatch?.[1]?.trim() || 'قائمة M3U';

      const logoMatch = line.match(/tvg-logo="([^"]*)"/i);
      pendingLogo = logoMatch?.[1]?.trim() || '';
      continue;
    }

    if (line.startsWith('#')) continue;

    if (/^https?:\/\//i.test(line)) {
      const title = pendingTitle || `بث ${items.length + 1}`;
      const { origin, audioMode } = inferOriginAndAudio(pendingGroup, title);
      const isHls = line.toLowerCase().includes('.m3u8');

      items.push({
        id: `m3u-item-${items.length + 1}-${title.slice(0, 12).replace(/\s+/g, '-')}`,
        title,
        englishTitle: title,
        kind: isHls ? 'live' : 'movie',
        origin,
        year: 2026,
        isNew2026: false,
        audioMode,
        rating: 8.2,
        duration: isHls ? 'بث M3U' : 'ملف وسائط',
        synopsis: `عنصر مستورد من قائمة M3U ضمن مجموعة: ${pendingGroup}.`,
        genres: [pendingGroup],
        actorIds: [],
        accentFrom: '#B45309',
        accentTo: '#0B0F17',
        posterUrl: pendingLogo || undefined,
        sourceType: 'm3u',
        streams: {
          hlsUrl: line,
          mediaUrl: line,
          fastUrl: line,
          youtubeQuery: title,
        },
      });

      pendingTitle = '';
      pendingGroup = 'قائمة M3U';
      pendingLogo = '';

      if (items.length >= 250) break;
    }
  }

  return items;
}

export async function fetchM3UPlaylist(url: string): Promise<MediaItem[]> {
  const trimmed = url.trim();
  if (!trimmed) {
    throw new Error('يرجى إدخال رابط قائمة M3U صالح.');
  }
  const response = await fetch(trimmed);
  if (!response.ok) {
    throw new Error(`تعذّر تحميل ملف القائمة (رمز ${response.status}).`);
  }
  const text = await response.text();
  return parseM3UContent(text);
}
