import React, { useState, useRef } from 'react';
import { 
  Upload, Image as ImageIcon, CheckCircle2, AlertCircle, 
  Trash2, Eye, Link as LinkIcon, Loader2, X, ZoomIn 
} from 'lucide-react';
import { uploadFileToFirebaseStorage, deleteFileFromFirebaseStorage } from '../../services/storageService';

interface ImageUploadZoneProps {
  label: string;
  subLabel?: string;
  imageUrl?: string;
  imageCaption?: string;
  folder?: string;
  onImageUploaded: (url: string, caption?: string) => void;
  onImageRemoved: () => void;
  onCaptionChange?: (caption: string) => void;
  allowCaption?: boolean;
  required?: boolean;
}

export const ImageUploadZone: React.FC<ImageUploadZoneProps> = ({
  label,
  subLabel = 'PNG, JPG, JPEG, WebP (अधिकतम १० MB)',
  imageUrl,
  imageCaption = '',
  folder = 'topicImages',
  onImageUploaded,
  onImageRemoved,
  onCaptionChange,
  allowCaption = true,
  required = false
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showUrlInput, setShowUrlInput] = useState<boolean>(false);
  const [pastedUrl, setPastedUrl] = useState<string>('');
  const [captionText, setCaptionText] = useState<string>(imageCaption || '');
  const [showLightbox, setShowLightbox] = useState<boolean>(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleValidateAndUpload = async (file: File) => {
    setErrorMsg(null);

    // Validate mime type or extension
    const isImage = file.type.startsWith('image/') || /\.(jpe?g|png|webp|gif|svg)$/i.test(file.name);
    if (!isImage) {
      setErrorMsg('कृपया तस्बिर/फोटो फाइल मात्र छान्नुहोस् (JPG, PNG, WebP)');
      return;
    }

    // Validate size (max 10MB)
    const maxBytes = 10 * 1024 * 1024;
    if (file.size > maxBytes) {
      setErrorMsg('फोटोको साइज १० MB भन्दा कम हुनुपर्छ।');
      return;
    }

    try {
      setIsUploading(true);
      setUploadProgress(25);

      // Clean up previous file if on firebase storage
      if (imageUrl && imageUrl.includes('firebasestorage.googleapis.com')) {
        deleteFileFromFirebaseStorage(imageUrl).catch(() => {});
      }

      setUploadProgress(60);
      const downloadUrl = await uploadFileToFirebaseStorage(file, folder);
      setUploadProgress(100);

      onImageUploaded(downloadUrl, captionText);
    } catch (err) {
      console.error('Image upload failed:', err);
      setErrorMsg('फोटो अपलोड गर्न सकिएन। कृपया पुन: प्रयास गर्नुहोस्।');
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleValidateAndUpload(file);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      handleValidateAndUpload(file);
    }
  };

  const handleApplyPastedUrl = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pastedUrl.trim()) return;
    setErrorMsg(null);
    onImageUploaded(pastedUrl.trim(), captionText);
    setShowUrlInput(false);
    setPastedUrl('');
  };

  const handleRemove = async () => {
    if (imageUrl && imageUrl.includes('firebasestorage.googleapis.com')) {
      deleteFileFromFirebaseStorage(imageUrl).catch(() => {});
    }
    onImageRemoved();
    setCaptionText('');
  };

  const handleCaptionInput = (val: string) => {
    setCaptionText(val);
    if (onCaptionChange) {
      onCaptionChange(val);
    } else if (imageUrl) {
      onImageUploaded(imageUrl, val);
    }
  };

  return (
    <div className="space-y-2">
      {/* Label and Mode Switcher */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
          <ImageIcon className="w-4 h-4 text-emerald-700" />
          <span>{label}</span>
          {required && <span className="text-rose-500">*</span>}
        </label>

        {!imageUrl && (
          <button
            type="button"
            onClick={() => setShowUrlInput(!showUrlInput)}
            className="text-[11px] font-semibold text-emerald-800 hover:text-emerald-900 flex items-center gap-1 hover:underline cursor-pointer"
          >
            <LinkIcon className="w-3 h-3" />
            <span>{showUrlInput ? 'फोटो फाइल अपलोड गर्नुहोस्' : 'वा सिधै इमेज लिंक (URL) राख्नुहोस्'}</span>
          </button>
        )}
      </div>

      {/* Error Message */}
      {errorMsg && (
        <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* If Image exists: Display live preview card */}
      {imageUrl ? (
        <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-2xl space-y-2.5">
          <div className="flex items-start sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              {/* Thumbnail with Lightbox click */}
              <div 
                onClick={() => setShowLightbox(true)}
                className="relative group w-16 h-16 sm:w-20 sm:h-20 rounded-xl overflow-hidden bg-slate-200 border border-slate-300 shrink-0 cursor-pointer shadow-2xs"
                title="ठूलो बनाएर हेर्नुहोस् (Click to expand)"
              >
                <img
                  src={imageUrl}
                  alt="Uploaded preview"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                  referrerPolicy="no-referrer"
                  onError={(e) => {
                    // Fallback placeholder on image load failure
                    (e.target as HTMLElement).style.display = 'none';
                  }}
                />
                <div className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity text-white">
                  <ZoomIn className="w-5 h-5" />
                </div>
              </div>

              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span className="text-xs font-bold text-slate-800 truncate">
                    फोटो सफलतापूर्वक जोडिएको छ
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  विद्यार्थीले अध्ययन सामग्री तथा प्रश्न अभ्यासमा यो तस्बिर स्पष्ट देख्नेछन्।
                </p>
                <button
                  type="button"
                  onClick={() => setShowLightbox(true)}
                  className="text-[11px] text-emerald-800 hover:text-emerald-950 font-bold inline-flex items-center gap-1 mt-1 cursor-pointer"
                >
                  <Eye className="w-3 h-3" />
                  <span>पूर्वावलोकन हेर्नुहोस्</span>
                </button>
              </div>
            </div>

            {/* Actions: Replace or Delete */}
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploading}
                className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-semibold shadow-2xs transition-colors cursor-pointer"
                title="अर्को फोटो राख्नुहोस्"
              >
                फेर्नुहोस्
              </button>
              <button
                type="button"
                onClick={handleRemove}
                disabled={isUploading}
                className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 transition-colors cursor-pointer"
                title="फोटो हटाउनुहोस्"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Optional Caption Field */}
          {allowCaption && (
            <div className="pt-2 border-t border-slate-200/80">
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                फोटोको क्याप्सन / विवरण (Optional Photo Caption)
              </label>
              <input
                type="text"
                value={captionText}
                onChange={(e) => handleCaptionInput(e.target.value)}
                placeholder="उदा: धानको पातमा खैरो थोप्ले रोग (Brown Spot) को प्रारम्भिक लक्षण"
                className="w-full p-2 text-xs bg-white border border-slate-200 rounded-xl focus:border-emerald-600 focus:ring-1 focus:ring-emerald-500 font-medium"
              />
            </div>
          )}
        </div>
      ) : showUrlInput ? (
        /* Direct URL Form */
        <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-2xl space-y-2">
          <form onSubmit={handleApplyPastedUrl} className="flex gap-2">
            <input
              type="url"
              required
              value={pastedUrl}
              onChange={(e) => setPastedUrl(e.target.value)}
              placeholder="https://example.com/crop-diagram.png"
              className="flex-1 p-2 text-xs bg-white border border-slate-200 rounded-xl focus:border-emerald-600"
            />
            <button
              type="submit"
              className="px-3 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold shrink-0 transition-colors"
            >
              लिंक जोड्नुहोस्
            </button>
          </form>
          <p className="text-[11px] text-slate-400">
            कुनै पनि अनलाइन तस्बिर वा विकिपिडिया/वेबसाइटको सुरक्षित छवि URL राख्न सक्नुहुन्छ।
          </p>
        </div>
      ) : (
        /* Dropzone / File Picker */
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`border-2 border-dashed rounded-2xl p-5 text-center transition-all cursor-pointer ${
            isDragging
              ? 'border-emerald-600 bg-emerald-50/70 scale-[0.99]'
              : 'border-slate-300 hover:border-emerald-500 hover:bg-emerald-50/20 bg-white'
          } ${isUploading ? 'opacity-70 pointer-events-none' : ''}`}
        >
          {isUploading ? (
            <div className="flex flex-col items-center justify-center py-2 space-y-2">
              <Loader2 className="w-7 h-7 text-emerald-600 animate-spin" />
              <p className="text-xs font-bold text-slate-700">फोटो अपलोड हुँदैछ... {uploadProgress}%</p>
              <div className="w-40 bg-slate-200 h-1.5 rounded-full overflow-hidden">
                <div 
                  className="bg-emerald-600 h-full transition-all duration-200" 
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center space-y-2 py-1">
              <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-800 flex items-center justify-center shadow-2xs">
                <Upload className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-800">
                  फोटो यहाँ तानेर ल्याउनुहोस् (Drag & Drop) वा <span className="text-emerald-700 underline">ब्राउज गर्नुहोस्</span>
                </p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  {subLabel}
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Hidden File Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png, image/jpeg, image/jpg, image/webp, image/gif, image/svg+xml"
        onChange={handleFileChange}
        className="hidden"
      />

      {/* Lightbox Modal for Large Preview */}
      {showLightbox && imageUrl && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-xs animate-in fade-in duration-150"
          onClick={() => setShowLightbox(false)}
        >
          <div 
            className="relative max-w-2xl max-h-[85vh] bg-white rounded-3xl p-3 sm:p-4 shadow-2xl flex flex-col items-center"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setShowLightbox(false)}
              className="absolute top-3 right-3 p-1.5 rounded-full bg-slate-900/60 hover:bg-slate-900 text-white z-10 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="overflow-hidden rounded-2xl max-h-[70vh] flex items-center justify-center bg-slate-950">
              <img
                src={imageUrl}
                alt={captionText || 'Full preview'}
                className="max-w-full max-h-[70vh] object-contain"
                referrerPolicy="no-referrer"
              />
            </div>
            {captionText && (
              <p className="text-xs font-semibold text-slate-700 text-center mt-2.5 px-2">
                {captionText}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
