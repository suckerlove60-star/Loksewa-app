import React from 'react';
import { 
  Sprout, Globe, User as UserIcon, Shield, Search, Menu, 
  X, LogOut, CheckCircle, Bell, MessageSquare
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';

interface HeaderProps {
  onNavigate: (view: string) => void;
  activeView: string;
  onOpenAuth: () => void;
  onOpenSearch?: () => void;
  onOpenFeedback?: () => void;
}

export const Header: React.FC<HeaderProps> = ({ 
  onNavigate, 
  activeView, 
  onOpenAuth,
  onOpenSearch,
  onOpenFeedback
}) => {
  const { language, toggleLanguage, t } = useLanguage();
  const { user, isAdmin, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#DCE4D8] shadow-xs">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="flex items-center justify-between h-16">
          {/* Logo & Brand */}
          <div 
            id="brand-logo-btn"
            onClick={() => { onNavigate('home'); setMobileMenuOpen(false); }}
            className="flex items-center gap-3 cursor-pointer select-none group"
          >
            <div className="w-10 h-10 rounded-xl bg-[#2D4A22] flex items-center justify-center text-[#A4C392] shadow-md shadow-[#2D4A22]/20 group-hover:scale-105 transition-transform">
              <Sprout className="w-6 h-6" />
            </div>
            <div>
              <div className="font-extrabold text-base sm:text-lg text-[#2C3E2D] leading-tight flex items-center gap-1.5">
                {language === 'ne' ? 'कृषि लोकसेवा नेपाल' : 'Agri Loksewa Nepal'}
                <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded bg-[#E8EDE4] text-[#2D4A22] border border-[#DCE4D8]">
                  PSC
                </span>
              </div>
              <p className="text-[11px] text-[#4A7C44] hidden sm:block font-medium">
                {language === 'ne' ? 'प्राविधिक तथा अधिकृत परीक्षा तयारी' : 'Prep with Confidence'}
              </p>
            </div>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-1 text-sm font-semibold">
            <button
              id="nav-home-btn"
              onClick={() => onNavigate('home')}
              className={`px-3 py-2 rounded-xl transition-colors ${
                activeView === 'home' 
                  ? 'bg-[#E8EDE4] text-[#2D4A22] font-bold' 
                  : 'text-[#2C3E2D]/75 hover:text-[#2D4A22] hover:bg-[#F5F7F2]'
              }`}
            >
              {t.home}
            </button>
            <button
              id="nav-daily-btn"
              onClick={() => onNavigate('daily')}
              className={`px-3 py-2 rounded-xl transition-colors flex items-center gap-1.5 ${
                activeView === 'daily' 
                  ? 'bg-[#2D4A22] text-white shadow-xs font-bold' 
                  : 'text-[#2D4A22] hover:bg-[#E8EDE4]'
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-[#A4C392] animate-pulse"></span>
              {t.dailyPractice}
            </button>
            <button
              id="nav-subjects-btn"
              onClick={() => onNavigate('subjects')}
              className={`px-3 py-2 rounded-xl transition-colors ${
                activeView === 'subjects' 
                  ? 'bg-[#E8EDE4] text-[#2D4A22] font-bold' 
                  : 'text-[#2C3E2D]/75 hover:text-[#2D4A22] hover:bg-[#F5F7F2]'
              }`}
            >
              {t.subjects}
            </button>
            <button
              id="nav-materials-btn"
              onClick={() => onNavigate('materials')}
              className={`px-3 py-2 rounded-xl transition-colors ${
                activeView === 'materials' 
                  ? 'bg-[#E8EDE4] text-[#2D4A22] font-bold' 
                  : 'text-[#2C3E2D]/75 hover:text-[#2D4A22] hover:bg-[#F5F7F2]'
              }`}
            >
              {t.studyMaterials}
            </button>
            <button
              id="nav-past-papers-btn"
              onClick={() => onNavigate('previous')}
              className={`px-3 py-2 rounded-xl transition-colors ${
                activeView === 'previous' 
                  ? 'bg-[#E8EDE4] text-[#2D4A22] font-bold' 
                  : 'text-[#2C3E2D]/75 hover:text-[#2D4A22] hover:bg-[#F5F7F2]'
              }`}
            >
              {t.previousQuestions}
            </button>
          </nav>

          {/* Right Action Icons & Controls */}
          <div className="flex items-center gap-2">
            {/* Global Search Button */}
            {onOpenSearch && (
              <button
                id="header-search-btn"
                onClick={onOpenSearch}
                className="p-2 rounded-full text-slate-600 hover:text-[#2D4A22] hover:bg-[#E8EDE4] transition-colors"
                title="खोज्नुहोस् (Search)"
              >
                <Search className="w-4 h-4" />
              </button>
            )}

            {/* User Feedback Button */}
            {onOpenFeedback && (
              <button
                id="header-feedback-btn"
                onClick={onOpenFeedback}
                className="hidden sm:flex items-center gap-1 p-2 rounded-full text-slate-600 hover:text-[#2D4A22] hover:bg-[#E8EDE4] transition-colors"
                title="प्रतिक्रिया तथा सुझाव (Feedback)"
              >
                <MessageSquare className="w-4 h-4" />
              </button>
            )}

            {/* Global Language Switcher */}
            <div className="flex bg-[#E8EDE4] rounded-full p-0.5 sm:p-1 border border-[#DCE4D8]">
              <button
                id="lang-btn-en"
                onClick={() => { if (language !== 'en') toggleLanguage(); }}
                className={`px-2 sm:px-3 py-1 text-xs font-bold rounded-full transition-all ${
                  language === 'en' ? 'bg-white text-[#2C3E2D] shadow-xs' : 'text-gray-500 hover:text-[#2C3E2D]'
                }`}
              >
                <span className="sm:hidden">EN</span>
                <span className="hidden sm:inline">English</span>
              </button>
              <button
                id="lang-btn-ne"
                onClick={() => { if (language !== 'ne') toggleLanguage(); }}
                className={`px-2 sm:px-3 py-1 text-xs font-bold rounded-full transition-all ${
                  language === 'ne' ? 'bg-white text-[#2C3E2D] shadow-xs' : 'text-gray-500 hover:text-[#2C3E2D]'
                }`}
              >
                नेपाली
              </button>
            </div>

            {/* Admin Badge/Link */}
            {isAdmin && (
              <button
                id="header-admin-btn"
                onClick={() => onNavigate('admin')}
                className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-full bg-[#D4A373] text-white hover:bg-[#c29263] transition-colors shadow-xs"
              >
                <Shield className="w-3.5 h-3.5" />
                <span>Admin</span>
              </button>
            )}

            {/* User Profile or Login */}
            {user ? (
              <div className="relative flex items-center gap-1 sm:gap-2">
                <button
                  id="user-profile-btn"
                  onClick={() => onNavigate('dashboard')}
                  className="flex items-center gap-1.5 sm:gap-2 p-1 sm:p-1.5 sm:pl-2.5 rounded-full bg-[#E8EDE4] hover:bg-[#DCE4D8] text-[#2C3E2D] border border-[#DCE4D8] text-xs font-medium transition-colors"
                >
                  <span className="hidden sm:inline max-w-[90px] truncate font-semibold">
                    {user.displayName}
                  </span>
                  <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-[#2D4A22] text-[#A4C392] flex items-center justify-center font-bold text-xs">
                    {user.displayName.charAt(0).toUpperCase()}
                  </div>
                </button>
                <button
                  id="logout-btn"
                  onClick={async () => {
                    await logout();
                    onOpenAuth();
                  }}
                  title={t.logout}
                  className="hidden sm:block p-2 rounded-full text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                id="header-login-btn"
                onClick={onOpenAuth}
                className="flex items-center gap-1 px-2.5 sm:px-4 py-1.5 rounded-full bg-[#2D4A22] text-white text-xs font-bold hover:bg-[#253D1C] shadow-xs transition-colors"
              >
                <UserIcon className="w-3.5 h-3.5 text-[#A4C392]" />
                <span className="hidden xs:inline">{t.login}</span>
              </button>
            )}

            {/* Mobile Menu Toggle Button */}
            <button
              id="mobile-menu-btn"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 rounded-xl text-[#2C3E2D] hover:bg-[#E8EDE4]"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-[#DCE4D8] bg-white px-4 py-4 space-y-2 shadow-lg animate-in slide-in-from-top-2 duration-150">
          <button
            onClick={() => { onNavigate('home'); setMobileMenuOpen(false); }}
            className="w-full text-left px-3 py-2.5 rounded-xl font-medium text-[#2C3E2D] hover:bg-[#F5F7F2]"
          >
            {t.home}
          </button>
          <button
            onClick={() => { onNavigate('daily-sets'); setMobileMenuOpen(false); }}
            className="w-full text-left px-3 py-2.5 rounded-xl font-bold bg-[#E8EDE4] text-[#2D4A22] flex items-center justify-between"
          >
            <span>{language === 'ne' ? 'दैनिक अभ्यास सेटहरू' : 'Practice Sets'}</span>
            <span className="text-xs bg-[#2D4A22] text-white px-2 py-0.5 rounded-full">५० MCQs</span>
          </button>
          <button
            onClick={() => { onNavigate('subjects'); setMobileMenuOpen(false); }}
            className="w-full text-left px-3 py-2.5 rounded-xl font-medium text-[#2C3E2D] hover:bg-[#F5F7F2]"
          >
            {t.subjects} &amp; {t.topics}
          </button>
          <button
            onClick={() => { onNavigate('materials'); setMobileMenuOpen(false); }}
            className="w-full text-left px-3 py-2.5 rounded-xl font-medium text-[#2C3E2D] hover:bg-[#F5F7F2]"
          >
            {t.studyMaterials}
          </button>
          <button
            onClick={() => { onNavigate('previous'); setMobileMenuOpen(false); }}
            className="w-full text-left px-3 py-2.5 rounded-xl font-medium text-[#2C3E2D] hover:bg-[#F5F7F2]"
          >
            {t.previousQuestions}
          </button>
          <button
            onClick={() => { onNavigate('bookmarks'); setMobileMenuOpen(false); }}
            className="w-full text-left px-3 py-2.5 rounded-xl font-medium text-[#2C3E2D] hover:bg-[#F5F7F2]"
          >
            {t.bookmarks}
          </button>
          <button
            onClick={() => { onNavigate('dashboard'); setMobileMenuOpen(false); }}
            className="w-full text-left px-3 py-2.5 rounded-xl font-medium text-[#2C3E2D] hover:bg-[#F5F7F2]"
          >
            {t.dashboard}
          </button>
          {onOpenSearch && (
            <button
              onClick={() => { onOpenSearch(); setMobileMenuOpen(false); }}
              className="w-full text-left px-3 py-2.5 rounded-xl font-medium text-[#2C3E2D] hover:bg-[#F5F7F2] flex items-center gap-2"
            >
              <Search className="w-4 h-4 text-slate-500" />
              <span>खोज्नुहोस् (Search)</span>
            </button>
          )}
          {onOpenFeedback && (
            <button
              onClick={() => { onOpenFeedback(); setMobileMenuOpen(false); }}
              className="w-full text-left px-3 py-2.5 rounded-xl font-medium text-[#2C3E2D] hover:bg-[#F5F7F2] flex items-center gap-2"
            >
              <MessageSquare className="w-4 h-4 text-slate-500" />
              <span>सुझाव तथा प्रतिक्रिया (Feedback)</span>
            </button>
          )}
          {isAdmin && (
            <button
              onClick={() => { onNavigate('admin'); setMobileMenuOpen(false); }}
              className="w-full text-left px-3 py-2.5 rounded-xl font-bold bg-[#D4A373]/15 text-[#8c5e32] border border-[#D4A373]/30 flex items-center gap-2"
            >
              <Shield className="w-4 h-4 text-[#D4A373]" />
              <span>{t.adminPanel}</span>
            </button>
          )}
          {user ? (
            <button
              onClick={async () => {
                setMobileMenuOpen(false);
                await logout();
                onOpenAuth();
              }}
              className="w-full text-left px-3 py-2.5 rounded-xl font-medium text-rose-600 hover:bg-rose-50 flex items-center gap-2 border-t border-slate-100 pt-3"
            >
              <LogOut className="w-4 h-4" />
              <span>{t.logout} ({user.displayName})</span>
            </button>
          ) : (
            <button
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenAuth();
              }}
              className="w-full text-left px-3 py-2.5 rounded-xl font-bold text-white bg-[#2D4A22] hover:bg-[#253D1C] flex items-center justify-center gap-2 mt-2"
            >
              <UserIcon className="w-4 h-4 text-[#A4C392]" />
              <span>{t.login} / {t.register}</span>
            </button>
          )}
        </div>
      )}
    </header>
  );
};
