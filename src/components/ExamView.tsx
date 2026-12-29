import React, { useState, useEffect, useRef } from 'react';
import { 
  Clock, AlertCircle, ChevronLeft, ChevronRight, Bookmark, 
  Send, RotateCcw, CheckCircle, Flag, X, ArrowLeft, ZoomIn, Maximize2
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { MCQQuestion, CorrectOption, PracticeSession, PracticeResult, PracticeType } from '../types';
import { savePracticeSession, savePracticeResult, toggleBookmark, getBookmarks } from '../services/storageService';
import { QuestionReportModal } from './QuestionReportModal';

interface ExamViewProps {
  questions: MCQQuestion[];
  practiceType: PracticeType;
  title: string;
  durationMinutes: number;
  negativeMarkingPercentage?: number;
  onFinish: (result: PracticeResult) => void;
  onExit: () => void;
  savedSession?: PracticeSession | null;
  subjectId?: string;
  topicId?: string;
}

export const ExamView: React.FC<ExamViewProps> = ({
  questions,
  practiceType,
  title,
  durationMinutes = 45,
  negativeMarkingPercentage = 20,
  onFinish,
  onExit,
  savedSession,
  subjectId,
  topicId
}) => {
  const { language, t } = useLanguage();
  const { user } = useAuth();

  // For set practice (daily), enforce strictly 45 minutes
  const effectiveDurationMinutes = practiceType === 'daily' ? 45 : (durationMinutes || 45);

  // Current question index
  const [currentIndex, setCurrentIndex] = useState<number>(savedSession?.currentQuestionIndex || 0);
  
  // User answers map: questionId -> 'A' | 'B' | 'C' | 'D'
  const [answers, setAnswers] = useState<Record<string, CorrectOption>>(savedSession?.answers || {});
  
  // Flagged questions for review
  const [flaggedIds, setFlaggedIds] = useState<Set<string>>(new Set());
  const [paletteFilter, setPaletteFilter] = useState<'all' | 'unanswered' | 'flagged' | 'answered'>('all');

  // Time countdown in seconds (fixed 45 minutes = 2700s for set practice)
  const [secondsRemaining, setSecondsRemaining] = useState<number>(() => {
    if (savedSession && savedSession.timeRemainingSeconds > 0) {
      return savedSession.timeRemainingSeconds;
    }
    return effectiveDurationMinutes * 60;
  });

  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [showPaletteDrawer, setShowPaletteDrawer] = useState(false);
  const [bookmarkedIds, setBookmarkedIds] = useState<Set<string>>(new Set());
  const [submitting, setSubmitting] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [showImageZoom, setShowImageZoom] = useState(false);

  const sessionIdRef = useRef<string>(savedSession?.id || `sess_${Date.now()}`);
  const startTimeRef = useRef<number>(Date.now());

  // Load existing bookmarks for this user
  useEffect(() => {
    if (user) {
      getBookmarks(user.uid).then(bms => {
        setBookmarkedIds(new Set(bms.map(b => b.questionId)));
      });
    }
  }, [user]);

  // Countdown timer loop with auto-submit
  useEffect(() => {
    if (secondsRemaining <= 0) {
      handleFinalSubmit();
      return;
    }

    const timer = setInterval(() => {
      setSecondsRemaining(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          handleFinalSubmit();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [secondsRemaining]);

  // Periodic session persistence to survive accidental refresh/close
  useEffect(() => {
    const sessionData: PracticeSession = {
      id: sessionIdRef.current,
      userId: user?.uid || 'guest',
      practiceType,
      title,
      questionIds: questions.map(q => q.id),
      totalQuestions: questions.length,
      durationMinutes: effectiveDurationMinutes,
      timeRemainingSeconds: secondsRemaining,
      answers,
      status: 'in_progress',
      currentQuestionIndex: currentIndex,
      startedAt: new Date(startTimeRef.current).toISOString(),
      subjectId,
      topicId
    };

    savePracticeSession(sessionData);
  }, [currentIndex, answers, secondsRemaining]);

  // Format time (MM:SS)
  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const currentQ = questions[currentIndex];
  if (!currentQ) {
    return (
      <div className="p-8 text-center bg-white rounded-2xl border border-slate-200">
        <AlertCircle className="w-12 h-12 text-rose-500 mx-auto mb-3" />
        <h3 className="font-bold text-slate-800">No questions available</h3>
        <button onClick={onExit} className="mt-4 px-4 py-2 bg-slate-800 text-white rounded-xl text-sm">
          Return
        </button>
      </div>
    );
  }

  const selectedAnswer = answers[currentQ.id];
  const answeredCount = Object.keys(answers).length;
  const unansweredCount = questions.length - answeredCount;

  const handleSelectOption = (opt: CorrectOption) => {
    setAnswers(prev => ({
      ...prev,
      [currentQ.id]: opt
    }));
  };

  const handleClearAnswer = () => {
    setAnswers(prev => {
      const copy = { ...prev };
      delete copy[currentQ.id];
      return copy;
    });
  };

  const handleBookmarkToggle = async () => {
    if (!user) return;
    const isNow = await toggleBookmark(user.uid, currentQ.id);
    setBookmarkedIds(prev => {
      const next = new Set(prev);
      if (isNow) next.add(currentQ.id);
      else next.delete(currentQ.id);
      return next;
    });
  };

  const handleToggleFlag = () => {
    setFlaggedIds(prev => {
      const next = new Set(prev);
      if (next.has(currentQ.id)) next.delete(currentQ.id);
      else next.add(currentQ.id);
      return next;
    });
  };

  const handleFinalSubmit = async () => {
    if (submitting) return;
    setSubmitting(true);

    const timeUsedSeconds = effectiveDurationMinutes * 60 - secondsRemaining;
    let correctCount = 0;
    let wrongCount = 0;
    let unattemptedCount = 0;

    const reviews = questions.map(q => {
      const userAns = answers[q.id];
      const isCorrect = userAns === q.correctAnswer;
      if (!userAns) {
        unattemptedCount++;
      } else if (isCorrect) {
        correctCount++;
      } else {
        wrongCount++;
      }

      return {
        questionId: q.id,
        questionNepali: q.questionNepali,
        questionEnglish: q.questionEnglish,
        options: {
          A: q.optionA,
          B: q.optionB,
          C: q.optionC,
          D: q.optionD
        },
        userAnswer: userAns,
        correctAnswer: q.correctAnswer,
        isCorrect,
        explanationNepali: q.explanationNepali,
        explanationEnglish: q.explanationEnglish
      };
    });

    // Loksewa 20% negative marking calculation:
    // Exactly 0.20 mark deducted for each incorrect answer
    const penaltyRate = (negativeMarkingPercentage !== undefined && negativeMarkingPercentage > 0)
      ? (negativeMarkingPercentage / 100)
      : 0.20; // 20% (0.20 mark deduction)
    const negativePenalty = Math.round(wrongCount * penaltyRate * 100) / 100;
    const rawScore = correctCount - negativePenalty;
    const score = Math.max(0, Math.round(rawScore * 100) / 100);
    const percentage = Math.max(0, Math.round((score / questions.length) * 100));
    const accuracy = (answeredCount > 0) ? Math.round((correctCount / answeredCount) * 100) : 0;

    const result: PracticeResult = {
      id: `res_${Date.now()}`,
      userId: user?.uid || 'guest',
      sessionId: sessionIdRef.current,
      practiceType,
      totalQuestions: questions.length,
      correctCount,
      wrongCount,
      unattemptedCount,
      negativePenalty,
      score,
      percentage,
      accuracy,
      timeUsedSeconds: Math.max(1, timeUsedSeconds),
      date: new Date().toISOString(),
      subjectId,
      questionReviews: reviews
    };

    await savePracticeResult(result);
    
    // Celebration confetti if passed 50%+
    if (percentage >= 50) {
      try {
        confetti({ particleCount: 80, spread: 70, origin: { y: 0.6 } });
      } catch (e) {
        // ignore
      }
    }

    onFinish(result);
  };

  const isLowTime = secondsRemaining <= 300; // less than 5 minutes

  return (
    <div className="max-w-3xl mx-auto pb-16 space-y-4 animate-in fade-in duration-150">
      
      {/* Top Floating Exam Status Bar */}
      <div className="sticky top-16 z-30 bg-white/95 backdrop-blur-md rounded-2xl border border-[#DCE4D8] shadow-md p-3.5 flex items-center justify-between">
        
        {/* Left: Question counter and back */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowConfirmModal(true)}
            className="p-1.5 rounded-lg text-slate-500 hover:text-[#2C3E2D] hover:bg-[#F5F7F2]"
            title="Exit / Submit"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <div className="text-xs font-bold text-[#2C3E2D] flex items-center gap-1.5">
              <span>{t.question} {currentIndex + 1}</span>
              <span className="text-gray-400 font-normal">/ {questions.length}</span>
            </div>
            <div className="text-[10px] text-[#4A7C44] font-semibold truncate max-w-[120px] sm:max-w-[200px]">
              {title}
            </div>
          </div>
        </div>

        {/* Center: Countdown Timer with visual urgent warning */}
        <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full font-mono text-sm sm:text-base font-extrabold ${
          isLowTime 
            ? 'bg-rose-100 text-rose-700 animate-pulse border border-rose-200' 
            : 'bg-[#E8EDE4] text-[#2D4A22] border border-[#DCE4D8]'
        }`}>
          <Clock className="w-4 h-4" />
          <span>{formatTime(secondsRemaining)}</span>
        </div>

        {/* Right: Question Palette Toggle & Submit Button */}
        <div className="flex items-center gap-2">
          <button
            id="palette-toggle-btn"
            onClick={() => setShowPaletteDrawer(!showPaletteDrawer)}
            className="px-2.5 py-1.5 rounded-full border border-[#DCE4D8] bg-[#F5F7F2] hover:bg-[#E8EDE4] text-xs font-bold text-[#2C3E2D] flex items-center gap-1"
          >
            <span className="w-2 h-2 rounded-full bg-[#4A7C44]"></span>
            <span>{answeredCount}/{questions.length}</span>
          </button>

          <button
            id="exam-finish-btn"
            onClick={() => setShowConfirmModal(true)}
            className="px-3.5 py-1.5 rounded-full bg-[#2D4A22] hover:bg-[#253D1C] text-white text-xs font-bold shadow-xs transition-colors"
          >
            {t.submitExam}
          </button>
        </div>
      </div>

      {/* Progress Line */}
      <div className="w-full bg-[#E8EDE4] h-1.5 rounded-full overflow-hidden">
        <div 
          className="bg-[#4A7C44] h-full transition-all duration-300"
          style={{ width: `${((currentIndex + 1) / questions.length) * 100}%` }}
        />
      </div>

      {/* Question Palette Drawer (Collapsible) */}
      {showPaletteDrawer && (
        <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-lg space-y-3 animate-in fade-in slide-in-from-top-2 duration-150">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
              {t.allQuestions} ({questions.length})
            </h4>
            <button 
              onClick={() => setShowPaletteDrawer(false)}
              className="text-slate-400 hover:text-slate-700 p-1"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Palette Filter Tabs */}
          <div className="flex flex-wrap items-center gap-1.5 pb-2 border-b border-slate-100 text-xs">
            <button
              type="button"
              onClick={() => setPaletteFilter('all')}
              className={`px-2.5 py-1 rounded-lg font-bold text-[11px] transition-colors ${
                paletteFilter === 'all'
                  ? 'bg-slate-800 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              सबै ({questions.length})
            </button>
            <button
              type="button"
              onClick={() => setPaletteFilter('unanswered')}
              className={`px-2.5 py-1 rounded-lg font-bold text-[11px] transition-colors ${
                paletteFilter === 'unanswered'
                  ? 'bg-slate-800 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              अनुत्तरित ({unansweredCount})
            </button>
            <button
              type="button"
              onClick={() => setPaletteFilter('flagged')}
              className={`px-2.5 py-1 rounded-lg font-bold text-[11px] transition-colors ${
                paletteFilter === 'flagged'
                  ? 'bg-amber-700 text-white'
                  : 'bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100'
              }`}
            >
              फ्ल्याग गरिएको ({flaggedIds.size})
            </button>
            <button
              type="button"
              onClick={() => setPaletteFilter('answered')}
              className={`px-2.5 py-1 rounded-lg font-bold text-[11px] transition-colors ${
                paletteFilter === 'answered'
                  ? 'bg-emerald-700 text-white'
                  : 'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100'
              }`}
            >
              हल गरिएका ({answeredCount})
            </button>
          </div>

          <div className="grid grid-cols-5 sm:grid-cols-10 gap-2 max-h-48 overflow-y-auto p-1">
            {questions.map((q, idx) => {
              const isAns = !!answers[q.id];
              const isFlagged = flaggedIds.has(q.id);
              const isCurr = idx === currentIndex;

              if (paletteFilter === 'unanswered' && isAns) return null;
              if (paletteFilter === 'answered' && !isAns) return null;
              if (paletteFilter === 'flagged' && !isFlagged) return null;

              return (
                <button
                  key={q.id}
                  onClick={() => { setCurrentIndex(idx); setShowPaletteDrawer(false); }}
                  className={`relative h-9 rounded-xl font-bold text-xs flex items-center justify-center transition-all ${
                    isCurr 
                      ? 'ring-2 ring-emerald-600 font-extrabold text-emerald-900 bg-emerald-50' 
                      : isAns 
                        ? 'bg-emerald-600 text-white shadow-2xs' 
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  } ${isFlagged ? 'border-2 border-amber-400' : ''}`}
                >
                  {idx + 1}
                  {isFlagged && (
                    <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-amber-500 ring-1 ring-white" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Main Question Card - Mobile First, High Readability */}
      <div className="bg-white rounded-3xl p-5 sm:p-7 border border-[#DCE4D8] shadow-sm space-y-6">
        
        {/* Question Header: Tag, Difficulty, Bookmark */}
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#DCE4D8]">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full bg-[#E8EDE4] text-[#2D4A22] font-bold text-xs border border-[#DCE4D8]">
              Q.{currentIndex + 1}
            </span>
            {currentQ.difficulty && (
              <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full uppercase tracking-wider ${
                currentQ.difficulty === 'easy' ? 'bg-[#E8EDE4] text-[#2D4A22]' :
                currentQ.difficulty === 'hard' ? 'bg-rose-50 text-rose-800' :
                'bg-[#D4A373]/20 text-[#8c5e32]'
              }`}>
                {currentQ.difficulty}
              </span>
            )}
            {currentQ.isDemo && (
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#D4A373] text-white">
                DEMO
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleToggleFlag}
              className={`p-2 rounded-full border transition-colors flex items-center gap-1 text-xs font-semibold ${
                flaggedIds.has(currentQ.id)
                  ? 'bg-amber-100 border-amber-300 text-amber-900'
                  : 'border-[#DCE4D8] text-slate-400 hover:text-amber-700 hover:bg-amber-50'
              }`}
              title={language === 'ne' ? 'पुनरावलोकनका लागि फ्ल्याग गर्नुहोस्' : 'Flag for review'}
            >
              <Flag className={`w-4 h-4 ${flaggedIds.has(currentQ.id) ? 'fill-amber-600 text-amber-600' : ''}`} />
              <span className="hidden sm:inline">
                {flaggedIds.has(currentQ.id) ? (language === 'ne' ? 'फ्ल्याग गरियो' : 'Flagged') : (language === 'ne' ? 'फ्ल्याग' : 'Flag')}
              </span>
            </button>

            <button
              onClick={() => setShowReportModal(true)}
              className="p-2 rounded-full border border-[#DCE4D8] text-slate-400 hover:text-amber-700 hover:bg-amber-50 transition-colors flex items-center gap-1 text-xs font-semibold"
              title={language === 'ne' ? 'प्रश्न त्रुटि रिपोर्ट गर्नुहोस्' : 'Report question'}
            >
              <Flag className="w-4 h-4" />
              <span className="hidden sm:inline">
                {language === 'ne' ? 'रिपोर्ट' : 'Report'}
              </span>
            </button>

            <button
              onClick={handleBookmarkToggle}
              className={`p-2 rounded-full border transition-colors flex items-center gap-1 text-xs font-semibold ${
                bookmarkedIds.has(currentQ.id)
                  ? 'bg-[#D4A373]/15 border-[#D4A373] text-[#8c5e32]'
                  : 'border-[#DCE4D8] text-slate-400 hover:text-[#2C3E2D] hover:bg-[#F5F7F2]'
              }`}
              title="Bookmark this question"
            >
              <Bookmark className={`w-4 h-4 ${bookmarkedIds.has(currentQ.id) ? 'fill-[#D4A373] text-[#D4A373]' : ''}`} />
              <span className="hidden sm:inline">
                {bookmarkedIds.has(currentQ.id) ? 'Saved' : 'Save'}
              </span>
            </button>
          </div>
        </div>

        {/* Question Statement in Dual Languages */}
        <div className="space-y-2">
          {/* Nepali Question (Primary) */}
          <h2 className="text-base sm:text-lg font-bold text-[#2C3E2D] leading-snug">
            {currentQ.questionNepali}
          </h2>
          {/* English Question if different */}
          {currentQ.questionEnglish && currentQ.questionEnglish !== currentQ.questionNepali && (
            <p className="text-xs sm:text-sm text-gray-500 font-normal italic leading-relaxed">
              {currentQ.questionEnglish}
            </p>
          )}
        </div>

        {/* Question Photo / Diagram (if attached) */}
        {currentQ.imageUrl && (
          <div className="pt-2">
            <div 
              onClick={() => setShowImageZoom(true)}
              className="group relative rounded-2xl overflow-hidden bg-slate-900 border border-slate-200 cursor-pointer max-h-64 sm:max-h-80 flex items-center justify-center shadow-inner"
              title="ठूलो बनाएर हेर्न क्लिक गर्नुहोस्"
            >
              <img
                src={currentQ.imageUrl}
                alt={currentQ.imageCaption || 'Question Diagram'}
                className="max-h-64 sm:max-h-80 w-auto object-contain transition-transform duration-200 group-hover:scale-[1.02]"
                referrerPolicy="no-referrer"
              />
              <div className="absolute inset-0 bg-slate-950/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                <span className="px-3 py-1.5 rounded-full bg-slate-900/80 backdrop-blur-xs text-xs font-bold flex items-center gap-1.5 shadow-md">
                  <ZoomIn className="w-4 h-4" />
                  <span>ठूलो बनाएर हेर्नुहोस् (Zoom)</span>
                </span>
              </div>
            </div>
            {currentQ.imageCaption && (
              <p className="text-xs text-slate-500 font-medium mt-1.5 px-1 italic">
                {currentQ.imageCaption}
              </p>
            )}
          </div>
        )}

        {/* 4 Interactive Option Blocks (A, B, C, D) */}
        <div className="space-y-3 pt-2">
          {(['A', 'B', 'C', 'D'] as CorrectOption[]).map(optKey => {
            const optData = currentQ[`option${optKey}` as keyof MCQQuestion] as { ne: string; en: string };
            const isSelected = selectedAnswer === optKey;

            return (
              <div
                key={optKey}
                id={`option-${optKey}`}
                onClick={() => handleSelectOption(optKey)}
                className={`p-4 rounded-2xl border-2 transition-all cursor-pointer flex items-start gap-3 select-none ${
                  isSelected 
                    ? 'border-[#2D4A22] bg-[#E8EDE4]/50 shadow-xs ring-1 ring-[#2D4A22]' 
                    : 'border-[#DCE4D8] hover:border-[#4A7C44] hover:bg-[#F5F7F2] bg-white'
                }`}
              >
                {/* Option Identifier Badge */}
                <div className={`w-7 h-7 rounded-xl font-bold text-xs flex items-center justify-center shrink-0 mt-0.5 transition-colors ${
                  isSelected 
                    ? 'bg-[#2D4A22] text-white shadow-2xs' 
                    : 'bg-[#F5F7F2] text-[#2C3E2D] border border-[#DCE4D8]'
                }`}>
                  {optKey}
                </div>

                {/* Option Text */}
                <div className="flex-1 min-w-0">
                  <div className={`text-sm font-semibold leading-normal ${
                    isSelected ? 'text-[#2D4A22] font-bold' : 'text-[#2C3E2D]'
                  }`}>
                    {optData.ne}
                  </div>
                  {optData.en && optData.en !== optData.ne && (
                    <div className="text-xs text-gray-500 mt-0.5">
                      {optData.en}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Clear Selected Answer Option */}
        {selectedAnswer && (
          <div className="pt-2 flex justify-end">
            <button
              onClick={handleClearAnswer}
              className="text-xs text-gray-500 hover:text-rose-600 flex items-center gap-1 font-semibold"
            >
              <RotateCcw className="w-3 h-3" />
              <span>{t.clearAnswer}</span>
            </button>
          </div>
        )}

      </div>

      {/* Bottom Sticky Exam Navigation Control Bar */}
      <div className="bg-white rounded-2xl border border-[#DCE4D8] p-3 shadow-md flex items-center justify-between gap-3">
        <button
          id="exam-prev-btn"
          disabled={currentIndex === 0}
          onClick={() => setCurrentIndex(prev => Math.max(0, prev - 1))}
          className="px-4 py-2.5 rounded-full border border-[#DCE4D8] text-xs sm:text-sm font-bold text-[#2C3E2D] hover:bg-[#F5F7F2] disabled:opacity-30 disabled:pointer-events-none flex items-center gap-1"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>{t.previous}</span>
        </button>

        <div className="text-xs font-semibold text-gray-500">
          <span className="text-[#2D4A22] font-bold">{currentIndex + 1}</span> / {questions.length}
        </div>

        {currentIndex < questions.length - 1 ? (
          <button
            id="exam-next-btn"
            onClick={() => setCurrentIndex(prev => Math.min(questions.length - 1, prev + 1))}
            className="px-5 py-2.5 rounded-full bg-[#2D4A22] hover:bg-[#253D1C] text-white text-xs sm:text-sm font-bold flex items-center gap-1 shadow-xs transition-colors"
          >
            <span>{t.next}</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        ) : (
          <button
            id="exam-final-submit-btn"
            onClick={() => setShowConfirmModal(true)}
            className="px-5 py-2.5 rounded-full bg-[#D4A373] hover:bg-[#c29263] text-white text-xs sm:text-sm font-bold shadow-xs flex items-center gap-1 transition-colors"
          >
            <span>{t.submitExam}</span>
            <Send className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Final Submission Confirmation Modal */}
      {showConfirmModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white w-full max-w-sm rounded-3xl p-6 shadow-2xl border border-[#DCE4D8] animate-in zoom-in-95 duration-150 space-y-4 text-center">
            <div className="w-14 h-14 rounded-full bg-[#E8EDE4] text-[#2D4A22] flex items-center justify-center mx-auto shadow-inner border border-[#DCE4D8]">
              <CheckCircle className="w-7 h-7" />
            </div>

            <div>
              <h3 className="text-lg font-extrabold text-slate-900">
                {t.confirmSubmit}
              </h3>
              <p className="text-xs text-slate-600 mt-1">
                {t.confirmSubmitDesc.replace('{answered}', String(answeredCount)).replace('{unanswered}', String(unansweredCount))}
              </p>
            </div>

            <div className="grid grid-cols-3 gap-1.5 p-3 bg-slate-50 rounded-xl text-center text-xs font-semibold text-slate-700">
              <div>
                <span className="text-slate-400 text-[10px] block">हल गरिएका:</span>
                <span className="text-emerald-700 font-bold">{answeredCount}</span>
              </div>
              <div>
                <span className="text-slate-400 text-[10px] block">छोडिएका:</span>
                <span className="text-rose-600 font-bold">{unansweredCount}</span>
              </div>
              <div>
                <span className="text-slate-400 text-[10px] block">फ्ल्याग गरिएका:</span>
                <span className="text-amber-700 font-bold">{flaggedIds.size}</span>
              </div>
            </div>

            <div className="p-2.5 bg-amber-50 rounded-xl border border-amber-200 text-amber-900 text-[11px] text-left">
              <strong>ऋणात्मक अंक (Negative Marking):</strong> लोकसेवा नियम अनुसार प्रत्येक गलत उत्तरमा {negativeMarkingPercentage}% ({(negativeMarkingPercentage / 100).toFixed(2)} अंक) कट्टा गरिनेछ।
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowConfirmModal(false)}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-100"
              >
                {t.cancel}
              </button>
              <button
                type="button"
                id="modal-confirm-submit-btn"
                disabled={submitting}
                onClick={handleFinalSubmit}
                className="flex-1 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-extrabold shadow-sm transition-all"
              >
                {submitting ? 'Submitting...' : t.submitNow}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Question Report Modal */}
      <QuestionReportModal
        isOpen={showReportModal}
        question={currentQ}
        onClose={() => setShowReportModal(false)}
      />

      {/* Fullscreen Zoom Lightbox Modal for Question Diagram */}
      {showImageZoom && currentQ.imageUrl && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/85 backdrop-blur-xs animate-in fade-in duration-150"
          onClick={() => setShowImageZoom(false)}
        >
          <div 
            className="relative max-w-4xl w-full max-h-[90vh] bg-slate-900 rounded-3xl p-3 sm:p-5 shadow-2xl flex flex-col items-center"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-full flex items-center justify-between pb-2 mb-2 border-b border-slate-800 text-white">
              <span className="text-xs sm:text-sm font-bold truncate">
                {currentQ.imageCaption || `प्रश्न #${currentIndex + 1} रेखाचित्र / फोटो`}
              </span>
              <button
                onClick={() => setShowImageZoom(false)}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-600 text-white transition-colors cursor-pointer"
                title="बन्द गर्नुहोस्"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-auto max-h-[75vh] w-full flex items-center justify-center rounded-2xl bg-black/50">
              <img
                src={currentQ.imageUrl}
                alt={currentQ.imageCaption || 'Question Diagram'}
                className="max-w-full max-h-[75vh] object-contain"
                referrerPolicy="no-referrer"
              />
            </div>

            {currentQ.imageCaption && (
              <p className="text-xs text-slate-300 font-medium text-center mt-3 px-3">
                {currentQ.imageCaption}
              </p>
            )}
          </div>
        </div>
      )}

    </div>
  );
};
