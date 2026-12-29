import React, { useState, useEffect } from 'react';
import { 
  BarChart2, Clock, CheckCircle, XCircle, Trophy, Calendar, 
  ChevronRight, ArrowLeft, RotateCcw, User, Award, Layers 
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { PracticeResult, Subject } from '../types';
import { getUserResults } from '../services/storageService';

interface UserDashboardViewProps {
  subjects: Subject[];
  onOpenResult: (res: PracticeResult) => void;
  onBack: () => void;
  onOpenAuth: () => void;
}

export const UserDashboardView: React.FC<UserDashboardViewProps> = ({
  subjects,
  onOpenResult,
  onBack,
  onOpenAuth
}) => {
  const { language, t } = useLanguage();
  const { user } = useAuth();
  const [results, setResults] = useState<PracticeResult[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      getUserResults(user.uid).then(list => {
        setResults(list);
        setLoading(false);
      });
    } else {
      setLoading(false);
    }
  }, [user]);

  if (!user) {
    return (
      <div className="max-w-md mx-auto p-8 text-center bg-white rounded-3xl border border-slate-200 shadow-sm space-y-4 my-8">
        <User className="w-12 h-12 text-emerald-600 mx-auto" />
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            {t.loginToSaveProgress}
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            आफ्नो परीक्षा इतिहास, प्राप्ताङ्क, विषयगत शुद्धता तथा दैनिक निरन्तरता हेर्न लगइन गर्नुहोस्।
          </p>
        </div>
        <button
          onClick={onOpenAuth}
          className="w-full py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs shadow-sm"
        >
          {t.login} / {t.register}
        </button>
      </div>
    );
  }

  // Real statistics computation
  const totalSessions = results.length;
  const totalAttempted = results.reduce((acc, r) => acc + (r.totalQuestions - r.unattemptedCount), 0);
  const totalCorrect = results.reduce((acc, r) => acc + r.correctCount, 0);
  const totalWrong = results.reduce((acc, r) => acc + r.wrongCount, 0);
  const overallAccuracy = totalAttempted > 0 ? Math.round((totalCorrect / totalAttempted) * 100) : 0;
  const averageScore = totalSessions > 0 ? Math.round(results.reduce((acc, r) => acc + r.percentage, 0) / totalSessions) : 0;

  return (
    <div className="max-w-3xl mx-auto pb-16 space-y-5 animate-in fade-in duration-200">
      
      {/* Header */}
      <div className="flex items-center gap-3">
        <button
          onClick={onBack}
          className="p-2 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-100"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">
            {user.displayName} - {t.dashboard}
          </h1>
          <p className="text-xs text-slate-500">
            {user.email} • {user.role === 'admin' ? 'प्रशासक (Admin)' : 'परीक्षार्थी (Aspirant)'}
          </p>
        </div>
      </div>

      {/* Analytics Metric Cards Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
          <div className="text-[11px] font-semibold text-slate-500">{t.totalSessions}</div>
          <div className="text-xl sm:text-2xl font-black text-slate-900 mt-1">
            {totalSessions > 0 ? totalSessions : '0'}
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
          <div className="text-[11px] font-semibold text-slate-500">{t.questionsAttempted}</div>
          <div className="text-xl sm:text-2xl font-black text-emerald-800 mt-1">
            {totalAttempted > 0 ? totalAttempted : '0'}
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
          <div className="text-[11px] font-semibold text-slate-500">{t.accuracy}</div>
          <div className="text-xl sm:text-2xl font-black text-teal-700 mt-1">
            {totalAttempted > 0 ? `${overallAccuracy}%` : '—'}
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
          <div className="text-[11px] font-semibold text-slate-500">औसत प्राप्ताङ्क</div>
          <div className="text-xl sm:text-2xl font-black text-amber-700 mt-1">
            {totalSessions > 0 ? `${averageScore}%` : '—'}
          </div>
        </div>
      </div>

      {/* Real Practice History */}
      <div className="space-y-3">
        <h2 className="text-base font-bold text-slate-900 px-1">
          {t.recentPractices}
        </h2>

        {results.length === 0 ? (
          <div className="p-8 text-center bg-white rounded-3xl border border-slate-200 text-xs text-slate-500">
            {t.noDataYet}। गृहपृष्ठबाट दैनिक अभ्यास सुरु गर्नुहोस्।
          </div>
        ) : (
          <div className="space-y-2.5">
            {results.map((res, i) => (
              <div
                key={res.id}
                onClick={() => onOpenResult(res)}
                className="p-4 rounded-2xl bg-white border border-slate-200 hover:border-emerald-300 hover:shadow-xs transition-all cursor-pointer flex items-center justify-between group"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200">
                      {res.practiceType}
                    </span>
                    <span className="text-xs text-slate-400">
                      {new Date(res.date).toLocaleDateString()}
                    </span>
                  </div>

                  <div className="text-sm font-bold text-slate-900 mt-1">
                    प्राप्ताङ्क: {res.score} / {res.totalQuestions} ({res.percentage}%)
                  </div>

                  <div className="flex items-center gap-3 text-xs text-slate-500 mt-0.5">
                    <span className="text-emerald-700 font-semibold">सही: {res.correctCount}</span>
                    <span className="text-rose-600 font-semibold">गलत: {res.wrongCount}</span>
                    <span>सटीकता: {res.accuracy}%</span>
                  </div>
                </div>

                <div className="flex items-center gap-1 text-xs font-bold text-emerald-700 shrink-0">
                  <span>{t.viewDetails}</span>
                  <ChevronRight className="w-4 h-4" />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

    </div>
  );
};
