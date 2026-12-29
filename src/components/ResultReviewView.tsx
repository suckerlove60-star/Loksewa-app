import React, { useState } from 'react';
import { 
  Trophy, CheckCircle2, XCircle, HelpCircle, Clock, Target, 
  RotateCcw, Bookmark, ChevronDown, ChevronUp, ArrowLeft, Home, Flag
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { PracticeResult, MCQQuestion, CorrectOption } from '../types';
import { toggleBookmark } from '../services/storageService';
import { QuestionReportModal } from './QuestionReportModal';

interface ResultReviewViewProps {
  result: PracticeResult;
  onRetake: () => void;
  onPracticeWrong: (wrongQuestions: MCQQuestion[]) => void;
  onPracticeUnattempted: (unattemptedQuestions: MCQQuestion[]) => void;
  onHome: () => void;
  allQuestions: MCQQuestion[];
}

export const ResultReviewView: React.FC<ResultReviewViewProps> = ({
  result,
  onRetake,
  onPracticeWrong,
  onPracticeUnattempted,
  onHome,
  allQuestions
}) => {
  const { language, t } = useLanguage();
  const { user } = useAuth();
  
  const [filter, setFilter] = useState<'all' | 'wrong' | 'unattempted' | 'correct'>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [bookmarkedSet, setBookmarkedSet] = useState<Set<string>>(new Set());
  const [reportTargetQuestion, setReportTargetQuestion] = useState<MCQQuestion | null>(null);

  // Filter reviews
  const displayedReviews = result.questionReviews.filter(rev => {
    if (filter === 'wrong') return rev.userAnswer && !rev.isCorrect;
    if (filter === 'unattempted') return !rev.userAnswer;
    if (filter === 'correct') return rev.isCorrect;
    return true;
  });

  const handleToggleBookmark = async (qId: string) => {
    if (!user) return;
    const isNow = await toggleBookmark(user.uid, qId);
    setBookmarkedSet(prev => {
      const copy = new Set(prev);
      if (isNow) copy.add(qId);
      else copy.delete(qId);
      return copy;
    });
  };

  const wrongQuestionObjects = allQuestions.filter(q => 
    result.questionReviews.some(r => r.questionId === q.id && r.userAnswer && !r.isCorrect)
  );

  const unattemptedQuestionObjects = allQuestions.filter(q => 
    result.questionReviews.some(r => r.questionId === q.id && !r.userAnswer)
  );

  const formatSecs = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m}m ${sec}s`;
  };

  const isPassed = result.percentage >= 50;

  return (
    <div className="max-w-3xl mx-auto pb-16 space-y-6 animate-in fade-in duration-200">

      {/* Hero Scorecard */}
      <div className={`rounded-3xl p-6 sm:p-8 text-white shadow-xl ${
        isPassed 
          ? 'bg-gradient-to-br from-emerald-800 via-emerald-700 to-teal-800' 
          : 'bg-gradient-to-br from-slate-900 via-slate-800 to-emerald-950'
      }`}>
        <div className="flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="text-center sm:text-left">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-emerald-200 text-xs font-bold mb-2">
              <Trophy className="w-3.5 h-3.5 text-amber-400" />
              <span>{isPassed ? 'परीक्षा उत्तीर्ण (Passed)' : 'पुनः अभ्यास गर्नुहोस् (Needs Practice)'}</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-white">
              {result.score} <span className="text-xl font-normal text-emerald-200">/ {result.totalQuestions}</span>
            </h1>
            <p className="text-xs sm:text-sm text-emerald-100/90 mt-1">
              {result.percentage}% प्राप्ताङ्क • शुद्धता (Accuracy): {result.accuracy}%
            </p>
            {result.negativePenalty !== undefined && result.negativePenalty > 0 && (
              <div className="mt-2.5 inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-black/25 text-rose-200 text-xs font-semibold">
                <span>ऋणात्मक कट्टी (Negative Penalty): -{result.negativePenalty} अंक</span>
              </div>
            )}
          </div>

          {/* Quick Metrics Grid */}
          <div className="grid grid-cols-2 gap-2.5 w-full sm:w-auto text-slate-900 text-center">
            <div className="bg-white/95 rounded-2xl p-3 shadow-xs">
              <div className="text-[11px] font-semibold text-emerald-800 flex items-center justify-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{t.correct}</span>
              </div>
              <div className="text-lg font-black text-emerald-900">{result.correctCount}</div>
            </div>

            <div className="bg-white/95 rounded-2xl p-3 shadow-xs">
              <div className="text-[11px] font-semibold text-rose-700 flex items-center justify-center gap-1">
                <XCircle className="w-3.5 h-3.5" />
                <span>{t.wrong}</span>
              </div>
              <div className="text-lg font-black text-rose-800">{result.wrongCount}</div>
            </div>

            <div className="bg-white/95 rounded-2xl p-3 shadow-xs">
              <div className="text-[11px] font-semibold text-slate-600 flex items-center justify-center gap-1">
                <HelpCircle className="w-3.5 h-3.5" />
                <span>{t.unattempted}</span>
              </div>
              <div className="text-lg font-black text-slate-800">{result.unattemptedCount}</div>
            </div>

            <div className="bg-white/95 rounded-2xl p-3 shadow-xs">
              <div className="text-[11px] font-semibold text-slate-600 flex items-center justify-center gap-1">
                <Clock className="w-3.5 h-3.5" />
                <span>{t.timeUsed}</span>
              </div>
              <div className="text-sm font-bold text-slate-900 mt-0.5">{formatSecs(result.timeUsedSeconds)}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Target Practice Actions */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <button
          onClick={onRetake}
          className="p-3 rounded-2xl border border-slate-200 bg-white hover:bg-emerald-50 text-slate-800 hover:text-emerald-900 font-bold text-xs flex items-center justify-center gap-2 shadow-2xs transition-colors"
        >
          <RotateCcw className="w-4 h-4 text-emerald-700" />
          <span>सबै प्रश्न पुनः अभ्यास</span>
        </button>

        {wrongQuestionObjects.length > 0 && (
          <button
            onClick={() => onPracticeWrong(wrongQuestionObjects)}
            className="p-3 rounded-2xl bg-rose-50 border border-rose-200 hover:bg-rose-100 text-rose-900 font-bold text-xs flex items-center justify-center gap-2 shadow-2xs transition-colors"
          >
            <XCircle className="w-4 h-4 text-rose-600" />
            <span>गलत प्रश्न अभ्यास ({wrongQuestionObjects.length})</span>
          </button>
        )}

        {unattemptedQuestionObjects.length > 0 && (
          <button
            onClick={() => onPracticeUnattempted(unattemptedQuestionObjects)}
            className="p-3 rounded-2xl bg-slate-100 border border-slate-200 hover:bg-slate-200 text-slate-800 font-bold text-xs flex items-center justify-center gap-2 shadow-2xs transition-colors"
          >
            <HelpCircle className="w-4 h-4 text-slate-600" />
            <span>छोडेका प्रश्न अभ्यास ({unattemptedQuestionObjects.length})</span>
          </button>
        )}
      </div>

      {/* Detailed Question Review Header & Filter Chips */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {t.detailedReview}
            </h2>
            <p className="text-xs text-slate-500">
              प्रत्येक प्रश्नको सही उत्तर, तपाईंको छनौट र आधिकारिक व्याख्या
            </p>
          </div>

          {/* Filter tabs */}
          <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-xl text-xs font-semibold">
            <button
              onClick={() => setFilter('all')}
              className={`px-2.5 py-1 rounded-lg ${filter === 'all' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'}`}
            >
              सबै ({result.questionReviews.length})
            </button>
            <button
              onClick={() => setFilter('wrong')}
              className={`px-2.5 py-1 rounded-lg ${filter === 'wrong' ? 'bg-white text-rose-700 shadow-2xs' : 'text-slate-600'}`}
            >
              गलत ({result.wrongCount})
            </button>
            <button
              onClick={() => setFilter('correct')}
              className={`px-2.5 py-1 rounded-lg ${filter === 'correct' ? 'bg-white text-emerald-700 shadow-2xs' : 'text-slate-600'}`}
            >
              सही ({result.correctCount})
            </button>
          </div>
        </div>

        {/* Reviews List */}
        <div className="space-y-3">
          {displayedReviews.map((rev, idx) => {
            const isExpanded = expandedId === rev.questionId || displayedReviews.length <= 3;
            const isAns = !!rev.userAnswer;
            const isCor = rev.isCorrect;

            return (
              <div
                key={rev.questionId}
                className={`rounded-2xl border bg-white p-4 sm:p-5 transition-all ${
                  !isAns 
                    ? 'border-slate-200' 
                    : isCor 
                      ? 'border-emerald-200 bg-emerald-50/20' 
                      : 'border-rose-200 bg-rose-50/20'
                }`}
              >
                {/* Header row */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className={`w-6 h-6 rounded-lg text-xs font-extrabold flex items-center justify-center shrink-0 ${
                      !isAns 
                        ? 'bg-slate-100 text-slate-700' 
                        : isCor 
                          ? 'bg-emerald-600 text-white' 
                          : 'bg-rose-600 text-white'
                    }`}>
                      {idx + 1}
                    </span>
                    
                    <span className={`text-xs font-bold px-2 py-0.5 rounded ${
                      !isAns 
                        ? 'bg-slate-100 text-slate-600' 
                        : isCor 
                          ? 'bg-emerald-100 text-emerald-800' 
                          : 'bg-rose-100 text-rose-800'
                    }`}>
                      {!isAns ? 'अनुत्तरित (Unattempted)' : isCor ? 'सही (Correct)' : 'गलत (Incorrect)'}
                    </span>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => {
                        const originalQ = allQuestions.find(q => q.id === rev.questionId) || {
                          id: rev.questionId,
                          subjectId: '',
                          questionNepali: rev.questionNepali,
                          questionEnglish: rev.questionEnglish || '',
                          optionA: rev.options.A,
                          optionB: rev.options.B,
                          optionC: rev.options.C,
                          optionD: rev.options.D,
                          correctAnswer: rev.correctAnswer,
                          explanationNepali: rev.explanationNepali || '',
                          explanationEnglish: rev.explanationEnglish || '',
                          difficulty: 'medium',
                          active: true,
                          createdAt: '',
                          updatedAt: ''
                        };
                        setReportTargetQuestion(originalQ);
                      }}
                      className="text-slate-400 hover:text-amber-600 p-1 transition-colors"
                      title={language === 'ne' ? 'त्रुटि रिपोर्ट' : 'Report error'}
                    >
                      <Flag className="w-3.5 h-3.5" />
                    </button>

                    <button
                      onClick={() => handleToggleBookmark(rev.questionId)}
                      className="text-slate-400 hover:text-amber-500 p-1"
                      title="Bookmark question"
                    >
                      <Bookmark className={`w-4 h-4 ${bookmarkedSet.has(rev.questionId) ? 'fill-amber-500 text-amber-500' : ''}`} />
                    </button>
                  </div>
                </div>

                {/* Question text */}
                <div className="mt-3 space-y-1">
                  <p className="text-sm sm:text-base font-bold text-slate-900 leading-snug">
                    {rev.questionNepali}
                  </p>
                  {rev.questionEnglish && rev.questionEnglish !== rev.questionNepali && (
                    <p className="text-xs text-slate-500 italic">
                      {rev.questionEnglish}
                    </p>
                  )}
                </div>

                {/* Options Breakdown */}
                <div className="mt-3.5 space-y-2">
                  {(['A', 'B', 'C', 'D'] as CorrectOption[]).map(letter => {
                    const opt = rev.options[letter];
                    const isUserChoice = rev.userAnswer === letter;
                    const isCorrectAnswer = rev.correctAnswer === letter;

                    let badgeStyle = 'border-slate-200 bg-white text-slate-700';
                    if (isCorrectAnswer) {
                      badgeStyle = 'border-emerald-500 bg-emerald-50 text-emerald-950 font-bold ring-1 ring-emerald-500';
                    } else if (isUserChoice && !isCor) {
                      badgeStyle = 'border-rose-400 bg-rose-50 text-rose-950 ring-1 ring-rose-400';
                    }

                    return (
                      <div
                        key={letter}
                        className={`p-2.5 rounded-xl border text-xs flex items-center justify-between gap-2 ${badgeStyle}`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="w-5 h-5 rounded-md font-bold text-[11px] bg-black/5 flex items-center justify-center shrink-0">
                            {letter}
                          </span>
                          <span className="truncate">{opt.ne}</span>
                        </div>

                        <div className="shrink-0 flex items-center gap-1.5 text-[10px] font-bold">
                          {isCorrectAnswer && (
                            <span className="text-emerald-700 bg-emerald-100 px-1.5 py-0.5 rounded">
                              सही उत्तर ✓
                            </span>
                          )}
                          {isUserChoice && !isCor && (
                            <span className="text-rose-700 bg-rose-100 px-1.5 py-0.5 rounded">
                              तपाईंको छनौट ✗
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Explanation section */}
                {(rev.explanationNepali || rev.explanationEnglish) && (
                  <div className="mt-3 p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
                    <span className="font-bold text-slate-900 block text-[11px]">
                      {t.explanation}
                    </span>
                    <p className="text-slate-700 leading-relaxed">
                      {language === 'ne' ? rev.explanationNepali : (rev.explanationEnglish || rev.explanationNepali)}
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Return home button */}
      <div className="pt-4 flex justify-center">
        <button
          onClick={onHome}
          className="px-6 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs sm:text-sm flex items-center gap-2 shadow-sm"
        >
          <Home className="w-4 h-4" />
          <span>{t.backToHome}</span>
        </button>
      </div>

      {/* Question Report Modal */}
      <QuestionReportModal
        isOpen={!!reportTargetQuestion}
        question={reportTargetQuestion}
        onClose={() => setReportTargetQuestion(null)}
      />

    </div>
  );
};
