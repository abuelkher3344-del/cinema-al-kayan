import { Flame, Heart, Home, MoonStar, Users } from 'lucide-react';
import type { SectionId } from '../types/cinema';

interface MobileNavProps {
  activeSection: SectionId;
  onSelectSection: (section: SectionId) => void;
}

export function MobileNav({ activeSection, onSelectSection }: MobileNavProps) {
  const items: Array<{ id: SectionId; label: string; icon: typeof Home }> = [
    { id: 'home', label: 'الرئيسية', icon: Home },
    { id: 'new-2026', label: '2026', icon: Flame },
    { id: 'ramadan', label: 'رمضان', icon: MoonStar },
    { id: 'actors', label: 'الممثلون', icon: Users },
    { id: 'favorites', label: 'المفضلة', icon: Heart },
  ];

  return (
    <nav
      aria-label="تنقل الهاتف السريع"
      className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-white/10 bg-[#0F1522]/95 backdrop-blur-md lg:hidden"
    >
      {items.map((item) => {
        const Icon = item.icon;
        const active = activeSection === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelectSection(item.id)}
            className={`flex flex-col items-center justify-center gap-1 py-2.5 text-[11px] font-bold transition ${
              active ? 'text-[#E5A93C]' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Icon className="h-5 w-5" />
            <span>{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
