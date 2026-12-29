import React, { useState, useRef } from 'react';
import { 
  Camera, Upload, Image as ImageIcon, Check, AlertCircle, AlertTriangle, 
  Trash2, Eye, X, ZoomIn, ZoomOut, RotateCcw, ArrowRight, BookOpen, Layers,
  Sparkles, RefreshCw, CheckCircle2, HelpCircle, Filter, Plus, ChevronLeft,
  ChevronRight, FileImage, ExternalLink
} from 'lucide-react';
import { Subject, Topic, MCQQuestion, PracticeSet, CorrectOption } from '../../types';
import { saveQuestionsBatch } from '../../services/storageService';
import { useLanguage } from '../../context/LanguageContext';

export interface PhotoQuestionImporterProps {
  subjects: Subject[];
  topics: Topic[];
  practiceSets: PracticeSet[];
  existingQuestions: MCQQuestion[];
  onRefreshData: () => void;
  onDone?: () => void;
}

export interface UploadedImageItem {
  id: string;
  file: File;
  previewUrl: string;
  name: string;
  size: number;
  status: 'pending' | 'extracting' | 'completed' | 'failed';
  extractedCount: number;
  errorMessage?: string;
}

export interface ExtractedQuestionDraft {
  id: string;
  detectedNumber?: string;
  sourceImageId: string;
  sourceImageName: string;
  sourceImageUrl?: string;
  questionNepali: string;
  questionEnglish: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  correctAnswer: CorrectOption; // Pre-selected from AI, fully overridable by user
  aiSuggestedAnswer: CorrectOption; // Original AI-recommended answer
  isOverridden: boolean; // True if user manually changed from AI recommendation
  subjectId: string;
  topicId: string;
  explanationNepali: string;
  difficulty: 'easy' | 'medium' | 'hard';
}

