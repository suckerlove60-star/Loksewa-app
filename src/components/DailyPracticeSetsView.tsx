import React, { useState } from 'react';
import { 
  Layers, Clock, CheckCircle2, Play, AlertCircle, 
  ArrowLeft, Search, Sparkles, Award, ShieldAlert, 
  RotateCcw, ChevronRight, HelpCircle, Check, BookOpen
} from 'lucide-react';
import { PracticeSet, MCQQuestion, PracticeResult, PracticeSession } from '../types';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';

interface DailyPracticeSetsViewProps {
  sets: PracticeSet[];
  questions: MCQQuestion[];
  pastResults?: PracticeResult[];
  activeSession?: PracticeSession | null;
  onStartSet?: (set: PracticeSet) => void;
  onStartSetPractice?: (setId: string) => void;
  onStartRandomDaily?: () => void;
  onStartRandomPractice?: () => void;
  onResumeSession?: () => void;
  onBack: () => void;
  onOpenAdminSets?: () => void;
}

export const DailyPracticeSetsView: React.FC<DailyPracticeSetsViewProps> = ({
  sets,
  questions,
  pastResults = [],
  activeSession,
  onStartSet,
  onStartSetPractice,
  onStartRandomDaily,
  onStartRandomPractice,
  onResumeSession,
  onBack,
  onOpenAdminSets
}) => {
  const { language, t } = useLanguage();
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'complete' | 'attempted'>('all');

  const handleTriggerSet = (set: PracticeSet) => {
    if (onStartSetPractice) {
      onStartSetPractice(set.id);
    } else if (onStartSet) {
      onStartSet(set);
    }
  };

  const handleTriggerRandom = () => {
    if (onStartRandomPractice) {
      onStartRandomPractice();
    } else if (onStartRandomDaily) {
      onStartRandomDaily();
    }
  };

  const activeQuestions = questions.filter(q => q.active);

  // Filter sets
  const filteredSets = sets.filter(s => {
    if (!s.active) return false;
    const setQuestions = activeQuestions.filter(q => q.setId === s.id);
    const target = s.targetQuestionCount || 50;
    const isComplete = setQuestions.length >= target;
    const hasAttempted = pastResults.some(r => r.setId === s.id);

    if (filterMode === 'complete' && !isComplete) return false;
    if (filterMode === 'attempted' && !hasAttempted) return false;

    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      s.titleNepali.toLowerCase().includes(q) ||
      (s.titleEnglish && s.titleEnglish.toLowerCase().includes(q)) ||
      `set ${s.setNumber}`.includes(q) ||
      `सेट ${s.setNumber}`.includes(q)
    );
  });

  return (
    <div className="space-y-6 pb-16 animate-in fade-in duration-200">
      
      {/* Top Header & Breadcrumb */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="p-2 rounded-2xl bg-white border border-[#DCE4D8] text-[#2C3E2D] hover:bg-[#E8EDE4] transition-colors cursor-pointer"
            title="गृहपृष्ठ फर्कनुहोस्"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded-full bg-[#E8EDE4] text-[#2D4A22] text-[10px] font-extrabold uppercase tracking-wider border border-[#DCE4D8]">
                Agriculture PSC Model Sets
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-[#2C3E2D] tracking-tight mt-0.5">
              {language === 'ne' ? 'दैनिक अभ्यास सेटहरू (५० प्रश्न मोडल)' : 'Daily Practice Sets (50 MCQs)'}
            </h1>
            <p className="text-xs text-[#2C3E2D]/70 mt-0.5">
              {language === 'ne' 
                ? 'लोकसेवा आयोग कृषि सेवाको आधिकारिक परीक्षा ढाँचा: प्रत्येक सेटमा ठीक ५० प्रश्न, ४५ मिनेट समय र २०% नेगेटिभ मार्किङ।'
                : 'Official PSC Agriculture exam format: exactly 50 MCQs, 45 minutes duration, and 20% negative marking per set.'}
            </p>
          </div>
        </div>
      </div>

      {/* In-Progress Session Resume Banner */}
      {activeSession && activeSession.status === 'in_progress' && (
        <div className="p-4 bg-gradient-to-r from-amber-500/15 via-emerald-600/10 to-transparent border border-amber-300 rounded-3xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-xs">
              <Clock className="w-5 h-5 animate-spin" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-black text-amber-900 uppercase">
                  {language === 'ne' ? 'चालु परीक्षा बाँकी छ' : 'In-Progress Exam'}
                </span>
                <span className="w-2 h-2 rounded-full bg-amber-500 animate-ping" />
              </div>
              <p className="text-xs text-[#2C3E2D] font-bold mt-0.5">
                {activeSession.setTitle || (language === 'ne' ? '५० प्रश्न मोडल परीक्षा' : '50 Questions Model Exam')}
              </p>
              <p className="text-[11px] text-[#2C3E2D]/70">
                {language === 'ne' 
                  ? `बाँकी समय: करिब ${Math.ceil(activeSession.remainingSeconds / 60)} मिनेट`
                  : `Time left: approx ${Math.ceil(activeSession.remainingSeconds / 60)} mins`}
              </p>
            </div>
          </div>

          <button
            onClick={onResumeSession}
            className="px-5 py-2.5 bg-[#2D4A22] hover:bg-[#3D5A32] text-white rounded-full text-xs font-extrabold flex items-center justify-center gap-2 shadow-sm transition-transform active:scale-98 cursor-pointer shrink-0"
          >
            <RotateCcw className="w-4 h-4" />
            <span>{language === 'ne' ? 'परीक्षा जारी राख्नुहोस्' : 'Resume Exam'}</span>
          </button>
        </div>
      )}

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <div className="bg-white p-3.5 rounded-2xl border border-[#DCE4D8] shadow-2xs">
          <div className="text-[11px] text-[#2C3E2D]/70 font-medium">
            {language === 'ne' ? 'कुल अभ्यास सेट' : 'Total Practice Sets'}
          </div>
          <div className="text-lg sm:text-xl font-black text-[#2D4A22] mt-0.5">
            {sets.filter(s => s.active).length} {language === 'ne' ? 'सेटहरू' : 'Sets'}
          </div>
        </div>

        <div className="bg-white p-3.5 rounded-2xl border border-[#DCE4D8] shadow-2xs">
          <div className="text-[11px] text-[#2C3E2D]/70 font-medium">
            {language === 'ne' ? 'पूर्ण ५०-प्रश्न सेट' : 'Complete 50-MCQ Sets'}
          </div>
          <div className="text-lg sm:text-xl font-black text-emerald-700 mt-0.5 flex items-center gap-1.5">
            <span>
              {sets.filter(s => s.active && activeQuestions.filter(q => q.setId === s.id).length >= (s.targetQuestionCount || 50)).length}
            </span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600 inline" />
          </div>
        </div>

        <div className="bg-white p-3.5 rounded-2xl border border-[#DCE4D8] shadow-2xs">
          <div className="text-[11px] text-[#2C3E2D]/70 font-medium">
            {language === 'ne' ? 'परीक्षा ढाँचा' : 'Exam Pattern'}
          </div>
          <div className="text-base sm:text-lg font-black text-[#2C3E2D] mt-0.5">
            ५० MCQs / ४५ मि.
          </div>
        </div>

        <div className="bg-white p-3.5 rounded-2xl border border-[#DCE4D8] shadow-2xs">
          <div className="text-[11px] text-[#2C3E2D]/70 font-medium">
            {language === 'ne' ? 'तपाईंले दिएका परीक्षा' : 'Exams Completed'}
          </div>
          <div className="text-lg sm:text-xl font-black text-[#2D4A22] mt-0.5">
            {pastResults.length} {language === 'ne' ? 'पटक' : 'times'}
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-3 rounded-2xl border border-[#DCE4D8] shadow-2xs flex flex-col sm:flex-row items-center justify-between gap-2.5">
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder={language === 'ne' ? 'सेट वा शीर्षक खोज्नुहोस्...' : 'Search set or title...'}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-[#F5F7F2] border border-transparent focus:border-[#4A7C44] rounded-xl text-xs text-[#2C3E2D] focus:outline-hidden"
          />
        </div>

        <div className="flex items-center gap-1.5 w-full sm:w-auto overflow-x-auto">
          <button
            onClick={() => setFilterMode('all')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
              filterMode === 'all'
                ? 'bg-[#2D4A22] text-white shadow-xs'
                : 'bg-[#F5F7F2] text-[#2C3E2D]/80 hover:bg-[#E8EDE4]'
            }`}
          >
            {language === 'ne' ? 'सबै सेटहरू' : 'All Sets'}
          </button>
          <button
            onClick={() => setFilterMode('complete')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
              filterMode === 'complete'
                ? 'bg-[#2D4A22] text-white shadow-xs'
                : 'bg-[#F5F7F2] text-[#2C3E2D]/80 hover:bg-[#E8EDE4]'
            }`}
          >
            {language === 'ne' ? 'पूर्ण ५० प्रश्न मात्र' : '50 MCQs Complete'}
          </button>
          <button
            onClick={() => setFilterMode('attempted')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
              filterMode === 'attempted'
                ? 'bg-[#2D4A22] text-white shadow-xs'
                : 'bg-[#F5F7F2] text-[#2C3E2D]/80 hover:bg-[#E8EDE4]'
            }`}
          >
            {language === 'ne' ? 'प्रयास गरिएका' : 'Attempted'}
          </button>
        </div>
      </div>

      {/* Sets List */}
      <div className="space-y-4">
        {filteredSets.length === 0 ? (
          <div className="bg-white p-8 rounded-3xl border border-[#DCE4D8] text-center space-y-2">
            <Layers className="w-8 h-8 text-gray-400 mx-auto" />
            <p className="text-sm font-bold text-[#2C3E2D]">कुनै सेट फेला परेन।</p>
            <p className="text-xs text-[#2C3E2D]/70">
              खोज शब्द परिवर्तन गर्नुहोस् वा व्यवस्थापकद्वारा नयाँ सेट थप्न लगाउनुहोस्।
            </p>
          </div>
        ) : (
          filteredSets.map(set => {
            const setQuestions = activeQuestions.filter(q => q.setId === set.id);
            const target = set.targetQuestionCount || 50;
            const isFull = setQuestions.length >= target;
            const percent = Math.min(100, Math.round((setQuestions.length / target) * 100));

            // Past user attempts on this specific set
            const setAttempts = pastResults.filter(r => r.setId === set.id);
            const bestAttempt = setAttempts.length > 0 
              ? [...setAttempts].sort((a, b) => (b.score ?? 0) - (a.score ?? 0))[0]
              : null;
            const latestAttempt = setAttempts[0] || null;
            const isPassed = bestAttempt ? (bestAttempt.score / (bestAttempt.totalQuestions || 50)) >= 0.40 : false;

            return (
              <div 
                key={set.id}
                className="bg-white rounded-3xl border border-[#DCE4D8] shadow-2xs hover:shadow-md transition-all overflow-hidden p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-5"
              >
                {/* Left: Info */}
                <div className="flex-1 min-w-0 space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-3 py-1 rounded-full bg-[#2D4A22] text-white text-xs font-black">
                      {language === 'ne' ? `सेट ${set.setNumber}` : `Set ${set.setNumber}`}
                    </span>

                    {isFull ? (
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
                        <span>पूर्ण मोडल सेट (५०/५० MCQs)</span>
                      </span>
                    ) : (
                      <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-200 text-xs font-bold flex items-center gap-1">
                        <AlertCircle className="w-3.5 h-3.5 text-amber-700" />
                        <span>{setQuestions.length}/{target} प्रश्नहरू उपलब्ध</span>
                      </span>
                    )}

                    <span className="text-xs text-[#2C3E2D]/70 flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-gray-500" />
                      <span>{set.durationMinutes || 45} मिनेट</span>
                    </span>

                    <span className="text-xs text-[#2C3E2D]/70">
                      • -२०% नेगेटिभ मार्किङ
                    </span>
                  </div>

                  <div>
                    <h3 className="text-base sm:text-lg font-black text-[#2C3E2D] leading-snug">
                      {language === 'ne' ? set.titleNepali : (set.titleEnglish || set.titleNepali)}
                    </h3>
                    {set.descriptionNepali && (
                      <p className="text-xs text-[#2C3E2D]/75 mt-1 leading-relaxed">
                        {language === 'ne' ? set.descriptionNepali : (set.descriptionEnglish || set.descriptionNepali)}
                      </p>
                    )}
                  </div>

                  {/* Progress & Past Performance */}
                  <div className="space-y-2 pt-1">
                    <div className="flex items-center justify-between text-xs text-[#2C3E2D]/70 font-medium">
                      <span>प्रश्न उपलब्धता: <strong>{setQuestions.length} / {target}</strong></span>
                      <span>{percent}% तयार</span>
                    </div>

                    <div className="w-full bg-[#E8EDE4] h-2 rounded-full overflow-hidden">
                      <div 
                        className={`h-full rounded-full transition-all duration-300 ${
                          isFull ? 'bg-[#2D4A22]' : 'bg-amber-500'
                        }`}
                        style={{ width: `${percent}%` }}
                      />
                    </div>

                    {bestAttempt && (
                      <div className="flex items-center gap-2 pt-1 text-xs">
                        <Award className="w-4 h-4 text-amber-600" />
                        <span className="text-[#2C3E2D] font-semibold">
                          उत्कृष्ट नतिजा: <strong>{bestAttempt.score.toFixed(1)} / {bestAttempt.totalQuestions}</strong>
                          {' '}({bestAttempt.percentage.toFixed(1)}%)
                        </span>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          isPassed 
                            ? 'bg-emerald-100 text-emerald-800' 
                            : 'bg-rose-100 text-rose-800'
                        }`}>
                          {isPassed ? 'पास' : 'अनुत्तीर्ण'}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Right: Action Button */}
                <div className="shrink-0 flex flex-col sm:flex-row md:flex-col items-stretch sm:items-center md:items-end justify-center gap-2 pt-3 md:pt-0 border-t md:border-t-0 border-[#DCE4D8]">
                  {setQuestions.length > 0 ? (
                    <button
                      onClick={() => handleTriggerSet(set)}
                      className={`px-6 py-3 rounded-2xl font-black text-xs sm:text-sm flex items-center justify-center gap-2 shadow-md hover:shadow-lg transition-all cursor-pointer transform active:scale-98 ${
                        isFull 
                          ? 'bg-[#2D4A22] hover:bg-[#3D5A32] text-white' 
                          : 'bg-[#4A7C44] hover:bg-[#3D5A32] text-white'
                      }`}
                    >
                      <Play className="w-4 h-4 fill-white" />
                      <span>
                        {setAttempts.length > 0 
                          ? (language === 'ne' ? 'पुनः परीक्षा दिनुहोस्' : 'Retake Exam')
                          : (language === 'ne' ? 'सेट अभ्यास सुरु गर्नुहोस्' : 'Start Practice Set')}
                      </span>
                    </button>
                  ) : (
                    <div className="px-4 py-2.5 bg-gray-100 rounded-2xl text-xs text-gray-500 font-semibold text-center">
                      {language === 'ne' ? 'प्रश्न थप्न बाँकी छ' : 'No questions yet'}
                    </div>
                  )}

                  <span className="text-[11px] text-[#2C3E2D]/60 text-center md:text-right">
                    {setQuestions.length} वटा वस्तुगत प्रश्न
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Alternative: Random 50 Questions Model Exam */}
      <div className="p-6 bg-gradient-to-br from-[#E8EDE4] to-[#F5F7F2] rounded-3xl border border-[#DCE4D8] shadow-2xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#2D4A22]" />
              <h3 className="text-sm sm:text-base font-black text-[#2C3E2D]">
                {language === 'ne' ? 'अनियमित ५० प्रश्न मोडल परीक्षा (Random 50 MCQ Shuffle)' : 'Random 50 MCQ Shuffle Exam'}
              </h3>
            </div>
            <p className="text-xs text-[#2C3E2D]/75 leading-relaxed">
              {language === 'ne'
                ? 'कुनै निश्चित सेटमा नबाँधी सबै सक्रिय कृषि विषयहरूबाट स्वचालित ५० प्रश्न छानेर नयाँ मोडल परीक्षा दिनुहोस्।'
                : 'Take a test with 50 randomly selected active questions across all agriculture subjects.'}
            </p>
          </div>

          <button
            onClick={handleTriggerRandom}
            disabled={activeQuestions.length < 50}
            className="px-5 py-2.5 rounded-2xl bg-[#2D4A22] hover:bg-[#3D5A32] text-white font-bold text-xs flex items-center justify-center gap-2 shadow-xs transition-colors cursor-pointer shrink-0 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Play className="w-4 h-4 fill-white" />
            <span>
              {language === 'ne' ? 'अनियमित मोडल सुरु गर्नुहोस्' : 'Start Random 50 MCQs'}
            </span>
          </button>
        </div>

        {activeQuestions.length < 50 && (
          <p className="text-[11px] text-amber-800 font-medium">
            ⚠️ प्रणालीमा हाल {activeQuestions.length} वटा मात्र सक्रिय प्रश्न छन् (अनियमित परीक्षाका लागि कम्तीमा ५० प्रश्न आवश्यक छ)।
          </p>
        )}
      </div>

    </div>
  );
};
