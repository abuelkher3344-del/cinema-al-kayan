import { useState, type ChangeEvent } from 'react';
import {
  CheckCircle2,
  Database,
  FileUp,
  KeyRound,
  Monitor,
  Play,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Tv,
  Wifi,
} from 'lucide-react';
import type {
  ApiSettings,
  MediaItem,
  PlayerEngineId,
  SubscriptionConfig,
} from '../types/cinema';
import {
  fetchM3UPlaylist,
  fetchXtreamCatalog,
  parseM3UContent,
  testXtreamConnection,
} from '../services/subscriptionService';
import { fetchTmdbTrendingAndSearch } from '../services/externalApiService';

interface SettingsViewProps {
  subscription: SubscriptionConfig;
  onSaveSubscription: (config: SubscriptionConfig) => void;
  onClearSubscription: () => void;
  onImportSubscriptionItems: (items: MediaItem[]) => void;
  importedSubCount: number;
  apiSettings: ApiSettings;
  onSaveApiSettings: (settings: ApiSettings) => void;
  onImportTmdbItems: (items: MediaItem[]) => void;
  tmdbImportedCount: number;
}

export function SettingsView({
  subscription,
  onSaveSubscription,
  onClearSubscription,
  onImportSubscriptionItems,
  importedSubCount,
  apiSettings,
  onSaveApiSettings,
  onImportTmdbItems,
  tmdbImportedCount,
}: SettingsViewProps) {
  const [subDraft, setSubDraft] = useState<SubscriptionConfig>(subscription);
  const [apiDraft, setApiDraft] = useState<ApiSettings>(apiSettings);
  const [statusMessage, setStatusMessage] = useState<string>('');
  const [statusType, setStatusType] = useState<'ok' | 'warn' | 'info'>('info');
  const [busyAction, setBusyAction] = useState<string>('');

  const showStatus = (msg: string, type: 'ok' | 'warn' | 'info' = 'info') => {
    setStatusMessage(msg);
    setStatusType(type);
  };

  const handleSaveSub = () => {
    onSaveSubscription(subDraft);
    showStatus('تم حفظ بيانات الاشتراك السنوي محلياً على جهازك بأمان.', 'ok');
  };

  const handleTestXtream = async () => {
    setBusyAction('test');
    try {
      const result = await testXtreamConnection(
        subDraft.serverUrl,
        subDraft.username,
        subDraft.password,
      );
      const updated: SubscriptionConfig = {
        ...subDraft,
        lastTestedAt: new Date().toLocaleString('ar-EG'),
        accountInfo: result.accountInfo,
      };
      setSubDraft(updated);
      onSaveSubscription(updated);
      showStatus(result.message, result.ok ? 'ok' : 'warn');
    } finally {
      setBusyAction('');
    }
  };

  const handleImportXtream = async () => {
    setBusyAction('import-xtream');
    try {
      onSaveSubscription(subDraft);
      const result = await fetchXtreamCatalog(subDraft);
      if (result.items.length > 0) {
        onImportSubscriptionItems(result.items);
        showStatus(result.message, 'ok');
      } else {
        showStatus(result.message, 'warn');
      }
    } catch (err) {
      showStatus(
        err instanceof Error ? err.message : 'تعذّر استيراد قنوات الاشتراك حالياً.',
        'warn',
      );
    } finally {
      setBusyAction('');
    }
  };

  const handleImportM3uUrl = async () => {
    setBusyAction('import-m3u');
    try {
      onSaveSubscription(subDraft);
      const items = await fetchM3UPlaylist(subDraft.m3uUrl);
      onImportSubscriptionItems(items);
      showStatus(`تم تحليل واستيراد ${items.length} قناة وعملاً من رابط M3U بنجاح.`, 'ok');
    } catch (err) {
      showStatus(
        err instanceof Error
          ? err.message
          : 'تعذّر تحميل الرابط مباشرة. يمكنك لصق محتوى M3U أو رفع الملف من جهازك.',
        'warn',
      );
    } finally {
      setBusyAction('');
    }
  };

  const handleParseRawM3u = () => {
    const items = parseM3UContent(subDraft.m3uRawText);
    if (items.length === 0) {
      showStatus('لم يتم العثور على روابط صالحة داخل نص M3U المدخل.', 'warn');
      return;
    }
    onSaveSubscription(subDraft);
    onImportSubscriptionItems(items);
    showStatus(`تم استيراد ${items.length} قناة وعملاً من ملف/نص M3U محلياً بنجاح!`, 'ok');
  };

  const handleM3uFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const updated = { ...subDraft, mode: 'm3u' as const, m3uRawText: text };
    setSubDraft(updated);
    onSaveSubscription(updated);
    const items = parseM3UContent(text);
    onImportSubscriptionItems(items);
    showStatus(`تمت قراءة الملف (${file.name}) واستيراد ${items.length} عنصراً بنجاح.`, 'ok');
  };

  const handleSaveApi = () => {
    onSaveApiSettings(apiDraft);
    showStatus('تم حفظ تفضيلات العرض ومفاتيح API محلياً.', 'ok');
  };

  const handleFetchTmdb = async () => {
    setBusyAction('tmdb');
    try {
      onSaveApiSettings(apiDraft);
      const items = await fetchTmdbTrendingAndSearch(apiDraft.tmdbApiKey);
      onImportTmdbItems(items);
      showStatus(`تم جلب ${items.length} عملاً حديثاً من قاعدة بيانات TMDB الرسمية بنجاح.`, 'ok');
    } catch (err) {
      showStatus(err instanceof Error ? err.message : 'تعذّر الجلب من TMDB.', 'warn');
    } finally {
      setBusyAction('');
    }
  };

  const handleClearSub = () => {
    const empty: SubscriptionConfig = {
      mode: 'xtream',
      label: 'اشتراكي السنوي',
      serverUrl: '',
      username: '',
      password: '',
      m3uUrl: '',
      m3uRawText: '',
    };
    setSubDraft(empty);
    onClearSubscription();
    showStatus('تم مسح بيانات الاشتراك السنوي المحفوظة من هذا الجهاز.', 'info');
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Status Banner */}
      {statusMessage && (
        <div
          className={`flex items-center gap-3 rounded-2xl border p-4 text-sm font-bold ${
            statusType === 'ok'
              ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200'
              : statusType === 'warn'
                ? 'border-amber-500/40 bg-amber-500/15 text-amber-200'
                : 'border-sky-500/40 bg-sky-500/15 text-sky-200'
          }`}
        >
          <CheckCircle2 className="h-5 w-5 shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}

      {/* 1. Annual Subscription Linking (Xtream Codes & M3U) */}
      <section className="rounded-3xl border border-white/10 bg-[#121826] p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E5A93C]/20 text-[#E5A93C]">
              <Tv className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-lg font-black text-white">ربط الاشتراك السنوي (Xtream / M3U)</h2>
              <p className="text-xs text-slate-400">
                تُحفظ بيانات اشتراكك محلياً على جهازك فقط ولا تُرسل لأي خادم خارجي.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500/15 px-3 py-1.5 text-xs font-bold text-emerald-300 border border-emerald-500/30">
              <ShieldCheck className="h-4 w-4" />
              <span>حفظ محلي آمن</span>
            </span>
            {importedSubCount > 0 && (
              <span className="rounded-xl bg-[#E5A93C] px-3 py-1.5 text-xs font-black text-[#0B0F17]">
                {importedSubCount} عنصر مستورد
              </span>
            )}
          </div>
        </div>

        {/* Mode Switcher */}
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSubDraft({ ...subDraft, mode: 'xtream' })}
            className={`rounded-2xl px-4 py-2.5 text-xs font-extrabold transition ${
              subDraft.mode === 'xtream'
                ? 'bg-[#E5A93C] text-[#0B0F17]'
                : 'bg-[#1A2234] text-slate-300 hover:bg-[#232E45]'
            }`}
          >
            ربط Xtream Codes API
          </button>
          <button
            type="button"
            onClick={() => setSubDraft({ ...subDraft, mode: 'm3u' })}
            className={`rounded-2xl px-4 py-2.5 text-xs font-extrabold transition ${
              subDraft.mode === 'm3u'
                ? 'bg-[#E5A93C] text-[#0B0F17]'
                : 'bg-[#1A2234] text-slate-300 hover:bg-[#232E45]'
            }`}
          >
            قائمة M3U / M3U8 أو ملف محلي
          </button>
        </div>

        {subDraft.mode === 'xtream' ? (
          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="block space-y-1.5 sm:col-span-2">
              <span className="text-xs font-bold text-slate-300">اسم تعريفي للاشتراك</span>
              <input
                type="text"
                value={subDraft.label}
                onChange={(e) => setSubDraft({ ...subDraft, label: e.target.value })}
                placeholder="مثال: اشتراك الكيان السنوي"
                className="w-full rounded-2xl border border-white/15 bg-[#0B0F17] px-4 py-3 text-sm text-white placeholder:text-slate-500"
              />
            </label>

            <label className="block space-y-1.5 sm:col-span-2">
              <span className="text-xs font-bold text-slate-300">رابط الخادم (Server URL)</span>
              <input
                type="url"
                dir="ltr"
                value={subDraft.serverUrl}
                onChange={(e) => setSubDraft({ ...subDraft, serverUrl: e.target.value })}
                placeholder="https://example-provider.com:8080"
                className="w-full rounded-2xl border border-white/15 bg-[#0B0F17] px-4 py-3 text-sm text-white placeholder:text-slate-500"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-bold text-slate-300">اسم المستخدم (Username)</span>
              <input
                type="text"
                dir="ltr"
                value={subDraft.username}
                onChange={(e) => setSubDraft({ ...subDraft, username: e.target.value })}
                placeholder="username"
                className="w-full rounded-2xl border border-white/15 bg-[#0B0F17] px-4 py-3 text-sm text-white placeholder:text-slate-500"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-bold text-slate-300">كلمة المرور (Password)</span>
              <input
                type="password"
                dir="ltr"
                value={subDraft.password}
                onChange={(e) => setSubDraft({ ...subDraft, password: e.target.value })}
                placeholder="••••••••"
                className="w-full rounded-2xl border border-white/15 bg-[#0B0F17] px-4 py-3 text-sm text-white placeholder:text-slate-500"
              />
            </label>

            {subDraft.accountInfo && (
              <div className="sm:col-span-2 grid grid-cols-2 gap-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-xs sm:grid-cols-4">
                <div>
                  <p className="text-slate-400">حالة الاشتراك</p>
                  <p className="mt-1 font-extrabold text-emerald-300">{subDraft.accountInfo.status}</p>
                </div>
                <div>
                  <p className="text-slate-400">تاريخ الانتهاء</p>
                  <p className="mt-1 font-extrabold text-white">{subDraft.accountInfo.expDate}</p>
                </div>
                <div>
                  <p className="text-slate-400">الاتصالات النشطة</p>
                  <p className="mt-1 font-extrabold text-white">{subDraft.accountInfo.activeCons}</p>
                </div>
                <div>
                  <p className="text-slate-400">الحد الأقصى للأجهزة</p>
                  <p className="mt-1 font-extrabold text-white">{subDraft.accountInfo.maxCons}</p>
                </div>
              </div>
            )}

            <div className="sm:col-span-2 flex flex-wrap gap-2.5 pt-2">
              <button
                type="button"
                onClick={handleSaveSub}
                className="inline-flex items-center gap-2 rounded-2xl bg-[#E5A93C] px-4 py-2.5 text-xs font-black text-[#0B0F17] hover:bg-[#f2bb54]"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>حفظ الاشتراك محلياً</span>
              </button>

              <button
                type="button"
                onClick={handleTestXtream}
                disabled={busyAction === 'test'}
                className="inline-flex items-center gap-2 rounded-2xl bg-[#1A2234] px-4 py-2.5 text-xs font-extrabold text-white hover:bg-[#253048] disabled:opacity-50"
              >
                <Wifi className="h-4 w-4 text-[#E5A93C]" />
                <span>{busyAction === 'test' ? 'جارٍ الاختبار...' : 'اختبار الاتصال'}</span>
              </button>

              <button
                type="button"
                onClick={handleImportXtream}
                disabled={busyAction === 'import-xtream'}
                className="inline-flex items-center gap-2 rounded-2xl border border-emerald-400/40 bg-emerald-500/20 px-4 py-2.5 text-xs font-extrabold text-emerald-200 hover:bg-emerald-500/30 disabled:opacity-50"
              >
                <Play className="h-4 w-4" />
                <span>
                  {busyAction === 'import-xtream'
                    ? 'جارٍ الاستيراد...'
                    : 'استيراد وتشغيل قنوات وأفلام الاشتراك'}
                </span>
              </button>

              <button
                type="button"
                onClick={handleClearSub}
                className="inline-flex items-center gap-2 rounded-2xl bg-rose-500/15 px-4 py-2.5 text-xs font-bold text-rose-300 hover:bg-rose-500/25"
              >
                <Trash2 className="h-4 w-4" />
                <span>مسح البيانات</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-5 space-y-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-bold text-slate-300">رابط قائمة M3U / M3U8</span>
              <input
                type="url"
                dir="ltr"
                value={subDraft.m3uUrl}
                onChange={(e) => setSubDraft({ ...subDraft, m3uUrl: e.target.value })}
                placeholder="https://example.com/playlist.m3u8"
                className="w-full rounded-2xl border border-white/15 bg-[#0B0F17] px-4 py-3 text-sm text-white placeholder:text-slate-500"
              />
            </label>

            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={handleImportM3uUrl}
                disabled={busyAction === 'import-m3u'}
                className="inline-flex items-center gap-2 rounded-2xl bg-[#E5A93C] px-4 py-2.5 text-xs font-black text-[#0B0F17] hover:bg-[#f2bb54] disabled:opacity-50"
              >
                <RefreshCw className="h-4 w-4" />
                <span>{busyAction === 'import-m3u' ? 'جارٍ التحميل...' : 'جلب وتشغيل من الرابط'}</span>
              </button>

              <label className="inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-[#1A2234] px-4 py-2.5 text-xs font-extrabold text-white hover:bg-[#253048]">
                <FileUp className="h-4 w-4 text-[#E5A93C]" />
                <span>رفع ملف .m3u / .m3u8 من الجهاز</span>
                <input
                  type="file"
                  accept=".m3u,.m3u8,.txt"
                  onChange={handleM3uFileUpload}
                  className="hidden"
                />
              </label>
            </div>

            <label className="block space-y-1.5">
              <span className="text-xs font-bold text-slate-300">
                أو الصق محتوى قائمة M3U مباشرة هنا (يعمل فوراً بدون قيود CORS)
              </span>
              <textarea
                rows={4}
                dir="ltr"
                value={subDraft.m3uRawText}
                onChange={(e) => setSubDraft({ ...subDraft, m3uRawText: e.target.value })}
                placeholder="#EXTM3U&#10;#EXTINF:-1 group-title=&quot;أفلام&quot;,قناة سينما&#10;https://..."
                className="w-full rounded-2xl border border-white/15 bg-[#0B0F17] p-3 text-xs text-slate-200 placeholder:text-slate-500"
              />
            </label>

            <button
              type="button"
              onClick={handleParseRawM3u}
              className="inline-flex items-center gap-2 rounded-2xl border border-emerald-400/40 bg-emerald-500/20 px-4 py-2.5 text-xs font-extrabold text-emerald-200 hover:bg-emerald-500/30"
            >
              <Play className="h-4 w-4" />
              <span>تحليل وتشغيل النص المُلصق</span>
            </button>
          </div>
        )}
      </section>

      {/* 2. Official APIs Auto-Fetch (TMDB & YouTube) */}
      <section className="rounded-3xl border border-white/10 bg-[#121826] p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-500/20 text-sky-300">
              <Database className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-lg font-black text-white">
                الجلب التلقائي عبر APIs الرسمية (TMDB وYouTube)
              </h2>
              <p className="text-xs text-slate-400">
                اختياري — المنصة تعمل فوراً بالمكتبة المدمجة، وعند إضافة مفتاح TMDB/YouTube تُجلب
                الملصقات والعروض الرسمية تلقائياً.
              </p>
            </div>
          </div>
          {tmdbImportedCount > 0 && (
            <span className="rounded-xl bg-sky-500/20 px-3 py-1.5 text-xs font-bold text-sky-200 border border-sky-400/30">
              {tmdbImportedCount} عمل مجلوب من TMDB
            </span>
          )}
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="block space-y-1.5">
            <span className="flex items-center gap-1.5 text-xs font-bold text-slate-300">
              <KeyRound className="h-3.5 w-3.5 text-[#E5A93C]" />
              <span>مفتاح TMDB API Key (مجاني)</span>
            </span>
            <input
              type="password"
              dir="ltr"
              value={apiDraft.tmdbApiKey}
              onChange={(e) => setApiDraft({ ...apiDraft, tmdbApiKey: e.target.value })}
              placeholder="TMDB v3 API Key"
              className="w-full rounded-2xl border border-white/15 bg-[#0B0F17] px-4 py-3 text-sm text-white placeholder:text-slate-500"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="flex items-center gap-1.5 text-xs font-bold text-slate-300">
              <KeyRound className="h-3.5 w-3.5 text-[#E5A93C]" />
              <span>مفتاح YouTube Data API v3 (للمشغّل الثالث)</span>
            </span>
            <input
              type="password"
              dir="ltr"
              value={apiDraft.youtubeApiKey}
              onChange={(e) => setApiDraft({ ...apiDraft, youtubeApiKey: e.target.value })}
              placeholder="YouTube API Key"
              className="w-full rounded-2xl border border-white/15 bg-[#0B0F17] px-4 py-3 text-sm text-white placeholder:text-slate-500"
            />
          </label>
        </div>

        <div className="mt-4 flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={handleSaveApi}
            className="inline-flex items-center gap-2 rounded-2xl bg-[#E5A93C] px-4 py-2.5 text-xs font-black text-[#0B0F17] hover:bg-[#f2bb54]"
          >
            <CheckCircle2 className="h-4 w-4" />
            <span>حفظ المفاتيح والإعدادات</span>
          </button>

          <button
            type="button"
            onClick={handleFetchTmdb}
            disabled={busyAction === 'tmdb'}
            className="inline-flex items-center gap-2 rounded-2xl border border-sky-400/40 bg-sky-500/20 px-4 py-2.5 text-xs font-extrabold text-sky-200 hover:bg-sky-500/30 disabled:opacity-50"
          >
            <RefreshCw className="h-4 w-4" />
            <span>
              {busyAction === 'tmdb'
                ? 'جارٍ الجلب...'
                : 'جلب أحدث الأعمال والملصقات من TMDB'}
            </span>
          </button>
        </div>
      </section>

      {/* 3. Player & TV Preferences */}
      <section className="rounded-3xl border border-white/10 bg-[#121826] p-5 sm:p-6">
        <div className="flex items-center gap-3 border-b border-white/10 pb-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-500/20 text-violet-300">
            <Monitor className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-lg font-black text-white">تفضيلات المشغّلات وتجربة التلفزيون</h2>
            <p className="text-xs text-slate-400">
              اضبط المشغّل الافتراضي وتنقل الريموت كنترول والشاشة الكبيرة.
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <label className="block space-y-1.5">
            <span className="text-xs font-bold text-slate-300">المشغّل الافتراضي عند الفتح</span>
            <select
              value={apiDraft.preferredEngine}
              onChange={(e) => {
                const updated = {
                  ...apiDraft,
                  preferredEngine: e.target.value as PlayerEngineId,
                };
                setApiDraft(updated);
                onSaveApiSettings(updated);
              }}
              className="w-full rounded-2xl border border-white/15 bg-[#0B0F17] px-4 py-3 text-sm font-bold text-white"
            >
              <option value="hls">المشغّل 1 — بث مباشر / HLS</option>
              <option value="media">المشغّل 2 — الوسائط والملفات</option>
              <option value="fast">المشغّل 3 — البديل السريع / التضمين</option>
            </select>
          </label>

          <label className="flex items-center justify-between rounded-2xl border border-white/10 bg-[#0B0F17] p-4">
            <span className="text-xs font-bold text-slate-200">تفعيل وضع شاشة التلفزيون (TV Mode)</span>
            <input
              type="checkbox"
              checked={apiDraft.tvMode}
              onChange={(e) => {
                const updated = { ...apiDraft, tvMode: e.target.checked };
                setApiDraft(updated);
                onSaveApiSettings(updated);
              }}
              className="h-5 w-5 accent-[#E5A93C]"
            />
          </label>

          <label className="flex items-center justify-between rounded-2xl border border-white/10 bg-[#0B0F17] p-4">
            <span className="text-xs font-bold text-slate-200">تشغيل الحلقة التالية تلقائياً</span>
            <input
              type="checkbox"
              checked={apiDraft.autoNextEpisode}
              onChange={(e) => {
                const updated = { ...apiDraft, autoNextEpisode: e.target.checked };
                setApiDraft(updated);
                onSaveApiSettings(updated);
              }}
              className="h-5 w-5 accent-[#E5A93C]"
            />
          </label>
        </div>

        <div className="mt-4 rounded-2xl border border-white/10 bg-[#0B0F17] p-4 text-xs leading-relaxed text-slate-300">
          <strong className="text-[#E5A93C]">اختصارات الريموت ولوحة المفاتيح:</strong> الأسهم للتنقل
          والتركيز الواضح باللون الذهبي • <code className="text-white">Enter</code> لفتح العمل أو
          تشغيله • <code className="text-white">1 / 2 / 3</code> للتبديل الفوري بين المشغّلات الثلاثة
          داخل العرض • <code className="text-white">Esc</code> للرجوع أو إغلاق النافذة.
        </div>
      </section>
    </div>
  );
}
