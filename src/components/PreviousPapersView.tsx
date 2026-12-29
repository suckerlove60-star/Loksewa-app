import React, { useState, useMemo } from 'react';
import { 
  FileText, Calendar, Play, Download, ArrowLeft, Search, 
  ExternalLink, Layers, CheckCircle2, AlertCircle 
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { PreviousQuestionPaper, MCQQuestion, Subject } from '../types';

interface PreviousPapersViewProps {
  papers: PreviousQuestionPaper[];
  questions: MCQQuestion[];
  subjects?: Subject[];
  onStartExam: (questions: MCQQuestion[], title: string, duration: number) => void;
  onBack: () => void;
}

export const PreviousPapersView: React.FC<PreviousPapersViewProps> = ({
  papers,
  questions,
  subjects = [],
  onStartExam,
  onBack
}) => {
  const { language, t } = useLanguage();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedYear, setSelectedYear] = useState<string>('all');
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('all');

  const activePapers = papers.filter(p => p.active);

  // Extract unique years for filter
  const availableYears = useMemo(() => {
    const set = new Set<string>();
    activePapers.forEach(p => { if (p.year) set.add(p.year); });
    return Array.from(set).sort().reverse();
  }, [activePapers]);

  const filtered = activePapers.filter(p => {
    if (selectedYear !== 'all' && p.year !== selectedYear) return false;
    if (selectedSubjectId !== 'all' && p.subjectId && p.subjectId !== selectedSubjectId) return false;

    if (!searchQuery.trim()) return true;
    const tNe = (p.examTitleNepali || '').toLowerCase();
    const tEn = (p.examTitleEnglish || '').toLowerCase();
    const yr = (p.year || '').toLowerCase();
    const lvl = (p.level || '').toLowerCase();
    const q = searchQuery.toLowerCase();
    return tNe.includes(q) || tEn.includes(q) || yr.includes(q) || lvl.includes(q);
  });

  const handlePracticePaper = (paper: PreviousQuestionPaper) => {
    // Look for active genuine questions matching this paper subject or tagged with this year
    let paperQuestions = questions.filter(q => q.active && (
      (paper.subjectId && q.subjectId === paper.subjectId) ||
      (q.year && q.year.includes(paper.year))
    ));

    // If specific pool is small, take available active questions
    if (paperQuestions.length === 0) {
      paperQuestions = questions.filter(q => q.active).slice(0, 50);
    } else {
      paperQuestions = paperQuestions.slice(0, 50);
    }

    const title = language === 'ne' ? paper.examTitleNepali : paper.examTitleEnglish;
    onStartExam(paperQuestions, title, 45);
  };

  return (
    <div className="max-w-3xl mx-auto pb-16 space-y-4 animate-in fade-in duration-200">
      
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
            {t.previousQuestions}
          </h1>
          <p className="text-xs text-slate-500">
            {language === 'ne' 
              ? 'लोकसेवा आयोगका विगतका आधिकारिक परीक्षा प्रश्नपत्र तथा ढाँचाहरू' 
              : 'Past official examination papers and genuine question sets'}
          </p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="space-y-2">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={language === 'ne' ? 'वर्ष वा पद अनुसार प्रश्नपत्र खोज्नुहोस्...' : 'Search papers by year, level, title...'}
            className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white border border-slate-200 text-sm focus:outline-hidden focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
          />
        </div>

        {/* Year and Subject Selectors */}
        <div className="grid grid-cols-2 gap-2">
          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(e.target.value)}
            className="p-2.5 text-xs font-semibold rounded-xl border border-slate-200 bg-white text-slate-700"
          >
            <option value="all">{language === 'ne' ? 'सबै वर्ष (All Years)' : 'All Years'}</option>
            {availableYears.map(yr => (
              <option key={yr} value={yr}>{yr}</option>
            ))}
          </select>

          <select
            value={selectedSubjectId}
            onChange={(e) => setSelectedSubjectId(e.target.value)}
            className="p-2.5 text-xs font-semibold rounded-xl border border-slate-200 bg-white text-slate-700 truncate"
          >
            <option value="all">{language === 'ne' ? 'सबै विषय (All Subjects)' : 'All Subjects'}</option>
            {subjects.filter(s => s.active).map(s => (
              <option key={s.id} value={s.id}>
                {language === 'ne' ? s.nameNepali : s.nameEnglish}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Papers List */}
      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="p-8 text-center bg-white rounded-3xl border border-slate-200 text-xs text-slate-500">
            {language === 'ne' ? 'छानिएका मापदण्ड अनुसार कुनै प्रश्नपत्र फेला परेन।' : 'No papers found matching criteria.'}
          </div>
        ) : (
          filtered.map(paper => (
            <div
              key={paper.id}
              className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200 hover:border-emerald-300 transition-all shadow-2xs space-y-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-900 flex items-center justify-center shrink-0">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-50 text-amber-900 border border-amber-200">
                        {paper.year}
                      </span>
                      {paper.level && (
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                          {paper.level}
                        </span>
                      )}
                      <span className="text-xs text-slate-400">
                        {paper.questionCount || 50} वस्तुगत प्रश्न
                      </span>
                    </div>
                    <h3 className="font-bold text-sm sm:text-base text-slate-900 mt-1">
                      {language === 'ne' ? paper.examTitleNepali : paper.examTitleEnglish}
                    </h3>
                  </div>
                </div>
              </div>

              <p className="text-xs text-slate-600 leading-relaxed">
                {language === 'ne' ? paper.descriptionNepali : paper.descriptionEnglish}
              </p>

              <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs text-slate-400 flex items-center gap-2">
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>{paper.year}</span>
                  </span>
                  {paper.source && <span className="text-[11px] text-slate-500">• {paper.source}</span>}
                  {paper.fileSizeBytes && (
                    <span className="bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded font-mono text-[10px]">
                      {(paper.fileSizeBytes / (1024 * 1024)).toFixed(1)} MB
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {paper.fileUrl && (
                    <div className="flex items-center gap-1.5">
                      <a
                        href={paper.fileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1.5 rounded-xl bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200 text-xs font-bold flex items-center gap-1.5 transition-colors"
                        title={paper.fileName || 'PDF'}
                      >
                        <FileText className="w-3.5 h-3.5 text-rose-600" />
                        <span>{language === 'ne' ? 'PDF हेर्नुहोस्' : 'View PDF'}</span>
                      </a>
                      <a
                        href={paper.fileUrl}
                        download={paper.fileName || `Loksewa_Paper_${paper.year}.pdf`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-2.5 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold flex items-center gap-1.5 transition-colors"
                        title="डाउनलोड गर्नुहोस्"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>{language === 'ne' ? 'डाउनलोड' : 'Download'}</span>
                      </a>
                    </div>
                  )}

                  <button
                    onClick={() => handlePracticePaper(paper)}
                    className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-2xs transition-colors"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>{language === 'ne' ? 'मोडल अभ्यास गर्नुहोस्' : 'Practice Set'}</span>
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

    </div>
  );
};
