import React from 'react';
import { 
  Clock, Play, BookOpen, FileText, Bell, Search, Award, 
  ChevronRight, Sparkles, CheckCircle2, TrendingUp, AlertTriangle, Layers
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { Subject, MCQQuestion, Notice, StudyMaterial, PracticeSet } from '../types';

interface HomeViewProps {
  onNavigate: (view: string, extra?: any) => void;
  subjects: Subject[];
  questions: MCQQuestion[];
  notices: Notice[];
  materials: StudyMaterial[];
  practiceSets?: PracticeSet[];
  onOpenAuth: () => void;
  hasActiveSession: boolean;
}

export const HomeView: React.FC<HomeViewProps> = ({
  onNavigate,
  subjects,
  questions,
  notices,
  materials,
  practiceSets = [],
  onOpenAuth,
  hasActiveSession
}) => {
  const { language, t } = useLanguage();
  const { user } = useAuth();

  const activeQuestionsCount = questions.filter(q => q.active).length;
  const activeSubjects = subjects.filter(s => s.active);
  const activeNotices = notices.filter(n => n.published);

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-200">

      {/* Top Banner Notice if any */}
      {activeNotices.length > 0 && (
        <div className="bg-[#E9EDE5] border border-[#DCE4D8] rounded-2xl p-3.5 flex items-start gap-3 shadow-2xs">
          <div className="p-1.5 rounded-lg bg-[#4A7C44] text-white shrink-0 mt-0.5">
            <Bell className="w-4 h-4" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <div className="w-2.5 h-2.5 bg-red-500 rounded-full animate-ping" />
              <span className="text-[10px] font-bold uppercase bg-[#DCE4D8] text-[#2D4A22] px-1.5 py-0.5 rounded">
                Live Notice
              </span>
              <span className="text-xs text-gray-500 font-medium">{activeNotices[0].date}</span>
            </div>
            <p className="text-xs sm:text-sm font-semibold text-[#2C3E2D] mt-0.5 line-clamp-2">
              {language === 'ne' ? activeNotices[0].titleNepali : activeNotices[0].titleEnglish}
            </p>
          </div>
          <button
            onClick={() => onNavigate('notices')}
            className="text-xs font-bold text-[#4A7C44] hover:text-[#2D4A22] shrink-0 self-center"
          >
            {language === 'ne' ? 'सबै' : 'Read →'}
          </button>
        </div>
      )}

      {/* Hero Exam Practice Card - Natural Tones Theme Section */}
      <section className="bg-[#4A7C44] rounded-[2rem] p-6 sm:p-8 text-white relative overflow-hidden shadow-lg shadow-[#4A7C44]/20">
        <div className="absolute -right-10 -bottom-10 w-52 h-52 bg-[#A4C392] opacity-20 rounded-full pointer-events-none" />
        
        <div className="relative z-10 max-w-xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 backdrop-blur-md text-[#E8EDE4] text-xs font-semibold mb-3">
            <Sparkles className="w-3.5 h-3.5 text-[#A4C392]" />
            <span>{language === 'ne' ? 'लोकसेवा आयोग मोडल परीक्षा' : 'Prep with Confidence'}</span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-light tracking-tight text-white mb-2 leading-tight">
            Ready for <span className="font-bold">{t.dailyPractice}</span>
          </h1>
          <p className="text-[#E8EDE4]/90 text-xs sm:text-sm mb-5 leading-relaxed">
            {t.dailyPracticeDesc}
          </p>

          {/* Metric Badges */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 mb-6 text-[#2C3E2D]">
            <div className="bg-white/95 backdrop-blur-md rounded-2xl p-3 shadow-xs border border-white/40">
              <div className="text-[11px] text-[#2C3E2D]/70 font-medium">प्रश्न संख्या</div>
              <div className="text-base sm:text-lg font-bold text-[#2D4A22]">५० प्रश्नहरू</div>
            </div>
            <div className="bg-white/95 backdrop-blur-md rounded-2xl p-3 shadow-xs border border-white/40">
              <div className="text-[11px] text-[#2C3E2D]/70 font-medium">समय सीमा</div>
              <div className="text-base sm:text-lg font-bold text-[#2D4A22]">४५ मिनेट</div>
            </div>
            <div className="bg-white/95 backdrop-blur-md rounded-2xl p-3 shadow-xs border border-white/40 col-span-2 sm:col-span-1">
              <div className="text-[11px] text-[#2C3E2D]/70 font-medium">सेट ढाँचा</div>
              <div className="text-base sm:text-lg font-bold text-[#2D4A22] flex items-center gap-1">
                <span>{practiceSets.length > 0 ? `${practiceSets.length} सेटहरू` : 'मोडल सेट'}</span>
                <span className="text-xs font-normal text-gray-500">तयार</span>
              </div>
            </div>
          </div>

          {/* Action CTA Button */}
          {activeQuestionsCount >= 50 ? (
            <div className="flex flex-wrap items-center gap-3">
              <button
                id="hero-start-daily-btn"
                onClick={() => onNavigate('daily-sets')}
                className="px-6 py-2.5 rounded-full bg-white hover:bg-[#F5F7F2] text-[#2D4A22] font-bold text-sm sm:text-base flex items-center justify-center gap-2 shadow-md hover:shadow-lg transition-all cursor-pointer transform active:scale-98"
              >
                <Play className="w-4 h-4 fill-[#2D4A22]" />
                <span>{hasActiveSession ? t.resumePractice : (language === 'ne' ? 'सेट-वाइज अभ्यास सुरु गर्नुहोस्' : 'Practice Sets (50 MCQs)')}</span>
              </button>
              <button
                onClick={() => onNavigate('subjects')}
                className="px-5 py-2.5 rounded-full bg-[#3D5A32] hover:bg-[#2D4A22] text-white border border-white/20 font-bold text-xs sm:text-sm transition-all"
              >
                {t.subjects}
              </button>
            </div>
          ) : (
            <div className="bg-[#2D4A22]/60 border border-white/20 rounded-2xl p-3 text-white text-xs flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 text-[#A4C392] mt-0.5" />
              <div>
                <p className="font-semibold">{t.needFiftyQuestions}</p>
                <p className="text-[11px] text-white/80 mt-0.5">
                  {t.currentlyAvailable} {activeQuestionsCount}/50. {language === 'ne' ? 'प्रशासकले प्रश्न थप्न सक्नुहुन्छ।' : 'Admin can add more questions.'}
                </p>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Quick Navigation Cards Grid */}
      <div>
        <div className="flex items-center justify-between mb-3 px-1">
          <h2 className="text-base sm:text-lg font-bold text-[#2C3E2D]">
            {language === 'ne' ? 'तयारीका मुख्य भागहरू' : 'Preparation Modules'}
          </h2>
          <span className="text-xs text-[#2C3E2D]/60 font-medium">लोकसेवा पाठ्यक्रम आधारित</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {/* Daily Practice Sets (Simplified Set-Wise Practice) */}
          <div
            id="card-daily-sets"
            onClick={() => onNavigate('daily-sets')}
            className="bg-white hover:bg-[#F9FBF8] p-4 rounded-2xl border border-[#DCE4D8] shadow-2xs hover:shadow-md hover:border-[#4A7C44] transition-all cursor-pointer flex flex-col justify-between group"
          >
            <div className="w-10 h-10 rounded-2xl bg-[#E8EDE4] text-[#2D4A22] flex items-center justify-center mb-3 group-hover:scale-105 transition-transform border border-[#DCE4D8]">
              <Layers className="w-5 h-5 text-[#2D4A22]" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-[#2C3E2D] group-hover:text-[#4A7C44]">
                {language === 'ne' ? 'दैनिक अभ्यास सेटहरू' : 'Practice Sets'}
              </h3>
              <p className="text-[11px] text-gray-500 mt-1 line-clamp-2">
                {language === 'ne' ? '५० प्रश्न • ४५ मिनेट • -२०% नेगेटिभ' : '50 MCQs • 45 Mins • -20% Mark'}
              </p>
            </div>
          </div>

          {/* Past Papers */}
          <div
            id="card-previous-papers"
            onClick={() => onNavigate('previous')}
            className="bg-white hover:bg-[#F9FBF8] p-4 rounded-2xl border border-[#DCE4D8] shadow-2xs hover:shadow-md hover:border-[#4A7C44] transition-all cursor-pointer flex flex-col justify-between group"
          >
            <div className="w-10 h-10 rounded-2xl bg-[#D4A373]/15 text-[#D4A373] flex items-center justify-center mb-3 group-hover:scale-105 transition-transform border border-[#D4A373]/30">
              <FileText className="w-5 h-5 text-[#D4A373]" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-[#2C3E2D] group-hover:text-[#4A7C44]">
                {t.previousQuestions}
              </h3>
              <p className="text-[11px] text-gray-500 mt-1 line-clamp-2">
                {language === 'ne' ? 'विगतका वास्तविक प्रश्नपत्र' : 'Official past papers'}
              </p>
            </div>
          </div>

          {/* Study Materials */}
          <div
            id="card-study-materials"
            onClick={() => onNavigate('materials')}
            className="bg-white hover:bg-[#F9FBF8] p-4 rounded-2xl border border-[#DCE4D8] shadow-2xs hover:shadow-md hover:border-[#4A7C44] transition-all cursor-pointer flex flex-col justify-between group"
          >
            <div className="w-10 h-10 rounded-2xl bg-[#F5F7F2] text-[#2D4A22] flex items-center justify-center mb-3 group-hover:scale-105 transition-transform border border-[#DCE4D8]">
              <BookOpen className="w-5 h-5 text-[#4A7C44]" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-[#2C3E2D] group-hover:text-[#4A7C44]">
                {t.studyMaterials}
              </h3>
              <p className="text-[11px] text-gray-500 mt-1 line-clamp-2">
                {language === 'ne' ? 'नोट्स तथा नीतिगत सामग्री' : 'Notes, PDF & handouts'}
              </p>
            </div>
          </div>

          {/* Bookmarks Practice */}
          <div
            id="card-bookmarks-practice"
            onClick={() => onNavigate('bookmarks')}
            className="bg-white hover:bg-[#F9FBF8] p-4 rounded-2xl border border-[#DCE4D8] shadow-2xs hover:shadow-md hover:border-[#4A7C44] transition-all cursor-pointer flex flex-col justify-between group"
          >
            <div className="w-10 h-10 rounded-2xl bg-[#E8EDE4] text-[#2D4A22] flex items-center justify-center mb-3 group-hover:scale-105 transition-transform border border-[#DCE4D8]">
              <Award className="w-5 h-5 text-[#2D4A22]" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-[#2C3E2D] group-hover:text-[#4A7C44]">
                {t.bookmarks}
              </h3>
              <p className="text-[11px] text-gray-500 mt-1 line-clamp-2">
                {language === 'ne' ? 'कठिन प्रश्नहरूको पुनरावृत्ति' : 'Saved question review'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Dynamic Subjects Preview List */}
      <div>
        <div className="flex items-center justify-between mb-3 px-1">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-[#2C3E2D]">
              {language === 'ne' ? 'विषयगत अध्ययन (Study by Subjects)' : 'Study by Subjects'}
            </h2>
            <p className="text-xs text-gray-500">
              {language === 'ne' ? 'प्रत्येक विषयभित्र शीर्षक तथा प्रश्नहरू' : 'Practice specific disciplines'}
            </p>
          </div>
          <button
            onClick={() => onNavigate('subjects')}
            className="text-xs font-bold text-[#4A7C44] hover:text-[#2D4A22] flex items-center gap-1 uppercase tracking-wider"
          >
            <span>{language === 'ne' ? 'सबै हेर्नुहोस्' : 'View All Subjects'}</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {activeSubjects.slice(0, 6).map((subject, idx) => {
            const subQuestions = questions.filter(q => q.subjectId === subject.id && q.active);
            const icons = ['🌾', '🍎', '🪴', '📊', '🌱', '🚜'];
            const icon = icons[idx % icons.length];
            return (
              <div
                key={subject.id}
                id={`subject-item-${subject.id}`}
                onClick={() => onNavigate('subjects', { selectedSubjectId: subject.id })}
                className="p-4 rounded-2xl bg-white border border-[#DCE4D8] hover:border-[#4A7C44] shadow-2xs hover:shadow-md transition-all cursor-pointer flex items-center justify-between group"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-10 h-10 rounded-full bg-[#F5F7F2] text-lg flex items-center justify-center shrink-0 border border-[#DCE4D8] group-hover:bg-[#E8EDE4] transition-colors">
                    {icon}
                  </div>
                  <div className="min-w-0">
                    <h4 className="font-bold text-xs sm:text-sm text-[#2C3E2D] group-hover:text-[#4A7C44] truncate">
                      {language === 'ne' ? subject.nameNepali : subject.nameEnglish}
                    </h4>
                    <span className="text-[11px] text-gray-500 flex items-center gap-1.5 mt-0.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#4A7C44]" />
                      {subQuestions.length} {language === 'ne' ? 'प्रश्नहरू' : 'MCQs'}
                    </span>
                  </div>
                </div>
                <ChevronRight className="w-5 h-5 text-gray-400 group-hover:text-[#4A7C44] group-hover:translate-x-0.5 transition-all shrink-0" />
              </div>
            );
          })}
        </div>
      </div>

      {/* User Progress Summary Box / Performance Card */}
      <div className="p-6 rounded-3xl bg-white border border-[#DCE4D8] shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-widest text-gray-400 block mb-1">
            {language === 'ne' ? 'व्यक्तिगत प्रगति' : 'My Performance'}
          </span>
          <h3 className="font-bold text-base text-[#2C3E2D]">
            {user ? `${user.displayName} को प्रगति ड्यासबोर्ड` : t.guestUser}
          </h3>
          <p className="text-xs text-gray-500 mt-1 max-w-md">
            {user 
              ? (language === 'ne' ? 'तपाईंको परीक्षा प्राप्ताङ्क, शुद्धता तथा अभ्यास इतिहास सुरक्षित छ।' : 'Track your practice accuracy, score trends, and weak topics.')
              : t.loginToSaveProgress}
          </p>
        </div>
        {user ? (
          <button
            onClick={() => onNavigate('dashboard')}
            className="w-full sm:w-auto px-5 py-2.5 rounded-full bg-[#2D4A22] hover:bg-[#253D1C] text-white font-bold text-xs shadow-xs transition-colors whitespace-nowrap"
          >
            {t.dashboard} हेर्नुहोस्
          </button>
        ) : (
          <button
            onClick={onOpenAuth}
            className="w-full sm:w-auto px-5 py-2.5 rounded-full bg-[#D4A373] hover:bg-[#c29263] text-white font-bold text-xs shadow-xs transition-colors whitespace-nowrap"
          >
            {t.login} / {t.register}
          </button>
        )}
      </div>

    </div>
  );
};
