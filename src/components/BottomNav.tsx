import React from 'react';
import { Home, BookOpen, Clock, Bookmark, User } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

interface BottomNavProps {
  activeTab: string;
  onSelectTab: (tab: string) => void;
}

export const BottomNav: React.FC<BottomNavProps> = ({ activeTab, onSelectTab }) => {
  const { t } = useLanguage();

  const tabs = [
    { id: 'home', label: t.home, icon: Home },
    { id: 'daily', label: t.dailyPractice, icon: Clock, highlight: true },
    { id: 'subjects', label: t.subjects, icon: BookOpen },
    { id: 'bookmarks', label: t.bookmarks, icon: Bookmark },
    { id: 'dashboard', label: t.profile, icon: User }
  ];

  return (
    <div className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-lg border-t border-[#DCE4D8] pb-safe shadow-lg">
      <div className="flex items-center justify-around h-16 max-w-md mx-auto px-2">
        {tabs.map(tab => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              id={`tab-bottom-${tab.id}`}
              onClick={() => onSelectTab(tab.id)}
              className={`flex flex-col items-center justify-center flex-1 py-1 transition-all ${
                isActive 
                  ? 'text-[#2D4A22] font-bold scale-105' 
                  : 'text-[#2C3E2D]/60 hover:text-[#2D4A22]'
              }`}
            >
              <div className="relative">
                <Icon className={`w-5 h-5 ${tab.highlight && !isActive ? 'text-[#4A7C44]' : ''}`} />
                {tab.highlight && (
                  <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-[#A4C392]" />
                )}
              </div>
              <span className="text-[10px] mt-0.5 tracking-tight line-clamp-1 max-w-[64px]">
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
