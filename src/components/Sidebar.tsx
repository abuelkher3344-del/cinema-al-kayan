import {
  Clapperboard,
  Download,
  Film,
  Flame,
  Globe2,
  Heart,
  Home,
  Maximize2,
  Minimize2,
  Monitor,
  MoonStar,
  Radio,
  Settings,
  Sparkles,
  Tv,
  Users,
  X,
} from 'lucide-react';
import type { SectionId } from '../types/cinema';

export interface NavItem {
  id: SectionId;
  label: string;
  badge?: string | number;
  icon: typeof Home;
}

interface SidebarProps {
  activeSection: SectionId;
  onSelectSection: (section: SectionId) => void;
  favoritesCount: number;
  importedCount: number;
  subscriptionActive: boolean;
  tvMode: boolean;
  onToggleTvMode: () => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  canInstallPwa: boolean;
  onInstallPwa: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({
  activeSection,
  onSelectSection,
  favoritesCount,
  importedCount,
  subscriptionActive,
  tvMode,
  onToggleTvMode,
  isFullscreen,
  onToggleFullscreen,
  canInstallPwa,
  onInstallPwa,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const navItems: NavItem[] = [
    { id: 'home', label: 'الرئيسية', icon: Home },
    { id: 'favorites', label: 'المفضلة', badge: favoritesCount, icon: Heart },
    { id: 'new-2026', label: 'جديد 2026', badge: '2026', icon: Flame },
    { id: 'ramadan', label: 'مواسم رمضان المصرية', badge: '9 سنوات', icon: MoonStar },
    { id: 'egyptian', label: 'الأفلام والمسلسلات المصرية', icon: Film },
    { id: 'programs-plays', label: 'البرامج والمسرحيات المصرية', icon: Clapperboard },
    { id: 'turkish', label: 'المحتوى التركي', icon: Tv },
    { id: 'indian', label: 'المحتوى الهندي', icon: Sparkles },
    { id: 'foreign', label: 'الأفلام الأجنبية المترجمة', icon: Globe2 },
    { id: 'actors', label: 'قائمة الممثلين', icon: Users },
    ...(importedCount > 0
      ? [
          {
            id: 'subscription-library' as SectionId,
            label: 'مكتبة اشتراكي',
            badge: importedCount,
            icon: Radio,
          },
        ]
      : []),
    {
      id: 'settings',
      label: 'الاشتراك والإعدادات',
      badge: subscriptionActive ? 'مربوط' : undefined,
      icon: Settings,
    },
  ];

  const handleSelect = (id: SectionId) => {
    onSelectSection(id);
    onCloseMobile();
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#0F1522] border-l border-white/10">
      {/* Brand Header */}
      <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-4">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#E5A93C] to-[#9A6513] text-[#0B0F17] shadow-lg shadow-[#E5A93C]/20">
            <Clapperboard className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-lg font-extrabold tracking-tight text-white">سينما الكيان</h1>
            <p className="text-[11px] font-medium text-slate-400">منصة الترفيه الشاملة</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="إغلاق القائمة"
          className="rounded-xl p-2 text-slate-300 hover:bg-white/10 lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Quick Display Controls (TV Mode / Fullscreen / PWA Install) */}
      <div className="grid grid-cols-2 gap-2 border-b border-white/10 p-3">
        <button
          type="button"
          onClick={onToggleTvMode}
          className={`flex items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-bold transition ${
            tvMode
              ? 'bg-[#E5A93C] text-[#0B0F17]'
              : 'bg-[#1A2234] text-slate-200 hover:bg-[#232E45]'
          }`}
          title="تكبير الأزرار والخطوط لشاشة التلفزيون والريموت"
        >
          <Monitor className="h-4 w-4 shrink-0" />
          <span>وضع التلفزيون</span>
        </button>

        <button
          type="button"
          onClick={onToggleFullscreen}
          className="flex items-center justify-center gap-1.5 rounded-xl bg-[#1A2234] px-2.5 py-2 text-xs font-bold text-slate-200 transition hover:bg-[#232E45]"
          title="تبديل وضع ملء الشاشة"
        >
          {isFullscreen ? (
            <>
              <Minimize2 className="h-4 w-4 shrink-0 text-[#E5A93C]" />
              <span>تصغير الشاشة</span>
            </>
          ) : (
            <>
              <Maximize2 className="h-4 w-4 shrink-0 text-[#E5A93C]" />
              <span>ملء الشاشة</span>
            </>
          )}
        </button>

        {canInstallPwa && (
          <button
            type="button"
            onClick={onInstallPwa}
            className="col-span-2 flex items-center justify-center gap-2 rounded-xl bg-emerald-600/20 border border-emerald-500/40 px-3 py-2 text-xs font-bold text-emerald-300 transition hover:bg-emerald-600/30"
          >
            <Download className="h-4 w-4" />
            <span>تثبيت التطبيق على الجهاز</span>
          </button>
        )}
      </div>

      {/* Navigation Sections */}
      <nav aria-label="أقسام المنصة الرئيسية" className="flex-1 space-y-1 overflow-y-auto p-3">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelect(item.id)}
              className={`group flex w-full items-center justify-between gap-2 rounded-2xl px-3.5 py-3 text-right text-sm font-bold transition ${
                isActive
                  ? 'bg-[#E5A93C] text-[#0B0F17] shadow-lg shadow-[#E5A93C]/15'
                  : 'text-slate-300 hover:bg-[#1A2234] hover:text-white'
              }`}
            >
              <span className="flex items-center gap-3 truncate">
                <Icon
                  className={`h-5 w-5 shrink-0 ${
                    isActive ? 'text-[#0B0F17]' : 'text-[#E5A93C]'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </span>
              {item.badge !== undefined && item.badge !== 0 && (
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-extrabold ${
                    isActive
                      ? 'bg-[#0B0F17]/20 text-[#0B0F17]'
                      : 'bg-white/10 text-slate-200'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Subscription Status Footer */}
      <div className="border-t border-white/10 p-3">
        <button
          type="button"
          onClick={() => handleSelect('settings')}
          className="flex w-full items-center justify-between rounded-2xl bg-[#161E2E] px-3.5 py-2.5 text-right transition hover:bg-[#1E293E]"
        >
          <div>
            <p className="text-xs font-bold text-white">الاشتراك السنوي والمصادر</p>
            <p className="text-[11px] text-slate-400">
              {subscriptionActive ? 'مربوط ومفعّل محلياً' : 'المكتبة الفورية + دعم Xtream/M3U'}
            </p>
          </div>
          <span
            className={`h-2.5 w-2.5 rounded-full ${
              subscriptionActive ? 'bg-emerald-400 shadow-sm shadow-emerald-400' : 'bg-amber-400'
            }`}
          />
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop & TV Persistent Sidebar */}
      <aside className="hidden lg:block lg:w-72 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="w-72 max-w-[85vw] h-full shadow-2xl">{sidebarContent}</div>
          <button
            type="button"
            aria-label="إغلاق الخلفية"
            onClick={onCloseMobile}
            className="flex-1 bg-black/70 backdrop-blur-xs"
          />
        </div>
      )}
    </>
  );
}
