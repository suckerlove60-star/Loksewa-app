import React, { useState } from 'react';
import { 
  BookOpen, FileText, Download, ExternalLink, ArrowLeft, 
  Search, Eye, FileSpreadsheet, X 
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { StudyMaterial, Subject } from '../types';

interface MaterialsViewProps {
  materials: StudyMaterial[];
  subjects: Subject[];
  onBack: () => void;
}

export const MaterialsView: React.FC<MaterialsViewProps> = ({
  materials,
  subjects,
  onBack
}) => {
  const { language, t } = useLanguage();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('all');
  const [readingMaterial, setReadingMaterial] = useState<StudyMaterial | null>(null);

  const activeMaterials = materials.filter(m => m.active);

  const filtered = activeMaterials.filter(m => {
    if (selectedSubjectId !== 'all' && m.subjectId !== selectedSubjectId) return false;
    if (!searchQuery) return true;
    const title = language === 'ne' ? m.titleNepali : m.titleEnglish;
    const desc = language === 'ne' ? m.descriptionNepali : m.descriptionEnglish;
    return title.toLowerCase().includes(searchQuery.toLowerCase()) || 
           desc.toLowerCase().includes(searchQuery.toLowerCase());
  });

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
            {t.studyMaterials}
          </h1>
          <p className="text-xs text-slate-500">
            {activeMaterials.length} वटा आधिकारिक अध्ययन सामग्री, नोट्स तथा हातेपुस्तिका
          </p>
        </div>
      </div>

      {/* Filters: Subject dropdown and search */}
      <div className="flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="अध्ययन सामग्री खोज्नुहोस्..."
            className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white border border-slate-200 text-sm focus:outline-hidden focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
          />
        </div>

        <select
          value={selectedSubjectId}
          onChange={(e) => setSelectedSubjectId(e.target.value)}
          className="py-2.5 px-3 rounded-2xl bg-white border border-slate-200 text-xs font-bold text-slate-800 focus:outline-hidden focus:border-emerald-600"
        >
          <option value="all">सबै विषयहरू</option>
          {subjects.filter(s => s.active).map(s => (
            <option key={s.id} value={s.id}>
              {language === 'ne' ? s.nameNepali : s.nameEnglish}
            </option>
          ))}
        </select>
      </div>

      {/* Materials Cards List */}
      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="p-8 text-center bg-white rounded-3xl border border-slate-200 text-xs text-slate-500">
            कुनै अध्ययन सामग्री फेला परेन।
          </div>
        ) : (
          filtered.map(mat => {
            const subj = subjects.find(s => s.id === mat.subjectId);
            return (
              <div
                key={mat.id}
                className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200 hover:border-emerald-300 transition-all shadow-2xs space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
                      <BookOpen className="w-5 h-5" />
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-100">
                        {subj ? (language === 'ne' ? subj.nameNepali : subj.nameEnglish) : 'सामान्य'}
                      </span>
                      <h3 className="font-bold text-sm sm:text-base text-slate-900 mt-0.5">
                        {language === 'ne' ? mat.titleNepali : mat.titleEnglish}
                      </h3>
                    </div>
                  </div>

                  <span className="text-[11px] font-bold uppercase text-slate-400 bg-slate-100 px-2 py-0.5 rounded">
                    {mat.fileType}
                  </span>
                </div>

                <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">
                  {language === 'ne' ? mat.descriptionNepali : mat.descriptionEnglish}
                </p>

                <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-[11px] text-slate-400">
                    <span>PDF &amp; Notes</span>
                    {mat.fileSizeBytes && (
                      <span className="bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded font-mono text-[10px]">
                        {(mat.fileSizeBytes / (1024 * 1024)).toFixed(1)} MB
                      </span>
                    )}
                  </div>
                  
                  <div className="flex items-center gap-1.5 ml-auto">
                    {mat.textContent && (
                      <button
                        onClick={() => setReadingMaterial(mat)}
                        className="px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-800 hover:bg-emerald-100 text-xs font-bold flex items-center gap-1 transition-colors"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>पढ्नुहोस्</span>
                      </button>
                    )}

                    {mat.fileUrl && (
                      <>
                        <a
                          href={mat.fileUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="px-2.5 py-1.5 rounded-xl bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200 text-xs font-bold flex items-center gap-1 transition-colors"
                          title="PDF हेर्नुहोस्"
                        >
                          <FileText className="w-3.5 h-3.5 text-rose-600" />
                          <span>PDF हेर्नुहोस्</span>
                        </a>
                        <a
                          href={mat.fileUrl}
                          download={mat.fileName || 'Material.pdf'}
                          target="_blank"
                          rel="noreferrer"
                          className="px-2.5 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold flex items-center gap-1 shadow-2xs transition-colors"
                          title="डाउनलोड गर्नुहोस्"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>{t.download}</span>
                        </a>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* In-app Text Reader Modal */}
      {readingMaterial && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white w-full max-w-lg rounded-3xl p-6 shadow-2xl border border-slate-100 space-y-4 max-h-[85vh] flex flex-col animate-in zoom-in-95 duration-150">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-bold text-base text-slate-900">
                  {language === 'ne' ? readingMaterial.titleNepali : readingMaterial.titleEnglish}
                </h3>
                <p className="text-xs text-emerald-700 font-medium mt-0.5">
                  कृषि लोकसेवा अध्ययन सारांश
                </p>
              </div>
              <button
                onClick={() => setReadingMaterial(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto pr-1 text-xs sm:text-sm text-slate-700 whitespace-pre-wrap font-sans leading-relaxed">
              {readingMaterial.textContent}
            </div>

            <div className="pt-2 flex justify-end">
              <button
                onClick={() => setReadingMaterial(null)}
                className="px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-bold"
              >
                बन्द गर्नुहोस्
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
