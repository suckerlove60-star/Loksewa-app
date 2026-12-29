import React, { useState } from 'react';
import { 
  Bell, Calendar, ArrowLeft, Search, CheckCircle2 
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { Notice } from '../types';

interface NoticesViewProps {
  notices: Notice[];
  onBack: () => void;
}

export const NoticesView: React.FC<NoticesViewProps> = ({ notices, onBack }) => {
  const { language, t } = useLanguage();
  const [searchQuery, setSearchQuery] = useState('');

  const activeNotices = notices.filter(n => n.published);

  const filtered = activeNotices.filter(n => {
    if (!searchQuery) return true;
    const tNe = n.titleNepali.toLowerCase();
    const tEn = n.titleEnglish.toLowerCase();
    const q = searchQuery.toLowerCase();
    return tNe.includes(q) || tEn.includes(q);
  });

  return (
    <div className="max-w-2xl mx-auto pb-16 space-y-4 animate-in fade-in duration-200">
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
            {t.notices}
          </h1>
          <p className="text-xs text-slate-500">
            लोकसेवा आयोग तथा कृषि परीक्षा सम्बन्धी महत्वपूर्ण सूचनाहरू
          </p>
        </div>
      </div>

      {/* Notices List */}
      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="p-8 text-center bg-white rounded-3xl border border-slate-200 text-xs text-slate-500">
            कुनै सूचना उपलब्ध छैन।
          </div>
        ) : (
          filtered.map(notice => (
            <div
              key={notice.id}
              className={`p-5 rounded-2xl bg-white border transition-all space-y-2.5 ${
                notice.isImportant 
                  ? 'border-emerald-300 bg-emerald-50/30' 
                  : 'border-slate-200 shadow-2xs'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 rounded-lg bg-emerald-600 text-white">
                    <Bell className="w-3.5 h-3.5" />
                  </div>
                  {notice.isImportant && (
                    <span className="text-[10px] font-bold uppercase bg-amber-100 text-amber-900 border border-amber-200 px-2 py-0.5 rounded">
                      महत्वपूर्ण
                    </span>
                  )}
                </div>
                <span className="text-xs text-slate-400 flex items-center gap-1 font-medium">
                  <Calendar className="w-3.5 h-3.5" />
                  <span>{notice.date}</span>
                </span>
              </div>

              <h3 className="font-bold text-sm sm:text-base text-slate-900">
                {language === 'ne' ? notice.titleNepali : notice.titleEnglish}
              </h3>

              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed whitespace-pre-wrap">
                {language === 'ne' ? notice.contentNepali : notice.contentEnglish}
              </p>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
