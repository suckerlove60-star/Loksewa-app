import React, { useState } from 'react';
import { 
  ArrowLeft, BookOpen, FileText, Download, ExternalLink, 
  Copy, Check, Play, AlertCircle, ChevronRight, Clock,
  Image as ImageIcon, ZoomIn, X, Maximize2
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { Subject, Topic, MCQQuestion, StudyMaterial } from '../../types';
import { RichTextRenderer } from '../common/RichTextRenderer';

interface ReadingMaterialViewProps {
  subject: Subject;
  topic: Topic;
  allSubjectTopics: Topic[];
  questions: MCQQuestion[];
  materials?: StudyMaterial[];
  onBackToTopics: () => void;
  onBackToSubjects: () => void;
  onNavigateToTopic: (topicId: string) => void;
  onPracticeTopic: (subjectId: string, topicId: string) => void;
}

export const ReadingMaterialView: React.FC<ReadingMaterialViewProps> = ({
  subject,
  topic,
  allSubjectTopics,
  questions,
  materials = [],
  onBackToTopics,
  onBackToSubjects,
  onNavigateToTopic,
  onPracticeTopic
}) => {
  const { language } = useLanguage();
  const [copiedNote, setCopiedNote] = useState(false);
  const [fontSizeOffset, setFontSizeOffset] = useState<number>(0); // -1: small, 0: regular, 1: large, 2: extra large
  const [showImageLightbox, setShowImageLightbox] = useState(false);

  // Related questions for this topic
  const topicQuestions = questions.filter(q => q.topicId === topic.id && q.active);

  // Additional materials matching this topic
  const topicMaterials = materials.filter(m => m.topicId === topic.id && m.active);

  // Pagination between topics in same subject
  const sortedTopics = [...allSubjectTopics].sort((a, b) => a.order - b.order);
  const currentTopicIndex = sortedTopics.findIndex(t => t.id === topic.id);
  const nextTopic = currentTopicIndex >= 0 && currentTopicIndex < sortedTopics.length - 1 
    ? sortedTopics[currentTopicIndex + 1] 
    : null;
  const prevTopic = currentTopicIndex > 0 
    ? sortedTopics[currentTopicIndex - 1] 
    : null;

  const formatFileSize = (bytes?: number) => {
    if (!bytes || bytes <= 0) return '';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  const handleCopyNotes = () => {
    if (!topic.textContent) return;
    navigator.clipboard.writeText(topic.textContent);
    setCopiedNote(true);
    setTimeout(() => setCopiedNote(false), 2000);
  };

  const handleDownloadPdf = (fileUrl: string, fileName?: string) => {
    const link = document.createElement('a');
    link.href = fileUrl;
    link.download = fileName || 'Agriculture_Study_Material.pdf';
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Estimate reading time based on word count
  const wordCount = (topic.textContent || '').trim().split(/\s+/).filter(Boolean).length;
  const estimatedReadingMinutes = Math.max(1, Math.ceil(wordCount / 180));

  const hasNotes = Boolean(topic.textContent && topic.textContent.trim().length > 0);
  const hasPdf = Boolean(topic.fileUrl && topic.fileUrl.length > 0);
  const hasImage = Boolean(topic.imageUrl && topic.imageUrl.trim().length > 0);
  const hasMaterials = hasNotes || hasPdf || hasImage || topicMaterials.length > 0;

  return (
    <div className="space-y-4 animate-in fade-in duration-200">
      
      {/* Level 3 Breadcrumb & Top Bar */}
      <div className="flex items-center justify-between gap-2">
        <button
          onClick={onBackToTopics}
          className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>शीर्षकहरूको सूची (Back to Topics)</span>
        </button>

        {/* Reader Controls (Font size & copy) */}
        <div className="flex items-center gap-2">
          {hasNotes && (
            <div className="flex items-center gap-1 bg-white border border-slate-200 rounded-xl p-1 shadow-2xs">
              <button
                onClick={() => setFontSizeOffset(prev => Math.max(-1, prev - 1))}
                className="px-2 py-0.5 hover:bg-slate-100 rounded text-xs font-bold text-slate-600 transition-colors"
                title="अक्षर सानो बनाउनुहोस् (Decrease font size)"
              >
                A-
              </button>
              <button
                onClick={() => setFontSizeOffset(0)}
                className="px-2 py-0.5 hover:bg-slate-100 rounded text-xs font-bold text-slate-600 transition-colors"
                title="सामान्य अक्षर (Reset font size)"
              >
                A
              </button>
              <button
                onClick={() => setFontSizeOffset(prev => Math.min(2, prev + 1))}
                className="px-2 py-0.5 hover:bg-slate-100 rounded text-xs font-bold text-slate-600 transition-colors"
                title="अक्षर ठूलो बनाउनुहोस् (Increase font size)"
              >
                A+
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Breadcrumb Hierarchy */}
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 font-semibold px-1">
        <button
          onClick={onBackToSubjects}
          className="hover:text-emerald-700 cursor-pointer transition-colors"
        >
          विषयहरू (Subjects)
        </button>
        <span>›</span>
        <button
          onClick={onBackToTopics}
          className="hover:text-emerald-700 cursor-pointer transition-colors truncate max-w-[150px] sm:max-w-none"
        >
          {language === 'ne' ? subject.nameNepali : subject.nameEnglish}
        </button>
        <span>›</span>
        <span className="text-emerald-800 font-bold truncate max-w-[180px] sm:max-w-none">
          {language === 'ne' ? topic.nameNepali : topic.nameEnglish}
        </span>
        <span className="px-1.5 py-0.2 rounded bg-emerald-100 text-emerald-800 text-[9px] font-extrabold uppercase ml-1">
          Level 3: Reading Material
        </span>
      </nav>

      {/* Topic Title Card */}
      <div className="p-5 sm:p-6 bg-white rounded-3xl border border-slate-200 shadow-2xs space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-900 text-xs font-black">
              {subject.code || 'लोकसेवा कृषि'}
            </span>
            <span className="text-xs text-slate-400">
              अध्ययन सामग्री (Reading Material)
            </span>
          </div>

          {hasNotes && (
            <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium">
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              <span>~{estimatedReadingMinutes} मिनेट पढाइ</span>
            </div>
          )}
        </div>

        <h1 className="text-xl sm:text-2xl font-black text-slate-900 leading-tight">
          {language === 'ne' ? topic.nameNepali : topic.nameEnglish}
        </h1>

        {topic.nameEnglish && topic.nameEnglish !== topic.nameNepali && (
          <p className="text-xs sm:text-sm text-slate-500 font-medium">
            {topic.nameEnglish}
          </p>
        )}
      </div>

      {/* PDF Document Section (if attached) */}
      {hasPdf && (
        <div className="p-5 bg-gradient-to-r from-emerald-50/80 via-white to-rose-50/60 rounded-3xl border border-emerald-200/80 shadow-2xs space-y-3.5">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 rounded-2xl bg-rose-600 text-white flex items-center justify-center font-black shadow-2xs shrink-0">
                <FileText className="w-6 h-6" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-extrabold uppercase px-1.5 py-0.5 bg-rose-600 text-white rounded">
                    PDF FILE
                  </span>
                  <span className="text-xs font-bold text-slate-900 truncate block">
                    {topic.fileName || 'अध्ययन सामग्री PDF'}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-2">
                  {topic.fileSizeBytes && (
                    <span>साइज: {formatFileSize(topic.fileSizeBytes)}</span>
                  )}
                  <span>•</span>
                  <span className="text-emerald-700 font-semibold">आधिकारिक दस्तावेज</span>
                </p>
              </div>
            </div>

            {/* PDF Action Buttons */}
            <div className="flex items-center gap-2 shrink-0">
              <a
                href={topic.fileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-2xs transition-all cursor-pointer"
              >
                <ExternalLink className="w-4 h-4" />
                <span>PDF हेर्नुहोस्</span>
              </a>

              <button
                type="button"
                onClick={() => handleDownloadPdf(topic.fileUrl!, topic.fileName)}
                className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-800 border border-slate-200 text-xs font-bold flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
              >
                <Download className="w-4 h-4 text-slate-600" />
                <span>डाउनलोड</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Photo / Diagram Showcase Section (if attached to topic) */}
      {hasImage && (
        <div className="bg-white p-5 sm:p-6 rounded-3xl border border-slate-200 shadow-2xs space-y-3.5">
          <div className="flex items-center justify-between pb-2.5 border-b border-slate-100 flex-wrap gap-2">
            <div className="flex items-center gap-2">
              <ImageIcon className="w-4 h-4 text-emerald-700" />
              <h3 className="font-extrabold text-sm sm:text-base text-slate-900">
                फोटो तथा रेखाचित्र अध्ययन सामग्री (Diagram & Visual Reference)
              </h3>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setShowImageLightbox(true)}
                className="px-2.5 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
                title="ठूलो बनाएर हेर्नुहोस् (Zoom / Fullscreen)"
              >
                <Maximize2 className="w-3.5 h-3.5" />
                <span>पूर्ण स्क्रिनमा हेर्नुहोस्</span>
              </button>
              <a
                href={topic.imageUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 transition-colors"
                title="नयाँ ट्याबमा खोल्नुहोस्"
              >
                <ExternalLink className="w-4 h-4" />
              </a>
            </div>
          </div>

          {/* Visual Container */}
          <div 
            onClick={() => setShowImageLightbox(true)}
            className="group relative rounded-2xl overflow-hidden bg-slate-950 flex items-center justify-center cursor-pointer border border-slate-200 shadow-inner max-h-[460px]"
          >
            <img
              src={topic.imageUrl}
              alt={topic.imageCaption || topic.nameNepali}
              className="max-w-full max-h-[460px] object-contain transition-transform duration-300 group-hover:scale-[1.01]"
              referrerPolicy="no-referrer"
            />
            {/* Hover overlay hint */}
            <div className="absolute inset-0 bg-slate-900/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
              <span className="px-3.5 py-1.5 rounded-full bg-slate-900/80 backdrop-blur-xs text-xs font-bold flex items-center gap-1.5 shadow-lg">
                <ZoomIn className="w-4 h-4" />
                <span>क्लिक गरी ठूलो बनाएर हेर्नुहोस्</span>
              </span>
            </div>
          </div>

          {/* Caption text */}
          {topic.imageCaption && (
            <div className="p-3 bg-emerald-50/70 border border-emerald-100 rounded-2xl text-xs text-emerald-950 font-medium leading-relaxed flex items-start gap-2">
              <ImageIcon className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold text-emerald-900">विवरण: </span>
                <span>{topic.imageCaption}</span>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Written Notes / Markdown Section (if present) */}
      {hasNotes && (
        <div className="bg-white p-5 sm:p-7 rounded-3xl border border-slate-200 shadow-2xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 flex-wrap gap-2">
            <div className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-emerald-700" />
              <h3 className="font-extrabold text-sm sm:text-base text-slate-900">
                लिखित अध्ययन सामग्री तथा टिपोटहरू (Study Notes)
              </h3>
            </div>

            <button
              onClick={handleCopyNotes}
              className="px-2.5 py-1.5 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-600 text-xs font-semibold flex items-center gap-1 border border-slate-200 transition-colors cursor-pointer"
              title="नोट्स प्रतिलिपि गर्नुहोस्"
            >
              {copiedNote ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span className="text-emerald-700 font-bold">कपी भयो</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>कपी गर्नुहोस्</span>
                </>
              )}
            </button>
          </div>

          {/* Dynamic font size container */}
          <div
            className={
              fontSizeOffset === -1
                ? 'text-xs'
                : fontSizeOffset === 1
                ? 'text-base'
                : fontSizeOffset === 2
                ? 'text-lg'
                : 'text-sm'
            }
          >
            <RichTextRenderer content={topic.textContent!} />
          </div>
        </div>
      )}

      {/* Additional Study Materials attached to this topic (if any exist) */}
      {topicMaterials.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-600 px-1">
            अतिरिक्त सामग्रीहरू (Additional Reference Materials)
          </h3>
          <div className="space-y-2">
            {topicMaterials.map(mat => (
              <div
                key={mat.id}
                className="p-4 bg-white rounded-2xl border border-slate-200 flex items-center justify-between shadow-2xs"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-rose-50 text-rose-700 flex items-center justify-center font-bold text-xs shrink-0">
                    PDF
                  </div>
                  <div className="min-w-0">
                    <h4 className="font-bold text-xs sm:text-sm text-slate-900 truncate">
                      {language === 'ne' ? mat.titleNepali : mat.titleEnglish}
                    </h4>
                    <p className="text-[11px] text-slate-500 truncate">
                      {language === 'ne' ? mat.descriptionNepali : mat.descriptionEnglish}
                    </p>
                  </div>
                </div>

                {mat.fileUrl && (
                  <a
                    href={mat.fileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1 shrink-0 ml-2"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>खोल्नुहोस्</span>
                  </a>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Clean Empty State when NO reading material exists */}
      {!hasMaterials && (
        <div className="p-10 text-center bg-white rounded-3xl border border-slate-200 space-y-3 shadow-2xs">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto">
            <AlertCircle className="w-6 h-6" />
          </div>
          <h3 className="font-bold text-sm sm:text-base text-slate-800">
            यस शीर्षकमा अध्ययन सामग्री थपिन बाँकी छ (No reading material available yet)
          </h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
            प्रशासकले Admin Panel (शीर्षक व्यवस्थापन / Topics Management) बाट यस शीर्षक अन्तर्गत लिखित सामग्री (Notes) वा आधिकारिक PDF दस्तावेज थप्न सक्नुहुन्छ।
          </p>
        </div>
      )}

      {/* Quick Practice & Sequential Topic Navigation */}
      <div className="p-5 bg-white rounded-3xl border border-slate-200 shadow-2xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h4 className="font-bold text-sm text-slate-900">
              यस शीर्षकका वस्तुगत प्रश्नहरू अभ्यास गर्नुहोस्
            </h4>
            <p className="text-xs text-slate-500 mt-0.5">
              {topicQuestions.length > 0 
                ? `यस शीर्षकमा ${topicQuestions.length} वस्तुगत प्रश्नहरू उपलब्ध छन्।`
                : 'यस शीर्षकमा हाल कुनै प्रश्न थपिएको छैन।'}
            </p>
          </div>

          <button
            onClick={() => onPracticeTopic(subject.id, topic.id)}
            disabled={topicQuestions.length === 0}
            className={`px-5 py-2.5 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all shrink-0 ${
              topicQuestions.length > 0
                ? 'bg-emerald-700 hover:bg-emerald-800 text-white cursor-pointer shadow-xs'
                : 'bg-slate-200 text-slate-400 cursor-not-allowed'
            }`}
          >
            <Play className="w-4 h-4 fill-current" />
            <span>प्रश्नहरू अभ्यास गर्नुहोस्</span>
          </button>
        </div>

        {/* Sequential Topic Navigation (Previous / Next) */}
        <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
          {prevTopic ? (
            <button
              onClick={() => onNavigateToTopic(prevTopic.id)}
              className="px-3 py-1.5 rounded-xl text-slate-600 hover:bg-slate-100 font-semibold flex items-center gap-1 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span className="truncate max-w-[120px] sm:max-w-[200px]">
                अघिल्लो: {language === 'ne' ? prevTopic.nameNepali : prevTopic.nameEnglish}
              </span>
            </button>
          ) : <div />}

          {nextTopic ? (
            <button
              onClick={() => onNavigateToTopic(nextTopic.id)}
              className="px-3 py-1.5 rounded-xl text-emerald-800 hover:bg-emerald-50 font-bold flex items-center gap-1 transition-colors cursor-pointer"
            >
              <span className="truncate max-w-[120px] sm:max-w-[200px]">
                पछिल्लो: {language === 'ne' ? nextTopic.nameNepali : nextTopic.nameEnglish}
              </span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          ) : <div />}
        </div>
      </div>

      {/* Fullscreen / Lightbox Modal for Topic Image */}
      {showImageLightbox && topic.imageUrl && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/85 backdrop-blur-xs animate-in fade-in duration-150"
          onClick={() => setShowImageLightbox(false)}
        >
          <div 
            className="relative max-w-4xl w-full max-h-[90vh] bg-slate-900 rounded-3xl p-3 sm:p-5 shadow-2xl flex flex-col items-center"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-full flex items-center justify-between pb-2 mb-2 border-b border-slate-800 text-white">
              <div className="flex items-center gap-2">
                <ImageIcon className="w-4 h-4 text-emerald-400" />
                <span className="text-xs sm:text-sm font-bold truncate">
                  {topic.imageCaption || (language === 'ne' ? topic.nameNepali : topic.nameEnglish)}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={topic.imageUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors"
                  title="नयाँ ट्याबमा खोल्नुहोस्"
                >
                  <ExternalLink className="w-4 h-4" />
                </a>
                <button
                  onClick={() => setShowImageLightbox(false)}
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-600 text-white transition-colors cursor-pointer"
                  title="बन्द गर्नुहोस्"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="overflow-auto max-h-[75vh] w-full flex items-center justify-center rounded-2xl bg-black/40">
              <img
                src={topic.imageUrl}
                alt={topic.imageCaption || topic.nameNepali}
                className="max-w-full max-h-[75vh] object-contain"
                referrerPolicy="no-referrer"
              />
            </div>

            {topic.imageCaption && (
              <p className="text-xs text-slate-300 font-medium text-center mt-3 px-3">
                {topic.imageCaption}
              </p>
            )}
          </div>
        </div>
      )}

    </div>
  );
};
