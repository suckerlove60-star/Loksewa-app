import React, { useState } from 'react';
import { 
  Download, Database, FileText, CheckCircle2, 
  Layers, BookOpen, AlertCircle 
} from 'lucide-react';
import { 
  Subject, Topic, MCQQuestion, StudyMaterial, 
  PreviousQuestionPaper, Notice, AdminSettings 
} from '../../types';

interface AdminBackupTabProps {
  subjects: Subject[];
  topics: Topic[];
  questions: MCQQuestion[];
  materials: StudyMaterial[];
  papers: PreviousQuestionPaper[];
  notices: Notice[];
  settings: AdminSettings;
}

export const AdminBackupTab: React.FC<AdminBackupTabProps> = ({
  subjects,
  topics,
  questions,
  materials,
  papers,
  notices,
  settings
}) => {
  const [downloadMsg, setDownloadMsg] = useState<string | null>(null);

  const triggerDownload = (filename: string, content: string, mimeType: string) => {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    setDownloadMsg(`${filename} सफलतापूर्वक डाउनलोड भयो।`);
    setTimeout(() => setDownloadMsg(null), 4000);
  };

  const handleExportFullJSON = () => {
    const backupData = {
      exportedAt: new Date().toISOString(),
      platform: 'Agriculture Loksewa Nepal (कृषि लोकसेवा नेपाल)',
      version: '1.0.0',
      data: {
        subjects,
        topics,
        questions,
        materials,
        papers,
        notices,
        settings
      }
    };
    const jsonStr = JSON.stringify(backupData, null, 2);
    const dateStr = new Date().toISOString().split('T')[0];
    triggerDownload(`agri_loksewa_backup_${dateStr}.json`, jsonStr, 'application/json');
  };

  const handleExportQuestionsCSV = () => {
    // Header
    const headers = [
      'id',
      'questionNepali',
      'questionEnglish',
      'optionA_ne',
      'optionB_ne',
      'optionC_ne',
      'optionD_ne',
      'correctAnswer',
      'explanationNepali',
      'subjectId',
      'topicId',
      'difficulty',
      'active',
      'isDemo'
    ];

    const escapeCsv = (str: any) => {
      const s = String(str ?? '').replace(/"/g, '""');
      return `"${s}"`;
    };

    const rows = questions.map(q => [
      escapeCsv(q.id),
      escapeCsv(q.questionNepali),
      escapeCsv(q.questionEnglish),
      escapeCsv(q.optionA?.ne || ''),
      escapeCsv(q.optionB?.ne || ''),
      escapeCsv(q.optionC?.ne || ''),
      escapeCsv(q.optionD?.ne || ''),
      escapeCsv(q.correctAnswer),
      escapeCsv(q.explanationNepali || ''),
      escapeCsv(q.subjectId),
      escapeCsv(q.topicId || ''),
      escapeCsv(q.difficulty),
      escapeCsv(q.active),
      escapeCsv(q.isDemo ? 'true' : 'false')
    ].join(','));

    const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\n');
    const dateStr = new Date().toISOString().split('T')[0];
    triggerDownload(`questions_export_${dateStr}.csv`, csvContent, 'text/csv;charset=utf-8;');
  };

  const handleExportSubjectsCSV = () => {
    const headers = ['id', 'nameNepali', 'nameEnglish', 'order', 'active'];
    const rows = subjects.map(s => [
      `"${s.id}"`,
      `"${(s.nameNepali || '').replace(/"/g, '""')}"`,
      `"${(s.nameEnglish || '').replace(/"/g, '""')}"`,
      s.order,
      s.active
    ].join(','));

    const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\n');
    triggerDownload('subjects_export.csv', csvContent, 'text/csv;charset=utf-8;');
  };

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <Database className="w-5 h-5 text-emerald-700" />
          <span>डेटा ब्याकअप तथा निर्यात (Data Export & Backup)</span>
        </h2>
        <p className="text-xs text-slate-500">
          सम्पूर्ण प्रणालीको डेटा सुरक्षित राख्न १-क्लिकमा JSON वा CSV ढाँचामा डाउनलोड गर्नुहोस्।
        </p>
      </div>

      {downloadMsg && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-xl text-xs flex items-center gap-2 animate-in fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>{downloadMsg}</span>
        </div>
      )}

      {/* Summary of items */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <div className="p-3 bg-white rounded-2xl border border-slate-200">
          <span className="text-[11px] text-slate-500">वस्तुगत प्रश्नहरू</span>
          <div className="text-lg font-black text-emerald-800">{questions.length}</div>
        </div>
        <div className="p-3 bg-white rounded-2xl border border-slate-200">
          <span className="text-[11px] text-slate-500">विषयहरू</span>
          <div className="text-lg font-black text-slate-800">{subjects.length}</div>
        </div>
        <div className="p-3 bg-white rounded-2xl border border-slate-200">
          <span className="text-[11px] text-slate-500">अध्याय / शीर्षकहरू</span>
          <div className="text-lg font-black text-slate-800">{topics.length}</div>
        </div>
        <div className="p-3 bg-white rounded-2xl border border-slate-200">
          <span className="text-[11px] text-slate-500">अध्ययन सामग्रीहरू</span>
          <div className="text-lg font-black text-slate-800">{materials.length}</div>
        </div>
      </div>

      {/* Export Action Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {/* Full JSON Backup */}
        <div className="p-5 bg-white rounded-3xl border border-slate-200 shadow-2xs space-y-3 flex flex-col justify-between">
          <div className="space-y-1">
            <div className="w-10 h-10 rounded-2xl bg-emerald-100 text-emerald-800 flex items-center justify-center">
              <Database className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-sm text-slate-900 pt-1">
              सम्पूर्ण डेटाबेस ब्याकअप (Full JSON)
            </h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              विषय, शीर्षक, सम्पूर्ण MCQ प्रश्नहरू, अध्ययन सामग्री, विगतका प्रश्नपत्र, सूचना तथा सेटिङहरू एउटै फाइलमा सुरक्षित गर्नुहोस्।
            </p>
          </div>

          <button
            onClick={handleExportFullJSON}
            className="w-full py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold text-xs rounded-xl shadow-xs flex items-center justify-center gap-2 transition-colors"
          >
            <Download className="w-4 h-4" />
            <span>JSON ब्याकअप डाउनलोड गर्नुहोस्</span>
          </button>
        </div>

        {/* Questions CSV Export */}
        <div className="p-5 bg-white rounded-3xl border border-slate-200 shadow-2xs space-y-3 flex flex-col justify-between">
          <div className="space-y-1">
            <div className="w-10 h-10 rounded-2xl bg-blue-100 text-blue-800 flex items-center justify-center">
              <FileText className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-sm text-slate-900 pt-1">
              MCQ प्रश्नहरू निर्यात (Questions CSV)
            </h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              सबै {questions.length} वटा वस्तुगत प्रश्नहरू Excel वा Google Sheets मा खोल्न मिल्ने UTF-8 CSV ढाँचामा डाउनलोड गर्नुहोस्।
            </p>
          </div>

          <button
            onClick={handleExportQuestionsCSV}
            className="w-full py-2.5 bg-blue-700 hover:bg-blue-800 text-white font-extrabold text-xs rounded-xl shadow-xs flex items-center justify-center gap-2 transition-colors"
          >
            <Download className="w-4 h-4" />
            <span>Questions CSV डाउनलोड गर्नुहोस्</span>
          </button>
        </div>

        {/* Subjects & Topics Export */}
        <div className="p-5 bg-white rounded-3xl border border-slate-200 shadow-2xs space-y-3 sm:col-span-2">
          <div className="space-y-1">
            <h3 className="font-bold text-sm text-slate-900">
              पाठ्यक्रम तालिका निर्यात (Subjects & Topics)
            </h3>
            <p className="text-xs text-slate-500">
              विषय तथा शीर्षकहरूको संरचना CSV फाइलमा डाउनलोड गर्नुहोस्।
            </p>
          </div>

          <div className="pt-2 flex flex-wrap gap-2">
            <button
              onClick={handleExportSubjectsCSV}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs rounded-xl flex items-center gap-2 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Subjects CSV</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
