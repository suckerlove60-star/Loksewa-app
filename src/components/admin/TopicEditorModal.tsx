import React, { useState, useRef } from 'react';
import { 
  X, BookOpen, FileText, Upload, Trash2, Eye, Edit3, 
  Bold, Italic, Heading1, Heading2, List, ListOrdered, 
  AlertCircle, Sparkles, CheckCircle2, ChevronRight 
} from 'lucide-react';
import { Topic, Subject } from '../../types';
import { PdfUploadZone } from './PdfUploadZone';
import { ImageUploadZone } from '../common/ImageUploadZone';
import { RichTextRenderer } from '../common/RichTextRenderer';
import { deleteFileFromFirebaseStorage } from '../../services/storageService';

interface TopicEditorModalProps {
  topic: Partial<Topic> | null;
  subjects: Subject[];
  defaultSubjectId?: string;
  onSave: (topic: Topic) => Promise<void>;
  onDelete?: (id: string, subjectId?: string) => Promise<void>;
  onClose: () => void;
}

export const TopicEditorModal: React.FC<TopicEditorModalProps> = ({
  topic,
  subjects,
  defaultSubjectId,
  onSave,
  onDelete,
  onClose
}) => {
  const [subjectId, setSubjectId] = useState<string>(
    topic?.subjectId || defaultSubjectId || subjects[0]?.id || ''
  );
  const [nameNepali, setNameNepali] = useState<string>(topic?.nameNepali || '');
  const [nameEnglish, setNameEnglish] = useState<string>(topic?.nameEnglish || '');
  const [order, setOrder] = useState<number>(topic?.order || 1);
  const [active, setActive] = useState<boolean>(topic?.active !== false);

  // Material 1: Rich Text Content
  const [textContent, setTextContent] = useState<string>(topic?.textContent || '');
  const [textMode, setTextMode] = useState<'write' | 'preview'>('write');

  // Material 2: PDF Upload
  const [fileUrl, setFileUrl] = useState<string>(topic?.fileUrl || '');
  const [fileName, setFileName] = useState<string>(topic?.fileName || '');
  const [fileSizeBytes, setFileSizeBytes] = useState<number | undefined>(topic?.fileSizeBytes);

  // Material 3: Photo / Diagram Upload
  const [imageUrl, setImageUrl] = useState<string>(topic?.imageUrl || '');
  const [imageCaption, setImageCaption] = useState<string>(topic?.imageCaption || '');

  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Formatting helpers for Rich Text Editor
  const insertFormatting = (prefix: string, suffix: string = '', sampleText: string = '') => {
    if (!textareaRef.current) return;
    const textarea = textareaRef.current;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selected = textContent.substring(start, end) || sampleText;

    const newContent =
      textContent.substring(0, start) +
      prefix +
      selected +
      suffix +
      textContent.substring(end);

    setTextContent(newContent);

    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(
        start + prefix.length,
        start + prefix.length + selected.length
      );
    }, 50);
  };

  const handlePdfUploaded = (url: string, name: string, size?: number) => {
    setFileUrl(url);
    setFileName(name);
    setFileSizeBytes(size);
  };

  const handlePdfRemoved = async () => {
    if (fileUrl && fileUrl.includes('firebasestorage.googleapis.com')) {
      await deleteFileFromFirebaseStorage(fileUrl).catch(() => {});
    }
    setFileUrl('');
    setFileName('');
    setFileSizeBytes(undefined);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!nameNepali.trim()) {
      setErrorMessage('कृपया शीर्षकको नाम (नेपाली) अनिवार्य प्रविष्ट गर्नुहोस्।');
      return;
    }
    if (!subjectId) {
      setErrorMessage('कृपया सम्बन्धित विषय छान्नुहोस्।');
      return;
    }

    try {
      setIsSaving(true);
      const updatedTopic: Topic = {
        id: topic?.id || `top_${Date.now()}`,
        subjectId,
        nameNepali: nameNepali.trim(),
        nameEnglish: nameEnglish.trim() || nameNepali.trim(),
        order: Number(order) || 1,
        active,
        textContent: textContent.trim() || '',
        fileUrl: fileUrl || '',
        fileName: fileName || '',
        fileSizeBytes: fileSizeBytes,
        imageUrl: imageUrl || '',
        imageCaption: imageCaption || '',
        createdAt: topic?.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      await onSave(updatedTopic);
      onClose();
    } catch (err: any) {
      console.error('Error saving topic:', err);
      setErrorMessage('सुरक्षित गर्न सकिएन। कृपया पुन: प्रयास गर्नुहोस्।');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!topic?.id || !onDelete) return;
    if (confirm('के तपाईं यो शीर्षक र यसभित्रका सामग्री मेटाउन निश्चित हुनुहुन्छ?')) {
      try {
        setIsSaving(true);
        if (fileUrl) {
          await deleteFileFromFirebaseStorage(fileUrl).catch(() => {});
        }
        if (imageUrl) {
          await deleteFileFromFirebaseStorage(imageUrl).catch(() => {});
        }
        await onDelete(topic.id, topic.subjectId);
        onClose();
      } catch (err) {
        console.error('Error deleting topic:', err);
      } finally {
        setIsSaving(false);
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white w-full max-w-2xl rounded-3xl p-5 sm:p-7 shadow-2xl border border-slate-100 animate-in zoom-in-95 duration-150 my-auto max-h-[92vh] flex flex-col">
        
        {/* Header */}
        <div className="flex items-center justify-between pb-3.5 border-b border-slate-100 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-800 flex items-center justify-center font-bold">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-base sm:text-lg text-slate-900">
                {topic?.id ? 'शीर्षक तथा अध्ययन सामग्री सम्पादन' : 'नयाँ शीर्षक तथा अध्ययन सामग्री थप्नुहोस्'}
              </h3>
              <p className="text-xs text-slate-500">
                विषय (Subject) → शीर्षक (Topic) → पढ्ने सामग्री (Notes + PDF)
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Form Content */}
        <form onSubmit={handleSubmit} className="overflow-y-auto pr-1 py-4 space-y-5 flex-1 text-slate-800">
          
          {errorMessage && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-2xl text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Section 1: Subject and Topic Title */}
          <div className="bg-slate-50/80 p-4 rounded-2xl border border-slate-200 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black uppercase tracking-wider text-slate-600">
                १. शीर्षकको आधारभूत विवरण (Topic Details)
              </span>
              <div className="flex items-center gap-2">
                <label className="text-xs font-bold text-slate-600">सक्रिय (Active)</label>
                <input
                  type="checkbox"
                  checked={active}
                  onChange={(e) => setActive(e.target.checked)}
                  className="w-4 h-4 text-emerald-600 rounded cursor-pointer"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  सम्बन्धित विषय (Subject) <span className="text-rose-500">*</span>
                </label>
                <select
                  required
                  value={subjectId}
                  onChange={(e) => setSubjectId(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 text-xs bg-white focus:border-emerald-600 font-semibold"
                >
                  {subjects.map(s => (
                    <option key={s.id} value={s.id}>{s.nameNepali}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  प्रदर्शन क्रम (Display Order)
                </label>
                <input
                  type="number"
                  min="1"
                  value={order}
                  onChange={(e) => setOrder(Number(e.target.value))}
                  className="w-full p-2.5 rounded-xl border border-slate-200 text-xs bg-white focus:border-emerald-600"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  शीर्षकको नाम (नेपाली) <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={nameNepali}
                  onChange={(e) => setNameNepali(e.target.value)}
                  placeholder="उदा: प्रमुख खाद्यान्न बालीहरू (धान, मकै, गहुँ)"
                  className="w-full p-2.5 rounded-xl border border-slate-200 text-xs bg-white focus:border-emerald-600"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  शीर्षकको नाम (English)
                </label>
                <input
                  type="text"
                  value={nameEnglish}
                  onChange={(e) => setNameEnglish(e.target.value)}
                  placeholder="e.g. Major Cereal Crops (Paddy, Maize, Wheat)"
                  className="w-full p-2.5 rounded-xl border border-slate-200 text-xs bg-white focus:border-emerald-600"
                />
              </div>
            </div>
          </div>

          {/* Section 2: Option A - Written Study Material (Rich Text Editor) */}
          <div className="p-4 rounded-2xl bg-white border border-slate-200 space-y-2.5 shadow-2xs">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-1.5">
                <Edit3 className="w-4 h-4 text-emerald-700" />
                <label className="text-xs font-bold text-slate-800">
                  विकल्प (क): लिखित अध्ययन सामग्री (Written Notes / Rich Text)
                </label>
              </div>

              <div className="flex items-center gap-1.5 bg-slate-100 p-0.5 rounded-xl text-[11px] font-bold">
                <button
                  type="button"
                  onClick={() => setTextMode('write')}
                  className={`px-2.5 py-1 rounded-lg transition-colors ${
                    textMode === 'write' ? 'bg-white text-emerald-800 shadow-2xs' : 'text-slate-600'
                  }`}
                >
                  सम्पादन (Write)
                </button>
                <button
                  type="button"
                  onClick={() => setTextMode('preview')}
                  className={`px-2.5 py-1 rounded-lg transition-colors ${
                    textMode === 'preview' ? 'bg-white text-emerald-800 shadow-2xs' : 'text-slate-600'
                  }`}
                >
                  विद्यार्थी पूर्वावलोकन (Preview)
                </button>
              </div>
            </div>

            {textMode === 'write' ? (
              <div className="space-y-2">
                {/* Formatting Toolbar */}
                <div className="flex flex-wrap items-center gap-1 p-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700">
                  <button
                    type="button"
                    onClick={() => insertFormatting('**', '**', 'बोल्ड शब्द')}
                    className="p-1.5 hover:bg-white hover:text-emerald-700 rounded-lg flex items-center gap-1 font-bold"
                    title="बोल्ड (Bold)"
                  >
                    <Bold className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => insertFormatting('*', '*', 'इटालिक शब्द')}
                    className="p-1.5 hover:bg-white hover:text-emerald-700 rounded-lg flex items-center gap-1 italic"
                    title="इटालिक (Italic)"
                  >
                    <Italic className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-px h-4 bg-slate-300 mx-0.5" />
                  <button
                    type="button"
                    onClick={() => insertFormatting('\n# ', '\n', 'मुख्य शीर्षक')}
                    className="p-1.5 hover:bg-white hover:text-emerald-700 rounded-lg flex items-center gap-1 font-extrabold"
                    title="ठूलो शीर्षक (Heading 1)"
                  >
                    <Heading1 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => insertFormatting('\n## ', '\n', 'उप-शीर्षक')}
                    className="p-1.5 hover:bg-white hover:text-emerald-700 rounded-lg flex items-center gap-1 font-bold"
                    title="उप-शीर्षक (Heading 2)"
                  >
                    <Heading2 className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-px h-4 bg-slate-300 mx-0.5" />
                  <button
                    type="button"
                    onClick={() => insertFormatting('\n• ', '', 'बुलेट पोइन्ट')}
                    className="p-1.5 hover:bg-white hover:text-emerald-700 rounded-lg flex items-center gap-1"
                    title="बुलेट सूची (Bullet point)"
                  >
                    <List className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => insertFormatting('\n१. ', '', 'नम्बरिङ पोइन्ट')}
                    className="p-1.5 hover:bg-white hover:text-emerald-700 rounded-lg flex items-center gap-1"
                    title="नम्बरिङ सूची (Numbered list)"
                  >
                    <ListOrdered className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => insertFormatting('\n> महत्वपूर्ण नोट: ', '', 'विशेष लोकसेवा सूत्र वा तालिका')}
                    className="p-1.5 hover:bg-white hover:text-amber-700 rounded-lg flex items-center gap-1"
                    title="कलआउट बक्स (Callout box)"
                  >
                    <span>💡 नोट</span>
                  </button>

                  {textContent && (
                    <button
                      type="button"
                      onClick={() => {
                        if (confirm('के तपाईं लिखित सामग्री मेटाउन चाहनुहुन्छ?')) setTextContent('');
                      }}
                      className="ml-auto p-1.5 text-slate-400 hover:text-rose-600 rounded-lg"
                      title="लिखित सामग्री हटाउनुहोस्"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <textarea
                  ref={textareaRef}
                  rows={8}
                  value={textContent}
                  onChange={(e) => setTextContent(e.target.value)}
                  placeholder={`यस शीर्षक अन्तर्गत विद्यार्थीले पढ्ने विस्तृत नोट, बुलेट पोइन्ट, तालिकाहरू वा सिद्धान्त यहाँ लेख्नुहोस्...
उदा:
# १. धान बालीको परिचय
• वानस्पतिक नाम: Oryza sativa (परिवार: Poaceae)
• नेपालमा धान खेतीका लागि उपयुक्त माटोको pH: ५.५ देखि ६.५
> नोट: बीउ दर छरुवाको लागि ४०-५० केजी र रोपुवाका लागि २०-२५ केजी प्रति हेक्टर हुन्छ।`}
                  className="w-full p-3 rounded-2xl border border-slate-200 text-xs sm:text-sm font-sans focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 leading-relaxed bg-white"
                />

                <div className="flex items-center justify-between text-[11px] text-slate-400 px-1">
                  <span>टिपोट: हेडलाइन (#), बुलेट (•), र नोट (&gt;) स्वचालित रूपमा आकर्षक शैलीमा प्रस्तुत हुन्छन्।</span>
                  <span>{textContent.length} अक्षर</span>
                </div>
              </div>
            ) : (
              <div className="min-h-[160px] p-4 bg-slate-50/70 border border-slate-200 rounded-2xl">
                {textContent.trim() ? (
                  <RichTextRenderer content={textContent} />
                ) : (
                  <div className="text-center py-8 text-xs text-slate-400">
                    कुनै लिखित सामग्री लेखिएको छैन। 'सम्पादन' ट्याबमा गएर लेख्न सक्नुहुन्छ।
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Section 3: Option B - PDF File Upload */}
          <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs">
            <PdfUploadZone
              label="विकल्प (ख): PDF अध्ययन सामग्री अपलोड (PDF File Upload)"
              subLabel="PDF मात्र (अधिकतम २५ MB)"
              folder="materials"
              fileUrl={fileUrl}
              fileName={fileName}
              fileSizeBytes={fileSizeBytes}
              onFileUploaded={handlePdfUploaded}
              onFileRemoved={handlePdfRemoved}
            />
          </div>

          {/* Section 4: Option C - Photo / Diagram Upload */}
          <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs">
            <ImageUploadZone
              label="विकल्प (ग): फोटो तथा रेखाचित्र सामग्री (Photo / Diagram Study Material)"
              subLabel="बालीका रोगका लक्षण, कीरा, माटो प्रोफाइल, बिरुवा वा चार्ट (PNG, JPG, WebP - अधिकतम १० MB)"
              folder="topicImages"
              imageUrl={imageUrl}
              imageCaption={imageCaption}
              onImageUploaded={(url, cap) => {
                setImageUrl(url);
                if (cap !== undefined) setImageCaption(cap);
              }}
              onImageRemoved={() => {
                setImageUrl('');
                setImageCaption('');
              }}
              onCaptionChange={(cap) => setImageCaption(cap)}
              allowCaption={true}
            />
          </div>

          {/* Bottom helper summary */}
          <div className="p-3 bg-emerald-50/60 border border-emerald-100 rounded-2xl flex items-start gap-2.5 text-xs text-emerald-950">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              एक शीर्षकमा <strong>लिखित सामग्री</strong>, <strong>PDF</strong>, र <strong>फोटो/रेखाचित्र</strong> समावेश गर्न सकिन्छ। विद्यार्थीले अध्ययन सामग्री पढ्दा विस्तृत तस्बिर ठूलो बनाएर स्पष्टसँग हेर्न सक्नेछन्।
            </p>
          </div>

          {/* Actions */}
          <div className="pt-2 flex flex-col-reverse sm:flex-row items-center justify-between gap-3 shrink-0">
            {topic?.id && onDelete ? (
              <button
                type="button"
                onClick={handleDelete}
                disabled={isSaving}
                className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>शीर्षक मेटाउनुहोस्</span>
              </button>
            ) : <div />}

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <button
                type="button"
                onClick={onClose}
                disabled={isSaving}
                className="flex-1 sm:flex-initial px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-100 text-xs font-bold text-slate-600 transition-colors"
              >
                रद्द गर्नुहोस्
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="flex-1 sm:flex-initial px-6 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-extrabold shadow-sm transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {isSaving ? 'सुरक्षित हुँदैछ...' : 'सुरक्षित गर्नुहोस् (Save)'}
              </button>
            </div>
          </div>

        </form>
      </div>
    </div>
  );
};
