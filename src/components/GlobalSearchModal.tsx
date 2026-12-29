import React, { useState, useMemo } from 'react';
import { 
  Search, X, BookOpen, FileText, Bell, Layers, HelpCircle, 
  ChevronRight, ArrowRight, Sparkles 
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { 
  Subject, Topic, MCQQuestion, StudyMaterial, 
  PreviousQuestionPaper, Notice 
} from '../types';

interface GlobalSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectResult: (type: 'subject' | 'topic' | 'question' | 'material' | 'paper' | 'notice', id: string, extra?: any) => void;
  subjects: Subject[];
  topics: Topic[];
  questions: MCQQuestion[];
  materials: StudyMaterial[];
  papers: PreviousQuestionPaper[];
  notices: Notice[];
}

export const GlobalSearchModal: React.FC<GlobalSearchModalProps> = ({
  isOpen,
  onClose,
  onSelectResult,
  subjects,
  topics,
  questions,
  materials,
  papers,
  notices
}) => {
  const { language, t } = useLanguage();
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'all' | 'subjects' | 'questions' | 'materials' | 'papers' | 'notices'>('all');

  const trimmedQuery = query.trim().toLowerCase();

  const results = useMemo(() => {
    if (!trimmedQuery) return { subjects: [], topics: [], questions: [], materials: [], papers: [], notices: [], total: 0 };

    const matchingSubjects = (selectedCategory === 'all' || selectedCategory === 'subjects')
      ? subjects.filter(s => 
          s.active && (
            s.nameNepali.toLowerCase().includes(trimmedQuery) ||
            s.nameEnglish.toLowerCase().includes(trimmedQuery) ||
            (s.code && s.code.toLowerCase().includes(trimmedQuery))
          )
        ).slice(0, 5)
      : [];

    const matchingTopics = (selectedCategory === 'all' || selectedCategory === 'subjects')
      ? topics.filter(t => 
          t.active && (
            t.nameNepali.toLowerCase().includes(trimmedQuery) ||
            t.nameEnglish.toLowerCase().includes(trimmedQuery)
          )
        ).slice(0, 5)
      : [];

    const matchingQuestions = (selectedCategory === 'all' || selectedCategory === 'questions')
      ? questions.filter(q => 
          q.active && (
            q.questionNepali.toLowerCase().includes(trimmedQuery) ||
            q.questionEnglish.toLowerCase().includes(trimmedQuery) ||
            q.explanationNepali.toLowerCase().includes(trimmedQuery) ||
            (q.source && q.source.toLowerCase().includes(trimmedQuery))
          )
        ).slice(0, 8)
      : [];

    const matchingMaterials = (selectedCategory === 'all' || selectedCategory === 'materials')
      ? materials.filter(m => 
          m.active && (
            m.titleNepali.toLowerCase().includes(trimmedQuery) ||
            m.titleEnglish.toLowerCase().includes(trimmedQuery) ||
            m.descriptionNepali.toLowerCase().includes(trimmedQuery)
          )
        ).slice(0, 5)
      : [];

    const matchingPapers = (selectedCategory === 'all' || selectedCategory === 'papers')
      ? papers.filter(p => 
          p.active && (
            p.examTitleNepali.toLowerCase().includes(trimmedQuery) ||
            p.examTitleEnglish.toLowerCase().includes(trimmedQuery) ||
            p.year.toLowerCase().includes(trimmedQuery)
          )
        ).slice(0, 5)
      : [];

    const matchingNotices = (selectedCategory === 'all' || selectedCategory === 'notices')
      ? notices.filter(n => 
          n.published && (
            n.titleNepali.toLowerCase().includes(trimmedQuery) ||
            n.titleEnglish.toLowerCase().includes(trimmedQuery) ||
            n.contentNepali.toLowerCase().includes(trimmedQuery)
          )
        ).slice(0, 5)
      : [];

    const total = matchingSubjects.length + matchingTopics.length + matchingQuestions.length +
                  matchingMaterials.length + matchingPapers.length + matchingNotices.length;

    return {
      subjects: matchingSubjects,
      topics: matchingTopics,
      questions: matchingQuestions,
      materials: matchingMaterials,
      papers: matchingPapers,
      notices: matchingNotices,
      total
    };
  }, [trimmedQuery, selectedCategory, subjects, topics, questions, materials, papers, notices]);

  if (!isOpen) return null;

  return (
    <div 
      id="global-search-modal"
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex flex-col justify-start sm:justify-center items-center p-3 sm:p-6 overflow-y-auto animate-in fade-in duration-150"
    >
      <div 
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-3xl w-full max-w-2xl border border-slate-200 shadow-2xl overflow-hidden flex flex-col max-h-[90vh] my-auto"
      >
        {/* Search Input Bar */}
        <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center gap-3 bg-[#F9FBF8]">
          <Search className="w-5 h-5 text-[#4A7C44] shrink-0" />
          <input
            id="global-search-input"
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={language === 'ne' ? 'विषय, शीर्षक, प्रश्न, सामग्री वा सूचना खोज्नुहोस्...' : 'Search subjects, topics, questions, materials...'}
            autoFocus
            className="w-full text-sm sm:text-base bg-transparent border-none outline-hidden text-[#2C3E2D] font-medium placeholder:text-slate-400"
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              className="p-1.5 rounded-full hover:bg-slate-200 text-slate-400 hover:text-slate-700"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <button
            onClick={onClose}
            className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 shrink-0"
          >
            {language === 'ne' ? 'बन्द' : 'Close'}
          </button>
        </div>

        {/* Category Pills Filter */}
        <div className="flex items-center gap-1.5 px-4 py-2.5 bg-slate-50 border-b border-slate-100 overflow-x-auto scrollbar-none text-xs font-semibold">
          {[
            { id: 'all', labelNe: 'सबै', labelEn: 'All' },
            { id: 'subjects', labelNe: 'विषय तथा शीर्षक', labelEn: 'Subjects & Topics' },
            { id: 'questions', labelNe: 'वस्तुगत प्रश्न (MCQs)', labelEn: 'MCQs' },
            { id: 'materials', labelNe: 'अध्ययन सामग्री', labelEn: 'Materials' },
            { id: 'papers', labelNe: 'विगतका प्रश्नपत्र', labelEn: 'Past Papers' },
            { id: 'notices', labelNe: 'सूचनाहरू', labelEn: 'Notices' },
          ].map(cat => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id as any)}
              className={`px-3 py-1 rounded-full whitespace-nowrap transition-all ${
                selectedCategory === cat.id 
                  ? 'bg-[#2D4A22] text-white shadow-2xs' 
                  : 'bg-white text-slate-600 hover:bg-slate-200/70 border border-slate-200'
              }`}
            >
              {language === 'ne' ? cat.labelNe : cat.labelEn}
            </button>
          ))}
        </div>

        {/* Results Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {!trimmedQuery ? (
            <div className="py-12 text-center text-slate-400 space-y-2">
              <Sparkles className="w-8 h-8 text-[#A4C392] mx-auto opacity-70" />
              <p className="text-xs sm:text-sm font-medium">
                {language === 'ne' ? 'खोज्नका लागि कम्तिमा २ अक्षर टाइप गर्नुहोस्।' : 'Type to search across all Agriculture Loksewa content.'}
              </p>
              <div className="flex flex-wrap justify-center gap-2 pt-2">
                {['बाली विज्ञान', 'माटो', 'हर्टिकल्चर', 'कीट विज्ञान', 'विगतका प्रश्न'].map(term => (
                  <button
                    key={term}
                    onClick={() => setQuery(term)}
                    className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-[#E8EDE4] text-[#2D4A22] text-xs font-medium"
                  >
                    {term}
                  </button>
                ))}
              </div>
            </div>
          ) : results.total === 0 ? (
            <div className="py-12 text-center text-slate-400">
              <p className="text-sm font-semibold text-slate-600">
                "{query}" {language === 'ne' ? 'सँग सम्बन्धित कुनै नतिजा फेला परेन।' : 'yielded no results.'}
              </p>
              <p className="text-xs mt-1">
                {language === 'ne' ? 'अन्य शब्द वा हिज्जे प्रयोग गरी पुनः खोज्नुहोस्।' : 'Try checking your spelling or search another keyword.'}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Subjects Matches */}
              {results.subjects.length > 0 && (
                <div>
                  <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2 flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5 text-[#4A7C44]" />
                    <span>{language === 'ne' ? 'विषयहरू' : 'Subjects'} ({results.subjects.length})</span>
                  </h4>
                  <div className="space-y-1.5">
                    {results.subjects.map(s => (
                      <div
                        key={s.id}
                        onClick={() => { onSelectResult('subject', s.id); onClose(); }}
                        className="p-3 rounded-xl bg-white hover:bg-[#F5F7F2] border border-slate-200 hover:border-[#4A7C44] cursor-pointer flex items-center justify-between transition-all group"
                      >
                        <div>
                          <div className="font-bold text-xs sm:text-sm text-[#2C3E2D] group-hover:text-[#4A7C44]">
                            {language === 'ne' ? s.nameNepali : s.nameEnglish}
                          </div>
                          <div className="text-[11px] text-slate-400">
                            {s.code || 'विषय'} • {language === 'ne' ? s.nameEnglish : s.nameNepali}
                          </div>
                        </div>
                        <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-[#4A7C44] group-hover:translate-x-0.5 transition-all" />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Topics Matches */}
              {results.topics.length > 0 && (
                <div>
                  <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2 flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-[#4A7C44]" />
                    <span>{language === 'ne' ? 'शीर्षकहरू' : 'Topics'} ({results.topics.length})</span>
                  </h4>
                  <div className="space-y-1.5">
                    {results.topics.map(t => (
                      <div
                        key={t.id}
                        onClick={() => { onSelectResult('topic', t.id, { subjectId: t.subjectId }); onClose(); }}
                        className="p-3 rounded-xl bg-white hover:bg-[#F5F7F2] border border-slate-200 hover:border-[#4A7C44] cursor-pointer flex items-center justify-between transition-all group"
                      >
                        <div>
                          <div className="font-bold text-xs sm:text-sm text-[#2C3E2D] group-hover:text-[#4A7C44]">
                            {language === 'ne' ? t.nameNepali : t.nameEnglish}
                          </div>
                          <div className="text-[11px] text-slate-400">
                            {language === 'ne' ? t.nameEnglish : t.nameNepali}
                          </div>
                        </div>
                        <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-[#4A7C44] group-hover:translate-x-0.5 transition-all" />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Questions Matches */}
              {results.questions.length > 0 && (
                <div>
                  <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2 flex items-center gap-1.5">
                    <HelpCircle className="w-3.5 h-3.5 text-[#D4A373]" />
                    <span>{language === 'ne' ? 'वस्तुगत प्रश्नहरू (MCQs)' : 'Questions'} ({results.questions.length})</span>
                  </h4>
                  <div className="space-y-1.5">
                    {results.questions.map(q => (
                      <div
                        key={q.id}
                        onClick={() => { onSelectResult('question', q.id); onClose(); }}
                        className="p-3 rounded-xl bg-white hover:bg-[#F9FBF8] border border-slate-200 hover:border-[#4A7C44] cursor-pointer transition-all space-y-1 group"
                      >
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-slate-100 text-slate-600">
                            {q.difficulty}
                          </span>
                          {q.isDemo && (
                            <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-amber-100 text-amber-800">
                              DEMO
                            </span>
                          )}
                          <span className="text-[10px] text-slate-400 truncate">
                            {q.source || 'Loksewa Nepal'}
                          </span>
                        </div>
                        <div className="text-xs font-semibold text-[#2C3E2D] group-hover:text-[#4A7C44] line-clamp-2">
                          {language === 'ne' ? q.questionNepali : q.questionEnglish}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Past Papers */}
              {results.papers.length > 0 && (
                <div>
                  <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2 flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-amber-700" />
                    <span>{language === 'ne' ? 'विगतका प्रश्नपत्र' : 'Past Papers'} ({results.papers.length})</span>
                  </h4>
                  <div className="space-y-1.5">
                    {results.papers.map(p => (
                      <div
                        key={p.id}
                        onClick={() => { onSelectResult('paper', p.id); onClose(); }}
                        className="p-3 rounded-xl bg-white hover:bg-amber-50/50 border border-slate-200 hover:border-amber-400 cursor-pointer flex items-center justify-between transition-all group"
                      >
                        <div>
                          <div className="font-bold text-xs sm:text-sm text-[#2C3E2D]">
                            {language === 'ne' ? p.examTitleNepali : p.examTitleEnglish}
                          </div>
                          <span className="text-[11px] text-amber-800 font-semibold">{p.year}</span>
                        </div>
                        <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-amber-700" />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Materials */}
              {results.materials.length > 0 && (
                <div>
                  <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2 flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5 text-[#2D4A22]" />
                    <span>{language === 'ne' ? 'अध्ययन सामग्री' : 'Materials'} ({results.materials.length})</span>
                  </h4>
                  <div className="space-y-1.5">
                    {results.materials.map(m => (
                      <div
                        key={m.id}
                        onClick={() => { onSelectResult('material', m.id); onClose(); }}
                        className="p-3 rounded-xl bg-white hover:bg-[#F5F7F2] border border-slate-200 hover:border-[#4A7C44] cursor-pointer flex items-center justify-between transition-all group"
                      >
                        <div>
                          <div className="font-bold text-xs sm:text-sm text-[#2C3E2D]">
                            {language === 'ne' ? m.titleNepali : m.titleEnglish}
                          </div>
                          <div className="text-[11px] text-slate-400">{m.fileType.toUpperCase()}</div>
                        </div>
                        <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-[#4A7C44]" />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Notices */}
              {results.notices.length > 0 && (
                <div>
                  <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2 flex items-center gap-1.5">
                    <Bell className="w-3.5 h-3.5 text-rose-600" />
                    <span>{language === 'ne' ? 'सूचनाहरू' : 'Notices'} ({results.notices.length})</span>
                  </h4>
                  <div className="space-y-1.5">
                    {results.notices.map(n => (
                      <div
                        key={n.id}
                        onClick={() => { onSelectResult('notice', n.id); onClose(); }}
                        className="p-3 rounded-xl bg-white hover:bg-rose-50/50 border border-slate-200 hover:border-rose-400 cursor-pointer flex items-center justify-between transition-all group"
                      >
                        <div>
                          <div className="font-bold text-xs sm:text-sm text-[#2C3E2D]">
                            {language === 'ne' ? n.titleNepali : n.titleEnglish}
                          </div>
                          <div className="text-[11px] text-slate-400">{n.date}</div>
                        </div>
                        <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-rose-600" />
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-3 bg-slate-50 border-t border-slate-100 text-center text-[11px] text-slate-400">
          ESC वा बन्द बटन थिचेर बन्द गर्न सक्नुहुन्छ • Agriculture Loksewa Nepal Search
        </div>
      </div>
    </div>
  );
};
