import React, { useState } from 'react';
import { BookOpen, ChevronRight, ArrowLeft, Search, Layers, Sparkles } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { Subject, Topic, MCQQuestion } from '../../types';

interface SubjectListViewProps {
  subjects: Subject[];
  topics: Topic[];
  questions: MCQQuestion[];
  onSelectSubject: (subjectId: string) => void;
  onBack: () => void;
}

export const SubjectListView: React.FC<SubjectListViewProps> = ({
  subjects,
  topics,
  questions,
  onSelectSubject,
  onBack
}) => {
  const { language, t } = useLanguage();
  const [searchQuery, setSearchQuery] = useState('');

  const activeSubjects = subjects.filter(s => s.active);

  const filteredSubjects = activeSubjects.filter(s => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    const neName = s.nameNepali.toLowerCase();
    const enName = s.nameEnglish.toLowerCase();
    const code = (s.code || '').toLowerCase();
    return neName.includes(query) || enName.includes(query) || code.includes(query);
  });

  return (
    <div className="space-y-4 animate-in fade-in duration-200">
      {/* Top Header & Breadcrumb Bar */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            onClick={onBack}
            className="p-2 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer"
            title="गृहपृष्ठ फर्कनुहोस् (Back to Home)"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-[10px] font-extrabold uppercase tracking-wide">
                Level 1: Subjects
              </span>
              <span className="text-xs text-slate-500 font-semibold">
                विषयगत अध्ययन
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 mt-0.5">
              {t.subjects} (Study by Subjects)
            </h1>
          </div>
        </div>
      </div>

      {/* Search Input */}
      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder={language === 'ne' ? 'विषय वा कोड खोज्नुहोस्...' : 'Search subjects or codes...'}
          className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white border border-slate-200 text-sm focus:outline-hidden focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 shadow-2xs transition-all"
        />
      </div>

      {/* Subject Cards or Empty State */}
      {filteredSubjects.length === 0 ? (
        <div className="p-10 text-center bg-white rounded-3xl border border-slate-200 space-y-3 shadow-2xs">
          <BookOpen className="w-10 h-10 text-slate-300 mx-auto" />
          <h3 className="font-bold text-sm text-slate-800">
            {activeSubjects.length === 0 
              ? (language === 'ne' ? 'कुनै विषय उपलब्ध छैन (No subjects available yet)' : 'No subjects available yet')
              : (language === 'ne' ? 'खोजिएको विषय फेला परेन' : 'No matching subjects found')}
          </h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            {activeSubjects.length === 0 
              ? (language === 'ne' 
                  ? 'प्रशासकले Admin Panel बाट विषयहरू थप्न सक्नुहुन्छ।' 
                  : 'Subjects added by the administrator in the Admin Panel will appear here.')
              : (language === 'ne' 
                  ? 'कृपया अर्को शब्द वा कोड खोज्नुहोस्।' 
                  : 'Please try searching with a different term.')}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredSubjects.map((sub, idx) => {
            const subQuestions = questions.filter(q => q.subjectId === sub.id && q.active);
            const subTopics = topics.filter(t => t.subjectId === sub.id && t.active);
            const subMaterialsCount = subTopics.filter(t => t.textContent || t.fileUrl).length;

            return (
              <div
                key={sub.id}
                onClick={() => onSelectSubject(sub.id)}
                className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200 hover:border-emerald-300 hover:shadow-md transition-all cursor-pointer flex items-center justify-between group shadow-2xs"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-800 font-black text-sm flex items-center justify-center shrink-0 border border-emerald-100 group-hover:bg-emerald-600 group-hover:text-white transition-colors shadow-2xs">
                    {sub.code ? sub.code.slice(0, 3) : `0${idx + 1}`}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-sm sm:text-base text-slate-900 group-hover:text-emerald-800 truncate">
                        {language === 'ne' ? sub.nameNepali : sub.nameEnglish}
                      </h3>
                      {sub.code && (
                        <span className="hidden sm:inline-block px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-mono font-semibold">
                          {sub.code}
                        </span>
                      )}
                    </div>
                    {sub.nameEnglish && sub.nameEnglish !== sub.nameNepali && (
                      <p className="text-xs text-slate-500 truncate mt-0.5">{sub.nameEnglish}</p>
                    )}
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mt-1.5">
                      <span className="font-semibold text-emerald-700">
                        {subTopics.length} शीर्षकहरू (Topics)
                      </span>
                      <span>•</span>
                      <span>{subMaterialsCount} अध्ययन सामग्री (Materials)</span>
                      <span>•</span>
                      <span>{subQuestions.length} वस्तुगत प्रश्नहरू (MCQs)</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 ml-3">
                  <span className="hidden sm:inline text-xs font-bold text-emerald-700">
                    शीर्षकहरू हेर्नुहोस्
                  </span>
                  <ChevronRight className="w-5 h-5 text-slate-400 group-hover:text-emerald-700 group-hover:translate-x-0.5 transition-all" />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