export const PhotoQuestionImporter: React.FC<PhotoQuestionImporterProps> = ({
  subjects,
  topics,
  practiceSets,
  existingQuestions,
  onRefreshData,
  onDone
}) => {
  const { language } = useLanguage();

  // Helper to normalize option text into A, B, C, or D
  const normalizeOption = (rawOpt: any): CorrectOption => {
    if (!rawOpt) return 'A';
    const str = String(rawOpt).trim().toUpperCase();
    if (str === 'A' || str === 'B' || str === 'C' || str === 'D') return str as CorrectOption;
    if (str.includes('K') || str.includes('क') || str.includes('1')) return 'A';
    if (str.includes('KH') || str.includes('ख') || str.includes('2')) return 'B';
    if (str.includes('G') || str.includes('ग') || str.includes('3')) return 'C';
    if (str.includes('GH') || str.includes('घ') || str.includes('4')) return 'D';
    return 'A';
  };

  // Batch images state
  const [uploadedImages, setUploadedImages] = useState<UploadedImageItem[]>([]);
  const [isExtractingBatch, setIsExtractingBatch] = useState<boolean>(false);
  const [extractionProgress, setExtractionProgress] = useState<{ current: number; total: number; currentFileName: string }>({
    current: 0,
    total: 0,
    currentFileName: ''
  });
  const [extractionError, setExtractionError] = useState<string | null>(null);

  // Extracted items review state
  const [drafts, setDrafts] = useState<ExtractedQuestionDraft[]>([]);
  const [targetSetId, setTargetSetId] = useState<string>(() => practiceSets[0]?.id || '');
  const [defaultSubjectId] = useState<string>(() => subjects[0]?.id || 'sub-agronomy');
  
  // Filter for reviewed questions: All, Overridden by user, or AI-suggested
  const [reviewFilter, setReviewFilter] = useState<'all' | 'overridden' | 'ai_suggested'>('all');
  const [filterSourceImageId, setFilterSourceImageId] = useState<string>('all');

  // Lightbox view state
  const [activeLightboxImage, setActiveLightboxImage] = useState<{ url: string; title: string; id: string } | null>(null);
  const [photoZoom, setPhotoZoom] = useState<number>(1);

  // Saving state
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [saveSuccessMsg, setSaveSuccessMsg] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  // Format file size
  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  // Handle multiple files selection
  const handleFilesSelect = (files: FileList | File[]) => {
    const fileArray = Array.from(files);
    const validImageFiles = fileArray.filter(f => f.type.startsWith('image/'));

    if (validImageFiles.length === 0) {
      setExtractionError(language === 'ne' ? 'कृपया तस्विर (JPG, PNG, WEBP) फाइल मात्र छान्नुहोस्।' : 'Please select valid image files.');
      return;
    }

    setExtractionError(null);
    setSaveSuccessMsg(null);
    setValidationError(null);

    // Read each file as Data URL
    validImageFiles.forEach((file) => {
      const reader = new FileReader();
      const imageId = `img_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
      
      reader.onload = () => {
        const newItem: UploadedImageItem = {
          id: imageId,
          file,
          previewUrl: reader.result as string,
          name: file.name,
          size: file.size,
          status: 'pending',
          extractedCount: 0
        };

        setUploadedImages(prev => [...prev, newItem]);
      };

      reader.readAsDataURL(file);
    });
  };

  // Remove an uploaded image from batch
  const handleRemoveImage = (imageId: string) => {
    setUploadedImages(prev => prev.filter(img => img.id !== imageId));
    // Also remove any drafts from this image if not yet saved
    setDrafts(prev => prev.filter(d => d.sourceImageId !== imageId));
  };

  // Clear all images and drafts
  const handleClearAll = () => {
    if (drafts.length > 0) {
      const confirmClear = window.confirm(
        language === 'ne' 
          ? 'के तपाईं सबै फोटो तथा निकालिएका प्रश्नहरू हटाउन चाहनुहुन्छ?' 
          : 'Are you sure you want to clear all uploaded images and extracted questions?'
      );
      if (!confirmClear) return;
    }
    setUploadedImages([]);
    setDrafts([]);
    setExtractionError(null);
    setValidationError(null);
    setSaveSuccessMsg(null);
  };

  // Extract from a single image via server OCR endpoint
  const extractFromSingleImage = async (item: UploadedImageItem): Promise<ExtractedQuestionDraft[]> => {
    const response = await fetch('/api/ocr-extract-questions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        imageBase64: item.previewUrl,
        mimeType: item.file.type || 'image/jpeg'
      })
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.error || 'Failed to extract text from photo');
    }

    if (!data.questions || data.questions.length === 0) {
      return [];
    }

    // Map extracted questions to structured drafts with AI-suggested answers PRE-SELECTED
    const parsedDrafts: ExtractedQuestionDraft[] = data.questions.map((q: any, idx: number) => {
      const aiAns = normalizeOption(q.suggestedAnswer || q.correctAnswer || 'A');
      return {
        id: `draft_${item.id}_${Date.now()}_${idx}`,
        detectedNumber: q.detectedNumber || `${idx + 1}`,
        sourceImageId: item.id,
        sourceImageName: item.name,
        sourceImageUrl: item.previewUrl,
        questionNepali: (q.questionNepali || '').trim(),
        questionEnglish: (q.questionEnglish || '').trim(),
        optionA: (q.optionA || '').trim(),
        optionB: (q.optionB || '').trim(),
        optionC: (q.optionC || '').trim(),
        optionD: (q.optionD || '').trim(),
        correctAnswer: aiAns, // Pre-selected from AI!
        aiSuggestedAnswer: aiAns, // Recorded original AI choice
        isOverridden: false,
        subjectId: defaultSubjectId || subjects[0]?.id || 'sub-agronomy',
        topicId: '',
        explanationNepali: (q.explanationNepali || '').trim(),
        difficulty: 'medium'
      };
    });

    return parsedDrafts;
  };

  // Trigger batch extraction for all pending or failed images
  const handleExtractAllBatch = async () => {
    const imagesToProcess = uploadedImages.filter(img => img.status === 'pending' || img.status === 'failed');
    if (imagesToProcess.length === 0) {
      setExtractionError(language === 'ne' ? 'प्रशोधन गर्न कुनै नयाँ फोटो छैन।' : 'No pending images to extract.');
      return;
    }

    setIsExtractingBatch(true);
    setExtractionError(null);
    setValidationError(null);
    setSaveSuccessMsg(null);

    let totalNewlyExtracted = 0;
    const allNewDrafts: ExtractedQuestionDraft[] = [];

    for (let i = 0; i < imagesToProcess.length; i++) {
      const currentItem = imagesToProcess[i];
      setExtractionProgress({
        current: i + 1,
        total: imagesToProcess.length,
        currentFileName: currentItem.name
      });

      // Update image status to extracting
      setUploadedImages(prev => prev.map(img => 
        img.id === currentItem.id ? { ...img, status: 'extracting', errorMessage: undefined } : img
      ));

      try {
        const itemDrafts = await extractFromSingleImage(currentItem);

        setUploadedImages(prev => prev.map(img => 
          img.id === currentItem.id 
            ? { ...img, status: 'completed', extractedCount: itemDrafts.length } 
            : img
        ));

        allNewDrafts.push(...itemDrafts);
        totalNewlyExtracted += itemDrafts.length;
      } catch (err: any) {
        console.error(`Failed extraction for ${currentItem.name}:`, err);
        setUploadedImages(prev => prev.map(img => 
          img.id === currentItem.id 
            ? { ...img, status: 'failed', errorMessage: err?.message || 'Extraction failed' } 
            : img
        ));
      }
    }

    setDrafts(prev => [...prev, ...allNewDrafts]);
    setIsExtractingBatch(false);

    if (totalNewlyExtracted === 0 && allNewDrafts.length === 0) {
      setExtractionError(
        language === 'ne'
          ? 'अपलोड गरिएका फोटोहरूबाट कुनै प्रश्न फेला परेन। कृपया तस्विरको स्पष्टता र प्रकाश जाँच गर्नुहोस्।'
          : 'No questions detected in the uploaded photos. Please check image clarity and try again.'
      );
    }
  };

  // Answer selection handler for a draft (from radio button or dropdown) - Manual Override
  const handleSelectAnswer = (draftId: string, option: CorrectOption) => {
    setDrafts(prev => prev.map(d => {
      if (d.id === draftId) {
        const isChanged = d.aiSuggestedAnswer ? option !== d.aiSuggestedAnswer : false;
        return { 
          ...d, 
          correctAnswer: option, 
          isOverridden: isChanged 
        };
      }
      return d;
    }));
    setValidationError(null);
  };

  // Reset a specific question's answer back to original AI suggestion
  const handleResetToAI = (draftId: string) => {
    setDrafts(prev => prev.map(d => {
      if (d.id === draftId && d.aiSuggestedAnswer) {
        return {
          ...d,
          correctAnswer: d.aiSuggestedAnswer,
          isOverridden: false
        };
      }
      return d;
    }));
    setValidationError(null);
  };

  // Field change handler for a draft
  const handleUpdateDraft = (draftId: string, updates: Partial<ExtractedQuestionDraft>) => {
    setDrafts(prev => prev.map(d => d.id === draftId ? { ...d, ...updates } : d));
  };

  // Remove single draft item
  const handleDeleteDraft = (draftId: string) => {
    setDrafts(prev => prev.filter(d => d.id !== draftId));
  };

  // Add new empty question item manually
  const handleAddNewItem = () => {
    const newItem: ExtractedQuestionDraft = {
      id: `draft_manual_${Date.now()}_${drafts.length}`,
      detectedNumber: `${drafts.length + 1}`,
      sourceImageId: 'manual',
      sourceImageName: 'म्यानुअल प्रविष्टि (Manual)',
      questionNepali: '',
      questionEnglish: '',
      optionA: '',
      optionB: '',
      optionC: '',
      optionD: '',
      correctAnswer: 'A',
      aiSuggestedAnswer: 'A',
      isOverridden: false,
      subjectId: defaultSubjectId || subjects[0]?.id || 'sub-agronomy',
      topicId: '',
      explanationNepali: '',
      difficulty: 'medium'
    };
    setDrafts(prev => [...prev, newItem]);
  };

  // Open lightbox for a specific image
  const handleOpenLightbox = (imageUrl: string, title: string, id: string) => {
    setActiveLightboxImage({ url: imageUrl, title, id });
    setPhotoZoom(1);
  };

  // Calculations for review and target set
  const targetSet = practiceSets.find(s => s.id === targetSetId);
  const existingInSet = existingQuestions.filter(q => q.setId === targetSetId);
  const overriddenCount = drafts.filter(d => d.isOverridden).length;
  const aiAnsweredCount = drafts.length - overriddenCount;

  // Filtered drafts based on user's active filter tab and source image
  const filteredDrafts = drafts.filter(d => {
    if (filterSourceImageId !== 'all' && d.sourceImageId !== filterSourceImageId) {
      return false;
    }
    if (reviewFilter === 'overridden') return d.isOverridden;
    if (reviewFilter === 'ai_suggested') return !d.isOverridden;
    return true;
  });

  // Batch Save all reviewed questions to Firestore / Practice Set
  const handleSaveAllToSet = async () => {
    setValidationError(null);

    if (drafts.length === 0) {
      setValidationError(language === 'ne' ? 'सेभ गर्नका लागि कुनै प्रश्न छैन।' : 'No questions to save.');
      return;
    }

    // Check for empty question text or empty options
    for (let i = 0; i < drafts.length; i++) {
      const d = drafts[i];
      if (!d.questionNepali.trim()) {
        setValidationError(`प्रश्न #${i + 1} को प्रश्न पाठ खाली छ।`);
        return;
      }
      if (!d.optionA.trim() || !d.optionB.trim() || !d.optionC.trim() || !d.optionD.trim()) {
        setValidationError(`प्रश्न #${i + 1} का चारै वटा विकल्पहरू (A, B, C, D) भरिएको हुनुपर्छ।`);
        return;
      }
    }

    setIsSaving(true);
    try {
      let currentOrder = existingInSet.length;

      const questionsToSave: MCQQuestion[] = drafts.map((d, index) => {
        currentOrder++;
        return {
          id: `q_ocr_batch_${Date.now()}_${index}`,
          questionNepali: d.questionNepali.trim(),
          questionEnglish: d.questionEnglish.trim() || d.questionNepali.trim(),
          optionA: { ne: d.optionA.trim(), en: d.optionA.trim() },
          optionB: { ne: d.optionB.trim(), en: d.optionB.trim() },
          optionC: { ne: d.optionC.trim(), en: d.optionC.trim() },
          optionD: { ne: d.optionD.trim(), en: d.optionD.trim() },
          correctAnswer: d.correctAnswer as CorrectOption,
          subjectId: d.subjectId || subjects[0]?.id || 'sub-agronomy',
          topicId: d.topicId || '',
          setId: targetSetId || undefined,
          setOrder: targetSetId ? currentOrder : undefined,
          difficulty: d.difficulty,
          explanationNepali: d.explanationNepali.trim(),
          explanationEnglish: '',
          questionType: 'mcq',
          active: true,
          isDemo: false,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };
      });

      const res = await saveQuestionsBatch(questionsToSave);
      onRefreshData();

      const setLabel = targetSet ? `सेट #${targetSet.setNumber} (${targetSet.titleNepali})` : 'मुख्य प्रश्न बैंक';
      setSaveSuccessMsg(`सफलतापूर्वक ${res.added} वटा प्रश्नहरू ${setLabel} मा सुरक्षित गरियो!`);
      
      // Clear batch drafts and uploaded images
      setDrafts([]);
      setUploadedImages([]);
    } catch (err: any) {
      console.error('Failed to save questions batch:', err);
      setValidationError(err?.message || 'Failed to save questions');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-emerald-800 via-teal-900 to-[#1F3D24] rounded-3xl p-6 text-white shadow-md">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="p-2.5 rounded-2xl bg-white/10 backdrop-blur-md">
                <Camera className="w-6 h-6 text-emerald-300" />
              </span>
              <div>
                <h2 className="text-lg sm:text-xl font-black tracking-tight flex items-center gap-2">
                  <span>फोटोबाट बहु-प्रश्न आयात (Batch Question Importer)</span>
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/30 text-emerald-200 uppercase tracking-wide">
                    AI Auto-Answer + Override
                  </span>
                </h2>
                <p className="text-xs sm:text-sm text-emerald-100/90 mt-1 max-w-2xl leading-relaxed">
                  एकैपटक धेरै तस्विरहरू (Batch Photos) अपलोड गर्नुहोस्। AI ले प्रश्न र ४ विकल्पहरू निकाल्दै सबैभन्दा सही उत्तर (A, B, C, D) स्वचालित निर्धारण गरी पूर्व-चयन गर्दछ। तपाईंले रेडियो बटनबाट सजिलै समीक्षा वा म्यानुअल परिवर्तन (Manual Override) गर्न सक्नुहुन्छ र एकै क्लिकमा सेटमा सेभ गर्न सक्नुहुन्छ।
                </p>
              </div>
            </div>
          </div>
          
          {/* Quick Stats Pill */}
          <div className="bg-white/10 backdrop-blur-md px-4 py-2.5 rounded-2xl border border-white/20 text-right shrink-0">
            <div className="text-[11px] text-emerald-200 font-medium">मानक ढाँचा</div>
            <div className="text-sm font-black text-white">५० MCQs • AI Auto-Answer</div>
          </div>
        </div>
      </div>

      {/* Success Notification */}
      {saveSuccessMsg && (
        <div className="p-4 bg-emerald-50 border border-emerald-300 rounded-2xl text-emerald-950 flex items-start gap-3 shadow-xs animate-in fade-in">
          <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5" />
          <div className="flex-1">
            <h4 className="text-xs sm:text-sm font-bold">{saveSuccessMsg}</h4>
            <p className="text-[11px] text-emerald-800 mt-0.5">
              यी प्रश्नहरू अब दैनिक अभ्यास सेट र प्रश्न बैंकमा उपलब्ध भइसकेका छन्।
            </p>
          </div>
          {onDone && (
            <button
              onClick={onDone}
              className="px-3 py-1.5 rounded-xl bg-emerald-700 text-white text-xs font-bold hover:bg-emerald-800 transition-colors"
            >
              प्रश्न सूची हेर्नुहोस्
            </button>
          )}
          <button
            onClick={() => setSaveSuccessMsg(null)}
            className="text-emerald-700 hover:text-emerald-900 p-1"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ========================================================================= */}
      {/* SECTION 1: BATCH IMAGE UPLOAD ZONE & QUEUE GALLERY */}
      {/* ========================================================================= */}
      <div className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <h3 className="text-sm sm:text-base font-black text-slate-900 flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center text-xs font-black">
                १
              </span>
              <span>तस्विरहरू छान्नुहोस् (Batch Photo Upload)</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              एकैपटक एक वा धेरै प्रश्नपत्र, पुस्तक वा मोडल सेटका फोटोहरू (JPG, PNG, WEBP) अपलोड गर्नुहोस्।
            </p>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-center">
            {uploadedImages.length > 0 && (
              <button
                type="button"
                onClick={handleClearAll}
                className="px-3 py-1.5 rounded-xl border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-bold transition-colors flex items-center gap-1"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>सबै खाली गर्नुहोस्</span>
              </button>
            )}
          </div>
        </div>

        {/* Hidden inputs for batch select and camera */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(e) => {
            if (e.target.files && e.target.files.length > 0) {
              handleFilesSelect(e.target.files);
            }
          }}
        />
        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={(e) => {
            if (e.target.files && e.target.files.length > 0) {
              handleFilesSelect(e.target.files);
            }
          }}
        />

        {/* Drag and Drop Zone */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div
            onClick={() => fileInputRef.current?.click()}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
                handleFilesSelect(e.dataTransfer.files);
              }
            }}
            className="border-2 border-dashed border-emerald-300 hover:border-emerald-600 rounded-2xl p-6 sm:p-8 flex flex-col items-center justify-center text-center cursor-pointer transition-all bg-emerald-50/20 hover:bg-emerald-50/50 group"
          >
            <div className="w-12 h-12 rounded-2xl bg-white shadow-xs border border-emerald-200 flex items-center justify-center text-emerald-700 group-hover:scale-105 transition-all mb-3">
              <Upload className="w-6 h-6" />
            </div>
            <h4 className="text-xs sm:text-sm font-bold text-slate-900">
              धेरै फोटोहरू एकैपटक छान्नुहोस् (Select Multiple Photos)
            </h4>
            <p className="text-[11px] text-slate-500 mt-1">
              क्लिक गरी एकैसाथ धेरै फाइलहरू छान्नुहोस् वा यहाँ तानेर ल्याउनुहोस् (Ctrl / Shift थिचेर)
            </p>
          </div>

          <div
            onClick={() => cameraInputRef.current?.click()}
            className="border-2 border-dashed border-slate-300 hover:border-emerald-600 rounded-2xl p-6 sm:p-8 flex flex-col items-center justify-center text-center cursor-pointer transition-all bg-slate-50 hover:bg-emerald-50/40 group"
          >
            <div className="w-12 h-12 rounded-2xl bg-white shadow-xs border border-slate-200 flex items-center justify-center text-slate-600 group-hover:text-emerald-700 group-hover:scale-105 transition-all mb-3">
              <Camera className="w-6 h-6" />
            </div>
            <h4 className="text-xs sm:text-sm font-bold text-slate-900">
              क्यामेराबाट फोटो खिच्नुहोस् (Camera Capture)
            </h4>
            <p className="text-[11px] text-slate-500 mt-1">
              मोबाइल वा ट्याब्लेट क्यामेराबाट प्रश्नपत्र खिची ब्याचमा थप्नुहोस्
            </p>
          </div>
        </div>

        {/* UPLOADED IMAGES QUEUE GALLERY */}
        {uploadedImages.length > 0 && (
          <div className="space-y-4 pt-2">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <FileImage className="w-4 h-4 text-emerald-700" />
                <span className="text-xs sm:text-sm font-bold text-slate-800">
                  अपलोड सूची ({uploadedImages.length} तस्विरहरू)
                </span>
                <span className="text-[11px] text-slate-500">
                  • सम्पन्न: {uploadedImages.filter(i => i.status === 'completed').length} / {uploadedImages.length}
                </span>
              </div>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="text-xs font-bold text-emerald-700 hover:text-emerald-900 flex items-center gap-1 self-start sm:self-center"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>थप फोटो थप्नुहोस् (Add More)</span>
              </button>
            </div>

            {/* Grid of uploaded images */}
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
              {uploadedImages.map((img, idx) => (
                <div 
                  key={img.id}
                  className={`relative rounded-2xl border overflow-hidden transition-all group flex flex-col bg-slate-50 ${
                    img.status === 'completed' 
                      ? 'border-emerald-300 ring-1 ring-emerald-200' 
                      : img.status === 'failed'
                        ? 'border-rose-300 ring-1 ring-rose-200'
                        : img.status === 'extracting'
                          ? 'border-emerald-500 ring-2 ring-emerald-400 animate-pulse'
                          : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  {/* Thumbnail */}
                  <div className="relative aspect-3/2 bg-slate-900 overflow-hidden flex items-center justify-center">
                    <img 
                      src={img.previewUrl} 
                      alt={img.name} 
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                    />

                    {/* Quick Lightbox Action Overlay */}
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleOpenLightbox(img.previewUrl, img.name, img.id)}
                        className="p-1.5 rounded-lg bg-white/90 text-slate-800 hover:bg-white text-xs font-bold transition-colors"
                        title="ठूलो बनाएर हेर्नुहोस् (Zoom)"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveImage(img.id)}
                        className="p-1.5 rounded-lg bg-rose-600 text-white hover:bg-rose-700 text-xs font-bold transition-colors"
                        title="हटाउनुहोस्"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* Index Badge */}
                    <div className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded-md bg-black/70 text-white text-[10px] font-bold">
                      #{idx + 1}
                    </div>
                  </div>

                  {/* Info & Status Footer */}
                  <div className="p-2 space-y-1 text-left flex-1 flex flex-col justify-between">
                    <div>
                      <p className="text-[11px] font-bold text-slate-800 truncate" title={img.name}>
                        {img.name}
                      </p>
                      <p className="text-[10px] text-slate-400">
                        {formatFileSize(img.size)}
                      </p>
                    </div>

                    {/* Status Pill */}
                    <div className="pt-1">
                      {img.status === 'pending' && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-600 bg-slate-200/70 px-2 py-0.5 rounded-md">
                          प्रतीक्षारत
                        </span>
                      )}
                      {img.status === 'extracting' && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-md animate-pulse">
                          <RefreshCw className="w-2.5 h-2.5 animate-spin" />
                          निकाल्दै...
                        </span>
                      )}
                      {img.status === 'completed' && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-md">
                          <Check className="w-2.5 h-2.5" />
                          {img.extractedCount} प्रश्न
                        </span>
                      )}
                      {img.status === 'failed' && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-rose-800 bg-rose-100 px-2 py-0.5 rounded-md" title={img.errorMessage}>
                          <AlertCircle className="w-2.5 h-2.5" />
                          त्रुटि
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Extraction Progress Bar (when extracting) */}
            {isExtractingBatch && (
              <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-200 space-y-2 animate-in fade-in">
                <div className="flex items-center justify-between text-xs font-bold text-emerald-950">
                  <span className="flex items-center gap-2">
                    <RefreshCw className="w-4 h-4 text-emerald-700 animate-spin" />
                    <span>
                      तस्विर {extractionProgress.current} / {extractionProgress.total} प्रशोधन हुँदैछ: <strong>{extractionProgress.currentFileName}</strong>
                    </span>
                  </span>
                  <span>
                    {Math.round((extractionProgress.current / extractionProgress.total) * 100)}%
                  </span>
                </div>
                <div className="w-full h-2 bg-emerald-200 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-emerald-700 transition-all duration-300"
                    style={{ width: `${(extractionProgress.current / extractionProgress.total) * 100}%` }}
                  />
                </div>
              </div>
            )}

            {/* Trigger Batch Extraction Button */}
            <div className="flex flex-col sm:flex-row items-center gap-3 pt-2">
              <button
                type="button"
                id="extract-batch-questions-ocr-btn"
                disabled={isExtractingBatch}
                onClick={handleExtractAllBatch}
                className="w-full sm:w-auto px-6 py-3.5 rounded-2xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white font-black text-xs sm:text-sm flex items-center justify-center gap-2 shadow-md hover:shadow-lg transition-all cursor-pointer"
              >
                {isExtractingBatch ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>प्रशोधन जारी छ ({extractionProgress.current}/{extractionProgress.total})...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 text-emerald-300" />
                    <span>
                      सबै तस्विरहरूबाट प्रश्न निकाल्नुहोस् (Extract Questions from All {uploadedImages.length} Photos)
                    </span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* Global Extraction Error Display */}
        {extractionError && (
          <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl text-rose-800 text-xs flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <div className="font-bold">प्रशोधन त्रुटि (Batch Extraction Error):</div>
              <div>{extractionError}</div>
            </div>
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* SECTION 2: MANUAL ANSWER SELECTION & QUESTIONS REVIEW LIST */}
      {/* ========================================================================= */}
      {drafts.length > 0 && (
        <div className="space-y-5 animate-in fade-in">
          
          {/* Top Review Header & Set Selector Bar */}
          <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center text-xs font-black">
                    २
                  </span>
                  <h3 className="text-sm sm:text-base font-black text-slate-900 flex items-center gap-2">
                    <span>प्रश्न समीक्षा तथा म्यानुअल उत्तर परिवर्तन (Review & Manual Override)</span>
                    <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800">
                      AI Auto-Answered
                    </span>
                  </h3>
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  कुल <strong className="text-emerald-700">{drafts.length}</strong> वटा प्रश्नहरू निकालिएका छन् र AI ले प्रत्येकको सबैभन्दा उपयुक्त सही उत्तर (<strong className="text-slate-900">A, B, C, D</strong>) पूर्व-चयन गरिसकेको छ। आवश्यक परेमा तलका रेडियो बटन थिचेर उत्तर परिवर्तन (Manual Override) गर्नुहोस्।
                </p>
              </div>

              {/* Status summary pill */}
              <div className="flex items-center gap-2 self-start sm:self-center">
                <span className="text-xs font-bold px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                  <span>५०/५० प्रश्नमा उत्तर तयार (Ready to Save)</span>
                </span>
              </div>
            </div>

            {/* Answer Completion & Override Stats Banner */}
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-2">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs font-bold">
                <div className="flex items-center gap-3">
                  <span className="text-emerald-800 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>🤖 AI स्वचालित उत्तर: {aiAnsweredCount} वटा</span>
                  </span>
                  {overriddenCount > 0 && (
                    <span className="text-amber-800 flex items-center gap-1.5">
                      <RotateCcw className="w-3.5 h-3.5 text-amber-600" />
                      <span>✏️ म्यानुअल सम्पादित: {overriddenCount} वटा</span>
                    </span>
                  )}
                </div>

                <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-extrabold flex items-center gap-1 self-start sm:self-auto">
                  <Check className="w-3.5 h-3.5" />
                  <span>सबै {drafts.length} प्रश्नका उत्तर छानिएका छन् (One-Click Batch Save Ready)</span>
                </span>
              </div>

              <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden flex">
                <div 
                  className="h-full bg-emerald-600 transition-all duration-300"
                  style={{ width: `${drafts.length > 0 ? (aiAnsweredCount / drafts.length) * 100 : 100}%` }}
                  title="AI स्वचालित उत्तर"
                />
                <div 
                  className="h-full bg-amber-500 transition-all duration-300"
                  style={{ width: `${drafts.length > 0 ? (overriddenCount / drafts.length) * 100 : 0}%` }}
                  title="म्यानुअल सम्पादित उत्तर"
                />
              </div>
            </div>

            {/* Target Practice Set Selection */}
            <div className="p-4 bg-emerald-50/40 rounded-2xl border border-emerald-200">
              <div className="max-w-xl">
                <label className="block text-xs font-black text-slate-900 mb-1.5 flex items-center gap-1.5">
                  <Layers className="w-4 h-4 text-emerald-700" />
                  <span>यी प्रश्नहरू कुन अभ्यास सेटमा सेभ गर्ने? (Target Practice Set):</span>
                </label>
                <select
                  value={targetSetId}
                  onChange={(e) => setTargetSetId(e.target.value)}
                  className="w-full p-2.5 rounded-xl border-2 border-emerald-300 text-xs font-bold bg-white focus:border-emerald-700 focus:outline-hidden"
                >
                  <option value="">-- कुनै सेट नतोक्ने (सामान्य प्रश्न बैंक) --</option>
                  {practiceSets.map(ps => {
                    const count = existingQuestions.filter(q => q.setId === ps.id).length;
                    return (
                      <option key={ps.id} value={ps.id}>
                        सेट {ps.setNumber}: {ps.titleNepali} (हाल {count}/५० प्रश्न)
                      </option>
                    );
                  })}
                </select>
                {targetSet && (
                  <p className="text-[11px] text-emerald-900 font-semibold mt-1.5">
                    ✓ सेट #{targetSet.setNumber} मा हाल {existingInSet.length} प्रश्न छन्। यी {drafts.length} प्रश्न थपिएपछि कुल {existingInSet.length + drafts.length} प्रश्न पुग्नेछ।
                  </p>
                )}
              </div>
            </div>

            {/* Filters Bar: All vs AI Suggested vs Overridden + Source Image filter */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
                <button
                  type="button"
                  onClick={() => setReviewFilter('all')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    reviewFilter === 'all' 
                      ? 'bg-white text-slate-900 shadow-xs' 
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  सबै प्रश्नहरू ({drafts.length})
                </button>
                <button
                  type="button"
                  onClick={() => setReviewFilter('ai_suggested')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                    reviewFilter === 'ai_suggested' 
                      ? 'bg-emerald-700 text-white shadow-xs' 
                      : 'text-emerald-800 hover:text-emerald-900'
                  }`}
                >
                  <span>🤖 AI स्वचालित उत्तर</span>
                  <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${reviewFilter === 'ai_suggested' ? 'bg-emerald-900 text-white' : 'bg-emerald-200 text-emerald-900'}`}>
                    {aiAnsweredCount}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setReviewFilter('overridden')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                    reviewFilter === 'overridden' 
                      ? 'bg-amber-600 text-white shadow-xs' 
                      : 'text-amber-800 hover:text-amber-900'
                  }`}
                >
                  <span>✏️ म्यानुअल परिवर्तन गरिएका</span>
                  <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${reviewFilter === 'overridden' ? 'bg-amber-800 text-white' : 'bg-amber-200 text-amber-900'}`}>
                    {overriddenCount}
                  </span>
                </button>
              </div>

              {/* Filter by source image dropdown (if multiple images uploaded) */}
              {uploadedImages.length > 1 && (
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-500 font-medium">तस्विर अनुसार:</span>
                  <select
                    value={filterSourceImageId}
                    onChange={(e) => setFilterSourceImageId(e.target.value)}
                    className="p-1.5 text-xs font-medium bg-white border border-slate-200 rounded-xl focus:outline-hidden"
                  >
                    <option value="all">सबै तस्विरहरू ({drafts.length} प्रश्न)</option>
                    {uploadedImages.map((img, i) => {
                      const count = drafts.filter(d => d.sourceImageId === img.id).length;
                      return (
                        <option key={img.id} value={img.id}>
                          तस्विर #{i + 1}: {img.name} ({count} प्रश्न)
                        </option>
                      );
                    })}
                  </select>
                </div>
              )}
            </div>
          </div>

          {/* Validation Alert */}
          {validationError && (
            <div className="p-4 bg-amber-50 border border-amber-300 rounded-2xl text-amber-950 text-xs flex items-start gap-2.5 shadow-xs animate-in fade-in">
              <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <div>
                <div className="font-bold">समीक्षा अपूर्ण (Action Required):</div>
                <div>{validationError}</div>
              </div>
            </div>
          )}

          {/* QUESTION DRAFT CARDS LIST */}
          <div className="space-y-4">
            {filteredDrafts.map((draft, displayIdx) => {
              const actualIdx = drafts.findIndex(d => d.id === draft.id);
              const isAnswerSelected = draft.correctAnswer !== null;

              return (
                <div
                  key={draft.id}
                  id={`draft-card-${draft.id}`}
                  className={`bg-white rounded-3xl border transition-all p-5 sm:p-6 shadow-xs space-y-4 ${
                    draft.isOverridden
                      ? 'border-amber-300 bg-amber-50/15 ring-2 ring-amber-200/50'
                      : 'border-emerald-200 bg-white'
                  }`}
                >
                  {/* Card Header with Question Index, Source Photo link, Status */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
                    <div className="flex items-center gap-2.5">
                      <span className={`w-8 h-8 rounded-xl font-black text-xs flex items-center justify-center ${
                        draft.isOverridden ? 'bg-amber-600 text-white' : 'bg-emerald-700 text-white'
                      }`}>
                        #{actualIdx + 1}
                      </span>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-black text-slate-900">
                            प्रश्न #{actualIdx + 1} {draft.detectedNumber ? `(मूल फोटोमा नं. ${draft.detectedNumber})` : ''}
                          </span>
                          {/* Source Photo Tag */}
                          {draft.sourceImageName && (
                            <button
                              type="button"
                              onClick={() => {
                                if (draft.sourceImageUrl) {
                                  handleOpenLightbox(draft.sourceImageUrl, draft.sourceImageName, draft.sourceImageId);
                                }
                              }}
                              className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 px-2 py-0.5 rounded-md transition-colors"
                              title="यो प्रश्न जुन फोटोबाट आएको हो, त्यो फोटो ठूलो बनाएर हेर्नुहोस्"
                            >
                              <FileImage className="w-3 h-3 text-slate-500" />
                              <span className="truncate max-w-[140px]">{draft.sourceImageName}</span>
                              <Eye className="w-3 h-3 text-emerald-700 ml-0.5" />
                            </button>
                          )}
                        </div>

                        {/* Status & AI Auto-Answer Indicator */}
                        {draft.isOverridden ? (
                          <div className="flex flex-wrap items-center gap-2 mt-1">
                            <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-amber-900 bg-amber-100 px-2 py-0.5 rounded-md border border-amber-300">
                              <span>✏️ म्यानुअल परिवर्तन: विकल्प [{draft.correctAnswer}]</span>
                              <span className="text-[10px] font-normal text-amber-800">(AI को सुझाव: [{draft.aiSuggestedAnswer || 'A'}])</span>
                            </span>
                            <button
                              type="button"
                              onClick={() => handleResetToAI(draft.id)}
                              className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-700 hover:text-emerald-800 bg-slate-100 hover:bg-emerald-50 px-2 py-0.5 rounded-md border border-slate-200 transition-colors cursor-pointer"
                              title="AI को सुझावमा फिर्ता ल्याउनुहोस्"
                            >
                              <RotateCcw className="w-3 h-3 text-emerald-700" />
                              <span>AI उत्तर [{draft.aiSuggestedAnswer || 'A'}] मा फर्काउनुहोस्</span>
                            </button>
                          </div>
                        ) : (
                          <div className="flex flex-wrap items-center gap-2 mt-1">
                            <span className="inline-flex items-center gap-1 text-[11px] font-black text-emerald-900 bg-emerald-100 px-2 py-0.5 rounded-md border border-emerald-300">
                              <Sparkles className="w-3 h-3 text-emerald-700" />
                              <span>🤖 AI पूर्व-चयनित उत्तर: विकल्प [{draft.correctAnswer || draft.aiSuggestedAnswer || 'A'}]</span>
                            </span>
                            <span className="text-[10px] text-slate-500 font-medium">
                              (समीक्षा गर्नुहोस् वा तलका विकल्पबाट परिवर्तन गर्नुहोस्)
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 self-end sm:self-center">
                      {/* Delete Item Button */}
                      <button
                        type="button"
                        onClick={() => handleDeleteDraft(draft.id)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors"
                        title="हटाउनुहोस्"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Question Text Fields */}
                  <div className="space-y-2">
                    <div>
                      <label className="block text-xs font-bold text-slate-800 mb-1">
                        प्रश्न (नेपाली विवरण - सम्पादनयोग्य):
                      </label>
                      <textarea
                        rows={2}
                        value={draft.questionNepali}
                        onChange={(e) => handleUpdateDraft(draft.id, { questionNepali: e.target.value })}
                        className="w-full p-2.5 rounded-xl border border-slate-200 text-xs font-medium focus:border-emerald-600 focus:outline-hidden bg-white"
                        placeholder="प्रश्नको नेपाली विवरण..."
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-500 mb-1">
                        Question (English - Optional):
                      </label>
                      <input
                        type="text"
                        value={draft.questionEnglish}
                        onChange={(e) => handleUpdateDraft(draft.id, { questionEnglish: e.target.value })}
                        className="w-full p-2 rounded-xl border border-slate-200 text-xs focus:border-emerald-600 focus:outline-hidden bg-white"
                        placeholder="English translation if available..."
                      />
                    </div>
                  </div>

                  {/* Options Input Fields (A, B, C, D) */}
                  <div>
                    <label className="block text-xs font-bold text-slate-800 mb-2">
                      चार विकल्पहरू (A, B, C, D) पाठ विवरण:
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {/* Option A */}
                      <div className="flex items-center gap-2">
                        <span className="w-6 text-center font-black text-xs text-slate-700 bg-slate-100 py-1.5 rounded-lg">A</span>
                        <input
                          type="text"
                          value={draft.optionA}
                          onChange={(e) => handleUpdateDraft(draft.id, { optionA: e.target.value })}
                          className="flex-1 p-2 rounded-xl border border-slate-200 text-xs focus:border-emerald-600 focus:outline-hidden bg-white"
                          placeholder="विकल्प A..."
                        />
                      </div>

                      {/* Option B */}
                      <div className="flex items-center gap-2">
                        <span className="w-6 text-center font-black text-xs text-slate-700 bg-slate-100 py-1.5 rounded-lg">B</span>
                        <input
                          type="text"
                          value={draft.optionB}
                          onChange={(e) => handleUpdateDraft(draft.id, { optionB: e.target.value })}
                          className="flex-1 p-2 rounded-xl border border-slate-200 text-xs focus:border-emerald-600 focus:outline-hidden bg-white"
                          placeholder="विकल्प B..."
                        />
                      </div>

                      {/* Option C */}
                      <div className="flex items-center gap-2">
                        <span className="w-6 text-center font-black text-xs text-slate-700 bg-slate-100 py-1.5 rounded-lg">C</span>
                        <input
                          type="text"
                          value={draft.optionC}
                          onChange={(e) => handleUpdateDraft(draft.id, { optionC: e.target.value })}
                          className="flex-1 p-2 rounded-xl border border-slate-200 text-xs focus:border-emerald-600 focus:outline-hidden bg-white"
                          placeholder="विकल्प C..."
                        />
                      </div>

                      {/* Option D */}
                      <div className="flex items-center gap-2">
                        <span className="w-6 text-center font-black text-xs text-slate-700 bg-slate-100 py-1.5 rounded-lg">D</span>
                        <input
                          type="text"
                          value={draft.optionD}
                          onChange={(e) => handleUpdateDraft(draft.id, { optionD: e.target.value })}
                          className="flex-1 p-2 rounded-xl border border-slate-200 text-xs focus:border-emerald-600 focus:outline-hidden bg-white"
                          placeholder="विकल्प D..."
                        />
                      </div>
                    </div>
                  </div>

                  {/* ========================================================= */}
                  {/* AI AUTO-ANSWER SELECTION + MANUAL OVERRIDE (Radio & Dropdown) */}
                  {/* ========================================================= */}
                  <div className={`p-4 rounded-2xl border space-y-3 ${
                    draft.isOverridden
                      ? 'bg-amber-50/50 border-amber-300'
                      : 'bg-emerald-50/50 border-emerald-200'
                  }`}>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-black text-slate-900 flex items-center gap-1.5">
                          {draft.isOverridden ? (
                            <span className="text-amber-600 text-sm">✏️</span>
                          ) : (
                            <Sparkles className="w-4 h-4 text-emerald-700" />
                          )}
                          <span>सही उत्तर (Correct Answer Selection):</span>
                        </span>
                        {draft.isOverridden ? (
                          <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-amber-200 text-amber-900">
                            म्यानुअल सम्पादित (Overridden)
                          </span>
                        ) : (
                          <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-emerald-200 text-emerald-900">
                            AI पूर्व-चयनित (Pre-selected)
                          </span>
                        )}
                      </div>
                      
                      {/* Dropdown Quick Selector */}
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] text-slate-500 font-semibold">ड्रपडाउनबाट छान्नुहोस्:</span>
                        <select
                          value={draft.correctAnswer || ''}
                          onChange={(e) => handleSelectAnswer(draft.id, (e.target.value as CorrectOption) || null)}
                          className={`p-1.5 text-xs font-bold rounded-xl border focus:outline-hidden ${
                            draft.isOverridden 
                              ? 'bg-white border-amber-400 text-amber-950 font-black' 
                              : 'bg-white border-emerald-400 text-emerald-950 font-black'
                          }`}
                        >
                          <option value="A">विकल्प A ({draft.optionA.substring(0, 20)}...)</option>
                          <option value="B">विकल्प B ({draft.optionB.substring(0, 20)}...)</option>
                          <option value="C">विकल्प C ({draft.optionC.substring(0, 20)}...)</option>
                          <option value="D">विकल्प D ({draft.optionD.substring(0, 20)}...)</option>
                        </select>
                      </div>
                    </div>

                    {/* Radio-Style Option Selection Cards */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                      {(['A', 'B', 'C', 'D'] as CorrectOption[]).map(opt => {
                        const isSelected = draft.correctAnswer === opt;
                        const isAiOriginal = (draft.aiSuggestedAnswer || 'A') === opt;
                        const optionText = opt === 'A' ? draft.optionA : opt === 'B' ? draft.optionB : opt === 'C' ? draft.optionC : draft.optionD;

                        return (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => handleSelectAnswer(draft.id, opt)}
                            className={`p-3 rounded-2xl border-2 text-left transition-all flex flex-col justify-between cursor-pointer group relative ${
                              isSelected
                                ? draft.isOverridden
                                  ? 'border-amber-600 bg-amber-100 text-amber-950 shadow-xs ring-1 ring-amber-500'
                                  : 'border-emerald-700 bg-emerald-100 text-emerald-950 shadow-xs ring-1 ring-emerald-600'
                                : isAiOriginal && draft.isOverridden
                                ? 'border-dashed border-emerald-400 bg-emerald-50/40 text-slate-700 hover:bg-emerald-50'
                                : 'border-slate-200 bg-white hover:border-slate-300 text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            <div className="flex items-center justify-between mb-1.5">
                              <div className="flex items-center gap-2">
                                {/* Radio Circle Indicator */}
                                <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                                  isSelected 
                                    ? draft.isOverridden ? 'border-amber-600 bg-amber-600' : 'border-emerald-700 bg-emerald-700' 
                                    : 'border-slate-400 bg-white'
                                }`}>
                                  {isSelected && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                                </div>
                                <span className={`w-6 h-6 rounded-lg flex items-center justify-center text-xs font-black ${
                                  isSelected 
                                    ? draft.isOverridden ? 'bg-amber-700 text-white' : 'bg-emerald-800 text-white' 
                                    : 'bg-slate-100 text-slate-700'
                                }`}>
                                  {opt}
                                </span>
                              </div>

                              {/* Badges for AI vs Selected */}
                              {isSelected ? (
                                draft.isOverridden ? (
                                  <span className="text-[10px] font-black text-amber-800 bg-amber-200/80 px-1.5 py-0.5 rounded">
                                    ✏️ म्यानुअल
                                  </span>
                                ) : (
                                  <span className="text-[10px] font-black text-emerald-800 bg-emerald-200/80 px-1.5 py-0.5 rounded flex items-center gap-0.5">
                                    <Sparkles className="w-2.5 h-2.5" />
                                    AI उत्तर
                                  </span>
                                )
                              ) : isAiOriginal && draft.isOverridden ? (
                                <span className="text-[9px] font-bold text-emerald-700 bg-emerald-100 px-1 py-0.2 rounded" title="AI को मूल सुझाव">
                                  AI सुझाव
                                </span>
                              ) : null}
                            </div>
                            <span className="text-[11px] line-clamp-2 font-semibold text-slate-900 leading-snug">
                              {optionText || `विकल्प ${opt}`}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <p className="text-[11px] text-slate-600 font-medium flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span>
                          {draft.isOverridden
                            ? `तपाईंले यो प्रश्नमा म्यानुअल उत्तर [विकल्प ${draft.correctAnswer}] छान्नुभएको छ।`
                            : `AI ले यो प्रश्नका लागि [विकल्प ${draft.correctAnswer || draft.aiSuggestedAnswer || 'A'}] लाई सबैभन्दा उपयुक्त मानेको छ। परिवर्तन गर्न अन्य विकल्पमा क्लिक गर्नुहोस्।`}
                        </span>
                      </p>
                      {draft.isOverridden && (
                        <button
                          type="button"
                          onClick={() => handleResetToAI(draft.id)}
                          className="text-[11px] font-bold text-emerald-800 hover:text-emerald-950 underline cursor-pointer"
                        >
                          पुनः AI सुझावमा फर्काउनुहोस्
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Optional Explanation Field (Pre-filled by AI when available) */}
                  <div className="pt-1">
                    <label className="block text-[11px] font-bold text-slate-700 mb-1 flex items-center gap-1.5">
                      <Sparkles className="w-3 h-3 text-emerald-600" />
                      <span>उत्तरको व्याख्या वा टिपोट (AI Explanation - सम्पादनयोग्य):</span>
                    </label>
                    <input
                      type="text"
                      value={draft.explanationNepali}
                      onChange={(e) => handleUpdateDraft(draft.id, { explanationNepali: e.target.value })}
                      className="w-full p-2 rounded-xl border border-slate-200 text-xs focus:border-emerald-600 focus:outline-hidden bg-white"
                      placeholder="यस उत्तर सम्बन्धी कुनै व्याख्या भए यहाँ लेख्नुहोस्..."
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* ========================================================================= */}
          {/* BOTTOM STICKY ACTION BAR: BATCH SAVE TO FIRESTORE */}
          {/* ========================================================================= */}
          <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-lg sticky bottom-4 z-20 space-y-3">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
              <div>
                <div className="text-xs font-bold text-slate-900 flex items-center gap-2">
                  {targetSet ? (
                    <span>
                      चयन गरिएको सेट: <strong className="text-emerald-800">सेट #{targetSet.setNumber} ({targetSet.titleNepali})</strong>
                    </span>
                  ) : (
                    <span>सामान्य प्रश्न बैंकमा सेभ हुनेछ</span>
                  )}
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                    ५०/५० प्रश्न तयार
                  </span>
                </div>
                <div className="text-[11px] text-slate-500 font-medium mt-0.5">
                  कुल {drafts.length} प्रश्न: <strong>{aiAnsweredCount}</strong> AI उत्तर • <strong>{overriddenCount}</strong> म्यानुअल सम्पादित उत्तर
                </div>
              </div>

              <div className="flex items-center gap-2.5 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={handleAddNewItem}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs transition-colors cursor-pointer"
                >
                  + थप प्रश्न थप्नुहोस्
                </button>

                <button
                  type="button"
                  id="save-ocr-questions-to-set-btn"
                  disabled={isSaving}
                  onClick={handleSaveAllToSet}
                  className="flex-1 sm:flex-none px-6 py-2.5 rounded-xl text-white font-black text-xs sm:text-sm flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer bg-emerald-700 hover:bg-emerald-800"
                >
                  {isSaving ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Firestore मा सेभ हुँदैछ...</span>
                    </>
                  ) : (
                    <>
                      <Check className="w-4 h-4" />
                      <span>
                        सबै {drafts.length} प्रश्नहरू {targetSet ? `सेट #${targetSet.setNumber}` : ''} मा सेभ गर्नुहोस् (Batch Save)
                      </span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* ORIGINAL PHOTO MODAL LIGHTBOX (Zoom / Pan) */}
      {/* ========================================================================= */}
      {activeLightboxImage && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex flex-col p-4 animate-in fade-in">
          {/* Lightbox Header */}
          <div className="flex items-center justify-between text-white pb-3 border-b border-white/20">
            <div className="flex items-center gap-2 text-xs font-bold truncate max-w-md">
              <ImageIcon className="w-4 h-4 text-emerald-400 shrink-0" />
              <span className="truncate">मूल प्रश्नपत्र फोटो: {activeLightboxImage.title}</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setPhotoZoom(z => Math.max(0.5, z - 0.25))}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs cursor-pointer"
                title="Zoom Out"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <span className="text-xs font-mono font-bold px-1">
                {Math.round(photoZoom * 100)}%
              </span>
              <button
                onClick={() => setPhotoZoom(z => Math.min(3, z + 0.25))}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs cursor-pointer"
                title="Zoom In"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
              <button
                onClick={() => setPhotoZoom(1)}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs cursor-pointer"
                title="Reset Zoom"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                onClick={() => setActiveLightboxImage(null)}
                className="p-1.5 rounded-lg bg-rose-600/80 hover:bg-rose-700 text-white text-xs ml-2 cursor-pointer"
                title="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Lightbox Image Body */}
          <div className="flex-1 overflow-auto flex items-center justify-center p-4">
            <img
              src={activeLightboxImage.url}
              alt={activeLightboxImage.title}
              style={{ transform: `scale(${photoZoom})`, transformOrigin: 'center center' }}
              className="max-h-[85vh] max-w-full object-contain transition-transform duration-150"
            />
          </div>
        </div>
      )}

    </div>
  );
};
