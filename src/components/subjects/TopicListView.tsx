import React, { useState } from 'react';
import { 
  ArrowLeft, ChevronRight, Layers, Play, Search, 
  FileText, BookOpen, AlertCircle 
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { Subject, Topic, MCQQuestion } from '../../types';

interface TopicListViewProps {
  subject: Subject;
  topics: Topic[];
  questions: MCQQuestion[];
  onSelectTopic: (topicId: string) => void;
  onBackToSubjects: () => void;
  onPracticeSubject: (subjectId: string) => void;
}

export const TopicListView: React.FC<TopicListViewProps> = ({
  subject,
  topics,
  questions,
  onSelectTopic,
  onBackToSubjects,
  onPracticeSubject
}) => {
  const { language } = useLanguage();
  const [searchQuery, setSearchQuery] = useState('');

  const subjectTopics = topics
    .filter(t => t.subjectId === subject.id && t.active)
    .sort((a, b) => a.order - b.order);

  const subjectQuestions = questions.filter(q => q.subjectId === subject.id && q.active);

  const filteredTopics = subjectTopics.filter(t => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    const ne = t.nameNepali.toLowerCase();
    const en = t.nameEnglish.toLowerCase();
    return ne.includes(q) || en.includes(q);
  });

  const formatFileSize = (bytes?: number) => {
    if (!bytes || bytes <= 0) return '';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  return (
    <div className="space-y-4 animate-in fade-in duration-200">
      {/* Top Header & Breadcrumbs */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            onClick={onBackToSubjects}
            className="p-2 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer"
            title="विषयहरूको सूचीमा फर्कनुहोस् (Back to Subjects)"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <div className="flex items-center gap-1.5 text-xs text-slate-500 font-semibold">
              <button
                onClick={onBackToSubjects}
                className="hover:text-emerald-700 cursor-pointer transition-colors"
              >
                विषयहरू (Subjects)
              </button>
              <span>/</span>
              <span className="text-emerald-800 font-bold">
                {subject.code || 'पाठ्यक्रम'}
              </span>
              <span className="px-1.5 py-0.2 rounded bg-emerald-100 text-emerald-800 text-[9px] font-extrabold uppercase ml-1">
                Level 2: Topics
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 mt-0.5">
              {language === 'ne' ? subject.nameNepali : subject.nameEnglish}
            </h1>
          </div>
        </div>
      </div>

      {/* Quick Practice Banner */}
      <div className="p-4 sm:p-5 rounded-2xl bg-emerald-50 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
        <div>
          <h4 className="font-bold text-sm text-emerald-950">
            {language === 'ne' ? 'यस विषयका सम्पूर्ण प्रश्नहरू अभ्यास गर्नुहोस्' : 'Practice all questions in this subject'}
          </h4>
          <p className="text-xs text-emerald-800/80 mt-0.5">
            {subjectQuestions.length > 0 
              ? `${subjectQuestions.length} सक्रिय वस्तुगत प्रश्नहरू उपलब्ध छन्`
              : 'यस विषयमा हाल कुनै प्रश्न थपिएको छैन'}
          </p>
        </div>
        <button
          onClick={() => onPracticeSubject(subject.id)}
          disabled={subjectQuestions.length === 0}
          className={`px-4 py-2.5 rounded-xl text-xs font-extrabold shrink-0 shadow-xs flex items-center justify-center gap-1.5 transition-all ${
            subjectQuestions.length > 0
              ? 'bg-emerald-700 hover:bg-emerald-800 text-white cursor-pointer'
              : 'bg-slate-200 text-slate-400 cursor-not-allowed'
          }`}
        >
          <Play className="w-3.5 h-3.5 fill-current" />
          <span>विषयगत अभ्यास</span>
        </button>
      </div>

      {/* Topics Search Bar (only if topics exist) */}
      {subjectTopics.length > 0 && (
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={language === 'ne' ? 'यस विषयभित्रका शीर्षक खोज्नुहोस्...' : 'Search topics in this subject...'}
            className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white border border-slate-200 text-sm focus:outline-hidden focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 shadow-2xs"
          />
        </div>
      )}

      {/* Topics Header */}
      <div className="flex items-center justify-between px-1">
        <h3 className="text-xs font-black uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
          <Layers className="w-3.5 h-3.5 text-emerald-700" />
          <span>पाठ्यक्रमका शीर्षकहरू (Topic List • {subjectTopics.length})</span>
        </h3>
        <span className="text-[11px] text-slate-400">
          शीर्षक छानेर अध्ययन सामग्री पढ्नुहोस्
        </span>
      </div>

      {/* Empty State when NO topics exist */}
      {subjectTopics.length === 0 ? (
        <div className="p-10 text-center bg-white rounded-3xl border border-slate-200 text-slate-500 space-y-3 shadow-2xs">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
            <Layers className="w-6 h-6" />
          </div>
          <h3 className="font-bold text-sm sm:text-base text-slate-800">
            यस विषयमा हाल कुनै शीर्षक थपिएको छैन (No topics available yet)
          </h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
            प्रशासकले Admin Panel (शीर्षक व्यवस्थापन / Topics Management) बाट नयाँ शीर्षक र अध्ययन सामग्री थप्न सक्नुहुन्छ।
          </p>
        </div>
      ) : filteredTopics.length === 0 ? (
        /* Empty search results */
        <div className="p-8 text-center bg-white rounded-3xl border border-slate-200 text-xs text-slate-500 space-y-2">
          <AlertCircle className="w-8 h-8 text-slate-300 mx-auto" />
          <p className="font-bold text-slate-700">कुनै मिल्दो शीर्षक फेला परेन।</p>
          <p className="text-[11px] text-slate-400">कृपया अर्को शब्द खोज्नुहोस्।</p>
        </div>
      ) : (
        /* Topic list when topics exist */
        <div className="space-y-2.5">
          {filteredTopics.map((top, idx) => {
            const topicQs = questions.filter(q => q.topicId === top.id && q.active);
            const hasNotes = Boolean(top.textContent && top.textContent.trim().length > 0);
            const hasPdf = Boolean(top.fileUrl && top.fileUrl.length > 0);
            const hasImage = Boolean(top.imageUrl && top.imageUrl.length > 0);

            return (
              <div
                key={top.id}
                onClick={() => onSelectTopic(top.id)}
                className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200 hover:border-emerald-300 hover:shadow-md transition-all cursor-pointer flex items-center justify-between group shadow-2xs"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-teal-50 text-teal-800 font-black text-xs flex items-center justify-center shrink-0 border border-teal-100 group-hover:bg-teal-600 group-hover:text-white transition-colors">
                    {idx + 1}
                  </div>

                  <div className="min-w-0">
                    <h4 className="font-bold text-sm sm:text-base text-slate-900 group-hover:text-emerald-800">
                      {language === 'ne' ? top.nameNepali : top.nameEnglish}
                    </h4>
                    {top.nameEnglish && top.nameEnglish !== top.nameNepali && (
                      <p className="text-xs text-slate-500 mt-0.5 truncate">{top.nameEnglish}</p>
                    )}

                    {/* Content Badges */}
                    <div className="flex flex-wrap items-center gap-1.5 mt-2">
                      {hasNotes && (
                        <span className="px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-800 text-[10px] font-bold flex items-center gap-1">
                          <span>📝 लिखित सामग्री (Notes)</span>
                        </span>
                      )}

                      {hasPdf && (
                        <span className="px-2 py-0.5 rounded-md bg-rose-50 border border-rose-200 text-rose-800 text-[10px] font-bold flex items-center gap-1">
                          <span className="font-black">PDF</span>
                          {top.fileSizeBytes && <span>({formatFileSize(top.fileSizeBytes)})</span>}
                        </span>
                      )}

                      {hasImage && (
                        <span className="px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-amber-800 text-[10px] font-bold flex items-center gap-1">
                          <span>📷 फोटो / रेखाचित्र</span>
                        </span>
                      )}

                      {topicQs.length > 0 && (
                        <span className="px-2 py-0.5 rounded-md bg-sky-50 border border-sky-200 text-sky-800 text-[10px] font-bold">
                          🎯 {topicQs.length} प्रश्नहरू
                        </span>
                      )}

                      {!hasNotes && !hasPdf && !hasImage && (
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-500 text-[10px]">
                          सामग्री चाँडै उपलब्ध हुनेछ
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 ml-3">
                  <span className="hidden sm:inline text-xs font-bold text-emerald-700">
                    सामग्री पढ्नुहोस्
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
