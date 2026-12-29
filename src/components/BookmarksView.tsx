import React, { useState, useEffect } from 'react';
import { 
  Bookmark, Play, Trash2, ArrowLeft, Search, HelpCircle, 
  CheckCircle2, AlertCircle 
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { MCQQuestion, BookmarkItem } from '../types';
import { getBookmarks, toggleBookmark } from '../services/storageService';

interface BookmarksViewProps {
  questions: MCQQuestion[];
  onStartBookmarkExam: (bookmarkedQuestions: MCQQuestion[]) => void;
  onBack: () => void;
  onOpenAuth: () => void;
}

export const BookmarksView: React.FC<BookmarksViewProps> = ({
  questions,
  onStartBookmarkExam,
  onBack,
  onOpenAuth
}) => {
  const { language, t } = useLanguage();
  const { user } = useAuth();

  const [bookmarks, setBookmarks] = useState<BookmarkItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      getBookmarks(user.uid).then(bms => {
        setBookmarks(bms);
        setLoading(false);
      });
    } else {
      setLoading(false);
    }
  }, [user]);

  const handleRemoveBookmark = async (qId: string) => {
    if (!user) return;
    await toggleBookmark(user.uid, qId);
    setBookmarks(prev => prev.filter(b => b.questionId !== qId));
  };

  const bookmarkedQuestions = questions.filter(q => 
    bookmarks.some(b => b.questionId === q.id)
  );

  const filteredQuestions = bookmarkedQuestions.filter(q => {
    if (!searchQuery) return true;
    const qText = language === 'ne' ? q.questionNepali : q.questionEnglish;
    return qText.toLowerCase().includes(searchQuery.toLowerCase());
  });

  return (
    <div className="max-w-2xl mx-auto pb-16 space-y-4 animate-in fade-in duration-200">
      
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            onClick={onBack}
            className="p-2 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-100"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">
              {t.bookmarks}
            </h1>
            <p className="text-xs text-slate-500">
              {bookmarkedQuestions.length} वटा सुरक्षित प्रश्नहरू
            </p>
          </div>
        </div>

        {bookmarkedQuestions.length > 0 && (
          <button
            onClick={() => onStartBookmarkExam(bookmarkedQuestions)}
            className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold text-xs flex items-center gap-1.5 shadow-xs"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>सबै अभ्यास</span>
          </button>
        )}
      </div>

      {!user ? (
        <div className="p-8 text-center bg-white rounded-3xl border border-slate-200 shadow-sm space-y-3">
          <Bookmark className="w-10 h-10 text-emerald-600 mx-auto" />
          <h3 className="font-bold text-slate-900">लगइन आवश्यक छ</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            कठिन प्रश्नहरू पछि पुनः दोहोर्याएर अभ्यास गर्नका लागि आफ्नो खातामा लगइन गर्नुहोस्।
          </p>
          <button
            onClick={onOpenAuth}
            className="px-5 py-2.5 rounded-xl bg-emerald-700 text-white text-xs font-bold shadow-sm"
          >
            {t.login} / {t.register}
          </button>
        </div>
      ) : bookmarkedQuestions.length === 0 ? (
        <div className="p-10 text-center bg-white rounded-3xl border border-slate-200 shadow-sm space-y-2">
          <Bookmark className="w-12 h-12 text-slate-300 mx-auto" />
          <h3 className="font-bold text-slate-800">{t.noDataYet}</h3>
          <p className="text-xs text-slate-500 max-w-xs mx-auto">
            अभ्यास गर्दा कुनै पनि प्रश्नको माथि रहेको Bookmark चिन्ह थिचेर यहाँ सुरक्षित गर्न सक्नुहुन्छ।
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {/* Search filter */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="सुरक्षित प्रश्नहरू खोज्नुहोस्..."
              className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white border border-slate-200 text-sm focus:outline-hidden focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
            />
          </div>

          {/* List of saved questions */}
          {filteredQuestions.map((q, idx) => (
            <div
              key={q.id}
              className="p-4 rounded-2xl bg-white border border-slate-200 hover:border-emerald-200 transition-all space-y-2.5"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 text-[11px] font-bold">
                  Q.{idx + 1}
                </span>
                <button
                  onClick={() => handleRemoveBookmark(q.id)}
                  className="text-slate-400 hover:text-rose-600 p-1"
                  title="Remove bookmark"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <p className="text-sm font-bold text-slate-900 leading-snug">
                {language === 'ne' ? q.questionNepali : (q.questionEnglish || q.questionNepali)}
              </p>

              {/* Correct answer indicator */}
              <div className="p-2.5 rounded-xl bg-emerald-50 text-xs font-semibold text-emerald-950 flex items-center justify-between">
                <span>सही उत्तर: विकल्प ({q.correctAnswer})</span>
                <span className="text-[11px] text-emerald-700">
                  {q[`option${q.correctAnswer}` as keyof MCQQuestion]?.ne}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

    </div>
  );
};
